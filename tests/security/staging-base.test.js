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
