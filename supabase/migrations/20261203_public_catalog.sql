-- Aplicar após a migração CRM. Produção exige aprovação específica.
-- O catálogo tem uma projeção explícita: número, complemento, CEP e campos
-- operacionais continuam na tabela privada. Rua/bairro/cidade são públicos.
begin;
set local lock_timeout = '5s';

create or replace view public.property_catalog
with (security_barrier=true) as
select id,title,type,category,price_num,price_display,city,neighborhood,address,
       beds,suites,baths,parking,area,condo_fee,iptu,status,moderation_status,
       featured,description,video_url,tour_url,image,gallery,tags,amenities,
       broker_name,broker_creci,created_at,coalesce(broker_id,created_by) as broker_id
from public.properties
where status='ativo' and coalesce(moderation_status,'publicado')='publicado';
-- Esta view usa deliberadamente o proprietário da view para ler a projeção
-- pública através da RLS privada. Não adicionar colunas via SELECT *.
alter view public.property_catalog owner to postgres;
revoke all on public.property_catalog from public,anon,authenticated;
grant select on public.property_catalog to anon,authenticated;

revoke select on public.properties from public,anon;
drop policy if exists crm_properties_read on public.properties;
create policy crm_properties_read on public.properties for select to authenticated
using (app_private.is_admin() or (app_private.is_staff() and
       (created_by=auth.uid() or broker_id=auth.uid())));
-- Uma política permissiva legada não pode reabrir a tabela inteira.
drop policy if exists crm_properties_private_read on public.properties;
create policy crm_properties_private_read on public.properties as restrictive
for select to anon,authenticated
using (app_private.is_admin() or (app_private.is_staff() and
       (created_by=auth.uid() or broker_id=auth.uid())));
commit;
