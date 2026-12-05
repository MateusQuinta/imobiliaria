-- Após lead_history_guard. Preparada/testada isoladamente; NÃO aplicada remotamente.
-- Produção exige aprovação específica. Não reescreve autoria de notas antigas.
begin;
set local lock_timeout='5s';
do $$ begin
  if to_regprocedure('app_private.preserve_lead_history()') is null then
    raise exception 'Aplique lead_history_guard antes da autoria de novas notas' using errcode='55000';
  end if;
end $$;

create or replace function app_private.preserve_lead_history() returns trigger
language plpgsql set search_path=pg_catalog as $$
declare
  v_prefix jsonb;
  v_now timestamptz:=clock_timestamp();
  v_actor uuid:=auth.uid();
  v_name text;
  v_length integer:=jsonb_array_length(old.history);
begin
  if new.history is distinct from old.history then
    if jsonb_typeof(new.history) is distinct from 'array' then
      raise exception 'Histórico inválido' using errcode='23514';
    end if;
    select coalesce(jsonb_agg(e.value order by e.ordinality),'[]'::jsonb)
      into v_prefix from jsonb_array_elements(new.history) with ordinality e(value,ordinality)
      where e.ordinality<=v_length;
    if v_prefix is distinct from old.history then
      raise exception 'O histórico mudou; atualize o atendimento antes de salvar' using errcode='40001';
    end if;
    if v_actor is not null and jsonb_array_length(new.history)>v_length then
      select coalesce(nullif(btrim(p.name),''),'Equipe') into v_name
        from public.admin_users p where p.id=v_actor;
      if not found then
        raise exception 'Responsável autenticado indisponível' using errcode='42501';
      end if;
      if exists(select 1 from jsonb_array_elements(new.history) with ordinality e(value,ordinality)
        where e.ordinality>v_length and jsonb_typeof(e.value) is distinct from 'object') then
        raise exception 'Histórico inválido' using errcode='23514';
      end if;
      -- O cliente fornece o conteúdo; identidade e instante vêm do servidor.
      -- Prefixo antigo permanece byte a byte equivalente em JSONB.
      select jsonb_agg(case when e.ordinality>v_length then
        (e.value-'by'-'date'-'actor_id') || jsonb_build_object('by',v_name,'date',v_now,'actor_id',v_actor)
        else e.value end order by e.ordinality)
        into new.history from jsonb_array_elements(new.history) with ordinality e(value,ordinality);
    end if;
  end if;
  new.updated_at:=case when v_now=old.updated_at then v_now+interval '1 microsecond' else v_now end;
  return new;
end $$;
revoke all on function app_private.preserve_lead_history() from public,anon,authenticated;
commit;
