-- Após owner_intake. Produção exige aprovação específica.
-- Supabase pode atribuir EXECUTE diretamente a anon nas funções novas.
-- Revogar somente PUBLIC não remove esse grant explícito herdado.
-- As verificações de papel/responsável dentro das funções são preservadas.
begin;
set local lock_timeout = '5s';
revoke execute on function public.update_owner_crm(uuid,jsonb) from public,anon;
revoke execute on function public.update_owner_followup(uuid,text,text,boolean) from public,anon;
commit;
