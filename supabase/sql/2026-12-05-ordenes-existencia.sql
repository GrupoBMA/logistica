-- 5-dic-2026: órdenes "para existencia" (pedido del usuario). Desde el Plan de armado se puede planear armar
-- para showroom o para existencia sin que haya un cliente. Son órdenes como las de showroom (sin remisión, vendedor
-- ni destino) con tipo 'existencia'; su folio interno es EX-n (no se muestra: la app pone la etiqueta "Existencia").
alter table logistica.inv_ventas drop constraint if exists inv_ventas_tipo_check;
alter table logistica.inv_ventas add constraint inv_ventas_tipo_check check (tipo in ('cliente', 'showroom', 'existencia'));
alter table logistica.inv_vehiculos drop constraint if exists inv_vehiculos_para_check;
alter table logistica.inv_vehiculos add constraint inv_vehiculos_para_check check (para in ('venta', 'showroom', 'existencia'));

-- Se cambian solo las líneas que conocen los tipos, sobre la definición viva de cada función
do $$
declare d text;
begin
  d := pg_get_functiondef('public.inv_venta_guardar(jsonb,text)'::regprocedure);
  if position('''existencia''' in d) = 0 then
    d := replace(d, 'v_tipo not in (''cliente'',''showroom'')', 'v_tipo not in (''cliente'',''showroom'',''existencia'')');
    d := replace(d, 'if v_tipo = ''showroom'' then v_rem := ''SR-'' || nextval(''logistica.inv_showroom_folio''); end if;',
                    'if v_tipo in (''showroom'',''existencia'') then v_rem := case when v_tipo = ''existencia'' then ''EX-'' else ''SR-'' end || nextval(''logistica.inv_showroom_folio''); end if;');
    if position('''EX-''' in d) = 0 then raise exception 'No se pudo cambiar inv_venta_guardar'; end if;
    execute d;
  end if;
  d := pg_get_functiondef('public.inv_produccion_entrar(jsonb)'::regprocedure);
  if position('''existencia''' in d) = 0 then
    d := replace(d, 'case when v.tipo = ''showroom'' then ''showroom'' else ''venta'' end', 'case when v.tipo in (''showroom'',''existencia'') then v.tipo else ''venta'' end');
    if position('''existencia''' in d) = 0 then raise exception 'No se pudo cambiar inv_produccion_entrar'; end if;
    execute d;
  end if;
end $$;
