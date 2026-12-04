-- Após public_lead_intake e lead_history_guard. Produção exige aprovação.
-- Ainda não aplicada remotamente: depende de retomar a sessão do painel.
begin;
set local lock_timeout='5s';
do $$ begin
  if to_regprocedure('public.public_lead_intake_status()') is null
    or not exists(select 1 from pg_trigger where tgrelid='public.leads'::regclass and tgname='crm_preserve_lead_history') then
    raise exception 'Aplique public_lead_intake e lead_history_guard antes deste verificador' using errcode='55000';
  end if;
end $$;
-- A presença de trigger não substitui testes do seu comportamento.
create or replace function public.public_lead_intake_status() returns jsonb
language sql stable security definer set search_path=pg_catalog as $$
  select jsonb_build_object('version',1,'direct_insert_blocked',
    not has_table_privilege('anon','public.leads','insert')
    and not has_table_privilege('authenticated','public.leads','insert')
    and not has_table_privilege('anon','public.contact_forms','insert')
    and not has_table_privilege('authenticated','public.contact_forms','insert')
    and not has_table_privilege('anon','public.property_inquiries','insert')
    and not has_table_privilege('authenticated','public.property_inquiries','insert'),
    'history_guarded',exists(select 1 from pg_trigger t where t.tgrelid='public.leads'::regclass
      and t.tgname='crm_preserve_lead_history' and t.tgenabled in ('O','A') and t.tgtype=19
      and t.tgfoid=to_regprocedure('app_private.preserve_lead_history()')))
$$;
commit;
