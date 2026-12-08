-- 8-dic-2026: el inventario de vehículos (En espera de armado) sale de los chasis de Odoo (Manufactura) de Bodega 1 (S-BD1) y Bodega 2 (S-BD2).
-- Decisiones del usuario:
--  * Cada chasis es un kit de armado con todas las piezas. Odoo dice el modelo y la versión; el color solo en el MC 150 y en la cabina cerrada
--    (los demás vienen en negro y el color va en el kit, que Odoo no dice). En el MC 300 doble rodado Odoo no dice si lleva cabina.
--    "CHASIS ESPECIAL" no significa nada.
--  * Se usan las dos plataformas: las bodegas también llenan Odoo. Mientras Odoo no saque un chasis, la app lo descuenta sola:
--    un chasis cuya serie ya se puso en un vehículo no cuenta, y cada vehículo en Armado (todavía sin serie) descuenta uno de su modelo.
--  * La serie se sigue poniendo al terminar Armado, pero se escoge de una lista con las series disponibles (inv_series_disponibles).

-- Lee la clave de Odoo de un chasis -> modelo, opciones que se saben y color (si lo dice)
create or replace function logistica.inv_chasis_leer(p_codigo text) returns table(modelo_id bigint, opciones bigint[], color_id bigint)
 language plpgsql stable set search_path to ''
as $function$
declare c text := upper(coalesce(p_codigo, '')); mo text; ops text[] := '{}'; col text; x text; o bigint; mid bigint; acc bigint[] := '{}';
begin
  if c like 'CH-150/%' then mo := 'MC 150'; ops := array['Cabina|' || case when c like 'CH-150/CON%' then 'Con cabina (plus)' else 'Sin cabina' end];
  elsif c like 'CH-200/%' then mo := 'MC 200'; ops := array['Cabina|' || case when c like 'CH-200/CON%' then 'Con cabina' else 'Sin cabina' end];
  elsif c like 'CH-DR300/%' then mo := 'MC 300'; ops := array['Hidráulico|' || case when c like 'CH-DR300/CON%' then 'Sí' else 'No' end];
  elsif c like 'CH-CC300%' then mo := 'MC 300'; ops := array['Cabina|Cabina cerrada', 'Hidráulico|No'];
  elsif c like 'CH-DR350%' then mo := 'MC 350'; ops := array['Cabina|Sin cabina'];
  else return; end if;
  col := case substring(c from '-(AZ|BL|RO|NE|TI|AM|VE)\s*$') when 'AZ' then 'Azul' when 'BL' then 'Blanco' when 'RO' then 'Rojo'
           when 'NE' then 'Negro' when 'TI' then 'Tinto' when 'AM' then 'Amarillo' when 'VE' then 'Verde' end;
  mid := (select m.id from logistica.inv_modelos m where m.nombre = mo);
  foreach x in array ops || array['Parte trasera|Pick up'] loop
    select op.id into o from logistica.inv_opciones op join logistica.inv_caracteristicas ca on ca.id = op.caracteristica_id
      join logistica.inv_modelo_opciones mo2 on mo2.opcion_id = op.id and mo2.modelo_id = mid
      where ca.nombre = split_part(x, '|', 1) and op.nombre = split_part(x, '|', 2) limit 1;
    if o is not null then acc := acc || o; end if;
    o := null;
  end loop;
  modelo_id := mid; opciones := logistica.inv_ordenar(acc);
  color_id := (select k.id from logistica.inv_colores k where k.nombre = col);
  return next;
end $function$;

-- Chasis de Odoo que siguen libres, uno por serie
create or replace function logistica.inv_chasis(b text)
 returns table(bodega text, serie text, codigo text, producto text, modelo_id bigint, opciones bigint[], color_id bigint)
 language sql stable security definer set search_path to ''
as $function$
  select case e.almacen when 'S-BD1' then 'bodega1' else 'bodega2' end, btrim(e.lote), p.codigo, p.nombre, l.modelo_id, l.opciones, l.color_id
  from bma.odoo_existencias e
  join bma.odoo_productos p on p.id = e.producto_id
  cross join lateral logistica.inv_chasis_leer(p.codigo) l
  where e.almacen in ('S-BD1', 'S-BD2') and e.hasta is null and e.cantidad > 0
    and coalesce(p.categoria_odoo, p.categoria) ilike '%MANUFACTURA / CHASIS%'
    and (b is null or e.almacen = case b when 'bodega1' then 'S-BD1' else 'S-BD2' end)
    and coalesce(btrim(e.lote), '') <> ''
    and not exists (select 1 from logistica.inv_vehiculos v where upper(btrim(v.serie)) = upper(btrim(e.lote)))
$function$;

-- En espera de armado = chasis libres de Odoo, menos uno por cada vehículo en Armado que todavía no tiene serie
create or replace function logistica.inv_espera(b text)
 returns table(bodega text, modelo_id bigint, opciones bigint[], color_id bigint, cantidad bigint)
 language plpgsql stable security definer set search_path to ''
as $function$
declare g jsonb; v record; i int; k int;
begin
  select coalesce(jsonb_agg(jsonb_build_object('b', x.bodega, 'm', x.modelo_id, 'o', to_jsonb(x.opciones), 'c', x.color_id, 'n', x.n)
                            order by x.bodega, x.modelo_id, x.color_id nulls last), '[]')
    into g from (select c.bodega, c.modelo_id, c.opciones, c.color_id, count(*) n from logistica.inv_chasis(b) c group by 1, 2, 3, 4) x;
  for v in select h.bodega, h.modelo_id, h.opciones, h.color_id from logistica.inv_vehiculos h
           where h.etapa = 'armado' and coalesce(btrim(h.serie), '') = '' and (b is null or h.bodega = b) loop
    k := null;
    for i in 0 .. jsonb_array_length(g) - 1 loop
      if g->i->>'b' = v.bodega and (g->i->>'m')::bigint = v.modelo_id and (g->i->>'n')::int > 0
         and array(select jsonb_array_elements_text(g->i->'o')::bigint) <@ coalesce(v.opciones, '{}')
         and (g->i->>'c' is null or (g->i->>'c')::bigint = v.color_id) then
        -- Prefiere el grupo con el mismo color
        if k is null or (g->i->>'c' is not null and g->k->>'c' is null) then k := i; end if;
      end if;
    end loop;
    if k is not null then g := jsonb_set(g, array[k::text, 'n'], to_jsonb((g->k->>'n')::int - 1)); end if;
  end loop;
  return query select x->>'b', (x->>'m')::bigint, array(select jsonb_array_elements_text(x->'o')::bigint), (x->>'c')::bigint, (x->>'n')::bigint
    from jsonb_array_elements(g) x;
end $function$;

-- Series disponibles para terminar el Armado de un vehículo: primero las que coinciden con su versión y color
create or replace function public.inv_series_disponibles(p_vehiculo bigint) returns jsonb
 language plpgsql stable security definer set search_path to ''
as $function$
declare u logistica.usuarios := logistica.inv_yo(); h logistica.inv_vehiculos;
begin
  select * into h from logistica.inv_vehiculos where id = p_vehiculo;
  if h.id is null or (u.rol = 'bodega' and h.bodega <> u.bodega) then raise exception 'Ese vehículo no existe'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('serie', c.serie, 'producto', c.producto, 'coincide', c.ok)
                    order by c.ok desc, c.serie)
    from (select ch.*, (ch.opciones <@ coalesce(h.opciones, '{}') and (ch.color_id is null or ch.color_id = h.color_id)) ok
          from logistica.inv_chasis(h.bodega) ch where ch.modelo_id = h.modelo_id) c), '[]');
end $function$;
grant execute on function public.inv_series_disponibles(bigint) to authenticated;
revoke all on function logistica.inv_chasis(text), logistica.inv_chasis_leer(text) from public, anon, authenticated;

-- Inventario: lo que está en espera ya puede no tener color (los chasis que Odoo no dice)
do $$ declare d text; begin
  d := pg_get_functiondef('public.inv_inventario(text)'::regprocedure);
  d := replace(d, 'join logistica.inv_colores k on k.id = e.color_id', 'left join logistica.inv_colores k on k.id = e.color_id');
  execute d;
  d := pg_get_functiondef('public.inv_capacidad(text)'::regprocedure);
  d := replace(d, 'and a.opciones = g.opciones and a.color_id = g.color_id and a.rn = 1', 'and a.opciones = g.opciones and a.color_id is not distinct from g.color_id and a.rn = 1');
  execute d;
end $$;
