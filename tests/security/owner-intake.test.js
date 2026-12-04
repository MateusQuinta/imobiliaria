import { before, after, test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { PGlite } from '@electric-sql/pglite'

// PostgreSQL isolado, sem Auth/Storage/SMTP reais e sem conexão com produção.
const db = await PGlite.create()
const ids = { admin:'10000000-0000-4000-8000-000000000001',a:'10000000-0000-4000-8000-000000000002',b:'10000000-0000-4000-8000-000000000003',pending:'10000000-0000-4000-8000-000000000004',suspended:'10000000-0000-4000-8000-000000000005' }
const sql = path => readFile(new URL('../../' + path, import.meta.url), 'utf8')
async function owner() { await db.exec('reset role'); await db.query("select set_config('request.jwt.claims','{}',false),set_config('request.jwt.claim.sub','',false)") }
async function as(role,id) { await owner(); assert.ok(['anon','authenticated'].includes(role)); await db.exec('set role ' + role); await db.query("select set_config('request.jwt.claims',$1,false),set_config('request.jwt.claim.sub',$2,false)",[JSON.stringify({role,sub:id || ''}),id || '']) }
const count = async table => Number((await db.query('select count(*) from ' + table)).rows[0].count)
let sequence = 0
const payload = (extra = {}) => ({ name:'Proprietário fictício',phone:'1198' + String(++sequence).padStart(7,'0'),city:'Taubaté',neighborhood:'Centro',property_type:'casa',goal:'vender',contact_consent:true,website:'',...extra })
async function submit(data = payload(),key = crypto.randomUUID()) { return (await db.query('select public.submit_owner_request($1,$2) as result',[key,data])).rows[0].result }
async function request(data = payload()) { const key=crypto.randomUUID(); await as('anon'); const receipt=await submit(data,key); await owner(); const lead=(await db.query('select lead_id from app_private.owner_receipts where request_id=$1',[key])).rows[0].lead_id; return { key,lead,receipt,data } }
const followup = async (lead,action,text = null,granted = null) => (await db.query('select public.update_owner_followup($1,$2,$3,$4) as result',[lead,action,text,granted])).rows[0].result
const getRequest = async lead => (await db.query('select * from public.owner_requests where lead_id=$1',[lead])).rows[0]
const denied = promise => assert.rejects(promise,error=>error.code==='42501')
let migration

before(async () => {
  await db.exec(`create role anon; create role authenticated; create role service_role bypassrls;
    create schema auth; create schema storage;
    create table auth.users(id uuid primary key,email text,raw_user_meta_data jsonb default '{}');
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
    create function auth.role() returns text language sql stable as $$ select current_setting('request.jwt.claims',true)::jsonb->>'role' $$;
    create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
    create table storage.objects(id uuid default gen_random_uuid() primary key,bucket_id text references storage.buckets(id),name text,owner_id text,unique(bucket_id,name));
    alter table storage.objects enable row level security;
    create function storage.foldername(text) returns text[] language sql immutable as $$ select (string_to_array($1,'/'))[1:array_length(string_to_array($1,'/'),1)-1] $$;
    grant usage on schema auth,storage to anon,authenticated; grant all on storage.objects to anon,authenticated;`)
  for (const path of ['supabase/schema.sql','supabase/schema-admin.sql','supabase/add-address-fields.sql']) await db.exec(await sql(path))
  for (const [name,id] of Object.entries(ids)) {
    await db.query('insert into auth.users(id,email) values($1,$2)',[id,name+'@example.test'])
    await db.query("insert into public.admin_users(id,email,password_hash,name,role,status) values($1,$2,'fixture',$3,$4,$5)",[id,name+'@example.test',name,name==='admin'?'admin':'corretor',['pending','suspended'].includes(name)?'pending':'active'])
  }
  await db.exec(await sql('supabase/migrations/20261201_existing_project_crm.sql'))
  await db.exec(await sql('supabase/migrations/20261203_property_identity_guard.sql'))
  await db.exec(await sql('supabase/migrations/20261203_public_catalog.sql'))
  await db.query("update public.admin_users set status='suspended' where id=$1",[ids.suspended])
  await db.query("insert into public.leads(name,phone,message) values('Contato anterior','11900000000','Preservar histórico')")
  migration=await sql('supabase/migrations/20261202_owner_intake.sql')
  await db.exec(migration)
})
after(async()=>{ await db.close() })

test('migração preserva contato anterior e começa desativada',async()=>{
  assert.equal((await db.query("select origin,message from public.leads where name='Contato anterior'")).rows[0].message,'Preservar histórico')
  await as('anon')
  await assert.rejects(submit(),error=>error.code==='55000')
  await owner()
  assert.equal(await count('public.owner_requests'),0)
  await db.query('update public.agency_settings set owner_intake_enabled=true,owner_default_assignee=$1',[ids.a])
})

test('reenvio devolve o mesmo recibo com exatamente um lead e um aviso',async()=>{
  const record=await request()
  const before=await count('public.leads')
  await as('anon')
  const again=await submit({...record.data,phone:'+55 '+record.data.phone},record.key)
  assert.deepEqual(again,record.receipt)
  assert.deepEqual(Object.keys(again).sort(),['accepted','receipt'])
  await denied(db.query('select * from app_private.owner_receipts'))
  await owner()
  assert.equal(await count('public.leads'),before)
  assert.equal(Number((await db.query('select count(*) from public.owner_notices where lead_id=$1',[record.lead])).rows[0].count),1)
  const detail=await getRequest(record.lead)
  assert.equal(detail.city,'Taubaté'); assert.equal(detail.property_type,'casa')
  assert.equal(detail.advertising_authorized,false); assert.equal(detail.photos_authorized,false)
  assert.equal(detail.reminder_status,'scheduled')
  assert.equal((await db.query('select broker_id from public.leads where id=$1',[record.lead])).rows[0].broker_id,ids.a)
})

test('sem responsável configurado nem rodízio disponível não há confirmação ou atribuição aleatória',async()=>{
  await owner();await db.query("update public.agency_settings set owner_default_assignee=null,lead_distribution_rule='manual'")
  const previous=await count('public.leads')
  await as('anon')
  const status=(await db.query('select public.owner_intake_status() as status')).rows[0].status
  assert.equal(status.ready,false)
  await assert.rejects(submit(),error=>error.code==='55000')
  await owner();assert.equal(await count('public.leads'),previous)
  await db.query('update public.agency_settings set owner_default_assignee=$1',[ids.a])
})

test('nova solicitação legítima usa outra chave; reutilização com dados diferentes é recusada',async()=>{
  const record=await request()
  await as('anon')
  const another=await submit(record.data)
  assert.notEqual(another.receipt,record.receipt.receipt)
  await assert.rejects(submit({...record.data,city:'Outra cidade'},record.key),error=>error.code==='22023')
})

test('validação do servidor recusa dados inválidos, campos privilegiados e preenchimento automatizado',async()=>{
  await as('anon')
  for (const extra of [{phone:'abc'},{name:''},{city:''},{neighborhood:''},{property_type:'inventado'},{goal:'publicar'},{contact_consent:false},{website:'spam'},{broker_id:ids.b},{advertising_authorized:true},{city:{html:'unsafe'}}]) {
    await assert.rejects(submit(payload(extra)),error=>error.code==='22023')
  }
  await denied(db.query("insert into public.leads(name,phone,origin) values('Forjado','11900000000','owner')"))
})

test('limite não conta reenvios nem impede nova solicitação dentro da cota',async()=>{
  await owner(); await db.query('update public.agency_settings set owner_requests_per_hour=2')
  const record=await request()
  await as('anon'); await submit(record.data)
  assert.deepEqual(await submit(record.data,record.key),record.receipt)
  await assert.rejects(submit(record.data),error=>error.code==='P0001')
  await owner(); await db.query('update public.agency_settings set owner_requests_per_hour=10')
})

test('falha ao criar aviso reverte lead, dados, recibo e contador; repetir depois grava uma vez',async()=>{
  await owner()
  const tables=['public.leads','public.owner_requests','public.owner_notices','app_private.owner_receipts','app_private.owner_rate_limits']
  const previous=await Promise.all(tables.map(count)),data=payload(),key=crypto.randomUUID()
  await db.exec("create function app_private.test_notice_failure() returns trigger language plpgsql as $$ begin raise exception 'Falha de armazenamento isolada' using errcode='XX000'; end $$; create trigger test_notice_failure before insert on public.owner_notices for each row execute function app_private.test_notice_failure();")
  try { await as('anon');await assert.rejects(submit(data,key),error=>error.code==='XX000') }
  finally {await owner();await db.exec('drop trigger test_notice_failure on public.owner_notices;drop function app_private.test_notice_failure();')}
  assert.deepEqual(await Promise.all(tables.map(count)),previous)
  await as('anon');const accepted=await submit(data,key);assert.deepEqual(await submit(data,key),accepted)
})

test('anônimo e contas sem atribuição não leem dados privados nem alteram atendimento',async()=>{
  const record=await request()
  await as('anon'); await denied(db.query('select * from public.owner_requests')); await denied(db.query('select * from public.owner_notices')); await denied(followup(record.lead,'draft','Não permitido'))
  for (const id of [ids.b,ids.pending,ids.suspended]) {
    await as('authenticated',id)
    assert.equal(await count('public.owner_requests'),0)
    assert.equal(await count('public.owner_notices'),0)
    await denied(followup(record.lead,'draft','Não permitido'))
    await denied(db.query('select public.update_owner_crm($1,$2)',[record.lead,{note:'Não permitido'}]))
  }
  await as('authenticated',ids.a)
  await denied(db.query('update public.owner_requests set attended_at=now() where lead_id=$1',[record.lead]))
  await denied(db.query("update public.leads set history='[]'::jsonb,status='fechado' where id=$1",[record.lead]))
})

test('alterações do CRM acrescentam histórico no servidor sem aceitar histórico ou ator do cliente',async()=>{
  const record=await request()
  await as('authenticated',ids.a)
  await followup(record.lead,'draft','Rascunho revisado de teste.')
  await db.query('select public.update_owner_crm($1,$2)',[record.lead,{note:'Nota posterior ao rascunho.'}])
  await db.query('select public.update_owner_crm($1,$2)',[record.lead,{status:'proposta'}])
  await assert.rejects(db.query('select public.update_owner_crm($1,$2)',[record.lead,{history:[],by:'Administrador falso'}]),error=>error.code==='22023')
  const history=(await db.query('select history from public.leads where id=$1',[record.lead])).rows[0].history
  assert.ok(history.some(entry=>entry.note.startsWith('Rascunho revisado;')))
  assert.ok(history.some(entry=>entry.note==='Nota posterior ao rascunho.'))
  assert.equal(history.at(-1).status,'proposta');assert.equal(history.at(-1).by,'a')
})

test('responsável revisa rascunho e atendimento cancela lembrete sem criar anúncio ou comissão',async()=>{
  const record=await request()
  const props=await count('public.properties'),commissions=await count('public.commissions')
  await as('authenticated',ids.a)
  await assert.rejects(followup(record.lead,'attend','Ligação fictícia de teste'),error=>error.code==='22023')
  const draft=await followup(record.lead,'draft','Resposta revisada de teste; nenhum envio externo.')
  assert.equal(draft.draft_reviewed_by,ids.a)
  const attended=await followup(record.lead,'attend','Atendimento fictício registrado em teste isolado.')
  assert.equal(attended.attended_by,ids.a); assert.equal(attended.reminder_status,'cancelled')
  assert.ok(attended.reminder_cancelled_at)
  assert.equal((await followup(record.lead,'attend','Não repetir histórico')).attended_at,attended.attended_at)
  await owner()
  assert.equal(await count('public.properties'),props); assert.equal(await count('public.commissions'),commissions)
  assert.ok((await db.query('select history from public.leads where id=$1',[record.lead])).rows[0].history.some(item=>item.note.startsWith('Primeiro atendimento registrado:')))
})

test('prazo configurável é produzido no servidor e reatribuição transfere acesso sem duplicar aviso',async()=>{
  await owner(); await db.query('update public.agency_settings set owner_response_hours=2')
  const record=await request()
  const detail=await getRequest(record.lead)
  assert.ok(Math.abs((new Date(detail.due_at)-new Date(detail.created_at))/3600000-2)<0.01)
  await as('authenticated',ids.admin)
  await db.query('select public.update_owner_crm($1,$2)',[record.lead,{assignee:ids.b}])
  await assert.rejects(db.query('select public.update_owner_crm($1,$2)',[record.lead,{assignee:ids.pending}]),error=>error.code==='23514')
  await as('authenticated',ids.a); assert.equal((await db.query('select * from public.owner_requests where lead_id=$1',[record.lead])).rows.length,0)
  await as('authenticated',ids.b); assert.equal((await getRequest(record.lead)).reminder_status,'scheduled')
  assert.equal((await db.query('select * from public.owner_notices where lead_id=$1',[record.lead])).rows.length,1)
  await owner(); await db.query('update public.agency_settings set owner_response_hours=24')
})

test('autorizações separadas exigem administração e evidência; publicação exige ambas e revisão humana',async()=>{
  const record=await request()
  await as('authenticated',ids.a); await denied(followup(record.lead,'advertising','Evidência fictícia',true))
  await as('authenticated',ids.admin)
  await assert.rejects(followup(record.lead,'advertising','',true),error=>error.code==='22023')
  const insert=()=>db.query("insert into public.properties(title,type,price_num,price_display,neighborhood,address,city,area,beds,baths,parking,image,created_by,broker_id,status,owner_lead_id) values('Rascunho de proprietário','VENDA',1000,'R$ 1.000','Centro','Endereço fictício','Taubaté',100,0,0,0,'/property-placeholder.svg',$1,$1,'ativo',$2) returning *",[ids.a,record.lead])
  await assert.rejects(insert(),error=>error.code==='23514')
  await followup(record.lead,'advertising','Evidência de anúncio fictícia em teste',true)
  await assert.rejects(insert(),error=>error.code==='23514')
  await followup(record.lead,'photos','Evidência de fotos fictícia em teste',true)
  await owner(); await db.query('update public.agency_settings set require_property_moderation=false')
  await as('authenticated',ids.a)
  const property=(await insert()).rows[0]
  assert.equal(property.status,'rascunho'); assert.equal(property.moderation_status,'em_revisao')
  await as('authenticated',ids.admin)
  await db.query("update public.properties set status='ativo' where id=$1",[property.id])
  await followup(record.lead,'photos','Revogação fictícia registrada em teste',false)
  assert.equal((await db.query('select status from public.properties where id=$1',[property.id])).rows[0].status,'inativo')
  const revocation=(await db.query("select details,user_id from public.audit_logs where action='owner_photos' and target_id=$1 and details->>'authorized'='false'",[record.lead])).rows[0]
  assert.equal(revocation.user_id,ids.admin)
  assert.equal(revocation.details.previous_authorized,true)
  assert.equal(revocation.details.previous_evidence,'Evidência de fotos fictícia em teste')
  assert.equal(revocation.details.evidence,'Revogação fictícia registrada em teste')
  await denied(db.query('update public.properties set owner_lead_id=null where id=$1',[property.id]))
})

test('reaplicar a migração não perde leads, avisos, autorizações ou histórico',async()=>{
  await owner()
  const tables=['public.leads','public.owner_requests','public.owner_notices','public.properties','public.commissions','public.admin_users']
  const previous=await Promise.all(tables.map(count))
  await db.exec(migration)
  assert.deepEqual(await Promise.all(tables.map(count)),previous)
  assert.equal((await db.query("select message from public.leads where name='Contato anterior'")).rows[0].message,'Preservar histórico')
})
