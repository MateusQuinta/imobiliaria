-- Após CRM/captação. Produção exige aprovação específica.
-- Não reescreve registros. Um cliente desatualizado não pode apagar ou
-- substituir interações já gravadas, inclusive fora da interface atual.
begin;
set local lock_timeout='5s';
create or replace function app_private.preserve_lead_history() returns trigger
language plpgsql set search_path=pg_catalog as $$
declare v_prefix jsonb; v_now timestamptz:=clock_timestamp();
begin
  if new.history is distinct from old.history then
    if jsonb_typeof(new.history) is distinct from 'array' then
      raise exception 'Histórico inválido' using errcode='23514';
    end if;
    select coalesce(jsonb_agg(e.value order by e.ordinality),'[]'::jsonb)
      into v_prefix from jsonb_array_elements(new.history) with ordinality e(value,ordinality)
      where e.ordinality<=jsonb_array_length(old.history);
    if v_prefix is distinct from old.history then
      raise exception 'O histórico mudou; atualize o atendimento antes de salvar' using errcode='40001';
    end if;
  end if;
  new.updated_at:=case when v_now=old.updated_at then v_now+interval '1 microsecond' else v_now end;
  return new;
end $$;
revoke all on function app_private.preserve_lead_history() from public,anon,authenticated;
create or replace trigger crm_preserve_lead_history before update on public.leads
for each row execute function app_private.preserve_lead_history();

commit;
