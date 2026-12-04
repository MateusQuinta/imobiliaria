-- Após CRM. Produção exige aprovação específica.
-- As fotos continuam públicas por URL; listar pastas/objetos exige equipe
-- ativa e pasta própria (ou administração). Não transforma fotos em anexos
-- privados nem modifica objetos, uploads, exclusões ou buckets legados.
begin;
set local lock_timeout = '5s';
drop policy if exists crm_photos_read on storage.objects;
create policy crm_photos_read on storage.objects for select to authenticated
using(bucket_id='property-photos' and (app_private.is_admin() or
  (app_private.is_staff() and (storage.foldername(name))[1] in ('properties','avatars')
   and (storage.foldername(name))[2]=auth.uid()::text)));
-- Uma política permissiva legada não pode reabrir a listagem deste bucket.
drop policy if exists crm_photos_listing_guard on storage.objects;
create policy crm_photos_listing_guard on storage.objects as restrictive
for select to anon,authenticated
using(bucket_id<>'property-photos' or app_private.is_admin() or
  (app_private.is_staff() and (storage.foldername(name))[1] in ('properties','avatars')
   and (storage.foldername(name))[2]=auth.uid()::text));
commit;
