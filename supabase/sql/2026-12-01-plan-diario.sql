-- 1-dic-2026 (pedido del usuario): el Plan de armado pasa de semanal a DIARIO.
-- La columna inv_plan.semana ahora guarda el día (se dejó el nombre para no tocar a quien la llama: p_semana = el día).
-- Lo que no se armó en un día pasa solo al día de hoy.
begin;
do $do$
declare d text; o text;
begin
  select pg_get_functiondef('public.inv_plan(text, date)'::regprocedure) into d; o := d;
  d := replace(d, 's date := date_trunc(''week'', coalesce(p_semana, current_date))::date; hoy date := date_trunc(''week'', current_date)::date;',
                  's date := coalesce(p_semana, current_date); hoy date := current_date;');
  if d = o then raise exception 'inv_plan no cambió'; end if; execute d;

  select pg_get_functiondef('public.inv_plan_poner(bigint, date)'::regprocedure) into d; o := d;
  d := replace(d, 's date := date_trunc(''week'', p_semana)::date;', 's date := p_semana;');
  d := replace(d, 'if s < date_trunc(''week'', current_date)::date then raise exception ''No se puede planear en una semana que ya pasó''; end if;',
                  'if s < current_date then raise exception ''No se puede planear en un día que ya pasó''; end if;');
  if d = o then raise exception 'inv_plan_poner no cambió'; end if; execute d;
end $do$;
comment on column logistica.inv_plan.semana is 'Día del plan (desde el 1-dic-2026 el plan es diario; antes era el lunes de la semana)';
commit;
