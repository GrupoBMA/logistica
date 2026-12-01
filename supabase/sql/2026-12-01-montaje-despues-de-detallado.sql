-- 1-dic-2026 (pedido del usuario): los especiales pasan a Montaje DESPUÉS de Detallado y pintura.
-- Antes: Revisión (o Reparación) → Montaje → Detallado → Revisión final.
-- Ahora: Revisión (o Reparación) → Detallado y pintura → Montaje (solo especiales) → Revisión final → Listo.
-- inv_vehiculo_avanzar e inv_vehiculo_regresar no cambian: usan estas dos funciones, y siguen marcando el conjunto
-- del taller como 'montado' al salir de Montaje y regresándolo a 'listo' al volver a Montaje.
begin;
create or replace function logistica.inv_siguiente(p_etapa text, p_especial boolean) returns text
language sql immutable set search_path = '' as $$
  select case p_etapa
    when 'armado' then 'revision'
    when 'revision' then 'detallado'
    when 'reparacion' then 'detallado'
    when 'detallado' then case when p_especial then 'montaje' else 'revision_final' end
    when 'montaje' then 'revision_final'
    when 'herreria' then 'forrado'          -- de antes del taller
    when 'forrado' then 'detallado'
    when 'revision_final' then 'listo'
  end $$;
create or replace function logistica.inv_anterior(p_etapa text, p_especial boolean) returns text
language sql immutable set search_path = '' as $$
  select case p_etapa
    when 'revision' then 'armado'
    when 'reparacion' then 'revision'
    when 'detallado' then 'revision'
    when 'montaje' then 'detallado'
    when 'herreria' then 'revision'
    when 'forrado' then 'herreria'
    when 'revision_final' then case when p_especial then 'montaje' else 'detallado' end
    when 'listo' then 'revision_final'
  end $$;
commit;
