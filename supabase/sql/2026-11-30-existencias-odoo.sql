-- 30-nov-2026: pestaña "Existencias" en Logística (pedido del usuario): la misma sección de Existencias del
-- inventario de Odoo de Administración, para la cuenta grupobma (y admin). Solo lee: no actualiza la copia de Odoo,
-- ni ve Movimientos ni Por revisar.

alter table logistica.usuarios add column if not exists ve_existencias boolean not null default false;
update logistica.usuarios set ve_existencias = true
 where user_id in (select id from auth.users where email in ('admin@logistica.bma', 'grupobma@logistica.bma'));

-- Quién puede leer las existencias de Odoo: el admin de Administración (como siempre) o una cuenta de Logística
-- con ve_existencias. Cualquier otra, fuera.
create or replace function bma.exigir_lectura_odoo()
 returns void
 language plpgsql
 stable security definer
 set search_path to ''
as $function$
begin
  if exists (select 1 from logistica.usuarios u where u.user_id = (select auth.uid()) and u.ve_existencias) then
    return;
  end if;
  perform bma.exigir_admin();
end $function$;
revoke all on function bma.exigir_lectura_odoo() from public, anon;

-- Las tres funciones de lectura que usa Existencias (resumen de sucursales, existencias de una sucursal y buscar
-- serie) cambian su candado. Se hace sobre la definición viva para no copiar las funciones de Administración:
-- si allá se vuelven a crear, hay que volver a correr este bloque.
do $$
declare f text; d text;
begin
  foreach f in array array['public.bma_odoo_resumen(date)', 'public.bma_odoo_existencias(text, date)', 'public.bma_odoo_serie(text)'] loop
    d := pg_get_functiondef(f::regprocedure);
    if position('perform bma.exigir_admin();' in d) > 0 then
      execute replace(d, 'perform bma.exigir_admin();', 'perform bma.exigir_lectura_odoo();');
    end if;
  end loop;
end $$;

-- La app pregunta al entrar qué pestañas ve la cuenta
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
    've_inventario', u.rol = 'bodega' or u.ve_inventario,
    've_existencias', u.ve_existencias);
end $function$;

-- "Ver como": también dice si la cuenta ve Existencias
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
      've_inventario', u.rol = 'bodega' or u.ve_inventario,
      've_existencias', u.ve_existencias
    ) order by a.email)
    from logistica.usuarios u join auth.users a on a.id = u.user_id
    where a.email <> 'admin@logistica.bma'
  ), '[]'::jsonb);
end $function$;
