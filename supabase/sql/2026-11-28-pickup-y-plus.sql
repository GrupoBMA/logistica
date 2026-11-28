-- 28-nov-2026 (pedido del usuario):
-- 1) Todos los motocarros vienen de fábrica en pick up. "En chasis" solo se pide en la orden
--    (se le quitan las piezas del pick up en la bodega). En el contenedor ya no se pregunta.
-- 2) "Plus" es la cabina del MC 150: el 150 solo tiene Sin cabina o "Con cabina (plus)";
--    el MC 200 ya no tiene plus.

alter table logistica.inv_opciones add column if not exists solo_orden boolean not null default false;
update logistica.inv_opciones set solo_orden = true where id = 16;          -- En chasis
update logistica.inv_opciones set nombre = 'Con cabina (plus)' where id = 13; -- Plus

-- Lo de prueba que ya traía "Con cabina" en un 150 pasa a la del 150; un 200 con plus pasa a "Con cabina"
update logistica.inv_venta_unidades set opciones = array_replace(opciones, 12::bigint, 13::bigint) where modelo_id = 1 and 12 = any(opciones);
update logistica.inv_vehiculos      set opciones = array_replace(opciones, 12::bigint, 13::bigint) where modelo_id = 1 and 12 = any(opciones);
update logistica.inv_renglones      set opciones = array_replace(opciones, 12::bigint, 13::bigint) where modelo_id = 1 and 12 = any(opciones);
update logistica.inv_venta_unidades set opciones = array_replace(opciones, 13::bigint, 12::bigint) where modelo_id = 2 and 13 = any(opciones);
update logistica.inv_vehiculos      set opciones = array_replace(opciones, 13::bigint, 12::bigint) where modelo_id = 2 and 13 = any(opciones);
update logistica.inv_renglones      set opciones = array_replace(opciones, 13::bigint, 12::bigint) where modelo_id = 2 and 13 = any(opciones);
delete from logistica.inv_modelo_opciones where (modelo_id = 1 and opcion_id = 12) or (modelo_id = 2 and opcion_id = 13);

-- En el contenedor no se aceptan opciones que solo van en la orden (En chasis)
create or replace function logistica.inv_validar_vehiculo(p_modelo bigint, p_ops bigint[], p_adit bigint[], p_con_adit boolean)
 returns void language plpgsql stable set search_path to ''
as $function$
declare v_falta text; v_a text; v_b text; v_todas bigint[]; v_orden text;
begin
  p_ops := coalesce(p_ops, '{}'); p_adit := coalesce(p_adit, '{}'); v_todas := p_ops || p_adit;
  if not exists (select 1 from logistica.inv_modelos where id = p_modelo and activo) then raise exception 'Escoge el modelo'; end if;
  if not p_con_adit and cardinality(p_adit) > 0 then raise exception 'Los aditamentos se escogen en la orden, no en el contenedor'; end if;
  if not p_con_adit then
    select string_agg(op.nombre, ', ') into v_orden from logistica.inv_opciones op where op.id = any(p_ops) and op.solo_orden;
    if v_orden is not null then raise exception '% se escoge en la orden, no en el contenedor', v_orden; end if;
  end if;
  if exists (select 1 from unnest(p_ops) o where not exists (select 1 from logistica.inv_modelo_opciones mo
               join logistica.inv_opciones op on op.id = mo.opcion_id join logistica.inv_caracteristicas c on c.id = op.caracteristica_id
               where mo.modelo_id = p_modelo and mo.opcion_id = o and not c.aditamento and op.activo))
     or exists (select 1 from unnest(p_adit) o where not exists (select 1 from logistica.inv_modelo_opciones mo
               join logistica.inv_opciones op on op.id = mo.opcion_id join logistica.inv_caracteristicas c on c.id = op.caracteristica_id
               where mo.modelo_id = p_modelo and mo.opcion_id = o and c.aditamento and op.activo)) then
    raise exception 'Esa combinación no existe para este modelo';
  end if;
  if cardinality(v_todas) <> (select count(distinct op.caracteristica_id) from logistica.inv_opciones op where op.id = any(v_todas)) then
    raise exception 'Escoge solo una opción en cada renglón';
  end if;
  select string_agg(c.nombre, ', ' order by c.orden) into v_falta from logistica.inv_caracteristicas c
  where not c.aditamento and c.activo
    and exists (select 1 from logistica.inv_opciones op join logistica.inv_modelo_opciones mo on mo.opcion_id = op.id
                where op.caracteristica_id = c.id and mo.modelo_id = p_modelo and op.activo)
    and not exists (select 1 from logistica.inv_opciones op where op.caracteristica_id = c.id and op.id = any(p_ops));
  if v_falta is not null then raise exception 'Falta escoger: %', v_falta; end if;
  select case when a.nombre = 'Sí' then ca.nombre when a.nombre = 'No' then 'Sin ' || lower(ca.nombre) else a.nombre end,
         case when b.nombre = 'Sí' then cb.nombre when b.nombre = 'No' then 'Sin ' || lower(cb.nombre) else b.nombre end
    into v_a, v_b from logistica.inv_incompatibles i
    join logistica.inv_opciones a on a.id = i.opcion_a join logistica.inv_opciones b on b.id = i.opcion_b
    join logistica.inv_caracteristicas ca on ca.id = a.caracteristica_id join logistica.inv_caracteristicas cb on cb.id = b.caracteristica_id
    where i.opcion_a = any(v_todas) and i.opcion_b = any(v_todas) limit 1;
  if v_a is not null then raise exception '% y % no van juntos', v_a, v_b; end if;
end $function$;

-- Al importar el Drive: en el 150 cualquier cabina es la plus; en el 200 "PLUS" es "Con cabina"
do $$
declare f text := pg_get_functiondef('logistica.inv_leer_vehiculo(text)'::regprocedure);
begin
  f := replace(f, $a$elsif t ~ '\mPLUS\M' and mo in ('MC 150','MC 200') then cab := 'Plus';$a$,
                  $a$elsif t ~ '\mPLUS\M' then cab := case when mo = 'MC 150' then 'Con cabina (plus)' else 'Con cabina' end;$a$);
  f := replace(f, $a$C/CAB' then cab := 'Con cabina';$a$,
                  $a$C/CAB' then cab := case when mo = 'MC 150' then 'Con cabina (plus)' else 'Con cabina' end;$a$);
  f := replace(f, $a$cab in ('Con cabina', 'Plus', 'Cabina cerrada')$a$, $a$cab in ('Con cabina', 'Con cabina (plus)', 'Cabina cerrada')$a$);
  if f !~ 'Con cabina \(plus\)' then raise exception 'No se pudo cambiar inv_leer_vehiculo'; end if;
  execute f;
end $$;
