-- 30-nov-2026, pedido del usuario: Taller de aditamentos.
-- Los aditamentos de un vehículo especial (caja, toldo… y su nota) se trabajan como UN conjunto, aparte del vehículo,
-- desde que se guarda la orden: Herrería → Forrado → Pintura → Listo para montar. El vehículo sigue su línea y,
-- después de Revisión, el especial pasa a Montaje (ya no a Herrería y Forrado); sale de Montaje cuando su conjunto
-- está listo, y sigue a Detallado y pintura (los raspones). También se hacen conjuntos para existencia (sin orden):
-- al guardar una orden especial se toma uno de existencia igual (mismo modelo y aditamentos) antes de crear uno nuevo.
begin;

create table if not exists logistica.inv_taller (
  id bigserial primary key,
  bodega text not null check (bodega in ('bodega1','bodega2')),
  unidad_id bigint unique references logistica.inv_venta_unidades(id) on delete set null,
  modelo_id bigint not null references logistica.inv_modelos(id),
  aditamentos bigint[] not null default '{}',
  nota text,
  etapa text not null default 'herreria' check (etapa in ('herreria','forrado','pintura','listo','montado')),
  etapa_desde timestamptz not null default now(),
  creado timestamptz not null default now(),
  creado_por uuid
);
create table if not exists logistica.inv_taller_etapas (
  id bigserial primary key,
  taller_id bigint not null references logistica.inv_taller(id) on delete cascade,
  etapa text not null,
  accion text not null,          -- entro, regreso, asignado, existencia
  nota text,
  fecha timestamptz not null default now(),
  por uuid default auth.uid()
);
alter table logistica.inv_taller enable row level security;
alter table logistica.inv_taller_etapas enable row level security;

-- Montaje en la línea del vehículo
alter table logistica.inv_vehiculos drop constraint if exists inv_vehiculos_etapa_check;
alter table logistica.inv_vehiculos add constraint inv_vehiculos_etapa_check
  check (etapa in ('armado','revision','reparacion','herreria','forrado','montaje','detallado','revision_final','listo'));

create or replace function logistica.inv_siguiente(p_etapa text, p_especial boolean) returns text
language sql immutable set search_path = '' as $$
  select case p_etapa
    when 'armado' then 'revision'
    when 'revision' then case when p_especial then 'montaje' else 'detallado' end
    when 'reparacion' then case when p_especial then 'montaje' else 'detallado' end
    when 'montaje' then 'detallado'
    when 'herreria' then 'forrado'          -- de antes del taller
    when 'forrado' then 'detallado'
    when 'detallado' then 'revision_final'
    when 'revision_final' then 'listo'
  end $$;
create or replace function logistica.inv_anterior(p_etapa text, p_especial boolean) returns text
language sql immutable set search_path = '' as $$
  select case p_etapa
    when 'revision' then 'armado'
    when 'reparacion' then 'revision'
    when 'montaje' then 'revision'
    when 'herreria' then 'revision'
    when 'forrado' then 'herreria'
    when 'detallado' then case when p_especial then 'montaje' else 'revision' end
    when 'revision_final' then 'detallado'
    when 'listo' then 'revision_final'
  end $$;

create or replace function logistica.inv_taller_siguiente(p text) returns text language sql immutable set search_path = '' as $$
  select case p when 'herreria' then 'forrado' when 'forrado' then 'pintura' when 'pintura' then 'listo' end $$;
create or replace function logistica.inv_taller_anterior(p text) returns text language sql immutable set search_path = '' as $$
  select case p when 'forrado' then 'herreria' when 'pintura' then 'forrado' when 'listo' then 'pintura' end $$;

-- Al guardar una orden especial: su conjunto entra al taller (o toma uno de existencia igual)
create or replace function logistica.inv_taller_al_vender() returns trigger
language plpgsql security definer set search_path = '' as $$
declare b text; t bigint; adit bigint[] := logistica.inv_ordenar(coalesce(new.aditamentos, '{}'));
begin
  if not coalesce(new.especial, false) then return new; end if;
  select bodega into b from logistica.inv_ventas where id = new.venta_id;
  select id into t from logistica.inv_taller
   where unidad_id is null and bodega = b and modelo_id = new.modelo_id and logistica.inv_ordenar(aditamentos) = adit
     and etapa <> 'montado' and coalesce(btrim(new.nota), '') = ''
   order by case etapa when 'listo' then 0 when 'pintura' then 1 when 'forrado' then 2 else 3 end, creado
   limit 1 for update;
  if t is not null then
    update logistica.inv_taller set unidad_id = new.id where id = t;
    insert into logistica.inv_taller_etapas (taller_id, etapa, accion) select t, etapa, 'asignado' from logistica.inv_taller where id = t;
  else
    insert into logistica.inv_taller (bodega, unidad_id, modelo_id, aditamentos, nota, creado_por)
    values (b, new.id, new.modelo_id, adit, nullif(btrim(coalesce(new.nota, '')), ''), auth.uid()) returning id into t;
    insert into logistica.inv_taller_etapas (taller_id, etapa, accion) values (t, 'herreria', 'entro');
  end if;
  return new;
end $$;
drop trigger if exists inv_taller_al_vender on logistica.inv_venta_unidades;
create trigger inv_taller_al_vender after insert on logistica.inv_venta_unidades
  for each row execute function logistica.inv_taller_al_vender();

-- Lista del taller
create or replace function public.inv_taller(p_bodega text default null) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare u logistica.usuarios := logistica.inv_yo(); b text := logistica.inv_bodega_lee(u, p_bodega);
begin
  return coalesce((select jsonb_agg(to_jsonb(t) || jsonb_build_object(
      'venta', case when v.id is null then null else jsonb_build_object('id', v.id, 'remision', v.remision, 'tipo', v.tipo, 'sucursal', v.sucursal,
        'parte', un.parte, 'partes', (select count(*) from logistica.inv_venta_unidades z where z.venta_id = v.id),
        'fecha', v.fecha, 'color_id', un.color_id, 'opciones', un.opciones) end,
      'vehiculo', (select jsonb_build_object('id', h.id, 'etapa', h.etapa, 'serie', h.serie) from logistica.inv_vehiculos h where h.unidad_id = t.unidad_id))
      order by t.etapa_desde)
    from logistica.inv_taller t
    left join logistica.inv_venta_unidades un on un.id = t.unidad_id
    left join logistica.inv_ventas v on v.id = un.venta_id
    where t.etapa <> 'montado' and (b is null or t.bodega = b)), '[]');
end $$;

create or replace function logistica.inv_taller_de(u logistica.usuarios, p_id bigint) returns logistica.inv_taller
language plpgsql stable set search_path = '' as $$
declare t logistica.inv_taller;
begin
  select * into t from logistica.inv_taller where id = p_id;
  if not found then raise exception 'Ese trabajo del taller no existe'; end if;
  if u.rol = 'bodega' and t.bodega <> u.bodega then raise exception 'Ese trabajo es de otra bodega' using errcode = '42501'; end if;
  return t;
end $$;

create or replace function public.inv_taller_avanzar(p_id bigint) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare u logistica.usuarios := logistica.inv_yo(); t logistica.inv_taller; s text;
begin
  perform logistica.inv_bodega_escribe(u, 'bodega1');
  t := logistica.inv_taller_de(u, p_id);
  s := logistica.inv_taller_siguiente(t.etapa);
  if s is null then raise exception 'Este conjunto ya está listo para montar'; end if;
  update logistica.inv_taller set etapa = s, etapa_desde = now() where id = p_id;
  insert into logistica.inv_taller_etapas (taller_id, etapa, accion) values (p_id, s, 'entro');
  return jsonb_build_object('id', p_id, 'etapa', s);
end $$;

-- Regresar un paso; desde Herrería, uno de existencia se quita (uno de una orden no)
create or replace function public.inv_taller_regresar(p_id bigint) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare u logistica.usuarios := logistica.inv_yo(); t logistica.inv_taller; a text;
begin
  perform logistica.inv_bodega_escribe(u, 'bodega1');
  t := logistica.inv_taller_de(u, p_id);
  if t.etapa = 'montado' then raise exception 'Ya se montó: regresa el vehículo a Montaje'; end if;
  a := logistica.inv_taller_anterior(t.etapa);
  if a is null then
    if t.unidad_id is not null then raise exception 'Es de una orden: ya está en el primer paso'; end if;
    perform logistica.inv_anotar('edicion', 'taller', p_id, t.bodega, to_jsonb(t), null, 'Se quitó del taller');
    delete from logistica.inv_taller where id = p_id;
    return jsonb_build_object('id', p_id, 'borrado', true);
  end if;
  update logistica.inv_taller set etapa = a, etapa_desde = now() where id = p_id;
  insert into logistica.inv_taller_etapas (taller_id, etapa, accion) values (p_id, a, 'regreso');
  return jsonb_build_object('id', p_id, 'etapa', a);
end $$;

-- Conjuntos para existencia: {bodega, modelo_id, aditamentos, cantidad}
create or replace function public.inv_taller_existencia(p jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare u logistica.usuarios := logistica.inv_yo(); b text := logistica.inv_bodega_escribe(u, p->>'bodega');
  m bigint := (p->>'modelo_id')::bigint; adit bigint[]; n int := coalesce((p->>'cantidad')::int, 0); i int; t bigint;
begin
  if m is null or not exists (select 1 from logistica.inv_modelos where id = m) then raise exception 'Escoge el modelo'; end if;
  select coalesce(array_agg(x::bigint), '{}') into adit from jsonb_array_elements_text(coalesce(p->'aditamentos', '[]')) x;
  if cardinality(adit) = 0 then raise exception 'Escoge la caja o el toldo'; end if;
  if exists (select 1 from unnest(adit) a where not exists (
      select 1 from logistica.inv_opciones o join logistica.inv_caracteristicas c on c.id = o.caracteristica_id
       join logistica.inv_modelo_opciones mo on mo.opcion_id = o.id and mo.modelo_id = m
       where o.id = a and c.aditamento and o.activo and c.activo)) then
    raise exception 'Ese aditamento no va en ese modelo';
  end if;
  if exists (select 1 from logistica.inv_incompatibles x where x.opcion_a = any(adit) and x.opcion_b = any(adit)) then
    raise exception 'Esos aditamentos no van juntos';
  end if;
  if n < 1 or n > 50 then raise exception 'Escribe cuántos (de 1 a 50)'; end if;
  for i in 1..n loop
    insert into logistica.inv_taller (bodega, modelo_id, aditamentos, nota, creado_por)
    values (b, m, logistica.inv_ordenar(adit), nullif(btrim(coalesce(p->>'nota', '')), ''), auth.uid()) returning id into t;
    insert into logistica.inv_taller_etapas (taller_id, etapa, accion) values (t, 'herreria', 'existencia');
  end loop;
  return jsonb_build_object('creados', n);
end $$;

grant execute on function public.inv_taller(text), public.inv_taller_avanzar(bigint), public.inv_taller_regresar(bigint),
  public.inv_taller_existencia(jsonb) to authenticated;
revoke execute on function public.inv_taller(text), public.inv_taller_avanzar(bigint), public.inv_taller_regresar(bigint),
  public.inv_taller_existencia(jsonb) from anon, public;

-- Vehículo: Montaje solo sale cuando su conjunto está listo (y lo marca montado); regresar de Detallado lo devuelve a listo.
-- inv_produccion e inv_vehiculo dicen en qué va su conjunto ('taller').
do $do$
declare d text; o text;
begin
  select pg_get_functiondef('public.inv_vehiculo_avanzar(bigint, jsonb)'::regprocedure) into d; o := d;
  d := replace(d, '  elsif h.etapa = ''reparacion'' then',
'  elsif h.etapa = ''montaje'' then
    if exists (select 1 from logistica.inv_taller where unidad_id = h.unidad_id and etapa not in (''listo'', ''montado'')) then
      raise exception ''Sus aditamentos todavía no están listos en el taller'';
    end if;
    update logistica.inv_taller set etapa = ''montado'', etapa_desde = now() where unidad_id = h.unidad_id and etapa = ''listo'';
  elsif h.etapa = ''reparacion'' then');
  if d = o then raise exception 'avanzar no cambió'; end if; execute d;

  select pg_get_functiondef('public.inv_vehiculo_regresar(bigint)'::regprocedure) into d; o := d;
  d := replace(d, '  insert into logistica.inv_vehiculo_etapas (vehiculo_id, etapa, accion) values (p_id, v_ant, ''regreso'');',
'  if v_ant = ''montaje'' then update logistica.inv_taller set etapa = ''listo'', etapa_desde = now() where unidad_id = h.unidad_id and etapa = ''montado''; end if;
  insert into logistica.inv_vehiculo_etapas (vehiculo_id, etapa, accion) values (p_id, v_ant, ''regreso'');');
  if d = o then raise exception 'regresar no cambió'; end if; execute d;

  select pg_get_functiondef('public.inv_produccion(text)'::regprocedure) into d; o := d;
  d := replace(d, '''fecha'', v.fecha) end)', '''fecha'', v.fecha) end, ''taller'', (select t.etapa from logistica.inv_taller t where t.unidad_id = h.unidad_id))');
  if d = o then raise exception 'produccion no cambió'; end if; execute d;

  select pg_get_functiondef('public.inv_vehiculo(bigint)'::regprocedure) into d; o := d;
  d := replace(d, '''vehiculo'', to_jsonb(h),', '''vehiculo'', to_jsonb(h) || jsonb_build_object(''taller'', (select t.etapa from logistica.inv_taller t where t.unidad_id = h.unidad_id)),');
  if d = o then raise exception 'vehiculo no cambió'; end if; execute d;
end $do$;
commit;
