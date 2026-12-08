-- 8-dic-2026: pasar el Drive a la app de bodegas, con una copia para volver a ella después de cada prueba.
-- Decisiones del usuario:
--  * La orden ya no pide sucursal. Una remisión no se repite con el mismo vendedor (cada vendedor lleva su talonario).
--  * "MC 200 PLUS" = MC 200 con cabina (ya lo hacía inv_leer_vehiculo). El MC 350 "quemado" no entra (no dice color).
--  * Piezas vendidas solas ("1 CABINA A BLANCO" = cabina tipo A de MC 200; "1 TOLDO CON CACHUCHA MC 150") van a Herrería:
--    un conjunto del taller con la orden (inv_taller.venta_id) y sin vehículo.
--  * Solo la hoja Ventas (lo que ya salió vive en Logística).
--  * Copia fija: logistica.drive_copia (la hoja Ventas del 8-dic-2026) y, después de importar, una foto de las tablas de
--    bodegas en el esquema logistica_copia. Volver a ella: select logistica.inv_volver_a_copia();  (se corre a mano)

-- ---------------------------------------------------------------- Sin sucursal
drop index if exists logistica.inv_ventas_remision;
create unique index inv_ventas_remision on logistica.inv_ventas (upper(btrim(coalesce(vendedor, ''))), upper(btrim(remision))) where estado <> 'anulada';

create or replace function public.inv_venta_guardar(p jsonb, p_motivo text default null::text) returns jsonb
 language plpgsql security definer set search_path to ''
as $function$
declare u logistica.usuarios := logistica.inv_yo(); v_id bigint := (p->>'id')::bigint; b text; antes jsonb; x jsonb; i int; n int := 0;
  v_rem text := btrim(coalesce(p->>'remision','')); v_ops bigint[]; v_adit bigint[]; v_nota text; v_que text; v_bod text; v_tipo text;
  v_cp text := nullif(regexp_replace(coalesce(p->>'cp',''), '\s', '', 'g'), ''); v_suc text;
begin
  b := logistica.inv_bodega_escribe(u, p->>'bodega');
  if v_id is not null then select tipo, remision, sucursal into v_tipo, v_rem, v_suc from logistica.inv_ventas where id = v_id and estado = 'activa'
    ; if v_tipo = 'cliente' then v_rem := btrim(coalesce(p->>'remision','')); end if;
  else v_tipo := coalesce(nullif(p->>'tipo',''), 'cliente'); end if;
  if v_tipo is null or v_tipo not in ('cliente','showroom','existencia') then raise exception 'Escoge para quién es la orden'; end if;
  if (p->>'fecha') is null then raise exception 'Escribe la fecha'; end if;
  if v_tipo = 'cliente' then
    if v_rem = '' then raise exception 'Escribe la remisión'; end if;
    if nullif(btrim(coalesce(p->>'vendedor','')), '') is null then raise exception 'Escribe el vendedor'; end if;
    if nullif(btrim(coalesce(p->>'destino','')), '') is null then raise exception 'Escribe el destino'; end if;
    if v_cp is not null and v_cp !~ '^[0-9]{5}$' then raise exception 'El código postal lleva 5 números'; end if;
    if exists (select 1 from logistica.inv_ventas where upper(btrim(remision)) = upper(v_rem)
               and upper(btrim(coalesce(vendedor, ''))) = upper(btrim(p->>'vendedor'))
               and estado <> 'anulada' and id is distinct from v_id) then
      raise exception 'Esa remisión ya está registrada con ese vendedor';
    end if;
  else v_suc := null;
  end if;
  if v_id is null and jsonb_array_length(coalesce(p->'vehiculos','[]')) = 0 then raise exception 'Agrega al menos un vehículo'; end if;
  for x in select * from jsonb_array_elements(coalesce(p->'vehiculos','[]')) loop
    if not exists (select 1 from logistica.inv_colores where id = (x->>'color_id')::bigint) then raise exception 'Escoge el color'; end if;
    if coalesce((x->>'cantidad')::int, 0) < 1 then raise exception 'La cantidad debe ser 1 o más'; end if;
    perform logistica.inv_validar_vehiculo((x->>'modelo_id')::bigint,
      array(select e::bigint from jsonb_array_elements_text(coalesce(x->'opciones','[]')) e),
      array(select e::bigint from jsonb_array_elements_text(coalesce(x->'aditamentos','[]')) e), true);
    n := n + (x->>'cantidad')::int;
  end loop;
  if n > 60 then raise exception 'Son demasiados vehículos para una orden'; end if;

  if v_id is null then
    if v_tipo in ('showroom','existencia') then v_rem := case when v_tipo = 'existencia' then 'EX-' else 'SR-' end || nextval('logistica.inv_showroom_folio'); end if;
    insert into logistica.inv_ventas (bodega, remision, fecha, vendedor, destino, tipo_destino, cp, tipo)
    values (b, v_rem, (p->>'fecha')::date,
      case when v_tipo = 'cliente' then btrim(p->>'vendedor') end, case when v_tipo = 'cliente' then btrim(p->>'destino') end,
      case when v_tipo = 'cliente' then nullif(p->>'tipo_destino','') end, case when v_tipo = 'cliente' then v_cp end, v_tipo)
    returning id into v_id;
  else
    select v.bodega, to_jsonb(v) || jsonb_build_object('vehiculos', (select jsonb_agg(to_jsonb(un) order by un.parte) from logistica.inv_venta_unidades un where un.venta_id = v.id))
      into v_bod, antes from logistica.inv_ventas v where v.id = v_id and v.estado = 'activa';
    if antes is null or (u.rol = 'bodega' and v_bod <> u.bodega) then raise exception 'Esa orden no existe'; end if;
    if nullif(btrim(p_motivo), '') is null then raise exception 'Escribe el motivo del cambio'; end if;
    update logistica.inv_ventas set remision = v_rem, fecha = (p->>'fecha')::date, sucursal = v_suc,
      vendedor = case when v_tipo = 'cliente' then btrim(p->>'vendedor') end, destino = case when v_tipo = 'cliente' then btrim(p->>'destino') end,
      tipo_destino = case when v_tipo = 'cliente' then nullif(p->>'tipo_destino','') end, cp = case when v_tipo = 'cliente' then v_cp end
    where id = v_id;
  end if;

  if p ? 'vehiculos' and jsonb_array_length(p->'vehiculos') > 0 then
    if exists (select 1 from logistica.inv_vehiculos where venta_id = v_id) then
      raise exception 'Ya hay vehículos de esta orden en producción: solo se pueden corregir los datos de la orden';
    end if;
    delete from logistica.inv_venta_unidades where venta_id = v_id;
    n := 0;
    for x in select * from jsonb_array_elements(p->'vehiculos') loop
      select logistica.inv_ordenar(array_agg(y::bigint)) into v_ops from jsonb_array_elements_text(coalesce(x->'opciones','[]')) y;
      v_ops := coalesce(v_ops, '{}');
      select coalesce(array_agg(y::bigint order by y::bigint), '{}') into v_adit from jsonb_array_elements_text(coalesce(x->'aditamentos','[]')) y;
      v_nota := nullif(btrim(coalesce(x->>'nota','')), '');
      select nullif(concat_ws(' · ', string_agg(o.nombre, ' · ' order by c.orden), v_nota), '') into v_que
        from logistica.inv_opciones o join logistica.inv_caracteristicas c on c.id = o.caracteristica_id where o.id = any(v_adit);
      for i in 1 .. (x->>'cantidad')::int loop
        n := n + 1;
        insert into logistica.inv_venta_unidades (venta_id, parte, modelo_id, opciones, color_id, especial, especial_que, aditamentos, nota, esperando)
        values (v_id, n, (x->>'modelo_id')::bigint, v_ops, (x->>'color_id')::bigint, cardinality(v_adit) > 0 or coalesce((x->>'especial')::boolean, false), v_que, v_adit, v_nota,
          coalesce((x->>'esperando')::boolean, false));
      end loop;
    end loop;
  end if;

  perform logistica.inv_anotar(case when antes is null then 'alta' else 'edicion' end, 'ventas', v_id, coalesce(v_bod, b), antes,
    (select to_jsonb(v) || jsonb_build_object('vehiculos', (select jsonb_agg(to_jsonb(un) order by un.parte) from logistica.inv_venta_unidades un where un.venta_id = v.id))
     from logistica.inv_ventas v where v.id = v_id), p_motivo);
  return jsonb_build_object('id', v_id, 'remision', v_rem);
end $function$;

-- ---------------------------------------------------------------- Piezas vendidas solas: conjunto del taller con su orden
alter table logistica.inv_taller add column if not exists venta_id bigint references logistica.inv_ventas(id) on delete cascade;

create or replace function logistica.inv_taller_al_vender() returns trigger
 language plpgsql security definer set search_path to ''
as $function$
declare b text; t bigint; adit bigint[] := logistica.inv_ordenar(coalesce(new.aditamentos, '{}'));
begin
  if not coalesce(new.especial, false) then return new; end if;
  select bodega into b from logistica.inv_ventas where id = new.venta_id;
  select id into t from logistica.inv_taller
   where unidad_id is null and venta_id is null and bodega = b and (modelo_id is null or modelo_id = new.modelo_id)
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
end $function$;

create or replace function public.inv_taller(p_bodega text default null::text) returns jsonb
 language plpgsql stable security definer set search_path to ''
as $function$
declare u logistica.usuarios := logistica.inv_yo(); b text := logistica.inv_bodega_lee(u, p_bodega);
begin
  return coalesce((select jsonb_agg(to_jsonb(t) || jsonb_build_object(
      'sola', t.unidad_id is null and t.venta_id is not null,
      'venta', case when v.id is null then null else jsonb_build_object('id', v.id, 'remision', v.remision, 'tipo', v.tipo, 'sucursal', v.sucursal,
        'parte', un.parte, 'partes', (select count(*) from logistica.inv_venta_unidades z where z.venta_id = v.id),
        'fecha', v.fecha, 'color_id', un.color_id, 'opciones', un.opciones) end,
      'vehiculo', (select jsonb_build_object('id', h.id, 'etapa', h.etapa, 'serie', h.serie) from logistica.inv_vehiculos h where h.unidad_id = t.unidad_id))
      order by t.etapa_desde)
    from logistica.inv_taller t
    left join logistica.inv_venta_unidades un on un.id = t.unidad_id
    left join logistica.inv_ventas v on v.id = coalesce(un.venta_id, t.venta_id)
    where t.etapa <> 'montado' and (b is null or t.bodega = b)), '[]');
end $function$;

create or replace function public.inv_taller_regresar(p_id bigint) returns jsonb
 language plpgsql security definer set search_path to ''
as $function$
declare u logistica.usuarios := logistica.inv_yo(); t logistica.inv_taller; a text;
begin
  perform logistica.inv_bodega_escribe(u, 'bodega1');
  t := logistica.inv_taller_de(u, p_id);
  if t.etapa = 'montado' then raise exception 'Ya se montó: regresa el vehículo a Montaje'; end if;
  a := logistica.inv_taller_anterior(t.etapa);
  if a is null then
    if t.unidad_id is not null or t.venta_id is not null then raise exception 'Es de una orden: ya está en el primer paso'; end if;
    perform logistica.inv_anotar('edicion', 'taller', p_id, t.bodega, to_jsonb(t), null, 'Se quitó del taller');
    delete from logistica.inv_taller where id = p_id;
    return jsonb_build_object('id', p_id, 'borrado', true);
  end if;
  update logistica.inv_taller set etapa = a, etapa_desde = now() where id = p_id;
  insert into logistica.inv_taller_etapas (taller_id, etapa, accion) values (p_id, a, 'regreso');
  return jsonb_build_object('id', p_id, 'etapa', a);
end $function$;

-- ---------------------------------------------------------------- Copia fija de la hoja Ventas del Drive
create table if not exists logistica.drive_copia as select e.*, now() as copiado from logistica.entregas e where false;
alter table logistica.drive_copia enable row level security;
-- La copia se llenó una sola vez (8-dic-2026, 132 renglones):
--   insert into logistica.drive_copia select e.*, now() from logistica.entregas e where e.hoja = 'ventas';

-- ---------------------------------------------------------------- Importar (lee la copia, no el Drive vivo)
-- Pasos del Excel (AR, H, F, P, R; OK = hecho, X = está en ese paso) al vehículo:
--   R OK = Listo; R X o P OK = Revisión final; P X, F o H con algo = Detallado y pintura; AR OK = Revisión; AR X = Armado; sin pasos = sin vehículo.
-- Especiales (con caja o toldo): su conjunto del taller
--   ya pasó de pintura = montado; F OK = listo para montar; H X = Herrería y H OK o F X = Forrado (en esos dos el vehículo espera en Montaje).
create or replace function logistica.inv_importar_drive(p_guardar boolean default false) returns jsonb
 language plpgsql set search_path to ''
as $function$
declare g record; r record; v_id bigint; v_un bigint; v_n int; v_rep jsonb; v_err text; v_et bigint; v_esp boolean; v_que text; v_ta bigint;
  v_dudas jsonb := '[]'; v_salta jsonb := '[]'; v_ordenes int := 0; v_veh int := 0; v_solas int := 0;
begin
  drop table if exists pg_temp.imp;
  create temp table imp on commit drop as
  select e.id, btrim(coalesce(e.vendedor, '')) as vendedor, btrim(coalesce(e.remision, '')) as remision,
    btrim(split_part(btrim(coalesce(e.remision, '')), '/', 1)) as base,
    coalesce(nullif(regexp_replace(split_part(btrim(coalesce(e.remision, '')), '/', 2), '\D', '', 'g'), '')::int, 1) as parte_drive,
    e.fecha, e.destino, e.tipo_destino, e.activacion, e.costo_envio, e.color_costo, e.fletero, e.eta, e.faltante, e.vehiculo,
    lower(btrim(coalesce(e.armado, ''))) ar, lower(btrim(coalesce(e.herreria, ''))) he, lower(btrim(coalesce(e.forrado, ''))) fo,
    lower(btrim(coalesce(e.pintura, ''))) pi, lower(btrim(coalesce(e.revision, ''))) re,
    (e.color_vehiculo is not null and e.color_vehiculo <> '' and e.color_vehiculo <> 'theme0') as esperando,
    logistica.inv_leer_vehiculo(e.vehiculo) as v,
    -- Pieza vendida sola: el texto empieza con la pieza, no con el vehículo
    (upper(e.vehiculo) ~ '^\s*\d*\s*(CABINA|TOLDO|CACHUCHA)') as sola,
    case when e.activacion ilike '%2%' then 'bodega2' else 'bodega1' end as bodega,
    null::text as etapa, null::text as taller, null::text as nota_sola, '{}'::text[] as problemas
  from logistica.drive_copia e
  where e.hoja = 'ventas' and coalesce(btrim(e.vehiculo), '') <> '';

  -- Piezas solas: cabina tipo A/B (de MC 200 si no dice modelo) o toldo
  update imp set
    nota_sola = concat_ws(' · ',
      case when upper(vehiculo) ~ 'CABINA' then 'Cabina' || coalesce(' tipo ' || substring(upper(vehiculo) from 'CABINA\s+([AB])\M'), '')
           else 'Toldo' || case when upper(vehiculo) ~ 'CACHUCHA' then ' con cachucha' else '' end end,
      v->>'color'),
    v = v || jsonb_build_object('modelo_id', coalesce((v->>'modelo_id')::bigint, (select id from logistica.inv_modelos where nombre = 'MC 200')),
                                'modelo', coalesce(v->>'modelo', 'MC 200')),
    taller = case when re <> '' or pi = 'ok' then 'listo' when fo = 'ok' then 'pintura' when he = 'ok' or fo = 'x' then 'forrado' else 'herreria' end
  where sola;

  update imp set etapa = case
    when re = 'ok' then 'listo' when re = 'x' or pi = 'ok' then 'revision_final'
    when pi = 'x' or fo <> '' or he <> '' then 'detallado'
    when ar = 'ok' then 'revision' when ar = 'x' then 'armado' end
  where not sola;

  -- Especiales: en qué va su conjunto del taller; si sigue en herrería o forrado, el vehículo espera en Montaje
  update imp set taller = case
      when etapa in ('listo', 'revision_final') then 'montado'
      when fo = 'ok' then 'listo'
      when he = 'x' then 'herreria'
      when he = 'ok' or fo = 'x' then 'forrado'
      else 'herreria' end
  where not sola and jsonb_array_length(v->'aditamentos') > 0;
  update imp set etapa = 'montaje' where not sola and taller in ('herreria', 'forrado') and etapa = 'detallado';

  -- Lo que no se puede importar tal cual
  for r in select * from imp loop
    v_err := null;
    if r.sola then null;
    elsif r.v->>'modelo_id' is null then v_err := 'No se reconoce el modelo';
    elsif r.v->>'color_id' is null then v_err := 'No dice el color';
    else
      begin
        perform logistica.inv_validar_vehiculo((r.v->>'modelo_id')::bigint,
          array(select e::bigint from jsonb_array_elements_text(r.v->'opciones') e),
          array(select e::bigint from jsonb_array_elements_text(r.v->'aditamentos') e), true);
      exception when others then v_err := sqlerrm; end;
    end if;
    if r.fecha is null then update imp set problemas = problemas || 'Sin fecha: se puso la de hoy'::text where id = r.id; end if;
    if v_err is not null then
      v_salta := v_salta || jsonb_build_object('remision', r.remision, 'vendedor', r.vendedor, 'texto', r.vehiculo, 'por_que', v_err);
      delete from imp where id = r.id;
    elsif (not r.sola and jsonb_array_length(r.v->'dudas') > 0) or r.fecha is null then
      v_dudas := v_dudas || jsonb_build_object('remision', r.remision, 'vendedor', r.vendedor, 'texto', r.vehiculo,
        'dudas', (case when r.sola then '[]' else r.v->'dudas' end) || to_jsonb(array(select unnest(p) from (select problemas p from imp where id = r.id) z)));
    end if;
  end loop;

  v_rep := jsonb_build_object(
    'renglones_drive', (select count(*) from logistica.drive_copia where hoja = 'ventas' and coalesce(btrim(vehiculo), '') <> ''),
    'se_importan', (select count(*) from imp),
    'ordenes', (select count(distinct (upper(base), upper(vendedor))) from imp),
    'por_armar', (select count(*) from imp where not sola and etapa is null and not esperando),
    'esperando_piezas', (select count(*) from imp where not sola and etapa is null and esperando),
    'en_produccion', (select coalesce(jsonb_object_agg(etapa, n), '{}') from (select etapa, count(*) n from imp where etapa is not null group by 1) z),
    'taller', (select coalesce(jsonb_object_agg(taller, n), '{}') from (select taller, count(*) n from imp where taller is not null group by 1) z),
    'piezas_solas', (select coalesce(jsonb_agg(jsonb_build_object('remision', remision, 'pieza', nota_sola, 'taller', taller)), '[]') from imp where sola),
    'pendiente_mecanica', (select count(*) from imp where etapa is not null and etapa not in ('armado', 'revision')),
    'especiales', (select count(*) from imp where not sola and jsonb_array_length(v->'aditamentos') > 0),
    'con_faltante', (select count(*) from imp where coalesce(btrim(faltante), '') <> ''),
    'por_bodega', (select jsonb_object_agg(bodega, n) from (select bodega, count(*) n from imp group by 1) z),
    'no_se_importan', v_salta, 'dudas', v_dudas);
  v_rep := v_rep || jsonb_build_object('por_modelo', (select jsonb_object_agg(m, n) from (select v->>'modelo' m, count(*) n from imp where not sola group by 1) z));

  if not p_guardar then return v_rep; end if;

  for g in select upper(base) b, upper(vendedor) vend, min(base) base, min(vendedor) vendedor, min(bodega) bodega,
             coalesce(min(fecha), current_date) fecha, min(destino) destino, min(tipo_destino) tipo_destino, sum(costo_envio) costo,
             min(color_costo) color_costo, min(fletero) fletero, min(eta) eta
           from imp group by 1, 2 loop
    insert into logistica.inv_ventas (bodega, remision, fecha, vendedor, destino, tipo_destino, tipo, costo_envio, pago, fletero, eta)
    values (g.bodega, g.base, g.fecha, g.vendedor, coalesce(nullif(btrim(g.destino), ''), '?'),
      case when g.tipo_destino ilike 'for%' then 'Foráneo' when g.tipo_destino ilike 'semi%' then 'Semi Local' when g.tipo_destino ilike 'local%' then 'Local'
           when g.tipo_destino ilike 'sucursal%' then 'Sucursal' end,
      'cliente', g.costo,
      case when upper(g.color_costo) like '%00FF00%' then 'liquidado' when upper(g.color_costo) like '%FF0000%' then 'anticipo' end,
      nullif(btrim(g.fletero), ''), nullif(btrim(g.eta), ''))
    returning id into v_id;
    v_ordenes := v_ordenes + 1; v_n := 0;
    for r in select * from imp where upper(base) = g.b and upper(vendedor) = g.vend order by parte_drive, id loop
      if r.sola then
        insert into logistica.inv_taller (bodega, venta_id, modelo_id, aditamentos, nota, etapa)
        values (r.bodega, v_id, (r.v->>'modelo_id')::bigint, '{}', r.nota_sola, r.taller) returning id into v_ta;
        insert into logistica.inv_taller_etapas (taller_id, etapa, accion) values (v_ta, r.taller, 'importado');
        v_solas := v_solas + 1;
        continue;
      end if;
      v_n := v_n + 1;
      v_esp := jsonb_array_length(r.v->'aditamentos') > 0;
      select nullif(string_agg(o.nombre, ' · ' order by c.orden), '') into v_que from logistica.inv_opciones o
        join logistica.inv_caracteristicas c on c.id = o.caracteristica_id
        where o.id in (select e::bigint from jsonb_array_elements_text(r.v->'aditamentos') e);
      insert into logistica.inv_venta_unidades (venta_id, parte, modelo_id, opciones, color_id, especial, especial_que, aditamentos, esperando, faltante, origen)
      values (v_id, v_n, (r.v->>'modelo_id')::bigint, array(select e::bigint from jsonb_array_elements_text(r.v->'opciones') e), (r.v->>'color_id')::bigint,
        v_esp, v_que, array(select e::bigint from jsonb_array_elements_text(r.v->'aditamentos') e),
        r.etapa is null and r.esperando, nullif(btrim(coalesce(r.faltante, '')), ''), r.vehiculo)
      returning id into v_un;
      -- El disparador ya creó su conjunto en Herrería; se pone en el paso que dice el Excel
      if v_esp and r.taller is not null and r.taller <> 'herreria' then
        update logistica.inv_taller set etapa = r.taller where unidad_id = v_un returning id into v_ta;
        insert into logistica.inv_taller_etapas (taller_id, etapa, accion) values (v_ta, r.taller, 'importado');
      end if;
      if r.etapa is not null then
        insert into logistica.inv_vehiculos (bodega, serie, modelo_id, opciones, color_id, para, venta_id, unidad_id, especial, etapa,
          mecanica_pendiente, importado)
        values (r.bodega, null, (r.v->>'modelo_id')::bigint, array(select e::bigint from jsonb_array_elements_text(r.v->'opciones') e),
          (r.v->>'color_id')::bigint, 'venta', v_id, v_un, v_esp, r.etapa, r.etapa not in ('armado', 'revision'), true)
        returning id into v_et;
        insert into logistica.inv_vehiculo_etapas (vehiculo_id, etapa, accion, nota) values (v_et, r.etapa, 'importado', 'Importado del Drive');
        v_veh := v_veh + 1;
      end if;
    end loop;
  end loop;
  return v_rep || jsonb_build_object('guardado', true, 'ordenes_guardadas', v_ordenes, 'vehiculos_en_linea', v_veh, 'piezas_solas_guardadas', v_solas);
end $function$;
revoke all on function logistica.inv_importar_drive(boolean) from public, anon, authenticated;

-- ---------------------------------------------------------------- Foto de las tablas de bodegas y volver a ella
create schema if not exists logistica_copia;
revoke all on schema logistica_copia from public, anon, authenticated;

create or replace function logistica.inv_tablas_prueba() returns text[] language sql immutable as $$
  select array['inv_contenedores','inv_renglones','inv_renglon_colores','inv_revision_piezas','inv_revision_defectos','inv_anulaciones',
               'inv_ventas','inv_venta_unidades','inv_vehiculos','inv_vehiculo_etapas','inv_vehiculo_defectos','inv_consumos',
               'inv_plan','inv_taller','inv_taller_etapas','inv_bitacora']
$$;

-- Toma la foto (se corre una vez, después de importar)
create or replace function logistica.inv_copia_guardar() returns jsonb
 language plpgsql set search_path to ''
as $function$
declare t text; r jsonb := '{}'; n bigint;
begin
  foreach t in array logistica.inv_tablas_prueba() loop
    execute format('drop table if exists logistica_copia.%I', t);
    execute format('create table logistica_copia.%I as select * from logistica.%I', t, t);
    execute format('select count(*) from logistica_copia.%I', t) into n;
    r := r || jsonb_build_object(t, n);
  end loop;
  return r;
end $function$;

-- Borra lo de las pruebas y deja las tablas de bodegas como en la foto (los catálogos no se tocan)
create or replace function logistica.inv_volver_a_copia() returns jsonb
 language plpgsql set search_path to ''
as $function$
declare t text; cols text; s text; r jsonb := '{}'; n bigint;
begin
  execute 'truncate ' || (select string_agg(format('logistica.%I', x), ', ') from unnest(logistica.inv_tablas_prueba()) x);
  alter table logistica.inv_venta_unidades disable trigger inv_taller_al_vender;
  foreach t in array logistica.inv_tablas_prueba() loop
    select string_agg(format('%I', c.column_name), ', ' order by c.ordinal_position) into cols
      from information_schema.columns c where c.table_schema = 'logistica_copia' and c.table_name = t;
    execute format('insert into logistica.%I (%s) overriding system value select %s from logistica_copia.%I', t, cols, cols, t);
    s := null;
    if exists (select 1 from information_schema.columns c where c.table_schema = 'logistica' and c.table_name = t and c.column_name = 'id') then
      s := pg_get_serial_sequence(format('logistica.%I', t), 'id');
    end if;
    if s is not null then
      execute format('select setval(%L, coalesce((select max(id) from logistica.%I), 0) + 1, false)', s, t);
    end if;
    execute format('select count(*) from logistica.%I', t) into n;
    r := r || jsonb_build_object(t, n);
  end loop;
  alter table logistica.inv_venta_unidades enable trigger inv_taller_al_vender;
  return r;
end $function$;
revoke all on function logistica.inv_copia_guardar(), logistica.inv_volver_a_copia(), logistica.inv_tablas_prueba() from public, anon, authenticated;
