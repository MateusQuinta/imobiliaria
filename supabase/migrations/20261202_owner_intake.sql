-- PROPOSTA LOCAL: não aplicada à produção. Requer a migração CRM anterior.
-- Testar em ambiente separado; ativar somente após revisão e aprovação.
begin;
set local lock_timeout = '5s';

alter table public.leads add column if not exists origin text not null default 'general';
alter table public.leads drop constraint if exists owner_lead_origin;
alter table public.leads add constraint owner_lead_origin check (origin in ('general','owner'));
alter table public.agency_settings
  add column if not exists owner_intake_enabled boolean not null default false,
  add column if not exists owner_response_hours integer not null default 24 check (owner_response_hours between 1 and 168),
  add column if not exists owner_default_assignee uuid references public.admin_users(id),
  add column if not exists owner_requests_per_hour integer not null default 10 check (owner_requests_per_hour between 1 and 60);

create table if not exists public.owner_requests (
  lead_id uuid primary key references public.leads(id) on delete cascade,
  city text not null check (length(city) between 2 and 120),
  neighborhood text not null check (length(neighborhood) between 2 and 160),
  property_type text not null check (property_type in ('apartamento','casa','cobertura','terreno','sala_comercial')),
  goal text not null check (goal in ('vender','alugar','vender_e_alugar')),
  contact_consent_at timestamptz not null default now(),
  contact_consent_version text not null default 'owner-contact-v1',
  due_at timestamptz not null,
  reminder_status text not null default 'scheduled' check (reminder_status in ('scheduled','cancelled')),
  reminder_cancelled_at timestamptz,
  response_draft text not null check (length(response_draft) between 1 and 5000),
  draft_reviewed_at timestamptz,
  draft_reviewed_by uuid references public.admin_users(id),
  attended_at timestamptz,
  attended_by uuid references public.admin_users(id),
  attendance_note text,
  advertising_authorized boolean not null default false,
  advertising_evidence text,
  advertising_recorded_at timestamptz,
  advertising_recorded_by uuid references public.admin_users(id),
  photos_authorized boolean not null default false,
  photos_evidence text,
  photos_recorded_at timestamptz,
  photos_recorded_by uuid references public.admin_users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table if not exists public.owner_notices (
  lead_id uuid primary key references public.owner_requests(lead_id) on delete cascade,
  created_at timestamptz not null default now()
);
create table if not exists app_private.owner_receipts (
  request_id uuid primary key,
  payload_hash text not null,
  receipt uuid not null unique default gen_random_uuid(),
  lead_id uuid not null unique references public.owner_requests(lead_id) on delete cascade,
  created_at timestamptz not null default now()
);
create table if not exists app_private.owner_rate_limits (
  contact_hash text primary key,
  window_start timestamptz not null,
  requests integer not null
);
create table if not exists app_private.owner_intake_secret (
  singleton boolean primary key default true check (singleton),
  salt text not null default gen_random_uuid()::text
);
insert into app_private.owner_intake_secret(singleton) values(true) on conflict do nothing;
revoke all on app_private.owner_receipts,app_private.owner_rate_limits,app_private.owner_intake_secret from public,anon,authenticated;

create or replace function app_private.can_access_owner_lead(p_lead_id uuid) returns boolean
language sql stable security definer set search_path=pg_catalog as $$
  select app_private.is_staff() and exists(select 1 from public.leads l
    where l.id=p_lead_id and l.origin='owner' and (app_private.is_admin() or l.broker_id=auth.uid()))
$$;
revoke all on function app_private.can_access_owner_lead(uuid) from public;
grant execute on function app_private.can_access_owner_lead(uuid) to authenticated;
alter table public.owner_requests enable row level security;
alter table public.owner_notices enable row level security;
revoke all on public.owner_requests,public.owner_notices from public,anon,authenticated;
grant select on public.owner_requests,public.owner_notices to authenticated;
drop policy if exists owner_requests_read on public.owner_requests;
create policy owner_requests_read on public.owner_requests for select to authenticated
using (app_private.can_access_owner_lead(lead_id));
drop policy if exists owner_notices_read on public.owner_notices;
create policy owner_notices_read on public.owner_notices for select to authenticated
using (app_private.can_access_owner_lead(lead_id));

-- Impede que a entrada pública ou uma edição direta falsifique a origem.
create or replace function app_private.guard_lead_origin() returns trigger
language plpgsql set search_path=pg_catalog as $$
begin
  if current_user not in ('postgres','supabase_admin','service_role') then
    if (tg_op='INSERT' and new.origin<>'general') or
       (tg_op='UPDATE' and new.origin is distinct from old.origin) then
      raise exception 'Origem da solicitação controlada pelo servidor' using errcode='42501';
    end if;
    if tg_op='UPDATE' and old.origin='owner' and
      (new.status is distinct from old.status or new.loss_reason is distinct from old.loss_reason
       or new.history is distinct from old.history or new.broker_id is distinct from old.broker_id) then
      raise exception 'Use a ação de atendimento para preservar responsável e histórico' using errcode='42501';
    end if;
  end if;
  if new.origin='owner' then
    if new.broker_id is null or not exists(select 1 from public.admin_users where id=new.broker_id and status in ('active','approved')) then
      raise exception 'Escolha um responsável ativo para a solicitação' using errcode='23514';
    end if;
    if tg_op='UPDATE' and new.broker_id is distinct from old.broker_id then
      new.history:=new.history || jsonb_build_array(jsonb_build_object('date',clock_timestamp(),'by',coalesce((select name from public.admin_users where id=auth.uid()),'Sistema'),
        'note','Responsável pelo atendimento atualizado','previous_assignee',old.broker_id,'assignee',new.broker_id));
    end if;
  end if;
  return new;
end $$;
revoke all on function app_private.guard_lead_origin() from public;
create or replace trigger owner_guard_lead_origin before insert or update on public.leads
for each row execute function app_private.guard_lead_origin();

-- Apenas disponibilidade operacional, sem expor configuração ou dados da equipe.
create or replace function public.owner_intake_status() returns jsonb
language sql stable security definer set search_path=pg_catalog as $$
select jsonb_build_object('version',1,'enabled',s.owner_intake_enabled,'ready',s.owner_intake_enabled and exists(
  select 1 from public.admin_users a where a.status in ('active','approved') and
  (a.id=s.owner_default_assignee or (s.lead_distribution_rule='round_robin' and a.role='corretor'))))
from public.agency_settings s order by s.id limit 1
$$;
revoke all on function public.owner_intake_status() from public;
grant execute on function public.owner_intake_status() to anon,authenticated;

create or replace function public.submit_owner_request(p_request_id uuid,p_data jsonb) returns jsonb
language plpgsql security definer set search_path=pg_catalog as $$
declare
  v_name text; v_phone text; v_city text; v_neighborhood text; v_type text; v_goal text;
  v_hash text; v_contact_hash text; v_receipt app_private.owner_receipts%rowtype;
  v_settings public.agency_settings%rowtype; v_limit app_private.owner_rate_limits%rowtype;
  v_lead uuid; v_assignee uuid; v_now timestamptz := clock_timestamp();
begin
  if p_request_id is null or p_data is null or jsonb_typeof(p_data)<>'object'
    or octet_length(p_data::text)>6000
    or (p_data-array['name','phone','city','neighborhood','property_type','goal','contact_consent','website'])<>'{}'::jsonb then
    raise exception 'Revise os dados da solicitação' using errcode='22023';
  end if;
  if jsonb_typeof(p_data->'name') is distinct from 'string'
    or jsonb_typeof(p_data->'phone') is distinct from 'string'
    or jsonb_typeof(p_data->'city') is distinct from 'string'
    or jsonb_typeof(p_data->'neighborhood') is distinct from 'string'
    or jsonb_typeof(p_data->'property_type') is distinct from 'string'
    or jsonb_typeof(p_data->'goal') is distinct from 'string'
    or p_data->'contact_consent' is distinct from 'true'::jsonb
    or coalesce(p_data->>'website','')<>'' then
    raise exception 'Revise os dados e a autorização de contato' using errcode='22023';
  end if;
  v_name:=btrim(p_data->>'name'); v_phone:=regexp_replace(p_data->>'phone','[^0-9]','','g');
  if length(v_phone) in (12,13) and left(v_phone,2)='55' then v_phone:=substr(v_phone,3); end if;
  v_city:=btrim(p_data->>'city'); v_neighborhood:=btrim(p_data->>'neighborhood');
  v_type:=p_data->>'property_type'; v_goal:=p_data->>'goal';
  if length(v_name) not between 2 and 200 or v_phone !~ '^[1-9][0-9]{9,14}$'
    or length(v_city) not between 2 and 120 or length(v_neighborhood) not between 2 and 160
    or v_type not in ('apartamento','casa','cobertura','terreno','sala_comercial')
    or v_goal not in ('vender','alugar','vender_e_alugar') then
    raise exception 'Informe nome, telefone com DDD, cidade, bairro, tipo e objetivo válidos' using errcode='22023';
  end if;
  v_hash:=encode(sha256(convert_to(jsonb_build_object('name',v_name,'phone',v_phone,'city',v_city,
    'neighborhood',v_neighborhood,'property_type',v_type,'goal',v_goal,'consent_version','owner-contact-v1')::text,'UTF8')),'hex');
  perform pg_advisory_xact_lock(hashtextextended(p_request_id::text,0));
  select * into v_receipt from app_private.owner_receipts where request_id=p_request_id;
  if found then
    if v_receipt.payload_hash<>v_hash then
      raise exception 'Chave de reenvio já utilizada com outros dados' using errcode='22023';
    end if;
    return jsonb_build_object('accepted',true,'receipt',v_receipt.receipt);
  end if;
  select * into v_settings from public.agency_settings order by id limit 1;
  if not coalesce(v_settings.owner_intake_enabled,false) then
    raise exception 'Captação de proprietários ainda não habilitada' using errcode='55000';
  end if;
  select encode(sha256(convert_to(s.salt || ':' || v_phone,'UTF8')),'hex') into v_contact_hash
    from app_private.owner_intake_secret s where singleton;
  perform pg_advisory_xact_lock(hashtextextended(v_contact_hash,1));
  select * into v_limit from app_private.owner_rate_limits where contact_hash=v_contact_hash;
  if found and v_limit.window_start>v_now-interval '1 hour' and v_limit.requests>=v_settings.owner_requests_per_hour then
    raise exception 'Muitas solicitações deste contato. Aguarde antes de enviar uma nova.' using errcode='P0001',detail='owner_rate_limit';
  end if;
  insert into app_private.owner_rate_limits(contact_hash,window_start,requests) values(v_contact_hash,v_now,1)
  on conflict(contact_hash) do update set
    window_start=case when app_private.owner_rate_limits.window_start<=v_now-interval '1 hour' then v_now else app_private.owner_rate_limits.window_start end,
    requests=case when app_private.owner_rate_limits.window_start<=v_now-interval '1 hour' then 1 else app_private.owner_rate_limits.requests+1 end;
  select id into v_assignee from public.admin_users
    where id=v_settings.owner_default_assignee and status in ('active','approved');
  if v_assignee is null and v_settings.lead_distribution_rule='round_robin' then
    perform pg_advisory_xact_lock(1730119);
    select a.id into v_assignee from public.admin_users a where a.role='corretor' and a.status in ('active','approved')
      order by coalesce((select max(l.created_at) from public.leads l where l.broker_id=a.id),'-infinity'::timestamptz),a.id limit 1;
  end if;
  if v_assignee is null then raise exception 'Defina um responsável ativo antes de receber solicitações' using errcode='55000'; end if;
  insert into public.leads(name,phone,subject,message,origin,broker_id)
    values(v_name,v_phone,'Solicitação de proprietário',
      format('Proprietário: %s em %s, %s. Objetivo: %s.',v_type,v_neighborhood,v_city,v_goal),'owner',v_assignee)
    returning id into v_lead;
  -- Responsável configurado ou rodízio existente; não escolhe uma conta legada ao acaso.
  insert into public.owner_requests(lead_id,city,neighborhood,property_type,goal,due_at,response_draft)
    values(v_lead,v_city,v_neighborhood,v_type,v_goal,v_now+make_interval(hours=>v_settings.owner_response_hours),
      format('Olá, %s! Recebemos sua solicitação sobre o imóvel em %s, %s. Gostaríamos de conhecer melhor o imóvel e combinar os próximos passos para a avaliação. Qual seria um bom horário para conversarmos?',v_name,v_neighborhood,v_city));
  insert into public.owner_notices(lead_id) values(v_lead);
  insert into app_private.owner_receipts(request_id,payload_hash,lead_id) values(p_request_id,v_hash,v_lead) returning * into v_receipt;
  return jsonb_build_object('accepted',true,'receipt',v_receipt.receipt);
end $$;
revoke all on function public.submit_owner_request(uuid,jsonb) from public;
grant execute on function public.submit_owner_request(uuid,jsonb) to anon,authenticated;

create or replace function public.update_owner_followup(p_lead_id uuid,p_action text,p_text text default null,p_granted boolean default null) returns jsonb
language plpgsql security definer set search_path=pg_catalog as $$
declare v_request public.owner_requests%rowtype; v_actor text; v_now timestamptz:=clock_timestamp();
begin
  if not app_private.can_access_owner_lead(p_lead_id) then
    raise exception 'Atendimento indisponível para esta conta' using errcode='42501';
  end if;
  perform 1 from public.leads where id=p_lead_id for update;
  if not app_private.can_access_owner_lead(p_lead_id) then
    raise exception 'Responsável pelo atendimento mudou; recarregue a ficha' using errcode='42501';
  end if;
  select * into v_request from public.owner_requests where lead_id=p_lead_id for update;
  if not found then raise exception 'Solicitação não disponível' using errcode='42501'; end if;
  if p_text is not null and length(p_text)>5000 then raise exception 'Texto muito longo' using errcode='22023'; end if;
  if p_action='draft' then
    if length(btrim(coalesce(p_text,''))) not between 1 and 5000 then raise exception 'Revise o rascunho' using errcode='22023'; end if;
    update public.owner_requests set response_draft=btrim(p_text),draft_reviewed_at=v_now,draft_reviewed_by=auth.uid(),updated_at=v_now where lead_id=p_lead_id;
  elsif p_action='attend' then
    if v_request.attended_at is not null then return to_jsonb(v_request); end if;
    if v_request.draft_reviewed_at is null or length(btrim(coalesce(p_text,'')))<5 then
      raise exception 'Revise o rascunho e descreva o atendimento realizado' using errcode='22023';
    end if;
    update public.owner_requests set attended_at=v_now,attended_by=auth.uid(),attendance_note=btrim(p_text),
      reminder_status='cancelled',reminder_cancelled_at=v_now,updated_at=v_now where lead_id=p_lead_id;
    update public.leads set status=case when status='novo' then 'em_contato' else status end,updated_at=v_now where id=p_lead_id;
  elsif p_action in ('advertising','photos') then
    if not app_private.is_admin() then raise exception 'Autorização exige revisão administrativa' using errcode='42501'; end if;
    if p_granted is null or length(btrim(coalesce(p_text,''))) not between 5 and 2000 then
      raise exception 'Registre a evidência da autorização ou revogação' using errcode='22023';
    end if;
    if p_action='advertising' then
      update public.owner_requests set advertising_authorized=p_granted,advertising_evidence=btrim(p_text),
        advertising_recorded_at=v_now,advertising_recorded_by=auth.uid(),updated_at=v_now where lead_id=p_lead_id;
    else
      update public.owner_requests set photos_authorized=p_granted,photos_evidence=btrim(p_text),
        photos_recorded_at=v_now,photos_recorded_by=auth.uid(),updated_at=v_now where lead_id=p_lead_id;
    end if;
    if not p_granted then update public.properties set status='inativo' where owner_lead_id=p_lead_id and status='ativo'; end if;
  else raise exception 'Ação de atendimento inválida' using errcode='22023';
  end if;
  select name into v_actor from public.admin_users where id=auth.uid();
  update public.leads set history=history || jsonb_build_array(jsonb_build_object('date',v_now,'by',v_actor,
    'note',case p_action when 'draft' then 'Rascunho revisado; nenhuma mensagem enviada pelo sistema.'
      when 'attend' then 'Primeiro atendimento registrado: ' || btrim(p_text)
      when 'advertising' then 'Autorização de anúncio registrada: ' || p_granted::text
      else 'Autorização de fotos registrada: ' || p_granted::text end)),updated_at=v_now where id=p_lead_id;
  insert into public.audit_logs(action,target_type,target_id,details) values('owner_'||p_action,'leads',p_lead_id::text,
    case when p_action in ('advertising','photos') then jsonb_build_object(
      'authorized',p_granted,'evidence',btrim(p_text),
      'previous_authorized',case when p_action='advertising' then v_request.advertising_authorized else v_request.photos_authorized end,
      'previous_evidence',case when p_action='advertising' then v_request.advertising_evidence else v_request.photos_evidence end)
    else '{}'::jsonb end);
  select * into v_request from public.owner_requests where lead_id=p_lead_id;
  return to_jsonb(v_request);
end $$;
revoke all on function public.update_owner_followup(uuid,text,text,boolean) from public;
grant execute on function public.update_owner_followup(uuid,text,text,boolean) to authenticated;

-- Alterações do CRM de proprietário são atômicas: o cliente não substitui o histórico.
create or replace function public.update_owner_crm(p_lead_id uuid,p_changes jsonb) returns jsonb
language plpgsql security definer set search_path=pg_catalog as $$
declare v_lead public.leads%rowtype; v_history jsonb; v_actor text; v_now timestamptz:=clock_timestamp(); v_assignee uuid;
begin
  if not app_private.can_access_owner_lead(p_lead_id) then raise exception 'Atendimento indisponível para esta conta' using errcode='42501'; end if;
  select * into v_lead from public.leads where id=p_lead_id for update;
  if not app_private.can_access_owner_lead(p_lead_id) then raise exception 'Responsável alterado; recarregue a ficha' using errcode='42501'; end if;
  if p_changes is null or jsonb_typeof(p_changes)<>'object' or p_changes='{}'::jsonb or octet_length(p_changes::text)>12000
    or (p_changes-array['status','loss_reason','note','assignee'])<>'{}'::jsonb then raise exception 'Alteração inválida' using errcode='22023'; end if;
  select name into v_actor from public.admin_users where id=auth.uid();
  v_history:=v_lead.history;
  if p_changes ? 'status' then
    if jsonb_typeof(p_changes->'status') is distinct from 'string' or p_changes->>'status' not in ('novo','em_contato','visita_agendada','proposta','fechado','perdido') then raise exception 'Situação inválida' using errcode='22023'; end if;
    v_lead.status:=p_changes->>'status';
    v_lead.loss_reason:=case when v_lead.status='perdido' then btrim(p_changes->>'loss_reason') else null end;
    if v_lead.status='perdido' and (coalesce(length(v_lead.loss_reason),0) not between 1 and 5000 or jsonb_typeof(p_changes->'loss_reason') is distinct from 'string') then raise exception 'Descreva o motivo da perda' using errcode='22023'; end if;
    v_history:=v_history || jsonb_build_array(jsonb_build_object('date',v_now,'by',v_actor,'status',v_lead.status,'note',case when v_lead.loss_reason is not null then 'Motivo de perda: '||v_lead.loss_reason else 'Alterado para '||v_lead.status end));
  end if;
  if p_changes ? 'note' then
    if jsonb_typeof(p_changes->'note') is distinct from 'string' or coalesce(length(btrim(p_changes->>'note')),0) not between 1 and 5000 then raise exception 'Anotação inválida' using errcode='22023'; end if;
    v_history:=v_history || jsonb_build_array(jsonb_build_object('date',v_now,'by',v_actor,'note',btrim(p_changes->>'note')));
  end if;
  if p_changes ? 'assignee' then
    if not app_private.is_admin() then raise exception 'Atribuição exige administração' using errcode='42501'; end if;
    v_assignee:=(p_changes->>'assignee')::uuid;
    if not exists(select 1 from public.admin_users where id=v_assignee and status in ('active','approved')) then raise exception 'Escolha um responsável ativo' using errcode='23514'; end if;
    v_lead.broker_id:=v_assignee;
  end if;
  update public.leads set status=v_lead.status,loss_reason=v_lead.loss_reason,broker_id=v_lead.broker_id,history=v_history,updated_at=v_now where id=p_lead_id returning * into v_lead;
  insert into public.audit_logs(action,target_type,target_id,details) values('owner_crm_update','leads',p_lead_id::text,jsonb_build_object('fields',(select jsonb_agg(k) from jsonb_object_keys(p_changes) k)));
  return to_jsonb(v_lead);
end $$;
revoke all on function public.update_owner_crm(uuid,jsonb) from public;
grant execute on function public.update_owner_crm(uuid,jsonb) to authenticated;

alter table public.properties add column if not exists owner_lead_id uuid references public.owner_requests(lead_id);
create index if not exists owner_properties_source on public.properties(owner_lead_id) where owner_lead_id is not null;
create index if not exists owner_pending_response on public.owner_requests(due_at) where attended_at is null;
create or replace function app_private.guard_owner_property() returns trigger
language plpgsql security definer set search_path=pg_catalog as $$
declare v_request public.owner_requests%rowtype;
begin
  if tg_op='UPDATE' and old.owner_lead_id is not null and new.owner_lead_id is distinct from old.owner_lead_id then
    raise exception 'Preserve a origem do anúncio de proprietário' using errcode='42501';
  end if;
  if new.owner_lead_id is null then return new; end if;
  if not app_private.can_access_owner_lead(new.owner_lead_id) then raise exception 'Solicitação indisponível para esta conta' using errcode='42501'; end if;
  -- Serializa publicação com concessão/revogação das autorizações.
  -- Se houver disputa, a transação deve aguardar ou falhar, nunca usar autorização vencida.
  select * into v_request from public.owner_requests where lead_id=new.owner_lead_id for share;
  if not found then raise exception 'Origem de proprietário inválida' using errcode='23514'; end if;
  if not app_private.is_admin() then new.status:='rascunho'; new.moderation_status:='em_revisao'; end if;
  if new.status='ativo' and (not v_request.advertising_authorized or not v_request.photos_authorized) then
    raise exception 'Registre separadamente as autorizações de anúncio e fotos antes de publicar' using errcode='23514';
  end if;
  return new;
end $$;
revoke all on function app_private.guard_owner_property() from public;
create or replace trigger owner_guard_property before insert or update on public.properties
for each row execute function app_private.guard_owner_property();

notify pgrst,'reload schema';
commit;
