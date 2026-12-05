import {before,after,test} from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {PGlite} from '@electric-sql/pglite'

// Fixtures exclusivamente locais; não usa Auth, Storage ou usuários reais.
const db=await PGlite.create()
const sql=path=>readFile(new URL('../../'+path,import.meta.url),'utf8')
const ids={admin:'70000000-0000-4000-8000-000000000001',broker:'70000000-0000-4000-8000-000000000002',other:'70000000-0000-4000-8000-000000000003',pending:'70000000-0000-4000-8000-000000000004',suspended:'70000000-0000-4000-8000-000000000005'}
const migrations=['20261201_existing_project_crm.sql','20261202_owner_intake.sql','20261203_property_identity_guard.sql','20261203_public_catalog.sql','20261203_public_lead_intake.sql','20261204_private_crm_rpc.sql','20261204_photo_listing.sql','20261204_lead_history_guard.sql','20261204_lead_history_status.sql']
const change=await sql('supabase/migrations/20261205_lead_history_authorship.sql')
const legacy=[{note:'Histórico anterior preservado',by:'Identificação legada',date:'2026-01-01T00:00:00Z'}]
let lead,foreign
async function session(role,id=''){
  await db.exec('reset role')
  await db.query("select set_config('request.jwt.claims',$1,false),set_config('request.jwt.claim.sub',$2,false)",[JSON.stringify({role,sub:id}),id])
  if(['anon','authenticated'].includes(role))await db.exec('set role '+role)
}
const row=async id=>(await db.query('select history,updated_at::text version from public.leads where id=$1',[id])).rows[0]
const append=async(id,entries)=>{
  const current=await row(id)
  return (await db.query('update public.leads set history=$1 where id=$2 returning history',[current.history.concat(entries),id])).rows[0].history
}
before(async()=>{
  await db.exec(`create role anon;create role authenticated;create role service_role bypassrls;
    create schema auth;create schema storage;
    create table auth.users(id uuid primary key,email text,raw_user_meta_data jsonb default '{}');
    create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
    create function auth.role() returns text language sql stable as $$select current_setting('request.jwt.claims',true)::jsonb->>'role'$$;
    create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
    create table storage.objects(id uuid default gen_random_uuid() primary key,bucket_id text references storage.buckets(id),name text,owner_id text,unique(bucket_id,name));
    alter table storage.objects enable row level security;
    create function storage.foldername(text) returns text[] language sql immutable as $$select (string_to_array($1,'/'))[1:array_length(string_to_array($1,'/'),1)-1]$$;
    grant usage on schema auth,storage to anon,authenticated;grant all on storage.objects to anon,authenticated;`)
  await db.exec(await sql('supabase/staging/empty-project-base.sql'))
  for(const name of migrations)await db.exec(await sql('supabase/migrations/'+name))
  for(const [name,id] of Object.entries(ids)){
    await db.query('insert into auth.users(id,email,raw_user_meta_data) values($1,$2,$3)',[id,name+'@example.test',{name:'Profissional fictício '+name}])
    await db.query('update public.admin_users set role=$1,status=$2 where id=$3',[name==='admin'?'admin':'corretor',['pending','suspended'].includes(name)?name:'active',id])
  }
  lead=(await db.query("insert into public.leads(name,phone,broker_id,history) values('Contato fictício próprio','12999990000',$1,$2) returning id",[ids.broker,legacy])).rows[0].id
  foreign=(await db.query("insert into public.leads(name,phone,broker_id) values('Contato fictício alheio','12999990001',$1) returning id",[ids.other])).rows[0].id
})
after(async()=>{await db.close()})

test('autoria exige guarda anterior e recusa aplicação fora de ordem',async()=>{
  await db.exec('begin;drop trigger crm_preserve_lead_history on public.leads;drop function app_private.preserve_lead_history()')
  await assert.rejects(db.exec(change),error=>error.code==='55000')
  await db.exec('rollback')
  assert.ok((await db.query("select to_regprocedure('app_private.preserve_lead_history()') f")).rows[0].f)
})

test('reproduz autoria falsa anterior e instala correção sem reescrever histórico',async()=>{
  const before=await row(lead)
  await db.exec('begin')
  await session('authenticated',ids.broker)
  const forged={note:'Nota técnica fictícia',by:'Outra pessoa fictícia',date:'2099-01-01T00:00:00Z',actor_id:ids.admin}
  assert.deepEqual((await append(lead,[forged])).at(-1),forged)
  await session('postgres');await db.exec('rollback')
  await db.exec(change)
  assert.deepEqual(await row(lead),before)
})

test('nova nota vincula autor e instante ao servidor, inclusive metadados omitidos',async()=>{
  await session('authenticated',ids.broker)
  const before=(await db.query('select clock_timestamp()::text instant')).rows[0].instant
  const history=await append(lead,[{note:'Texto preservado',by:'Admin falso',date:'2099-01-01T00:00:00Z',actor_id:ids.admin},{note:'Sem metadados'}])
  assert.deepEqual(history.slice(0,legacy.length),legacy)
  for(const entry of history.slice(legacy.length)){
    assert.equal(entry.by,'Profissional fictício broker');assert.equal(entry.actor_id,ids.broker)
    assert.ok((await db.query('select $1::timestamptz between $2::timestamptz and clock_timestamp() ok',[entry.date,before])).rows[0].ok)
  }
  assert.deepEqual(history.slice(legacy.length).map(entry=>entry.note),['Texto preservado','Sem metadados'])
})

test('prefixo, CAS e formato continuam protegidos após vincular autoria',async()=>{
  await session('authenticated',ids.broker)
  const current=await row(lead)
  for(const field of ['by','date','actor_id']){
    const changed=structuredClone(current.history);changed.at(-1)[field]='Tentativa de reescrever'
    await assert.rejects(db.query('update public.leads set history=$1 where id=$2',[changed,lead]),error=>error.code==='40001')
  }
  await assert.rejects(append(lead,['Entrada inválida']),error=>error.code==='23514')
  const saved=await append(lead,[{note:'Versão nova'}])
  assert.equal((await db.query('update public.leads set history=$1 where id=$2 and updated_at=$3 returning id',[current.history.concat({note:'Versão antiga'}),lead,current.version])).rows.length,0)
  assert.deepEqual((await row(lead)).history,saved)
})

test('corretor, pendente, suspenso e visitante não ganham acesso nem execução interna',async()=>{
  for(const key of ['broker','pending','suspended']){
    await session('authenticated',ids[key])
    assert.equal((await db.query('update public.leads set status=$1 where id=$2 returning id',['fechado',foreign])).rows.length,0)
    await assert.rejects(db.query('select cpf from public.admin_users'),error=>error.code==='42501')
    await assert.rejects(db.query('select app_private.preserve_lead_history()'),error=>error.code==='42501')
  }
  await session('anon')
  await assert.rejects(db.query('select history from public.leads'),error=>error.code==='42501')
  await assert.rejects(db.query('update public.leads set history=$1 where id=$2',[[],lead]),error=>error.code==='42501')
})

test('RPCs de proprietário preservam autoria, texto longo e cancelamento do lembrete',async()=>{
  await session('postgres')
  await db.query('update public.agency_settings set owner_intake_enabled=true,owner_default_assignee=$1',[ids.broker])
  await session('anon')
  const key=crypto.randomUUID()
  await db.query('select public.submit_owner_request($1,$2)',[key,{name:'Proprietário fictício',phone:'12999990002',city:'Taubaté',neighborhood:'Centro',property_type:'casa',goal:'vender',contact_consent:true,website:''}])
  await session('authenticated',ids.broker)
  const owner=(await db.query("select id from public.leads where origin='owner'")).rows[0].id
  const original=(await row(owner)).history
  await db.query('select public.update_owner_crm($1,$2)',[owner,{note:'Nota via RPC preservada'}])
  await db.query("select public.update_owner_followup($1,'draft',$2,null)",[owner,'Resposta revisada sem envio.'])
  await db.query("select public.update_owner_followup($1,'attend',$2,null)",[owner,'a'.repeat(5000)])
  const history=(await row(owner)).history
  assert.deepEqual(history.slice(0,original.length),original)
  assert.ok(history.some(entry=>entry.note==='Nota via RPC preservada'))
  for(const entry of history.slice(original.length))assert.equal(entry.actor_id,ids.broker)
  const result=(await db.query('select reminder_status,attendance_note,advertising_authorized,photos_authorized from public.owner_requests where lead_id=$1',[owner])).rows[0]
  assert.equal(result.reminder_status,'cancelled');assert.equal(result.attendance_note.length,5000)
  assert.equal(result.advertising_authorized,false);assert.equal(result.photos_authorized,false)
})

test('reaplicação não muda registros e manutenção confiável sem JWT continua explícita',async()=>{
  await session('postgres')
  const before=await row(lead)
  await db.exec(change);await db.exec(change)
  assert.deepEqual(await row(lead),before)
  await db.exec('begin')
  const trusted={note:'Importação fictícia por operador confiável',by:'Importação legada',date:'2026-01-01T00:00:00Z'}
  assert.deepEqual((await append(lead,[trusted])).at(-1),trusted)
  await db.exec('rollback')
  assert.deepEqual(await row(lead),before)
  await session('anon')
  const status=(await db.query('select public.public_lead_intake_status() s')).rows[0].s
  assert.equal(status.history_guarded,true);assert.equal(status.direct_insert_blocked,true)
})
