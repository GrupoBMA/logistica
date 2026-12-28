-- Operaciones en vivo (28-dic-2026): lo que capturan Bodega 1 y las tablets, aparte de las pruebas y de la app anterior (inv_*).
-- Todo queda como renglones en orden (pedidos, contenedores, acciones, fotos); la pantalla los vuelve a hacer al abrir.
create table if not exists logistica.ops_cuentas (
  user_id uuid primary key references auth.users(id) on delete cascade,
  rol text not null check (rol in ('admin', 'bodega', 'tablet')),
  bodega text check (bodega in ('bodega1', 'bodega2')));
create table if not exists logistica.ops_registros (
  id bigserial primary key, creado timestamptz not null default now(), usuario uuid default auth.uid(),
  uid text unique, datos jsonb not null);
create table if not exists logistica.ops_personas (id text primary key, nombre text not null, bodega text not null check (bodega in ('bodega1', 'bodega2')), pin text not null, activa boolean not null default true);
create table if not exists logistica.ops_vendedores (nombre text not null, sucursal text not null default 'IND', primary key (nombre, sucursal));
create table if not exists logistica.drive_crudo (id bigserial primary key, leido timestamptz not null default now(), datos jsonb not null);
alter table logistica.ops_cuentas enable row level security;
alter table logistica.ops_registros enable row level security;
alter table logistica.ops_personas enable row level security;
alter table logistica.ops_vendedores enable row level security;
alter table logistica.drive_crudo enable row level security;

create or replace function logistica.ops_yo() returns logistica.ops_cuentas
 language plpgsql stable security definer set search_path = '' as $$
declare c logistica.ops_cuentas;
begin
  select * into c from logistica.ops_cuentas where user_id = (select auth.uid());
  if not found then raise exception 'Esta cuenta no tiene acceso' using errcode = '42501'; end if;
  return c;
end $$;
create or replace function public.ops_acceso() returns boolean
 language sql stable security definer set search_path = '' as $$ select exists (select 1 from logistica.ops_cuentas where user_id = (select auth.uid())) $$;

-- El mismo catálogo de inv_catalogo, sin pedir una cuenta de la app anterior
do $do$ declare d text; begin
  d := pg_get_functiondef('public.inv_catalogo()'::regprocedure);
  d := replace(replace(d, 'public.inv_catalogo()', 'logistica.ops_catalogo()'), 'perform logistica.inv_yo();', '');
  execute d;
end $do$;

create or replace function public.ops_leer() returns jsonb
 language plpgsql stable security definer set search_path = '' as $$
declare c logistica.ops_cuentas := logistica.ops_yo();
begin
  return jsonb_build_object('rol', c.rol, 'bodega', c.bodega, 'catalogo', logistica.ops_catalogo(),
    'personas', coalesce((select jsonb_agg(jsonb_build_object('id', p.id, 'nombre', p.nombre, 'bodega', p.bodega, 'pin', p.pin) order by p.id) from logistica.ops_personas p where p.activa), '[]'),
    'vendedores', coalesce((select jsonb_agg(jsonb_build_array(v.nombre, v.sucursal)) from logistica.ops_vendedores v), '[]'),
    'registros', coalesce((select jsonb_agg(r.datos || jsonb_build_object('id', r.id, 'creado', r.creado) order by r.id) from logistica.ops_registros r), '[]'));
end $$;

create or replace function public.ops_guardar(p_datos jsonb, p_uid text default null) returns bigint
 language plpgsql security definer set search_path = '' as $$
declare c logistica.ops_cuentas := logistica.ops_yo(); v_id bigint; t text := p_datos->>'tipo';
begin
  if c.rol = 'admin' then raise exception 'Aquí solo consultas: no se guarda nada'; end if;
  if jsonb_typeof(p_datos) is distinct from 'object' then raise exception 'Datos no válidos'; end if;
  if t = 'accion' then
    if coalesce(p_datos->>'accion', '') = '' then raise exception 'Falta la acción'; end if;
  elsif t = 'foto' then
    if coalesce(p_datos->>'veh', '') = '' or coalesce(p_datos->>'ruta', '') = '' then raise exception 'A la foto le falta el vehículo'; end if;
  elsif t in ('vehiculo', 'aditamento', 'contenedor') then
    if jsonb_array_length(coalesce(p_datos->'lineas', '[]'::jsonb)) = 0 and jsonb_array_length(coalesce(p_datos->'tomados', '[]'::jsonb)) = 0 then
      raise exception 'El pedido no trae vehículos ni aditamentos'; end if;
    if c.bodega is not null and p_datos->>'bodega' is distinct from c.bodega then raise exception 'Solo puedes capturar en tu bodega'; end if;
  else raise exception 'Datos no válidos'; end if;
  -- Las tablets solo revisan y toman fotos
  if c.rol = 'tablet' and not (t = 'foto' or (t = 'accion' and p_datos->>'accion' = 'revisar')) then raise exception 'La tablet solo hace revisiones'; end if;
  -- uid: si se reintenta por falla de internet, no se guarda dos veces
  insert into logistica.ops_registros (datos, uid) values (p_datos - 'id' - 'creado', p_uid) on conflict (uid) do nothing returning id into v_id;
  if v_id is null then select id into v_id from logistica.ops_registros where uid = p_uid; end if;
  return v_id;
end $$;

create or replace function public.logistica_drive_crudo_guardar(p jsonb) returns bigint
 language sql security definer set search_path = '' as $$ insert into logistica.drive_crudo (datos) values (p) returning id $$;

revoke all on function logistica.ops_yo(), logistica.ops_catalogo(), public.ops_acceso(), public.ops_leer(), public.ops_guardar(jsonb, text), public.logistica_drive_crudo_guardar(jsonb) from public, anon, authenticated;
grant execute on function public.ops_acceso(), public.ops_leer(), public.ops_guardar(jsonb, text) to authenticated;
grant execute on function public.logistica_drive_crudo_guardar(jsonb) to service_role;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('ops-fotos', 'ops-fotos', false, 5242880, array['image/jpeg']) on conflict (id) do nothing;
create policy ops_fotos_leer on storage.objects for select to authenticated using (bucket_id = 'ops-fotos' and public.ops_acceso());
create policy ops_fotos_subir on storage.objects for insert to authenticated with check (bucket_id = 'ops-fotos' and public.ops_acceso());

insert into logistica.ops_cuentas (user_id, rol, bodega)
select id, case email when 'admin@logistica.bma' then 'admin' when 'tablet@logistica.bma' then 'tablet' else 'bodega' end,
  case email when 'bodega1@logistica.bma' then 'bodega1' end
from auth.users where email in ('admin@logistica.bma', 'bodega1@logistica.bma', 'tablet@logistica.bma') on conflict do nothing;
-- Los nombres y PIN de las tablets se ponen a mano (logistica.ops_personas: id, nombre, bodega, pin); no van en el repo.

-- Qué pantalla abre la app al entrar: 'bodega' o 'tablet' = operaciones/vivo; nulo = la de siempre.
-- Mientras no se cargue lo inicial, nadie pasa a la pantalla nueva. Para regresar a la bodega a la pantalla de antes: borrar su renglón de ops_cuentas.
create or replace function public.ops_rol() returns text
 language sql stable security definer set search_path = '' as $$
  select c.rol from logistica.ops_cuentas c where c.user_id = (select auth.uid())
    and exists (select 1 from logistica.ops_registros where datos->>'tipo' = 'inicial') $$;
revoke all on function public.ops_rol() from public, anon;
grant execute on function public.ops_rol() to authenticated;
