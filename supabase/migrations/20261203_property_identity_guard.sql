-- Correção aditiva de identidade do anúncio. Não aplicada à produção.
-- Requer migração CRM; mantém regras de moderação e não altera registros antigos.
begin;
set local lock_timeout='5s';
create or replace function app_private.guard_property() returns trigger
language plpgsql security definer set search_path=pg_catalog as $$
declare moderation_required boolean;
begin
  if auth.uid() is null or app_private.is_admin() then return new; end if;
  if not app_private.is_staff() then
    raise exception 'Perfil sem permissão para anúncios' using errcode='42501';
  end if;
  if tg_op='INSERT' then
    new.created_by:=auth.uid();
    new.broker_id:=auth.uid();
    new.featured:=false;
  else
    new.created_by:=old.created_by;
    new.broker_id:=old.broker_id;
    new.featured:=old.featured;
  end if;
  -- O cliente não escolhe nome/registro de outra pessoa para a atribuição.
  select a.name,case when nullif(btrim(a.creci),'') is null then null
    else btrim(a.creci)||'-'||coalesce(nullif(btrim(a.creci_uf),''),'SP') end
    into new.broker_name,new.broker_creci
    from public.admin_users a where a.id=coalesce(new.broker_id,new.created_by);
  if not found then
    raise exception 'Responsável profissional indisponível' using errcode='42501';
  end if;
  select s.require_property_moderation into moderation_required
    from public.agency_settings s order by s.id limit 1;
  if coalesce(moderation_required,true) then
    new.status:='rascunho';
    new.moderation_status:='em_revisao';
  end if;
  return new;
end $$;
revoke all on function app_private.guard_property() from public;
notify pgrst,'reload schema';
commit;
