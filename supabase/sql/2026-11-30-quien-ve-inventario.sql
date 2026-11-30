-- 30-nov-2026: por ahora solo la cuenta admin ve la pestaña Inventario (pedido del usuario).
-- grupobma y carlos dejan de verla; grupobma ahora ve Showrooms. Las bodegas siguen entrando a su inventario (rol bodega).
alter table logistica.usuarios add column if not exists ve_inventario boolean not null default false;
update logistica.usuarios set ve_inventario = true where user_id = (select id from auth.users where email = 'admin@logistica.bma');
update logistica.usuarios set ve_showrooms = true where user_id = (select id from auth.users where email = 'grupobma@logistica.bma');

create or replace function public.inv_sesion()
 returns jsonb
 language plpgsql
 stable security definer
 set search_path to ''
as $function$
declare u logistica.usuarios := logistica.inv_yo();
begin
  return jsonb_build_object('rol', u.rol, 'bodega', u.bodega,
    've_showrooms', u.rol = 'admin' and u.ve_showrooms,
    've_inventario', u.rol = 'bodega' or u.ve_inventario);
end $function$;
