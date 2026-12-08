-- Pruebas del 8-dic-2026: orden sin sucursal (remisión única por vendedor) y piezas vendidas solas en Herrería.
-- Se corre completa con execute_sql; no confirma nada (rollback al final). Resultado esperado: todos los casos en ok = true.
-- Necesita la importación del Drive ya hecha (las piezas solas de la copia).
begin;
create temp table r (n serial, caso text, ok boolean, detalle text);
grant all on r to authenticated; grant all on sequence r_n_seq to authenticated;
create function pg_temp.como(p_email text) returns void language plpgsql as $$ begin
  execute 'reset role';
  perform set_config('request.jwt.claims', json_build_object('sub', (select id from auth.users where email = p_email), 'role', 'authenticated')::text, true);
  execute 'set local role authenticated'; end $$;
create function pg_temp.v(q text) returns text language plpgsql as $$ declare x text; begin
  execute 'reset role'; execute q into x;
  execute 'set local role authenticated'; return x; end $$;
do $$
declare j jsonb; m bigint; ops jsonb; col bigint; caja bigint; tid2 bigint; uid2 bigint;
begin
  m := pg_temp.v('select id from logistica.inv_modelos where nombre = ''MC 200''')::bigint;
  ops := pg_temp.v('select to_jsonb(array_agg(o.id order by c.orden)) from logistica.inv_caracteristicas c join logistica.inv_opciones o on o.caracteristica_id = c.id where not c.aditamento and c.activo and o.nombre in (''Sin cabina'', ''Pick up'')')::jsonb;
  col := pg_temp.v('select id from logistica.inv_colores where nombre = ''Blanco''')::bigint;
  caja := pg_temp.v('select id from logistica.inv_opciones where nombre = ''Garrafonero 30''')::bigint;
  perform pg_temp.como('bodega1@logistica.bma');
  j := public.inv_taller_existencia(jsonb_build_object('aditamentos', jsonb_build_array(caja), 'cantidad', 1));
  tid2 := pg_temp.v('select id from logistica.inv_taller where unidad_id is null and venta_id is null and bodega = ''bodega1'' order by id desc limit 1')::bigint;
  j := public.inv_venta_guardar(jsonb_build_object('tipo','cliente','remision','PRUEBA-T2','fecha','2026-11-30','vendedor','A','destino','B','tipo_destino','Local',
    'vehiculos', jsonb_build_array(jsonb_build_object('modelo_id',m,'opciones',ops,'color_id',col,'aditamentos',jsonb_build_array(caja),'especial',true,'cantidad',1))));
  uid2 := pg_temp.v('select id from logistica.inv_venta_unidades where venta_id = '||(j->>'id'))::bigint;
  insert into r(caso,ok) values ('una orden sin sucursal se guarda', j->>'id' is not null);
  insert into r(caso,ok) values ('una orden igual toma el de existencia', pg_temp.v('select unidad_id from logistica.inv_taller where id = '||tid2)::bigint = uid2);
  insert into r(caso,ok) values ('la pieza sola no se la lleva una orden', pg_temp.v('select count(*) from logistica.inv_taller where venta_id is not null and unidad_id is not null')::int = 0);
  insert into r(caso,ok) values ('inv_taller marca las piezas solas', exists (select 1 from jsonb_array_elements(public.inv_taller(null)) x where (x->>'sola')::boolean and x->'venta'->>'remision' is not null));
  tid2 := pg_temp.v('select id from logistica.inv_taller where venta_id is not null and unidad_id is null and etapa = ''herreria'' limit 1')::bigint;
  begin perform public.inv_taller_regresar(tid2); insert into r(caso,ok) values ('pieza sola no se quita de Herrería', false);
  exception when others then insert into r(caso,ok,detalle) values ('pieza sola no se quita de Herrería', true, sqlerrm); end;
  begin perform public.inv_venta_guardar(jsonb_build_object('tipo','cliente','remision','PRUEBA-T2','fecha','2026-11-30','vendedor','a','destino','B','tipo_destino','Local',
    'vehiculos', jsonb_build_array(jsonb_build_object('modelo_id',m,'opciones',ops,'color_id',col,'cantidad',1))));
    insert into r(caso,ok) values ('misma remisión y vendedor se rechaza', false);
  exception when others then insert into r(caso,ok,detalle) values ('misma remisión y vendedor se rechaza', true, sqlerrm); end;
  j := public.inv_venta_guardar(jsonb_build_object('tipo','cliente','remision','PRUEBA-T2','fecha','2026-11-30','vendedor','Otro','destino','B','tipo_destino','Local',
    'vehiculos', jsonb_build_array(jsonb_build_object('modelo_id',m,'opciones',ops,'color_id',col,'cantidad',1))));
  insert into r(caso,ok) values ('misma remisión con otro vendedor sí entra', j->>'id' is not null);
end $$;
reset role;
select * from r order by n;
rollback;
