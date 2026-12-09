-- 9-dic-2026: vuelve la sucursal de venta en la orden (pedido del usuario: las remisiones se repiten y con la sucursal se
-- distinguen, ZAP-153). Las que no tienen (las del Drive) se muestran con el vendedor: "153 · Juan".
-- La regla de no repetir sigue siendo vendedor + remisión.

create or replace function public.inv_venta_guardar(p jsonb, p_motivo text default null::text) returns jsonb
 language plpgsql security definer set search_path to ''
as $function$
declare u logistica.usuarios := logistica.inv_yo(); v_id bigint := (p->>'id')::bigint; b text; antes jsonb; x jsonb; i int; n int := 0;
  v_rem text := btrim(coalesce(p->>'remision','')); v_ops bigint[]; v_adit bigint[]; v_nota text; v_que text; v_bod text; v_tipo text;
  v_cp text := nullif(regexp_replace(coalesce(p->>'cp',''), '\s', '', 'g'), ''); v_suc text;
begin
  b := logistica.inv_bodega_escribe(u, p->>'bodega');
  if v_id is not null then select tipo, remision, sucursal into v_tipo, v_rem, v_suc from logistica.inv_ventas where id = v_id and estado = 'activa'
    ; if v_tipo = 'cliente' then v_rem := btrim(coalesce(p->>'remision','')); end if;
  else v_tipo := coalesce(nullif(p->>'tipo',''), 'cliente'); end if;
  if v_tipo is null or v_tipo not in ('cliente','showroom','existencia') then raise exception 'Escoge para quién es la orden'; end if;
  if (p->>'fecha') is null then raise exception 'Escribe la fecha'; end if;
  if v_tipo = 'cliente' then
    if v_rem = '' then raise exception 'Escribe la remisión'; end if;
    if nullif(btrim(coalesce(p->>'vendedor','')), '') is null then raise exception 'Escribe el vendedor'; end if;
    if nullif(btrim(coalesce(p->>'destino','')), '') is null then raise exception 'Escribe el destino'; end if;
    if v_cp is not null and v_cp !~ '^[0-9]{5}$' then raise exception 'El código postal lleva 5 números'; end if;
    -- Sucursal de venta (volvió el 9-dic-2026): obligatoria en una orden nueva; al corregir una que no tiene (las del Drive) se puede dejar vacía
    if nullif(p->>'sucursal','') is not null then
      if p->>'sucursal' not in ('ZAP','GDL','AGS','MLM','TEP','NAU','TIJ','PUE','QRO','MAZ','LPZ') then raise exception 'Escoge la sucursal de venta'; end if;
      v_suc := p->>'sucursal';
    elsif v_id is null then raise exception 'Escoge la sucursal de venta';
    end if;
    if exists (select 1 from logistica.inv_ventas where upper(btrim(remision)) = upper(v_rem)
               and upper(btrim(coalesce(vendedor, ''))) = upper(btrim(p->>'vendedor'))
               and estado <> 'anulada' and id is distinct from v_id) then
      raise exception 'Esa remisión ya está registrada con ese vendedor';
    end if;
  else v_suc := null;
  end if;
  if v_id is null and jsonb_array_length(coalesce(p->'vehiculos','[]')) = 0 then raise exception 'Agrega al menos un vehículo'; end if;
  for x in select * from jsonb_array_elements(coalesce(p->'vehiculos','[]')) loop
    if not exists (select 1 from logistica.inv_colores where id = (x->>'color_id')::bigint) then raise exception 'Escoge el color'; end if;
    if coalesce((x->>'cantidad')::int, 0) < 1 then raise exception 'La cantidad debe ser 1 o más'; end if;
    perform logistica.inv_validar_vehiculo((x->>'modelo_id')::bigint,
      array(select e::bigint from jsonb_array_elements_text(coalesce(x->'opciones','[]')) e),
      array(select e::bigint from jsonb_array_elements_text(coalesce(x->'aditamentos','[]')) e), true);
    n := n + (x->>'cantidad')::int;
  end loop;
  if n > 60 then raise exception 'Son demasiados vehículos para una orden'; end if;

  if v_id is null then
    if v_tipo in ('showroom','existencia') then v_rem := case when v_tipo = 'existencia' then 'EX-' else 'SR-' end || nextval('logistica.inv_showroom_folio'); end if;
    insert into logistica.inv_ventas (bodega, remision, fecha, vendedor, destino, tipo_destino, cp, tipo, sucursal)
    values (b, v_rem, (p->>'fecha')::date,
      case when v_tipo = 'cliente' then btrim(p->>'vendedor') end, case when v_tipo = 'cliente' then btrim(p->>'destino') end,
      case when v_tipo = 'cliente' then nullif(p->>'tipo_destino','') end, case when v_tipo = 'cliente' then v_cp end, v_tipo, v_suc)
    returning id into v_id;
  else
    select v.bodega, to_jsonb(v) || jsonb_build_object('vehiculos', (select jsonb_agg(to_jsonb(un) order by un.parte) from logistica.inv_venta_unidades un where un.venta_id = v.id))
      into v_bod, antes from logistica.inv_ventas v where v.id = v_id and v.estado = 'activa';
    if antes is null or (u.rol = 'bodega' and v_bod <> u.bodega) then raise exception 'Esa orden no existe'; end if;
    if nullif(btrim(p_motivo), '') is null then raise exception 'Escribe el motivo del cambio'; end if;
    update logistica.inv_ventas set remision = v_rem, fecha = (p->>'fecha')::date, sucursal = v_suc,
      vendedor = case when v_tipo = 'cliente' then btrim(p->>'vendedor') end, destino = case when v_tipo = 'cliente' then btrim(p->>'destino') end,
      tipo_destino = case when v_tipo = 'cliente' then nullif(p->>'tipo_destino','') end, cp = case when v_tipo = 'cliente' then v_cp end
    where id = v_id;
  end if;

  if p ? 'vehiculos' and jsonb_array_length(p->'vehiculos') > 0 then
    if exists (select 1 from logistica.inv_vehiculos where venta_id = v_id) then
      raise exception 'Ya hay vehículos de esta orden en producción: solo se pueden corregir los datos de la orden';
    end if;
    delete from logistica.inv_venta_unidades where venta_id = v_id;
    n := 0;
    for x in select * from jsonb_array_elements(p->'vehiculos') loop
      select logistica.inv_ordenar(array_agg(y::bigint)) into v_ops from jsonb_array_elements_text(coalesce(x->'opciones','[]')) y;
      v_ops := coalesce(v_ops, '{}');
      select coalesce(array_agg(y::bigint order by y::bigint), '{}') into v_adit from jsonb_array_elements_text(coalesce(x->'aditamentos','[]')) y;
      v_nota := nullif(btrim(coalesce(x->>'nota','')), '');
      select nullif(concat_ws(' · ', string_agg(o.nombre, ' · ' order by c.orden), v_nota), '') into v_que
        from logistica.inv_opciones o join logistica.inv_caracteristicas c on c.id = o.caracteristica_id where o.id = any(v_adit);
      for i in 1 .. (x->>'cantidad')::int loop
        n := n + 1;
        insert into logistica.inv_venta_unidades (venta_id, parte, modelo_id, opciones, color_id, especial, especial_que, aditamentos, nota, esperando)
        values (v_id, n, (x->>'modelo_id')::bigint, v_ops, (x->>'color_id')::bigint, cardinality(v_adit) > 0 or coalesce((x->>'especial')::boolean, false), v_que, v_adit, v_nota,
          coalesce((x->>'esperando')::boolean, false));
      end loop;
    end loop;
  end if;

  perform logistica.inv_anotar(case when antes is null then 'alta' else 'edicion' end, 'ventas', v_id, coalesce(v_bod, b), antes,
    (select to_jsonb(v) || jsonb_build_object('vehiculos', (select jsonb_agg(to_jsonb(un) order by un.parte) from logistica.inv_venta_unidades un where un.venta_id = v.id))
     from logistica.inv_ventas v where v.id = v_id), p_motivo);
  return jsonb_build_object('id', v_id, 'remision', v_rem);
end $function$;
