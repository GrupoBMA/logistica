-- 30-nov-2026: "Ver como" (pedido del usuario, como el "ver como" de Facebook). Solo la cuenta admin@logistica.bma
-- puede pedir los permisos de las demás cuentas para ver la app como la verían. Por ahora grupobma y carlos (sin bodegas).
-- Regresa el usuario (lo de antes de la @), su rol y qué pestañas ve; nada más.
create or replace function public.logistica_ver_como()
 returns jsonb
 language plpgsql
 stable security definer
 set search_path to ''
as $function$
begin
  if coalesce((select email from auth.users where id = (select auth.uid())), '') <> 'admin@logistica.bma' then
    raise exception 'Solo la cuenta admin puede ver como otra cuenta' using errcode = '42501';
  end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object(
      'usuario', split_part(a.email, '@', 1),
      'rol', u.rol,
      've_showrooms', u.rol = 'admin' and u.ve_showrooms,
      've_inventario', u.rol = 'bodega' or u.ve_inventario
    ) order by a.email)
    from logistica.usuarios u join auth.users a on a.id = u.user_id
    where u.rol <> 'bodega' and a.email <> 'admin@logistica.bma'
  ), '[]'::jsonb);
end $function$;
revoke all on function public.logistica_ver_como() from public, anon;
grant execute on function public.logistica_ver_como() to authenticated;

-- 30-nov-2026 (segunda vuelta): también las bodegas, con su bodega. La app abre su pantalla con un candado de solo
-- consultar (la sesión sigue siendo admin, así que cualquier guardado se bloquea en la app; ver index.html).
create or replace function public.logistica_ver_como()
 returns jsonb
 language plpgsql
 stable security definer
 set search_path to ''
as $function$
begin
  if coalesce((select email from auth.users where id = (select auth.uid())), '') <> 'admin@logistica.bma' then
    raise exception 'Solo la cuenta admin puede ver como otra cuenta' using errcode = '42501';
  end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object(
      'usuario', split_part(a.email, '@', 1),
      'rol', u.rol,
      'bodega', u.bodega,
      've_showrooms', u.rol = 'admin' and u.ve_showrooms,
      've_inventario', u.rol = 'bodega' or u.ve_inventario
    ) order by a.email)
    from logistica.usuarios u join auth.users a on a.id = u.user_id
    where a.email <> 'admin@logistica.bma'
  ), '[]'::jsonb);
end $function$;
