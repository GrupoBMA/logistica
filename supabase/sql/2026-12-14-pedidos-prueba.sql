-- Pedidos de la página de pruebas de Operaciones (operaciones/pruebas, 14-dic-2026).
-- Aparte de las tablas de bodegas: nada de aquí toca la app de siempre. Se pueden borrar cuando se quiera:
--   delete from logistica.prueba_pedidos;
create table if not exists logistica.prueba_pedidos (
  id bigserial primary key,
  creado timestamptz not null default now(),
  usuario uuid default auth.uid(),
  datos jsonb not null
);
alter table logistica.prueba_pedidos enable row level security;

create or replace function public.prueba_pedidos()
returns jsonb language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from logistica.usuarios where user_id = auth.uid()) then
    raise exception 'Esta cuenta no tiene acceso';
  end if;
  return coalesce((select jsonb_agg(p.datos || jsonb_build_object('id', p.id, 'creado', p.creado) order by p.id)
                   from logistica.prueba_pedidos p), '[]'::jsonb);
end $$;

create or replace function public.prueba_pedido_guardar(p_datos jsonb)
returns bigint language plpgsql security definer set search_path = '' as $$
declare v_id bigint;
begin
  if not exists (select 1 from logistica.usuarios where user_id = auth.uid()) then
    raise exception 'Esta cuenta no tiene acceso';
  end if;
  if jsonb_typeof(p_datos) <> 'object' then raise exception 'Datos no válidos'; end if;
  -- Las acciones (pasar a armado, terminar, Herrería…) también van aquí, con tipo 'accion' (14-dic-2026)
  if p_datos->>'tipo' = 'accion' then
    if coalesce(p_datos->>'accion', '') = '' then raise exception 'Falta la acción'; end if;
  elsif jsonb_array_length(coalesce(p_datos->'lineas', '[]'::jsonb)) = 0 then
    raise exception 'El pedido no trae vehículos ni aditamentos';
  end if;
  insert into logistica.prueba_pedidos(datos) values (p_datos - 'id' - 'creado') returning id into v_id;
  return v_id;
end $$;

create or replace function public.prueba_pedido_borrar(p_id bigint)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from logistica.usuarios where user_id = auth.uid()) then
    raise exception 'Esta cuenta no tiene acceso';
  end if;
  delete from logistica.prueba_pedidos where id = p_id;
end $$;

revoke all on function public.prueba_pedidos(), public.prueba_pedido_guardar(jsonb), public.prueba_pedido_borrar(bigint) from public, anon;
grant execute on function public.prueba_pedidos(), public.prueba_pedido_guardar(jsonb), public.prueba_pedido_borrar(bigint) to authenticated;
