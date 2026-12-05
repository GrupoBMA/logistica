-- 5-dic-2026: los daños son solo "qué pieza + reparable o irreparable" (pedido del usuario).
-- Si el modelo no tiene lista de piezas, se escoge una pieza del catálogo o se escribe una nueva.
-- Esta función deja que la bodega agregue la pieza escrita: si ya existe (mismo nombre, sin importar
-- mayúsculas ni espacios) regresa la que hay; si no, la crea (sin color ni serie). El admin la acomoda en Catálogos.
create or replace function public.inv_pieza_agregar(p_nombre text)
returns bigint
language plpgsql
security definer
set search_path to ''
as $$
declare u logistica.usuarios := logistica.inv_yo(); v_nom text := btrim(regexp_replace(coalesce(p_nombre, ''), '\s+', ' ', 'g')); v_id bigint;
begin
  if u.rol not in ('admin', 'bodega') then raise exception 'Esta cuenta es de solo lectura' using errcode = '42501'; end if;
  if v_nom = '' then raise exception 'Escribe el nombre de la pieza'; end if;
  if length(v_nom) > 60 then raise exception 'El nombre de la pieza es muy largo'; end if;
  select id into v_id from logistica.inv_piezas where upper(btrim(nombre)) = upper(v_nom);
  if v_id is not null then
    update logistica.inv_piezas set activo = true where id = v_id and not activo;
    return v_id;
  end if;
  insert into logistica.inv_piezas (nombre) values (v_nom) returning id into v_id;
  return v_id;
end $$;
revoke all on function public.inv_pieza_agregar(text) from public, anon;
grant execute on function public.inv_pieza_agregar(text) to authenticated;
