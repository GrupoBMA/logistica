-- Herrería: "Hacer para existencia" ya no pide modelo, solo los aditamentos (pedido del usuario, 1-dic-2026:
-- "en herrería solo son los aditamentos"). El conjunto de existencia queda con modelo_id nulo y lo toma la
-- primera orden especial con los mismos aditamentos, sea del modelo que sea.
alter table logistica.inv_taller alter column modelo_id drop not null;

create or replace function logistica.inv_taller_al_vender() returns trigger
language plpgsql security definer set search_path = '' as $$
declare b text; t bigint; adit bigint[] := logistica.inv_ordenar(coalesce(new.aditamentos, '{}'));
begin
  if not coalesce(new.especial, false) then return new; end if;
  select bodega into b from logistica.inv_ventas where id = new.venta_id;
  select id into t from logistica.inv_taller
   where unidad_id is null and bodega = b and (modelo_id is null or modelo_id = new.modelo_id)
     and logistica.inv_ordenar(aditamentos) = adit
     and etapa <> 'montado' and coalesce(btrim(new.nota), '') = ''
   order by case etapa when 'listo' then 0 when 'pintura' then 1 when 'forrado' then 2 else 3 end, creado
   limit 1 for update;
  if t is not null then
    update logistica.inv_taller set unidad_id = new.id, modelo_id = new.modelo_id where id = t;
    insert into logistica.inv_taller_etapas (taller_id, etapa, accion) select t, etapa, 'asignado' from logistica.inv_taller where id = t;
  else
    insert into logistica.inv_taller (bodega, unidad_id, modelo_id, aditamentos, nota, creado_por)
    values (b, new.id, new.modelo_id, adit, nullif(btrim(coalesce(new.nota, '')), ''), auth.uid()) returning id into t;
    insert into logistica.inv_taller_etapas (taller_id, etapa, accion) values (t, 'herreria', 'entro');
  end if;
  return new;
end $$;

-- Conjuntos para existencia: {bodega, aditamentos, nota, cantidad} (sin modelo)
create or replace function public.inv_taller_existencia(p jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare u logistica.usuarios := logistica.inv_yo(); b text := logistica.inv_bodega_escribe(u, p->>'bodega');
  adit bigint[]; n int := coalesce((p->>'cantidad')::int, 0); i int; t bigint;
begin
  select coalesce(array_agg(x::bigint), '{}') into adit from jsonb_array_elements_text(coalesce(p->'aditamentos', '[]')) x;
  if cardinality(adit) = 0 then raise exception 'Escoge la caja o el toldo'; end if;
  if exists (select 1 from unnest(adit) a where not exists (
      select 1 from logistica.inv_opciones o join logistica.inv_caracteristicas c on c.id = o.caracteristica_id
       where o.id = a and c.aditamento and o.activo and c.activo)) then
    raise exception 'Ese aditamento no existe';
  end if;
  if exists (select 1 from logistica.inv_opciones o1 join logistica.inv_opciones o2 on o1.caracteristica_id = o2.caracteristica_id and o1.id < o2.id
              where o1.id = any(adit) and o2.id = any(adit)) then
    raise exception 'Escoge solo una caja y un toldo';
  end if;
  if exists (select 1 from logistica.inv_incompatibles x where x.opcion_a = any(adit) and x.opcion_b = any(adit)) then
    raise exception 'Esos aditamentos no van juntos';
  end if;
  if n < 1 or n > 50 then raise exception 'Escribe cuántos (de 1 a 50)'; end if;
  for i in 1..n loop
    insert into logistica.inv_taller (bodega, modelo_id, aditamentos, nota, creado_por)
    values (b, null, logistica.inv_ordenar(adit), nullif(btrim(coalesce(p->>'nota', '')), ''), auth.uid()) returning id into t;
    insert into logistica.inv_taller_etapas (taller_id, etapa, accion) values (t, 'herreria', 'existencia');
  end loop;
  return jsonb_build_object('creados', n);
end $$;
