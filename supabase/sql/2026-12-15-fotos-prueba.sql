-- Fotos de la página de pruebas de Operaciones (15-dic-2026): las revisiones de las tablets suben sus fotos aquí.
-- Lugar privado; solo lo leen y suben las cuentas de logistica.usuarios (public.logistica_acceso()).
-- Borrar todo lo de prueba: delete from storage.objects where bucket_id = 'prueba-fotos';
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('prueba-fotos', 'prueba-fotos', false, 5242880, array['image/jpeg'])
on conflict (id) do nothing;

create policy prueba_fotos_leer on storage.objects for select to authenticated
  using (bucket_id = 'prueba-fotos' and public.logistica_acceso());
create policy prueba_fotos_subir on storage.objects for insert to authenticated
  with check (bucket_id = 'prueba-fotos' and public.logistica_acceso());
