-- Proposta para o projeto existente kgmbdsamqczrkcphopbd.
-- NÃO EXECUTADO. Requer revisão e confirmação antes de aplicar no banco real.
-- Preserva imóveis, contas, contatos antigos e senhas do Supabase Auth.
-- Novas permissões: formulários inserem leads; equipe aprovada acessa seus
-- registros; administradores ativos gerenciam CRM e configurações.
-- Não libera documentos CRECI nem cria/eleva contas administrativas.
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
  add column if not exists terms_accepted boolean default false;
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
  subject text, message text,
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
begin
  if current_user in ('postgres','supabase_admin','service_role') or app_private.is_admin() then
    return new;
  end if;
  if (to_jsonb(new) - array['name','phone','bio','city','avatar_url'])
     is distinct from (to_jsonb(old) - array['name','phone','bio','city','avatar_url']) then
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
revoke insert,delete on public.admin_users from anon,authenticated;
revoke all on public.admin_users from anon;
grant select,update on public.admin_users to authenticated;
revoke all on public.properties from anon,authenticated;
grant select on public.properties to anon;
grant select,insert,update,delete on public.properties to authenticated;
grant usage,select on sequence public.properties_id_seq to authenticated;

-- Não migra contatos antigos automaticamente nem altera usuários existentes.
-- Cadastro público de corretores continua aguardando fluxo seguro de documentos.
notify pgrst, 'reload schema';
commit;
