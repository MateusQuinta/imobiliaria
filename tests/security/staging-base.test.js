import { before,after,test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { PGlite } from '@electric-sql/pglite'

// Sem conexão remota. Auth/Storage abaixo são interfaces SQL de teste.
const db = await PGlite.create()
const sql = path => readFile(new URL('../../'+path,import.meta.url),'utf8')
const base = await sql('supabase/staging/empty-project-base.sql')
const admin = '20000000-0000-4000-8000-000000000001'
async function session(role,id='') {
  await db.exec('reset role')
  await db.query("select set_config('request.jwt.claims',$1,false),set_config('request.jwt.claim.sub',$2,false)",[JSON.stringify({role,sub:id}),id])
  if(role==='anon' || role==='authenticated') await db.exec('set role '+role)
}
before(async()=>{
  await db.exec(`create role anon; create role authenticated; create role service_role bypassrls;
    create schema auth; create schema storage;
    create table auth.users(id uuid primary key,email text,raw_user_meta_data jsonb default '{}');
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
    create function auth.role() returns text language sql stable as $$ select current_setting('request.jwt.claims',true)::jsonb->>'role' $$;
    create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
    create table storage.objects(id uuid default gen_random_uuid() primary key,bucket_id text references storage.buckets(id),name text,owner_id text,unique(bucket_id,name));
    alter table storage.objects enable row level security;
    create function storage.foldername(text) returns text[] language sql immutable as $$ select (string_to_array($1,'/'))[1:array_length(string_to_array($1,'/'),1)-1] $$;
    grant usage on schema auth,storage to anon,authenticated;
    grant all on storage.objects to anon,authenticated;`)
})
after(async()=>{await db.close()})

test('base de homologação começa fechada e recusa banco já inicializado',async()=>{
  await db.exec(base)
  assert.equal((await db.query("select count(*)::int n from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='public' and c.relkind='r' and c.relrowsecurity")).rows[0].n,4)
  await session('anon')
  await assert.rejects(db.query('select * from public.properties'),e=>e.code==='42501')
  await session('authenticated',admin)
  await assert.rejects(db.query('select * from public.admin_users'),e=>e.code==='42501')
  await session('postgres')
  await assert.rejects(db.exec(base),/Base exclusiva para projeto vazio/)
  await db.exec('rollback')
  assert.equal((await db.query('select count(*)::int n from public.admin_users')).rows[0].n,0)
})

test('base nova recebe migrações e percorre captação idempotente até atendimento',async()=>{
  await db.exec(await sql('supabase/migrations/20261201_existing_project_crm.sql'))
  await db.exec(await sql('supabase/migrations/20261203_property_identity_guard.sql'))
  await db.exec(await sql('supabase/migrations/20261203_public_catalog.sql'))
  await db.exec(await sql('supabase/migrations/20261202_owner_intake.sql'))
  await db.query('insert into auth.users(id,email,raw_user_meta_data) values($1,$2,$3)',[admin,'staging@example.test',{role:'admin',status:'active',name:'Admin fictício'}])
  const pending=(await db.query('select role,status from public.admin_users where id=$1',[admin])).rows[0]
  assert.deepEqual(pending,{role:'corretor',status:'pending'})
  // Promoção exclusivamente na fixture isolada para testar o atendimento.
  await db.query("update public.admin_users set role='admin',status='active' where id=$1",[admin])
  await session('anon')
  assert.equal((await db.query('select public.owner_intake_status() s')).rows[0].s.enabled,false)
  await session('postgres')
  await db.query('update public.agency_settings set owner_intake_enabled=true,owner_default_assignee=$1',[admin])
  const key=crypto.randomUUID()
  const data={name:'Proprietário fictício',phone:'12999990000',city:'Taubaté',neighborhood:'Centro',property_type:'casa',goal:'vender',contact_consent:true,website:''}
  await session('anon')
  const submit=async()=> (await db.query('select public.submit_owner_request($1,$2) r',[key,data])).rows[0].r
  assert.deepEqual(await submit(),await submit())
  await assert.rejects(db.query('select * from public.owner_requests'),e=>e.code==='42501')
  await session('authenticated',admin)
  const leads=(await db.query('select id,broker_id from public.leads')).rows
  assert.equal(leads.length,1);assert.equal(leads[0].broker_id,admin)
  assert.equal((await db.query('select count(*)::int n from public.owner_notices')).rows[0].n,1)
  await db.query("select public.update_owner_followup($1,'draft',$2,null)",[leads[0].id,'Resposta revisada fictícia, sem envio.'])
  await db.query("select public.update_owner_followup($1,'attend',$2,null)",[leads[0].id,'Atendimento fictício no teste isolado.'])
  const request=(await db.query('select reminder_status,advertising_authorized,photos_authorized from public.owner_requests')).rows[0]
  assert.deepEqual(request,{reminder_status:'cancelled',advertising_authorized:false,photos_authorized:false})
  assert.equal((await db.query('select count(*)::int n from public.properties')).rows[0].n,0)
  assert.equal((await db.query('select count(*)::int n from public.commissions')).rows[0].n,0)
})

test('RPCs internas retiram EXECUTE anônimo herdado sem interromper atendimento autenticado',async()=>{
  await session('postgres')
  // Reproduz grants explícitos encontrados no Supabase remoto, ausentes do
  // PostgreSQL vazio. REVOKE ... FROM PUBLIC sozinho não os remove.
  await db.exec('grant execute on function public.update_owner_crm(uuid,jsonb),public.update_owner_followup(uuid,text,text,boolean) to anon')
  const acl=async()=> (await db.query("select has_function_privilege('anon','public.update_owner_crm(uuid,jsonb)','execute') crm,has_function_privilege('anon','public.update_owner_followup(uuid,text,text,boolean)','execute') followup")).rows[0]
  assert.deepEqual(await acl(),{crm:true,followup:true})
  const lead=(await db.query('select id from public.leads')).rows[0].id
  const migration=await sql('supabase/migrations/20261204_private_crm_rpc.sql')
  await db.exec(migration)
  assert.deepEqual(await acl(),{crm:false,followup:false})
  await session('anon')
  await assert.rejects(db.query('select public.update_owner_crm($1,$2)',[lead,{note:'Visitante não deve gravar'}]),e=>e.code==='42501'&&/permission denied for function/.test(e.message))
  await assert.rejects(db.query("select public.update_owner_followup($1,'draft',$2,null)",[lead,'Visitante não deve gravar']),e=>e.code==='42501'&&/permission denied for function/.test(e.message))
  assert.equal((await db.query('select public.owner_intake_status() s')).rows[0].s.ready,true)
  await session('authenticated',admin)
  await db.query('select public.update_owner_crm($1,$2)',[lead,{note:'Atendimento autenticado preservado'}])
  await db.query("select public.update_owner_followup($1,'draft',$2,null)",[lead,'Rascunho autenticado preservado, sem envio.'])
  const state=(await db.query('select reminder_status,response_draft from public.owner_requests where lead_id=$1',[lead])).rows[0]
  assert.deepEqual(state,{reminder_status:'cancelled',response_draft:'Rascunho autenticado preservado, sem envio.'})
  assert.equal((await db.query('select history from public.leads where id=$1',[lead])).rows[0].history.some(item=>item.note==='Atendimento autenticado preservado'),true)
  await session('postgres');await db.exec(migration)
  assert.deepEqual(await acl(),{crm:false,followup:false})
  assert.equal((await db.query('select count(*)::int n from public.leads')).rows[0].n,1)
})

test('listagem de fotos fica restrita sem mudar bucket público, upload ou anexos privados',async()=>{
  await session('postgres')
  const broker='20000000-0000-4000-8000-000000000002'
  await db.query('insert into auth.users(id,email) values($1,$2)',[broker,'broker@example.test'])
  await db.query("update public.admin_users set status='active' where id=$1",[broker])
  await db.exec('create policy legacy_listing on storage.objects for select to anon,authenticated using(true)')
  const own='properties/'+broker+'/new/own.png',other='avatars/'+admin+'/other.png'
  await db.query("insert into storage.objects(bucket_id,name) values('property-photos',$1),('property-photos',$2),('broker-documents',$3)",[own,other,admin+'/creci/front-fixture.png'])
  const migration=await sql('supabase/migrations/20261204_photo_listing.sql')
  await db.exec(migration)
  await session('anon')
  assert.equal((await db.query("select count(*)::int n from storage.objects where bucket_id='property-photos'")).rows[0].n,0)
  assert.equal((await db.query("select count(*)::int n from storage.objects where bucket_id='broker-documents'")).rows[0].n,0)
  await session('authenticated',broker)
  assert.deepEqual((await db.query("select name from storage.objects where bucket_id='property-photos'")).rows,[{name:own}])
  await db.query("insert into storage.objects(bucket_id,name) values('property-photos',$1)",['avatars/'+broker+'/new.png'])
  await assert.rejects(db.query("insert into storage.objects(bucket_id,name) values('property-photos',$1)",['avatars/'+admin+'/forged.png']),e=>e.code==='42501')
  await session('authenticated',admin)
  assert.equal((await db.query("select count(*)::int n from storage.objects where bucket_id='property-photos'")).rows[0].n,3)
  assert.equal((await db.query("select count(*)::int n from storage.objects where bucket_id='broker-documents'")).rows[0].n,1)
  await session('postgres');await db.exec(migration)
  assert.equal((await db.query("select public from storage.buckets where id='property-photos'")).rows[0].public,true)
  assert.equal((await db.query("select count(*)::int n from storage.objects where bucket_id='property-photos'")).rows[0].n,3)
})

test('histórico antigo é preservado e clientes desatualizados não sobrescrevem interações',async()=>{
  await session('postgres')
  await db.exec(await sql('supabase/migrations/20261203_public_lead_intake.sql'))
  await assert.rejects(db.exec(await sql('supabase/migrations/20261204_lead_history_status.sql')),e=>e.code==='55000')
  await db.exec('rollback')
  assert.equal((await db.query('select public.public_lead_intake_status() s')).rows[0].s.history_guarded,undefined)
  const original=[{date:'2026-01-01T00:00:00Z',note:'Origem preservada'}]
  const id=(await db.query("insert into public.leads(name,phone,history,broker_id) values('Contato de concorrência','12999990001',$1,$2) returning id",[original,admin])).rows[0].id
  const a=[...original,{note:'Interação A'}],b=[...original,{note:'Interação B'}]
  await session('authenticated',admin)
  await db.query('update public.leads set history=$1 where id=$2',[a,id])
  await db.query('update public.leads set history=$1 where id=$2',[b,id])
  // Reprodução anterior: B substituiu A sem erro.
  assert.deepEqual((await db.query('select history from public.leads where id=$1',[id])).rows[0].history,b)
  await session('postgres');await db.query('update public.leads set history=$1 where id=$2',[original,id])
  const migration=await sql('supabase/migrations/20261204_lead_history_guard.sql')
  await db.exec(migration)
  await db.exec(await sql('supabase/migrations/20261204_lead_history_status.sql'))
  await session('authenticated',admin)
  const version=(await db.query('select updated_at::text version from public.leads where id=$1',[id])).rows[0].version
  const saved=await db.query('update public.leads set history=$1 where id=$2 and updated_at=$3 returning updated_at::text version',[a,id,version])
  assert.equal(saved.rows.length,1);assert.notEqual(saved.rows[0].version,version)
  assert.equal((await db.query('update public.leads set history=$1 where id=$2 and updated_at=$3 returning id',[b,id,version])).rows.length,0)
  // Mesmo sem CAS, um cliente antigo não pode apagar a interação A.
  await assert.rejects(db.query('update public.leads set history=$1 where id=$2',[b,id]),e=>e.code==='40001')
  await assert.rejects(db.query("update public.leads set history='[]' where id=$1",[id]),e=>e.code==='40001')
  await assert.rejects(db.query('update public.leads set history=$1 where id=$2',[[{...original[0],note:'Origem alterada'},a[1]],id]),e=>e.code==='40001')
  await db.query('update public.leads set history=$1 where id=$2',[[...a,{note:'Interação B revisada'}],id])
  assert.deepEqual((await db.query('select history from public.leads where id=$1',[id])).rows[0].history,[...a,{note:'Interação B revisada'}])
  await session('postgres');await db.exec(migration)
})

test('guarda de histórico preserva RPCs de proprietário, permissões e versão de atribuição',async()=>{
  await session('authenticated',admin)
  const lead=(await db.query("select id,updated_at::text version from public.leads where origin='owner'")).rows[0]
  await db.query('update public.leads set broker_id=$1 where id=$2',[admin,lead.id])
  assert.notEqual((await db.query('select updated_at::text version from public.leads where id=$1',[lead.id])).rows[0].version,lead.version)
  await db.query('select public.update_owner_crm($1,$2)',[lead.id,{note:'Nota owner após guarda'}])
  await db.query("select public.update_owner_followup($1,'draft',$2,null)",[lead.id,'Rascunho após guarda, sem envio'])
  const history=(await db.query('select history from public.leads where id=$1',[lead.id])).rows[0].history
  assert.equal(history.some(item=>item.note==='Nota owner após guarda'),true)
  assert.equal((await db.query('select reminder_status from public.owner_requests where lead_id=$1',[lead.id])).rows[0].reminder_status,'cancelled')
  await session('authenticated','20000000-0000-4000-8000-000000000002')
  assert.equal((await db.query('update public.leads set status=$1 where id=$2 returning id',['fechado',lead.id])).rows.length,0)
  await session('anon');await assert.rejects(db.query('update public.leads set status=$1 where id=$2',['fechado',lead.id]),e=>e.code==='42501')
  assert.deepEqual((await db.query('select public.public_lead_intake_status() s')).rows[0].s,{version:1,direct_insert_blocked:true,history_guarded:true})
  await session('postgres');await db.exec('alter table public.leads disable trigger crm_preserve_lead_history')
  await session('anon');assert.equal((await db.query('select public.public_lead_intake_status() s')).rows[0].s.history_guarded,false)
  await session('postgres');await db.exec('alter table public.leads enable trigger crm_preserve_lead_history')
  await db.exec('grant insert on public.contact_forms to authenticated')
  await session('anon');assert.equal((await db.query('select public.public_lead_intake_status() s')).rows[0].s.direct_insert_blocked,false)
  await session('postgres');await db.exec('revoke insert on public.contact_forms from authenticated')
})
