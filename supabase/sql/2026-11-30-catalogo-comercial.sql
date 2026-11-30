-- 30-nov-2026: catálogo comercial (pedido del usuario). Odoo agrupa por Marca / Tipo / Cilindraje ("SUNL / ATV / 125 cc"),
-- pero en las sucursales se manejan por familia y modelo comercial (ATV 125 Spider, Xtreme, Fang Power; Mini ATV eléctrica,
-- con encendido, de jalón; UTV K1/K3/K5 aparte de los Racer…). Lo comparten Administración (Inventario Odoo) y Logística
-- (Showrooms): las dos leen bma.odoo_productos.categoria, que desde aquí guarda la categoría comercial
-- "NEGOCIO / FAMILIA / MODELO"; la de Odoo se conserva en categoria_odoo. Lo que no tiene regla se queda como viene de Odoo.
create table if not exists bma.catalogo_comercial (
  orden int primary key,
  codigo text,          -- patrón LIKE sobre la clave de Odoo, sin "SEMINUE-" (seminuevo cuenta como su modelo)
  nombre text,          -- o patrón ILIKE sobre el nombre (para productos sin clave)
  negocio text not null,
  familia text not null,
  modelo text not null,
  check (codigo is not null or nombre is not null)
);
alter table bma.catalogo_comercial enable row level security;
revoke all on bma.catalogo_comercial from public, anon, authenticated;

delete from bma.catalogo_comercial;
insert into bma.catalogo_comercial (orden, codigo, nombre, negocio, familia, modelo) values
  -- Motocarros: por cilindraje (así sí lo manejan), con el 150 Plus y la cabina cerrada aparte
  (10, 'AC150CAB%', null, 'SUNL', 'MOTOCARRO', '150 Plus'),
  (11, 'AC150%',    null, 'SUNL', 'MOTOCARRO', '150'),
  (12, 'MC200%CAB%',null, 'SUNL', 'MOTOCARRO', '200 con cabina'),
  (13, 'MC200%',    null, 'SUNL', 'MOTOCARRO', '200'),
  (14, 'CC300%',    null, 'SUNL', 'MOTOCARRO', '300 Cabina cerrada'),
  (15, 'DR300%',    null, 'SUNL', 'MOTOCARRO', '300 Doble rodado'),
  (16, 'DR350%',    null, 'SUNL', 'MOTOCARRO', '350 Doble eje'),
  -- Mototaxis
  (20, 'MT125%',    null, 'SUNL', 'MOTOTAXI', '125'),
  (21, 'MT200-ANG%',null, 'SUNL', 'MOTOTAXI', '200 Angela'),
  (22, 'MT200-MIN%',null, 'SUNL', 'MOTOTAXI', '200 Mini'),
  (23, 'MT200%',    null, 'SUNL', 'MOTOTAXI', '200 Dongyan'),
  (24, 'MTE%',      null, 'SUNL', 'MOTOTAXI', 'Eléctrico'),
  -- ATV (cuatrimotos)
  (30, 'ATV110%',      null, 'SUNL', 'ATV', '110'),
  (31, 'ATV125-SR%',   null, 'SUNL', 'ATV', '125 Spider'),
  (32, 'ATV125-CR-EQ%',null, 'SUNL', 'ATV', '125 Fang Power'),
  (33, 'ATV125-CR%',   null, 'SUNL', 'ATV', '125 Xtreme'),
  (34, 'ATV200-EQ%',   null, 'SUNL', 'ATV', '200 Fang Power'),
  (35, 'ATV200%',      null, 'SUNL', 'ATV', '200 Raptor'),
  (36, 'ATV250%',      null, 'SUNL', 'ATV', '250'),
  -- Mini ATV: eléctrica, con encendido eléctrico y de jalón (manual)
  (40, 'MATV-E%',      null, 'SUNL', 'MINI ATV', 'Eléctrica'),
  (41, 'MATV50/CON%',  null, 'SUNL', 'MINI ATV', 'Con encendido eléctrico'),
  (42, 'MATV50/SIN%',  null, 'SUNL', 'MINI ATV', 'De jalón'),
  (43, null, 'MINI ATV%TRECK%', 'SUNL', 'MINI ATV', 'Treck'),
  -- Mini cross y pocket
  (50, 'MCROSS50-EQ%', null, 'SUNL', 'MINI CROSS', 'Lingsun'),
  (51, 'MCROSS50%',    null, 'SUNL', 'MINI CROSS', 'Anwa'),
  (52, null, 'MINIPOCKET%', 'SUNL', 'MINI CROSS', 'Pocket'),
  -- Moto cross
  (55, 'CROSS125%',    null, 'SUNL', 'CROSS', '125'),
  -- UTV (los K) y Racer (con puertas)
  (60, 'UTV150-K1%',   null, 'SUNL', 'UTV', 'K1'),
  (61, 'UTV200-K3%',   null, 'SUNL', 'UTV', 'K3'),
  (62, 'UTV175-K5%',   null, 'SUNL', 'UTV', 'K5'),
  (65, 'UTV200/CON%',  null, 'SUNL', 'RACER', '200'),
  (66, 'UTV250%',      null, 'SUNL', 'RACER', '250'),
  (67, 'UTV400-4A%',   null, 'SUNL', 'RACER', '400 4 plazas'),
  (68, 'UTV400%',      null, 'SUNL', 'RACER', '400'),
  -- Go karts
  (70, 'GK125%',       null, 'SUNL', 'GO KART', '125'),
  (71, 'GK200%',       null, 'SUNL', 'GO KART', '200'),
  -- Eléctricos
  (80, 'SP1500%',      null, 'SUNL', 'ELÉCTRICOS', 'Súper patín'),
  (81, null, '%PATIN%ELECTRICO%', 'SUNL', 'ELÉCTRICOS', 'Súper patín'),
  (82, 'BICI-E%',      null, 'SUNL', 'ELÉCTRICOS', 'Bici eléctrica'),
  (83, 'SILLA%',       null, 'SUNL', 'ELÉCTRICOS', 'Silla de ruedas');

-- Categoría comercial de un producto: la primera regla que le queda, o null
create or replace function bma.categoria_comercial(p_codigo text, p_nombre text) returns text
language sql stable set search_path to '' as $$
  select c.negocio || ' / ' || c.familia || ' / ' || c.modelo
  from bma.catalogo_comercial c
  where (c.codigo is not null and regexp_replace(coalesce(p_codigo, ''), '^SEMINUE-', '') like c.codigo)
     or (c.nombre is not null and p_codigo is null and translate(upper(coalesce(p_nombre, '')), 'ÁÉÍÓÚ', 'AEIOU') ilike c.nombre)
  order by c.orden limit 1
$$;

alter table bma.odoo_productos add column if not exists categoria_odoo text;
-- La copia nocturna de Odoo escribe "categoria" con la de Odoo: se guarda en categoria_odoo y se cambia por la comercial
create or replace function bma.odoo_producto_categoria() returns trigger
language plpgsql set search_path to '' as $$
begin
  if tg_op = 'INSERT' or new.categoria is distinct from old.categoria or new.codigo is distinct from old.codigo or new.nombre is distinct from old.nombre then
    -- Si lo que llega no es ya la comercial (la pone bma.recategorizar), es la de Odoo
    if tg_op = 'INSERT' or (new.categoria is distinct from old.categoria
        and new.categoria is distinct from bma.categoria_comercial(new.codigo, new.nombre)) then
      new.categoria_odoo := new.categoria;
    end if;
    new.categoria := coalesce(bma.categoria_comercial(new.codigo, new.nombre), new.categoria_odoo);
  end if;
  return new;
end $$;
drop trigger if exists categoria_comercial on bma.odoo_productos;
create trigger categoria_comercial before insert or update on bma.odoo_productos
  for each row execute function bma.odoo_producto_categoria();

-- Volver a acomodar todo (también después de cambiar las reglas)
create or replace function bma.recategorizar() returns int
language plpgsql set search_path to '' as $$
declare n int;
begin
  update bma.odoo_productos set categoria_odoo = coalesce(categoria_odoo, categoria) where categoria_odoo is null;
  update bma.odoo_productos set categoria = coalesce(bma.categoria_comercial(codigo, nombre), categoria_odoo)
   where categoria is distinct from coalesce(bma.categoria_comercial(codigo, nombre), categoria_odoo);
  get diagnostics n = row_count;
  return n;
end $$;
revoke all on function bma.recategorizar(), bma.categoria_comercial(text, text) from public, anon, authenticated;
select bma.recategorizar();
