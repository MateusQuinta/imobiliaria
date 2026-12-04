-- Proposta: não aplicada à produção nem à homologação remota nesta revisão.
-- Requer CRM. Preserva registros; fecha INSERT direto dos formulários antigos.
-- Habilitar VITE_PUBLIC_LEAD_RPC_ENABLED somente após aplicar no ambiente.
begin;
set local lock_timeout='5s';

create table if not exists app_private.public_lead_receipts (
  request_id uuid primary key,
  payload_hash text not null,
  receipt uuid not null unique default gen_random_uuid(),
  lead_id uuid not null unique references public.leads(id) on delete cascade,
  created_at timestamptz not null default now()
);
create table if not exists app_private.public_lead_limits (
  contact_hash text primary key,
  window_start timestamptz not null,
  requests integer not null check(requests>0)
);
create table if not exists app_private.public_lead_config (
  singleton boolean primary key default true check(singleton),
  salt text not null default gen_random_uuid()::text,
  requests_per_hour integer not null default 6 check(requests_per_hour between 1 and 60)
);
insert into app_private.public_lead_config(singleton) values(true) on conflict do nothing;
revoke all on app_private.public_lead_receipts,app_private.public_lead_limits,
  app_private.public_lead_config from public,anon,authenticated;

create or replace function public.public_lead_intake_status() returns jsonb
language sql stable security definer set search_path=pg_catalog as $$
  select jsonb_build_object('version',1,'direct_insert_blocked',
    not has_table_privilege('anon','public.leads','insert')
    and not has_table_privilege('authenticated','public.leads','insert')
    and not has_table_privilege('anon','public.contact_forms','insert')
    and not has_table_privilege('anon','public.property_inquiries','insert'))
$$;
revoke all on function public.public_lead_intake_status() from public;
grant execute on function public.public_lead_intake_status() to anon,authenticated;

create or replace function public.submit_public_lead(p_request_id uuid,p_data jsonb) returns jsonb
language plpgsql security definer set search_path=pg_catalog as $$
declare
  v_name text; v_phone text; v_email text; v_subject text; v_message text;
  v_property integer; v_property_title text;
  v_hash text; v_contact_hash text; v_lead uuid;
  v_receipt app_private.public_lead_receipts%rowtype;
  v_config app_private.public_lead_config%rowtype;
  v_limit app_private.public_lead_limits%rowtype;
  v_now timestamptz:=clock_timestamp();
begin
  if p_request_id is null or p_data is null or jsonb_typeof(p_data)<>'object'
    or octet_length(p_data::text)>50000
    or (p_data-array['name','phone','email','subject','message','website','property_id'])<>'{}'::jsonb
    or jsonb_typeof(p_data->'name') is distinct from 'string'
    or jsonb_typeof(p_data->'phone') is distinct from 'string' then
    raise exception 'Revise os dados da solicitação' using errcode='22023';
  end if;
  if exists(select 1 from jsonb_each(p_data) e
      where e.key in ('email','subject','message','website') and jsonb_typeof(e.value) not in ('string','null'))
    or coalesce(p_data->>'website','')<>'' then
    raise exception 'Revise os dados da solicitação' using errcode='22023';
  end if;
  v_name:=btrim(p_data->>'name');
  v_phone:=regexp_replace(p_data->>'phone','[^0-9]','','g');
  if length(v_phone) in (12,13) and left(v_phone,2)='55' then v_phone:=substr(v_phone,3); end if;
  v_email:=btrim(coalesce(p_data->>'email',''));
  v_subject:=btrim(coalesce(p_data->>'subject','Contato pelo Site'));
  v_message:=btrim(coalesce(p_data->>'message',''));
  if length(v_name) not between 2 and 200 or v_phone !~ '^[1-9][0-9]{9,14}$'
    or length(v_email)>320 or (v_email<>'' and v_email !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$')
    or length(v_subject)>500 or length(v_message)>10000 then
    raise exception 'Informe nome, telefone e campos válidos' using errcode='22023';
  end if;
  if p_data ? 'property_id' and p_data->'property_id'<>'null'::jsonb then
    if jsonb_typeof(p_data->'property_id')<>'number' or (p_data->>'property_id') !~ '^[1-9][0-9]{0,9}$'
      or (p_data->>'property_id')::bigint>2147483647 then
      raise exception 'Imóvel inválido para esta solicitação' using errcode='22023';
    end if;
    v_property:=(p_data->>'property_id')::integer;
  end if;
  v_hash:=encode(sha256(convert_to(jsonb_build_object('name',v_name,'phone',v_phone,'email',v_email,
    'subject',v_subject,'message',v_message,'property_id',v_property)::text,'UTF8')),'hex');
  perform pg_advisory_xact_lock(hashtextextended(p_request_id::text,104));
  select * into v_receipt from app_private.public_lead_receipts where request_id=p_request_id;
  if found then
    if v_receipt.payload_hash<>v_hash then
      raise exception 'Chave de reenvio já utilizada com outros dados' using errcode='22023';
    end if;
    return jsonb_build_object('accepted',true,'receipt',v_receipt.receipt);
  end if;
  if v_property is not null then
    select p.title into v_property_title from public.properties p
      where p.id=v_property and p.status='ativo' and coalesce(p.moderation_status,'publicado')='publicado';
    if not found then raise exception 'Imóvel indisponível para atendimento' using errcode='22023'; end if;
    v_subject:='Interesse no imóvel #'||v_property::text;
  end if;
  select * into v_config from app_private.public_lead_config where singleton;
  if not found then raise exception 'Formulário indisponível' using errcode='55000'; end if;
  v_contact_hash:=encode(sha256(convert_to(v_config.salt||':'||v_phone,'UTF8')),'hex');
  perform pg_advisory_xact_lock(hashtextextended(v_contact_hash,105));
  select * into v_limit from app_private.public_lead_limits where contact_hash=v_contact_hash;
  if found and v_limit.window_start>v_now-interval '1 hour' and v_limit.requests>=v_config.requests_per_hour then
    raise exception 'Muitas solicitações deste contato. Aguarde antes de enviar uma nova.'
      using errcode='P0001',detail='public_lead_rate_limit';
  end if;
  insert into app_private.public_lead_limits(contact_hash,window_start,requests) values(v_contact_hash,v_now,1)
  on conflict(contact_hash) do update set
    window_start=case when app_private.public_lead_limits.window_start<=v_now-interval '1 hour' then v_now else app_private.public_lead_limits.window_start end,
    requests=case when app_private.public_lead_limits.window_start<=v_now-interval '1 hour' then 1 else app_private.public_lead_limits.requests+1 end;
  insert into public.leads(name,phone,email,subject,message,property_id,property_title)
    values(v_name,v_phone,nullif(v_email,''),v_subject,v_message,v_property,v_property_title) returning id into v_lead;
  insert into app_private.public_lead_receipts(request_id,payload_hash,lead_id)
    values(p_request_id,v_hash,v_lead) returning * into v_receipt;
  return jsonb_build_object('accepted',true,'receipt',v_receipt.receipt);
end $$;
revoke all on function public.submit_public_lead(uuid,jsonb) from public;
grant execute on function public.submit_public_lead(uuid,jsonb) to anon,authenticated;

-- Nem chamadas diretas nem políticas permissivas legadas podem contornar a RPC.
revoke insert on public.leads,public.contact_forms,public.property_inquiries from public,anon,authenticated;
drop policy if exists crm_leads_public_insert on public.leads;
drop policy if exists public_leads_rpc_only on public.leads;
create policy public_leads_rpc_only on public.leads as restrictive for insert to anon,authenticated with check(false);
drop policy if exists legacy_contact_rpc_only on public.contact_forms;
create policy legacy_contact_rpc_only on public.contact_forms as restrictive for insert to anon,authenticated with check(false);
drop policy if exists legacy_inquiry_rpc_only on public.property_inquiries;
create policy legacy_inquiry_rpc_only on public.property_inquiries as restrictive for insert to anon,authenticated with check(false);
notify pgrst,'reload schema';
commit;
