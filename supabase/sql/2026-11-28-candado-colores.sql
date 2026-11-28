-- 28-nov-2026 (pedido del usuario): candados de colores
-- 1) Recibir contenedor: no puede haber más colores que vehículos (1 vehículo con 2 colores es un error).
-- 2) Revisión: cada color que dice la hoja debe tener al menos un vehículo contado
--    (si la hoja dice 10 azules y blancos, no se puede guardar 10 blancos y 0 azules).
do $$
declare f text;
begin
  f := pg_get_functiondef('public.inv_contenedor_guardar(jsonb,text)'::regprocedure);
  if f !~ 'más colores que vehículos' then
    f := replace(f, $a$if cardinality(v_cols) = 0 then raise exception 'Escoge al menos un color'; end if;$a$,
      $a$if cardinality(v_cols) = 0 then raise exception 'Escoge al menos un color'; end if;
    if cardinality(v_cols) > (x->>'cantidad')::int then
      raise exception 'Pusiste % colores para % vehículos: no puede haber más colores que vehículos', cardinality(v_cols), (x->>'cantidad')::int;
    end if;$a$);
    if f !~ 'más colores que vehículos' then raise exception 'No se pudo cambiar inv_contenedor_guardar'; end if;
    execute f;
  end if;

  f := pg_get_functiondef('public.inv_revision_guardar(bigint,jsonb,text)'::regprocedure);
  if f !~ 'Cada color que dice la hoja' then
    f := replace(f, $a$    update logistica.inv_renglones set contados = (select sum(contados) from logistica.inv_renglon_colores where renglon_id = v_ren) where id = v_ren;$a$,
      $a$    if exists (select 1 from logistica.inv_renglones r, unnest(r.colores) k(color_id) where r.id = v_ren
               and not exists (select 1 from logistica.inv_renglon_colores rc where rc.renglon_id = v_ren and rc.color_id = k.color_id and rc.contados > 0)) then
      raise exception 'Cada color que dice la hoja debe tener al menos un vehículo contado';
    end if;
    update logistica.inv_renglones set contados = (select sum(contados) from logistica.inv_renglon_colores where renglon_id = v_ren) where id = v_ren;$a$);
    if f !~ 'Cada color que dice la hoja' then raise exception 'No se pudo cambiar inv_revision_guardar'; end if;
    execute f;
  end if;
end $$;
