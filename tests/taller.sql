-- Pruebas del Taller de aditamentos (30-nov-2026). Se corre completa con execute_sql; no confirma nada (rollback al final).
-- Resultado esperado: todos los casos en ok = true.
-- La cuenta bodega1 solo llama funciones public.inv_*; lo que se revisa directo en las tablas se lee con pg_temp.v() (sin rol).
begin;
create temp table r (n serial, caso text, ok boolean, detalle text);
grant all on r to authenticated; grant all on sequence r_n_seq to authenticated;
create function pg_temp.como(p_email text) returns void language plpgsql as $$ begin
  execute 'reset role';
  perform set_config('request.jwt.claims', json_build_object('sub', (select id from auth.users where email = p_email), 'role', 'authenticated')::text, true);
  execute 'set local role authenticated'; end $$;
-- Ejecuta una consulta sin rol y regresa el primer valor como texto
create function pg_temp.v(q text) returns text language plpgsql as $$ declare x text; c text := current_setting('request.jwt.claims', true); begin
  execute 'reset role'; execute q into x;
  execute 'set local role authenticated'; return x; end $$;
do $$
declare j jsonb; m bigint; ops jsonb; col bigint; caja bigint; toldo bigint; vid bigint; uid bigint; hid bigint; tid bigint; tid2 bigint; uid2 bigint;
begin
  m := pg_temp.v('select id from logistica.inv_modelos where nombre = ''MC 200''')::bigint;
  ops := pg_temp.v('select to_jsonb(array_agg(o.id order by c.orden)) from logistica.inv_caracteristicas c join logistica.inv_opciones o on o.caracteristica_id = c.id where not c.aditamento and c.activo and o.nombre in (''Sin cabina'', ''Pick up'')')::jsonb;
  col := pg_temp.v('select id from logistica.inv_colores where nombre = ''Blanco''')::bigint;
  caja := pg_temp.v('select id from logistica.inv_opciones where nombre = ''Garrafonero 30''')::bigint;
  toldo := pg_temp.v('select id from logistica.inv_opciones where nombre = ''Toldo''')::bigint;
  perform pg_temp.como('bodega1@logistica.bma');

  -- Orden especial: su conjunto entra solo al taller
  j := public.inv_venta_guardar(jsonb_build_object('tipo','cliente','sucursal','ZAP','remision','PRUEBA-T1','fecha','2026-11-30','vendedor','A','destino','B','tipo_destino','Local',
    'vehiculos', jsonb_build_array(jsonb_build_object('modelo_id',m,'opciones',ops,'color_id',col,'aditamentos',jsonb_build_array(caja,toldo),'especial',true,'cantidad',1))));
  vid := (j->>'id')::bigint;
  uid := pg_temp.v('select id from logistica.inv_venta_unidades where venta_id = '||vid)::bigint;
  tid := pg_temp.v('select id from logistica.inv_taller where unidad_id = '||uid)::bigint;
  insert into r(caso,ok,detalle) values ('orden especial crea su conjunto en Herrería', pg_temp.v('select etapa from logistica.inv_taller where id = '||tid) = 'herreria', tid::text);
  insert into r(caso,ok) values ('inv_taller lo lista con su remisión', exists (select 1 from jsonb_array_elements(public.inv_taller(null)) x where (x->>'id')::bigint = tid and x->'venta'->>'remision' = 'PRUEBA-T1'));

  -- El vehículo: Armado → Revisión → Montaje, y no sale de Montaje hasta que el conjunto esté listo
  j := public.inv_produccion_entrar(jsonb_build_object('unidad_id', uid)); hid := (j->>'id')::bigint;
  perform public.inv_vehiculo_avanzar(hid, jsonb_build_object('serie','PRUEBA-TALLER-1'));
  j := public.inv_vehiculo_avanzar(hid, jsonb_build_object('pasa', true, 'defectos', '[]'::jsonb));
  insert into r(caso,ok,detalle) values ('especial pasa de Revisión a Montaje', j->>'etapa' = 'montaje', j->>'etapa');
  begin perform public.inv_vehiculo_avanzar(hid, '{}'::jsonb); insert into r(caso,ok) values ('Montaje espera al taller', false);
  exception when others then insert into r(caso,ok,detalle) values ('Montaje espera al taller', true, sqlerrm); end;
  insert into r(caso,ok,detalle) select 'inv_produccion dice en qué va el taller', x->>'taller' = 'herreria', x->>'taller'
    from jsonb_array_elements(public.inv_produccion(null)) x where (x->>'id')::bigint = hid;

  -- Taller: Herrería → Forrado → Pintura → Listo
  perform public.inv_taller_avanzar(tid); perform public.inv_taller_avanzar(tid);
  j := public.inv_taller_avanzar(tid);
  insert into r(caso,ok,detalle) values ('taller llega a listo', j->>'etapa' = 'listo', j->>'etapa');
  begin perform public.inv_taller_avanzar(tid); insert into r(caso,ok) values ('listo no avanza más', false);
  exception when others then insert into r(caso,ok,detalle) values ('listo no avanza más', true, sqlerrm); end;
  j := public.inv_vehiculo_avanzar(hid, '{}'::jsonb);
  insert into r(caso,ok,detalle) values ('con el conjunto listo, Montaje pasa a Detallado', j->>'etapa' = 'detallado', j->>'etapa');
  insert into r(caso,ok) values ('el conjunto queda montado', pg_temp.v('select etapa from logistica.inv_taller where id = '||tid) = 'montado');
  j := public.inv_vehiculo_regresar(hid);
  insert into r(caso,ok,detalle) values ('regresar a Montaje devuelve el conjunto a listo', j->>'etapa' = 'montaje' and pg_temp.v('select etapa from logistica.inv_taller where id = '||tid) = 'listo', j->>'etapa');

  -- Existencia: se crea sin orden, y una orden igual la toma en vez de crear otra
  j := public.inv_taller_existencia(jsonb_build_object('aditamentos', jsonb_build_array(caja), 'cantidad', 2));
  insert into r(caso,ok,detalle) values ('para existencia crea 2', (j->>'creados')::int = 2, j::text);
  tid2 := pg_temp.v('select id from logistica.inv_taller where unidad_id is null and bodega = ''bodega1'' and aditamentos = array['||caja||']::bigint[] order by id limit 1')::bigint;
  perform public.inv_taller_avanzar(tid2);
  j := public.inv_venta_guardar(jsonb_build_object('tipo','cliente','sucursal','ZAP','remision','PRUEBA-T2','fecha','2026-11-30','vendedor','A','destino','B','tipo_destino','Local',
    'vehiculos', jsonb_build_array(jsonb_build_object('modelo_id',m,'opciones',ops,'color_id',col,'aditamentos',jsonb_build_array(caja),'especial',true,'cantidad',1))));
  uid2 := pg_temp.v('select id from logistica.inv_venta_unidades where venta_id = '||(j->>'id'))::bigint;
  insert into r(caso,ok,detalle) values ('una orden igual toma el de existencia más avanzado', pg_temp.v('select unidad_id from logistica.inv_taller where id = '||tid2)::bigint = uid2, tid2::text);
  insert into r(caso,ok) values ('no se creó otro para esa orden', pg_temp.v('select count(*) from logistica.inv_taller where unidad_id = '||uid2)::int = 1);
  insert into r(caso,ok) values ('al tomarlo, el conjunto se queda con el modelo de la orden', pg_temp.v('select modelo_id from logistica.inv_taller where unidad_id = '||uid2)::bigint = m);
  begin perform public.inv_taller_existencia(jsonb_build_object('aditamentos', '[]'::jsonb, 'cantidad', 1)); insert into r(caso,ok) values ('existencia sin aditamentos se rechaza', false);
  exception when others then insert into r(caso,ok,detalle) values ('existencia sin aditamentos se rechaza', true, sqlerrm); end;
  -- Quitar uno de existencia desde Herrería; uno de orden no se quita
  tid2 := pg_temp.v('select id from logistica.inv_taller where unidad_id is null and bodega = ''bodega1'' and etapa = ''herreria'' order by id desc limit 1')::bigint;
  j := public.inv_taller_regresar(tid2);
  insert into r(caso,ok,detalle) values ('regresar uno de existencia en Herrería lo quita', (j->>'borrado')::boolean, j::text);
  tid2 := pg_temp.v('select id from logistica.inv_taller where unidad_id = '||uid2)::bigint;
  begin perform public.inv_taller_regresar(tid2); perform public.inv_taller_regresar(tid2);
    insert into r(caso,ok) values ('uno de orden no se quita', false);
  exception when others then insert into r(caso,ok,detalle) values ('uno de orden no se quita', true, sqlerrm); end;
  -- Una orden normal no crea nada
  j := public.inv_venta_guardar(jsonb_build_object('tipo','cliente','sucursal','ZAP','remision','PRUEBA-T3','fecha','2026-11-30','vendedor','A','destino','B','tipo_destino','Local',
    'vehiculos', jsonb_build_array(jsonb_build_object('modelo_id',m,'opciones',ops,'color_id',col,'cantidad',1))));
  insert into r(caso,ok) values ('orden normal no entra al taller', pg_temp.v('select count(*) from logistica.inv_taller t join logistica.inv_venta_unidades u on u.id = t.unidad_id where u.venta_id = '||(j->>'id'))::int = 0);
end $$;
reset role;
select * from r order by n;
rollback;
