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
  -- Familias y modelos como en "Catalogo de variantes SUNL.xlsx" (aprobado por el usuario, 30-nov-2026)
  (10, 'AC150CAB%', null, 'SUNL', 'Motocarros', '150 Plus'),
  (11, 'AC150%',    null, 'SUNL', 'Motocarros', '150'),
  (12, 'MC200%CAB%',null, 'SUNL', 'Motocarros', '200 con cabina'),
  (13, 'MC200%',    null, 'SUNL', 'Motocarros', '200'),
  (14, 'CC300%',    null, 'SUNL', 'Motocarros', '300 Cabina cerrada'),
  (15, 'DR300%',    null, 'SUNL', 'Motocarros', '300 Doble rodado'),
  (16, 'DR350%',    null, 'SUNL', 'Motocarros', '350 Doble eje'),
  (20, 'MT125%',    null, 'SUNL', 'Mototaxis', '125'),
  (21, 'MT200-ANG%',null, 'SUNL', 'Mototaxis', '200 Angela'),
  (22, 'MT200-MIN%',null, 'SUNL', 'Mototaxis', '200 Mini'),
  (23, 'MT200-T%',  null, 'SUNL', 'Mototaxis', '200 Dongyan con toldo'),
  (24, 'MT200%',    null, 'SUNL', 'Mototaxis', '200 Dongyan'),
  (25, 'MTE%',      null, 'SUNL', 'Mototaxis', 'Eléctrico'),
  (30, 'ATV110%',      null, 'SUNL', 'ATV (cuatrimotos)', '110'),
  (31, 'ATV125-SR%',   null, 'SUNL', 'ATV (cuatrimotos)', '125 Spider'),
  (32, 'ATV125-CR-EQ%',null, 'SUNL', 'ATV (cuatrimotos)', '125 Fang Power'),
  (33, 'ATV125-CR%',   null, 'SUNL', 'ATV (cuatrimotos)', '125 Xtreme'),
  (34, 'ATV200-EQ%',   null, 'SUNL', 'ATV (cuatrimotos)', '200 Fang Power'),
  (35, 'ATV200%',      null, 'SUNL', 'ATV (cuatrimotos)', '200 Raptor'),
  (36, 'ATV250%',      null, 'SUNL', 'ATV (cuatrimotos)', '250'),
  (40, 'MATV-E%',      null, 'SUNL', 'ATV (cuatrimotos)', 'Mini ATV eléctrica'),
  (41, 'MATV50/CON%',  null, 'SUNL', 'ATV (cuatrimotos)', 'Mini ATV con encendido eléctrico'),
  (42, 'MATV50/SIN%',  null, 'SUNL', 'ATV (cuatrimotos)', 'Mini ATV de jalón'),
  (43, null, 'MINI ATV%TRECK%', 'SUNL', 'ATV (cuatrimotos)', 'Mini ATV Treck'),
  (50, 'MCROSS50-EQ%', null, 'SUNL', 'Cross y minimotos', 'Mini cross Lingsun'),
  (51, 'MCROSS50%',    null, 'SUNL', 'Cross y minimotos', 'Mini cross Anwa'),
  (52, null, 'MINIPOCKET%', 'SUNL', 'Cross y minimotos', 'Minipocket'),
  (55, 'CROSS125%',    null, 'SUNL', 'Cross y minimotos', 'Cross 125'),
  (60, 'UTV150-K1%',   null, 'SUNL', 'UTV (razers)', 'K1'),
  (61, 'UTV200-K3%',   null, 'SUNL', 'UTV (razers)', 'K3'),
  (62, 'UTV175-K5%',   null, 'SUNL', 'UTV (razers)', 'K5'),
  (65, 'UTV200/CON%',  null, 'SUNL', 'UTV (razers)', 'Racer 200'),
  (66, 'UTV250%',      null, 'SUNL', 'UTV (razers)', 'Racer 250'),
  (67, 'UTV400-4A%',   null, 'SUNL', 'UTV (razers)', 'Racer 400 4 plazas'),
  (68, 'UTV400%',      null, 'SUNL', 'UTV (razers)', 'Racer 400'),
  (70, 'GK125%',       null, 'SUNL', 'Go karts', '125'),
  (71, 'GK200%',       null, 'SUNL', 'Go karts', '200'),
  (80, 'SP1500%',      null, 'SUNL', 'Eléctricos', 'Súper patín'),
  (81, null, '%PATIN%ELECTRICO%', 'SUNL', 'Eléctricos', 'Súper patín'),
  (82, 'BICI-E%',      null, 'SUNL', 'Eléctricos', 'Bici eléctrica'),
  (83, 'SILLA%',       null, 'SUNL', 'Eléctricos', 'Silla de ruedas');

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

-- 30-nov-2026 (segunda vuelta, pedido del usuario): los modelos se nombran como se lee la clave de Odoo, con el apodo
-- entre paréntesis, y llevan su posición para mostrarse en ese orden (bma.odoo_productos.orden_comercial; Existencias
-- de Administración la recibe como "orden").
alter table bma.catalogo_comercial add column if not exists posicion int;
update bma.catalogo_comercial set posicion = orden;
update bma.catalogo_comercial c set modelo = v.m, posicion = v.p from (values
  (30, '110', 30), (31, '125 sin reversa (Spider)', 31), (33, '125 con reversa (Xtreme Lingsun)', 32),
  (32, '125 con reversa equipada (Fang Power)', 33), (35, '200 (Raptor)', 34), (34, '200 equipada (Fang Power)', 35), (36, '250', 36),
  (41, 'Mini ATV con encendido eléctrico', 40), (42, 'Mini ATV sin encendido eléctrico (de jalón)', 41),
  (40, 'Mini ATV eléctrica', 42), (43, 'Mini ATV Treck', 43)
) v(o, m, p) where c.orden = v.o;
alter table bma.odoo_productos add column if not exists orden_comercial int;
create or replace function bma.posicion_comercial(p_codigo text, p_nombre text) returns int
language sql stable set search_path to '' as $$
  select c.posicion from bma.catalogo_comercial c
  where (c.codigo is not null and regexp_replace(coalesce(p_codigo, ''), '^SEMINUE-', '') like c.codigo)
     or (c.nombre is not null and p_codigo is null and translate(upper(coalesce(p_nombre, '')), 'ÁÉÍÓÚ', 'AEIOU') ilike c.nombre)
  order by c.orden limit 1
$$;
-- (el disparador y bma.recategorizar() también llenan orden_comercial; bma_odoo_existencias regresa 'orden', p.orden_comercial)

-- 30-nov-2026 (tercera vuelta, pedido del usuario): mismo estilo de nombres en UTV, mototaxis y cross y minimotos;
-- y en motocarros el 150 antes del 150 Plus y el 200 antes del 200 con cabina.
update bma.catalogo_comercial c set modelo = v.m, posicion = v.p from (values
  (20, '125', 20), (24, '200 con cabina (Dongyan)', 21), (23, '200 con toldo (Dongyan)', 22), (21, '200 con cabina (Angela)', 23),
  (22, '200 (Mini)', 24), (25, 'Eléctrico 800 W', 25),
  (51, 'Mini cross 50 (Anwa)', 50), (50, 'Mini cross 50 equipada (Lingsun)', 51), (52, 'Minipocket', 52), (55, 'Cross 125', 55),
  (60, '150 (K1)', 60), (62, '175 (K5)', 61), (61, '200 (K3)', 62), (65, '200 con puertas (Racer Fang Power)', 63),
  (66, '250 con puertas (Racer Fang Power)', 64), (68, '400 con puertas (Racer Fang Power)', 65),
  (67, '400 con puertas, 4 asientos (Racer Fang Power)', 66)
) v(o, m, p) where c.orden = v.o;
update bma.catalogo_comercial c set posicion = v.p from (values (11, 10), (10, 11), (13, 12), (12, 13)) v(o, p) where c.orden = v.o;
select bma.recategorizar();

-- 30-nov-2026 (cuarta vuelta, pedido del usuario): nombre completo ("ATV 110", no "110") y de menor a mayor cilindraje,
-- con lo eléctrico primero.
update bma.catalogo_comercial c set modelo = v.m, posicion = v.p from (values
  (11, 'Motocarro 150', 10), (10, 'Motocarro 150 Plus', 11), (13, 'Motocarro 200', 12), (12, 'Motocarro 200 con cabina', 13),
  (15, 'Motocarro 300 doble rodado', 14), (14, 'Motocarro 300 cabina cerrada', 15), (16, 'Motocarro 350 doble eje', 16),
  (25, 'Mototaxi eléctrico 800 W', 19), (20, 'Mototaxi 125', 20), (24, 'Mototaxi 200 con cabina (Dongyan)', 21),
  (23, 'Mototaxi 200 con toldo (Dongyan)', 22), (21, 'Mototaxi 200 con cabina (Angela)', 23), (22, 'Mototaxi 200 (Mini)', 24),
  (40, 'Mini ATV eléctrica', 26), (41, 'Mini ATV 50 con encendido eléctrico', 27), (42, 'Mini ATV 50 sin encendido eléctrico (de jalón)', 28),
  (43, 'Mini ATV Treck', 29),
  (30, 'ATV 110', 30), (31, 'ATV 125 sin reversa (Spider)', 31), (33, 'ATV 125 con reversa (Xtreme Lingsun)', 32),
  (32, 'ATV 125 con reversa equipada (Fang Power)', 33), (35, 'ATV 200 (Raptor)', 34), (34, 'ATV 200 equipada (Fang Power)', 35), (36, 'ATV 250', 36),
  (52, 'Minipocket', 49), (51, 'Mini cross 50 (Anwa)', 50), (50, 'Mini cross 50 equipada (Lingsun)', 51), (55, 'Cross 125', 55),
  (60, 'UTV 150 (K1)', 60), (62, 'UTV 175 (K5)', 61), (61, 'UTV 200 (K3)', 62), (65, 'UTV 200 con puertas (Racer Fang Power)', 63),
  (66, 'UTV 250 con puertas (Racer Fang Power)', 64), (68, 'UTV 400 con puertas (Racer Fang Power)', 65),
  (67, 'UTV 400 con puertas, 4 asientos (Racer Fang Power)', 66),
  (70, 'Go kart 125', 70), (71, 'Go kart 200', 71)
) v(o, m, p) where c.orden = v.o;
select bma.recategorizar();
