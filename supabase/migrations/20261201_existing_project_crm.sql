-- Migração aplicada ao projeto kgmbdsamqczrkcphopbd em 02/12/2026.
-- Aplicação autorizada pelo usuário; valide o ambiente antes de reutilizar.
-- Preserva imóveis, contas, contatos antigos e senhas do Supabase Auth.
-- Novas permissões: formulários inserem leads; equipe aprovada acessa seus
-- registros; administradores ativos gerenciam CRM e configurações.
-- Documentos ficam privados; perfis públicos exigem opção do titular.
-- Não cria nem eleva contas administrativas.
begin;
set local lock_timeout = '5s';

alter table public.admin_users
  add column if not exists phone text,
  add column if not exists cpf text,
  add column if not exists creci_uf text default 'SP',
  add column if not exists creci_type text default 'definitivo',
  add column if not exists city text,
  add column if not exists avatar_url text,
  add column if not exists creci_card_front text,
  add column if not exists creci_card_back text,
  add column if not exists bio text,
  add column if not exists rejection_reason text,
  add column if not exists correction_request text,
  add column if not exists terms_accepted boolean default false,
  add column if not exists terms_version text,
  add column if not exists public_profile_enabled boolean not null default false;
alter table public.admin_users drop constraint if exists admin_users_status_check;
alter table public.admin_users add constraint admin_users_status_check
  check (status in ('pending','active','approved','rejected','suspended'));

alter table public.properties
  add column if not exists category text,
  add column if not exists broker_id uuid references public.admin_users(id),
  add column if not exists broker_name text,
  add column if not exists broker_creci text,
  add column if not exists condo_fee numeric default 0,
  add column if not exists iptu numeric default 0,
  add column if not exists suites integer default 0,
  add column if not exists video_url text,
  add column if not exists tour_url text,
  add column if not exists gallery text[] default '{}',
  add column if not exists amenities text[] default '{}',
  add column if not exists moderation_status text default 'publicado';
alter table public.properties drop constraint if exists properties_status_check;
alter table public.properties add constraint properties_status_check
  check (status in ('rascunho','ativo','inativo','vendido','alugado'));

create table if not exists public.leads (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(btrim(name)) between 1 and 200),
  email text, phone text not null check (length(btrim(phone)) between 1 and 50),
  subject text check(length(subject)<=500), message text check(length(message)<=10000),
  property_id integer references public.properties(id) on delete set null,
  property_title text,
  broker_id uuid references public.admin_users(id) on delete set null,
  status text not null default 'novo'
    check (status in ('novo','em_contato','visita_agendada','proposta','fechado','perdido')),
  loss_reason text, notes text, history jsonb not null default '[]',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table if not exists public.visits (
  id uuid primary key default gen_random_uuid(),
  broker_id uuid references public.admin_users(id) on delete set null,
  property_id integer references public.properties(id) on delete set null,
  property_title text, client_name text not null, client_phone text not null,
  scheduled_date timestamptz not null,
  status text not null default 'agendada'
    check (status in ('agendada','realizada','cancelada')),
  notes text, created_at timestamptz not null default now()
);
create table if not exists public.commissions (
  id uuid primary key default gen_random_uuid(),
  broker_id uuid references public.admin_users(id) on delete set null,
  property_id integer references public.properties(id) on delete set null,
  property_title text not null, deal_value numeric not null check (deal_value >= 0),
  commission_rate numeric not null default 6 check (commission_rate between 0 and 100),
  commission_amount numeric not null check (commission_amount >= 0),
  status text not null default 'a_receber' check (status in ('a_receber','pago','processando')),
  closed_at date not null default current_date,
  created_at timestamptz not null default now()
);
create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid, user_name text, user_role text,
  action text not null, target_type text not null, target_id text,
  details jsonb not null default '{}',
  created_at timestamptz not null default now()
);
create table if not exists public.agency_settings (
  id uuid primary key default gen_random_uuid(),
  require_property_moderation boolean not null default true,
  default_commission_rate numeric not null default 6
    check (default_commission_rate between 0 and 100),
  lead_distribution_rule text not null default 'manual'
    check (lead_distribution_rule in ('manual','round_robin')),
  company_name text default '', company_creci text default '', company_cnpj text default '',
  company_phone text default '', company_whatsapp text default '',
  company_email text default '', company_address text default '',
  updated_at timestamptz not null default now()
);
-- Só inicializa parâmetros operacionais; não inventa dados empresariais.
insert into public.agency_settings(id)
select '00000000-0000-0000-0000-000000000001'::uuid
where not exists (select 1 from public.agency_settings);

create index if not exists crm_leads_broker_created on public.leads(broker_id,created_at desc);
create index if not exists crm_visits_broker_date on public.visits(broker_id,scheduled_date);
create index if not exists crm_commissions_broker on public.commissions(broker_id);
create index if not exists crm_properties_broker on public.properties(broker_id);

alter table public.agency_settings
  add column if not exists office_hours text default '',
  add column if not exists company_about text default '',
  add column if not exists privacy_retention text default '',
  add column if not exists instagram_url text default '',
  add column if not exists facebook_url text default '',
  add column if not exists linkedin_url text default '',
  add column if not exists youtube_url text default '';

-- Funções com proprietário do banco evitam recursão de RLS em admin_users.
-- Caminho de busca fixo; nenhum parâmetro permite escolher outro usuário.
create schema if not exists app_private;
revoke all on schema app_private from public;
grant usage on schema app_private to anon, authenticated;
create or replace function app_private.is_admin() returns boolean
language sql stable security definer set search_path = pg_catalog
as $$ select exists (
  select 1 from public.admin_users
  where id=auth.uid() and role='admin' and status in ('active','approved')
) $$;
create or replace function app_private.is_staff() returns boolean
language sql stable security definer set search_path = pg_catalog
as $$ select exists (
  select 1 from public.admin_users
  where id=auth.uid() and status in ('active','approved')
) $$;
revoke all on function app_private.is_admin() from public;
revoke all on function app_private.is_staff() from public;
grant execute on function app_private.is_admin() to anon, authenticated;
grant execute on function app_private.is_staff() to anon, authenticated;

-- Um corretor só altera os campos editáveis de seu próprio perfil.
create or replace function app_private.guard_profile() returns trigger
language plpgsql set search_path = pg_catalog as $$
declare editable text[] := array['name','phone','bio','city','avatar_url','public_profile_enabled'];
begin
  if current_user in ('postgres','supabase_admin','service_role') then
    return new;
  end if;
  if auth.uid()=old.id and (new.role is distinct from old.role or new.status is distinct from old.status) then
    raise exception 'Não altere seu próprio papel ou situação de acesso' using errcode='42501';
  end if;
  if app_private.is_admin() then
    if new.role='corretor' and new.status in ('active','approved') and old.status not in ('active','approved') then
      if nullif(btrim(new.creci),'') is null
        or not exists(select 1 from storage.objects o where o.bucket_id='broker-documents' and o.name=new.creci_card_front and o.name like new.id::text || '/creci/front-%')
        or not exists(select 1 from storage.objects o where o.bucket_id='broker-documents' and o.name=new.creci_card_back and o.name like new.id::text || '/creci/back-%') then
        raise exception 'Confira o CRECI e os dois documentos privados antes de aprovar' using errcode='23514';
      end if;
    end if;
    return new;
  end if;
  if old.status='pending' then
    editable := editable || array['creci','creci_uf','creci_type','creci_card_front','creci_card_back'];
    if (new.creci_card_front is not null and (new.creci_card_front not like new.id::text || '/creci/front-%' or position('..' in new.creci_card_front)>0))
      or (new.creci_card_back is not null and (new.creci_card_back not like new.id::text || '/creci/back-%' or position('..' in new.creci_card_back)>0)) then
      raise exception 'Use o armazenamento privado de documentos' using errcode='42501';
    end if;
  end if;
  if (to_jsonb(new) - editable) is distinct from (to_jsonb(old) - editable) then
    raise exception 'Alteração restrita à administração' using errcode='42501';
  end if;
  return new;
end $$;
revoke all on function app_private.guard_profile() from public;
create or replace trigger crm_guard_profile before update on public.admin_users
for each row execute function app_private.guard_profile();

-- A regra de moderação também é aplicada no servidor.
create or replace function app_private.guard_property() returns trigger
language plpgsql security definer set search_path = pg_catalog as $$
declare moderation_required boolean;
begin
  if auth.uid() is null or app_private.is_admin() then return new; end if;
  if not app_private.is_staff() then
    raise exception 'Perfil sem permissão para anúncios' using errcode='42501';
  end if;
  if tg_op='INSERT' then
    new.created_by := auth.uid();
    new.broker_id := auth.uid();
    new.featured := false;
  else
    new.created_by := old.created_by;
    new.broker_id := old.broker_id;
    new.featured := old.featured;
  end if;
  select s.require_property_moderation into moderation_required
    from public.agency_settings s order by s.id limit 1;
  if coalesce(moderation_required,true) then
    new.status := 'rascunho';
    new.moderation_status := 'em_revisao';
  end if;
  return new;
end $$;
revoke all on function app_private.guard_property() from public;
create or replace trigger crm_guard_property before insert or update on public.properties
for each row execute function app_private.guard_property();

-- O ator do log é obtido da sessão, e não do payload enviado pelo navegador.
create or replace function app_private.audit_actor() returns trigger
language plpgsql security definer set search_path = pg_catalog as $$
begin
  if auth.uid() is not null then
    select a.id,a.name,a.role into new.user_id,new.user_name,new.user_role
      from public.admin_users a where a.id=auth.uid();
    new.created_at := now();
  end if;
  return new;
end $$;
revoke all on function app_private.audit_actor() from public;
create or replace trigger crm_audit_actor before insert on public.audit_logs
for each row execute function app_private.audit_actor();

-- O valor calculado é confirmado pelo banco, mesmo se o payload for alterado.
create or replace function app_private.calculate_commission() returns trigger
language plpgsql set search_path = pg_catalog as $$
begin
  if new.deal_value::text in ('NaN','Infinity','-Infinity') or new.commission_rate::text in ('NaN','Infinity','-Infinity') then
    raise exception 'Valores de comissão inválidos' using errcode='23514';
  end if;
  new.deal_value := round(new.deal_value,2);
  new.commission_rate := round(new.commission_rate,2);
  new.commission_amount := round(new.deal_value * new.commission_rate / 100,2);
  return new;
end $$;
revoke all on function app_private.calculate_commission() from public;
create or replace trigger crm_calculate_commission before insert or update on public.commissions
for each row execute function app_private.calculate_commission();

alter table public.admin_users enable row level security;
alter table public.properties enable row level security;
alter table public.leads enable row level security;
alter table public.visits enable row level security;
alter table public.commissions enable row level security;
alter table public.audit_logs enable row level security;
alter table public.agency_settings enable row level security;

-- Substitui apenas as políticas históricas encontradas na inspeção.
drop policy if exists "Permitir insert público em admin_users" on public.admin_users;
drop policy if exists "Admin pode ver todos os usuários" on public.admin_users;
drop policy if exists "Admin pode atualizar usuários" on public.admin_users;
drop policy if exists "Todos podem ver propriedades" on public.properties;
drop policy if exists "Admin pode inserir propriedades" on public.properties;
drop policy if exists "Admin pode atualizar propriedades" on public.properties;
drop policy if exists "Admin pode deletar propriedades" on public.properties;
drop policy if exists "Admin pode ver leads" on public.contact_forms;
drop policy if exists "Admin pode atualizar leads" on public.contact_forms;
drop policy if exists "Admin pode ver inquiries" on public.property_inquiries;
drop policy if exists "Admin pode atualizar inquiries" on public.property_inquiries;

drop policy if exists crm_profiles_read on public.admin_users;
create policy crm_profiles_read on public.admin_users for select to authenticated using (id=auth.uid() or app_private.is_admin());
drop policy if exists crm_profiles_update on public.admin_users;
create policy crm_profiles_update on public.admin_users for update to authenticated using (id=auth.uid() or app_private.is_admin()) with check (id=auth.uid() or app_private.is_admin());
drop policy if exists crm_properties_read on public.properties;
create policy crm_properties_read on public.properties for select to anon, authenticated using (status='ativo' or app_private.is_admin() or (app_private.is_staff() and (created_by=auth.uid() or broker_id=auth.uid())));
drop policy if exists crm_properties_insert on public.properties;
create policy crm_properties_insert on public.properties for insert to authenticated with check (app_private.is_staff() and (app_private.is_admin() or created_by=auth.uid()));
drop policy if exists crm_properties_update on public.properties;
create policy crm_properties_update on public.properties for update to authenticated using (app_private.is_admin() or (app_private.is_staff() and (created_by=auth.uid() or broker_id=auth.uid()))) with check (app_private.is_admin() or (app_private.is_staff() and (created_by=auth.uid() or broker_id=auth.uid())));
drop policy if exists crm_properties_delete on public.properties;
create policy crm_properties_delete on public.properties for delete to authenticated using (app_private.is_admin() or (app_private.is_staff() and created_by=auth.uid()));
drop policy if exists crm_leads_public_insert on public.leads;
create policy crm_leads_public_insert on public.leads for insert to anon, authenticated with check (broker_id is null and status='novo' and notes is null and loss_reason is null);
drop policy if exists crm_leads_read on public.leads;
create policy crm_leads_read on public.leads for select to authenticated using (app_private.is_admin() or (app_private.is_staff() and broker_id=auth.uid()));
drop policy if exists crm_leads_update on public.leads;
create policy crm_leads_update on public.leads for update to authenticated using (app_private.is_admin() or (app_private.is_staff() and broker_id=auth.uid())) with check (app_private.is_admin() or (app_private.is_staff() and broker_id=auth.uid()));
drop policy if exists crm_visits_read on public.visits;
create policy crm_visits_read on public.visits for select to authenticated using (app_private.is_admin() or (app_private.is_staff() and broker_id=auth.uid()));
drop policy if exists crm_visits_insert on public.visits;
create policy crm_visits_insert on public.visits for insert to authenticated with check (app_private.is_admin() or (app_private.is_staff() and broker_id=auth.uid()));
drop policy if exists crm_visits_update on public.visits;
create policy crm_visits_update on public.visits for update to authenticated using (app_private.is_admin() or (app_private.is_staff() and broker_id=auth.uid())) with check (app_private.is_admin() or (app_private.is_staff() and broker_id=auth.uid()));
drop policy if exists crm_commissions_read on public.commissions;
create policy crm_commissions_read on public.commissions for select to authenticated using (app_private.is_admin() or (app_private.is_staff() and broker_id=auth.uid()));
drop policy if exists crm_commissions_insert on public.commissions;
create policy crm_commissions_insert on public.commissions for insert to authenticated with check (app_private.is_admin());
drop policy if exists crm_commissions_update on public.commissions;
create policy crm_commissions_update on public.commissions for update to authenticated using (app_private.is_admin()) with check (app_private.is_admin());
drop policy if exists crm_audit_read on public.audit_logs;
create policy crm_audit_read on public.audit_logs for select to authenticated using (app_private.is_admin());
drop policy if exists crm_audit_insert on public.audit_logs;
create policy crm_audit_insert on public.audit_logs for insert to authenticated with check (app_private.is_staff() and user_id=auth.uid());
drop policy if exists crm_settings_read on public.agency_settings;
create policy crm_settings_read on public.agency_settings for select to authenticated using (app_private.is_staff());
drop policy if exists crm_settings_insert on public.agency_settings;
create policy crm_settings_insert on public.agency_settings for insert to authenticated with check (app_private.is_admin());
drop policy if exists crm_settings_update on public.agency_settings;
create policy crm_settings_update on public.agency_settings for update to authenticated using (app_private.is_admin()) with check (app_private.is_admin());
drop policy if exists crm_legacy_contacts_read on public.contact_forms;
create policy crm_legacy_contacts_read on public.contact_forms for select to authenticated using (app_private.is_admin());
drop policy if exists crm_legacy_contacts_update on public.contact_forms;
create policy crm_legacy_contacts_update on public.contact_forms for update to authenticated using (app_private.is_admin()) with check (app_private.is_admin());
drop policy if exists crm_legacy_inquiries_read on public.property_inquiries;
create policy crm_legacy_inquiries_read on public.property_inquiries for select to authenticated using (app_private.is_admin());
drop policy if exists crm_legacy_inquiries_update on public.property_inquiries;
create policy crm_legacy_inquiries_update on public.property_inquiries for update to authenticated using (app_private.is_admin()) with check (app_private.is_admin());

-- Privilégios SQL são explícitos; RLS decide quais registros cada sessão vê.
revoke all on public.leads,public.visits,public.commissions,public.audit_logs,public.agency_settings from anon,authenticated;
grant insert on public.leads to anon,authenticated;
grant select,update on public.leads to authenticated;
grant select,insert,update on public.visits,public.commissions to authenticated;
grant select,insert on public.audit_logs to authenticated;
grant select,insert,update on public.agency_settings to authenticated;
revoke all on public.admin_users from anon,authenticated;
-- CPF e hashes legados permanecem no banco, sem leitura/alteração pelo frontend.
grant select(id,email,name,role,status,creci,creci_uf,creci_type,phone,city,avatar_url,bio,public_profile_enabled,creci_card_front,creci_card_back,correction_request,rejection_reason,created_at,approved_at,approved_by,terms_accepted,terms_version) on public.admin_users to authenticated;
grant update(name,role,status,creci,creci_uf,creci_type,phone,city,avatar_url,bio,public_profile_enabled,creci_card_front,creci_card_back,correction_request,rejection_reason,approved_at,approved_by,terms_accepted,terms_version) on public.admin_users to authenticated;
revoke all on public.properties from anon,authenticated;
grant select on public.properties to anon;
grant select,insert,update,delete on public.properties to authenticated;
grant usage,select on sequence public.properties_id_seq to authenticated;

-- Perfil criado pelo servidor. Metadados não podem escolher papel ou aprovação.
create or replace function app_private.provision_broker() returns trigger
language plpgsql security definer set search_path = pg_catalog as $$
begin
  insert into public.admin_users(id,email,password_hash,name,role,status,phone,city,creci,creci_uf,creci_type,terms_accepted,terms_version)
  values(new.id,new.email,'managed_by_supabase_auth',
    coalesce(nullif(left(btrim(new.raw_user_meta_data->>'name'),200),''),split_part(new.email,'@',1)),
    'corretor','pending',left(new.raw_user_meta_data->>'phone',30),left(new.raw_user_meta_data->>'city',120),
    left(new.raw_user_meta_data->>'creci',30),
    case when new.raw_user_meta_data->>'creci_uf' ~ '^[A-Z]{2}$' then new.raw_user_meta_data->>'creci_uf' else 'SP' end,
    case when new.raw_user_meta_data->>'creci_type'='provisorio' then 'provisorio' else 'definitivo' end,
    coalesce(new.raw_user_meta_data->>'terms_accepted','false')='true',left(new.raw_user_meta_data->>'terms_version',30))
  on conflict(id) do nothing;
  return new;
end $$;
revoke all on function app_private.provision_broker() from public;
create or replace trigger crm_provision_broker after insert on auth.users
for each row when (new.email is not null) execute function app_private.provision_broker();

-- Contas Auth já existentes sem perfil recebem somente o papel pendente.
-- Os três perfis ligados existentes não são sobrescritos nem promovidos.
insert into public.admin_users(id,email,password_hash,name,role,status)
select u.id,u.email,'managed_by_supabase_auth',
  coalesce(nullif(left(btrim(u.raw_user_meta_data->>'name'),200),''),split_part(u.email,'@',1)),
  'corretor','pending'
from auth.users u where u.email is not null
and not exists(select 1 from public.admin_users a where a.id=u.id or lower(a.email)=lower(u.email))
on conflict do nothing;

-- Apenas os dados empresariais públicos ficam disponíveis sem login.
create or replace function public.public_agency_info() returns jsonb
language sql stable security definer set search_path = pg_catalog as $$
select jsonb_build_object('company_name',s.company_name,'company_creci',s.company_creci,
 'company_cnpj',s.company_cnpj,'company_phone',s.company_phone,'company_whatsapp',s.company_whatsapp,
 'company_email',s.company_email,'company_address',s.company_address,'office_hours',s.office_hours,
 'company_about',s.company_about,'privacy_retention',s.privacy_retention,'instagram_url',s.instagram_url,
 'facebook_url',s.facebook_url,'linkedin_url',s.linkedin_url,'youtube_url',s.youtube_url)
from public.agency_settings s order by s.id limit 1
$$;
revoke all on function public.public_agency_info() from public;
grant execute on function public.public_agency_info() to anon,authenticated;

create or replace view public.public_brokers with (security_barrier=true) as
select id,name,phone,city,creci,creci_uf,bio,avatar_url from public.admin_users
where role in ('corretor','admin') and status in ('active','approved') and public_profile_enabled;
revoke all on public.public_brokers from public,anon,authenticated;
grant select on public.public_brokers to anon,authenticated;

-- Distribuição executada após a inserção pública validada pelo RLS.
create or replace function app_private.assign_lead() returns trigger
language plpgsql security definer set search_path = pg_catalog as $$
declare responsible uuid; rule text;
begin
  if new.broker_id is not null then return new; end if;
  perform pg_advisory_xact_lock(1730119);
  if new.property_id is not null then
    select a.id into responsible from public.properties p join public.admin_users a
      on a.id=coalesce(p.broker_id,p.created_by)
      where p.id=new.property_id and a.status in ('active','approved');
  end if;
  if responsible is null then
    select s.lead_distribution_rule into rule from public.agency_settings s order by s.id limit 1;
    if rule='round_robin' then
      select a.id into responsible from public.admin_users a
      where a.role='corretor' and a.status in ('active','approved')
      order by coalesce((select max(l.created_at) from public.leads l where l.broker_id=a.id),'-infinity'::timestamptz),a.id limit 1;
    end if;
  end if;
  if responsible is not null then update public.leads set broker_id=responsible where id=new.id; end if;
  return new;
end $$;
revoke all on function app_private.assign_lead() from public;
create or replace trigger crm_assign_lead after insert on public.leads
for each row execute function app_private.assign_lead();

-- Histórico público é produzido pelo servidor, sem objetos que possam
-- quebrar a interface administrativa ou fingir anotações de profissionais.
create or replace function app_private.initial_lead_history() returns trigger
language plpgsql set search_path = pg_catalog as $$
begin
  if auth.role() in ('anon','authenticated') then
    new.history := jsonb_build_array(jsonb_build_object('date',now(),'status','novo','note','Contato recebido pelo site'));
  end if;
  return new;
end $$;
revoke all on function app_private.initial_lead_history() from public;
create or replace trigger crm_initial_lead_history before insert on public.leads
for each row execute function app_private.initial_lead_history();
create or replace function app_private.valid_lead_history(value jsonb) returns boolean
language sql immutable set search_path = pg_catalog as $$
select case when jsonb_typeof(value)<>'array' then false else not exists(
 select 1 from jsonb_array_elements(value) entry where jsonb_typeof(entry)<>'object'
 or jsonb_typeof(entry->'note') not in ('string','null')
 or jsonb_typeof(entry->'by') not in ('string','null')
 or jsonb_typeof(entry->'date') not in ('string','null')
 or jsonb_typeof(entry->'status') not in ('string','null')
) end
$$;
revoke all on function app_private.valid_lead_history(jsonb) from public;
grant execute on function app_private.valid_lead_history(jsonb) to anon,authenticated;
alter table public.leads drop constraint if exists crm_lead_history_shape;
alter table public.leads add constraint crm_lead_history_shape check(app_private.valid_lead_history(history));

-- Buckets novos: não altera nem publica arquivos de buckets históricos.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values
 ('property-photos','property-photos',true,10485760,array['image/jpeg','image/png','image/webp']),
 ('broker-documents','broker-documents',false,5242880,array['image/jpeg','image/png','image/webp','application/pdf'])
on conflict(id) do nothing;
do $$ begin
  if exists(select 1 from storage.buckets where id='broker-documents' and public)
     or exists(select 1 from storage.buckets where id='property-photos' and not public) then
    raise exception 'Há bucket existente com visibilidade diferente. Revise antes de prosseguir.';
  end if;
end $$;
drop policy if exists crm_photos_read on storage.objects;
create policy crm_photos_read on storage.objects for select to anon,authenticated
using(bucket_id='property-photos');
drop policy if exists crm_photos_insert on storage.objects;
create policy crm_photos_insert on storage.objects for insert to authenticated
with check(bucket_id='property-photos' and app_private.is_staff()
  and (storage.foldername(name))[1] in ('properties','avatars')
  and (storage.foldername(name))[2]=auth.uid()::text);
drop policy if exists crm_documents_read on storage.objects;
create policy crm_documents_read on storage.objects for select to authenticated
using(bucket_id='broker-documents' and ((storage.foldername(name))[1]=auth.uid()::text or app_private.is_admin()));
drop policy if exists crm_documents_insert on storage.objects;
create policy crm_documents_insert on storage.objects for insert to authenticated
with check(bucket_id='broker-documents' and (storage.foldername(name))[1]=auth.uid()::text
  and (storage.foldername(name))[2]='creci'
  and exists(select 1 from public.admin_users a where a.id=auth.uid() and a.status='pending'));

-- Políticas restritivas impedem que políticas antigas globais liberem os
-- buckets novos. Fotos legadas continuam legíveis; mutações nos buckets antigos
-- property-images/new ficam reservadas à manutenção autenticada no servidor.
drop policy if exists crm_storage_read_guard on storage.objects;
create policy crm_storage_read_guard on storage.objects as restrictive for select to anon,authenticated
using(bucket_id not in ('property-photos','broker-documents') or bucket_id='property-photos'
  or (bucket_id='broker-documents' and ((storage.foldername(name))[1]=auth.uid()::text or app_private.is_admin())));
drop policy if exists crm_storage_insert_guard on storage.objects;
create policy crm_storage_insert_guard on storage.objects as restrictive for insert to anon,authenticated
with check(bucket_id not in ('property-photos','broker-documents','property-images','new')
 or (bucket_id='property-photos' and app_private.is_staff()
   and (storage.foldername(name))[1] in ('properties','avatars') and (storage.foldername(name))[2]=auth.uid()::text)
 or (bucket_id='broker-documents' and (storage.foldername(name))[1]=auth.uid()::text
   and (storage.foldername(name))[2]='creci' and exists(select 1 from public.admin_users a where a.id=auth.uid() and a.status='pending')));
drop policy if exists crm_storage_update_guard on storage.objects;
create policy crm_storage_update_guard on storage.objects as restrictive for update to anon,authenticated
using(bucket_id not in ('property-photos','broker-documents','property-images','new')) with check(bucket_id not in ('property-photos','broker-documents','property-images','new'));
drop policy if exists crm_storage_delete_guard on storage.objects;
create policy crm_storage_delete_guard on storage.objects as restrictive for delete to anon,authenticated
using(bucket_id not in ('property-photos','broker-documents','property-images','new'));

-- Copia contatos históricos para o CRM sem apagar ou sobrescrever originais.
-- "Resolvido" não prova negócio fechado: entra como em_contato, com o
-- status original preservado no histórico. IDs tornam a importação idempotente.
do $$ begin
  if exists(select 1 from public.contact_forms where length(btrim(name)) not between 1 and 200 or length(btrim(phone)) not between 1 and 50 or length(subject)>500 or length(message)>10000)
    or exists(select 1 from public.property_inquiries where length(btrim(name)) not between 1 and 200 or length(btrim(phone)) not between 1 and 50 or length(message)>10000) then
    raise exception 'Há contatos históricos fora dos limites do novo CRM. Revise antes de importar; nenhum original foi alterado.';
  end if;
end $$;
insert into public.leads(id,name,email,phone,subject,message,status,created_at,updated_at,history)
select c.id,c.name,c.email,c.phone,c.subject,c.message,
 case when c.status='resolvido' then 'em_contato' else 'novo' end,
 coalesce(c.created_at,now()),coalesce(c.created_at,now()),
 jsonb_build_array(jsonb_build_object('date',now(),'by','Importação','note','Registro histórico de contato','source','contact_forms','legacy_status',c.status))
from public.contact_forms c on conflict(id) do nothing;
insert into public.leads(id,name,email,phone,subject,message,property_id,property_title,status,created_at,updated_at,history)
select c.id,c.name,c.email,c.phone,'Interesse histórico no imóvel #' || c.property_id::text,c.message,p.id,p.title,
 case when c.status='resolvido' then 'em_contato' else 'novo' end,
 coalesce(c.created_at,now()),coalesce(c.created_at,now()),
 jsonb_build_array(jsonb_build_object('date',now(),'by','Importação','note','Registro histórico de interesse em imóvel','source','property_inquiries','legacy_status',c.status,'legacy_property_id',c.property_id))
from public.property_inquiries c left join public.properties p on p.id=c.property_id on conflict(id) do nothing;

notify pgrst, 'reload schema';
commit;
