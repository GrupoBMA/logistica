-- 30-nov-2026, pedido del usuario: "Atrás" se llama "Parte trasera" y la cachucha es una opción de Toldo
-- (Toldo, Toldo corto o Cachucha; ya no van juntos). La característica Cachucha queda desactivada.
begin;
update logistica.inv_caracteristicas set nombre = 'Parte trasera' where nombre = 'Atrás';
update logistica.inv_opciones set caracteristica_id = (select id from logistica.inv_caracteristicas where nombre = 'Toldo')
 where nombre = 'Cachucha';
update logistica.inv_caracteristicas set activo = false where nombre = 'Cachucha';

-- La lectura del Drive usa los nombres nuevos; si dice toldo y cachucha, se deja el toldo y queda en las dudas
do $$
declare d text;
begin
  d := pg_get_functiondef('logistica.inv_leer_vehiculo(text)'::regprocedure);
  d := replace(d, '''Atrás|''', '''Parte trasera|''');
  d := replace(d, ', ''Cachucha|'' || case when cach then ''Cachucha'' else '''' end]', ']');
  d := replace(d, '  if hid = ''Sí'' and',
    '  if cach then if tol is null then tol := ''Cachucha''; else dudas := dudas || (''Dice '' || lower(tol) || '' y cachucha: se dejó '' || lower(tol)); end if; end if;' || chr(10) || '  if hid = ''Sí'' and');
  execute d;
end $$;
commit;

-- ¿Es especial? se pregunta otra vez en la orden (30-nov-2026): un vehículo marcado especial solo con nota también lo es
do $$ declare d text; o text;
begin
  select pg_get_functiondef(oid) into d from pg_proc where proname='inv_venta_guardar';
  o := d;
  d := replace(d, 'v_ops, (x->>''color_id'')::bigint, cardinality(v_adit) > 0, v_que', 'v_ops, (x->>''color_id'')::bigint, cardinality(v_adit) > 0 or coalesce((x->>''especial'')::boolean, false), v_que');
  if d = o then raise exception 'no cambió'; end if;
  execute d;
end $$;
