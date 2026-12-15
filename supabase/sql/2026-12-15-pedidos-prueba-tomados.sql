-- Página de pruebas (15-dic-2026): un pedido de venta puede traer solo vehículos tomados del Plan de armado (campo "tomados"),
-- sin renglones nuevos. Lo demás sigue igual que en 2026-12-15-pedidos-prueba-fotos.sql.
create or replace function public.prueba_pedido_guardar(p_datos jsonb)
 returns bigint
 language plpgsql
 security definer
 set search_path to ''
as $function$
declare v_id bigint;
begin
  if not exists (select 1 from logistica.usuarios where user_id = auth.uid()) then
    raise exception 'Esta cuenta no tiene acceso';
  end if;
  if jsonb_typeof(p_datos) <> 'object' then raise exception 'Datos no válidos'; end if;
  if p_datos->>'tipo' = 'accion' then
    if coalesce(p_datos->>'accion', '') = '' then raise exception 'Falta la acción'; end if;
  elsif p_datos->>'tipo' = 'foto' then
    if coalesce(p_datos->>'veh', '') = '' or coalesce(p_datos->>'ruta', '') = '' then raise exception 'A la foto le falta el vehículo'; end if;
  elsif jsonb_array_length(coalesce(p_datos->'lineas', '[]'::jsonb)) = 0
    and jsonb_array_length(coalesce(p_datos->'tomados', '[]'::jsonb)) = 0 then
    raise exception 'El pedido no trae vehículos ni aditamentos';
  end if;
  insert into logistica.prueba_pedidos(datos) values (p_datos - 'id' - 'creado') returning id into v_id;
  return v_id;
end $function$;
