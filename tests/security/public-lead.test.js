import {before,after,test} from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {PGlite} from '@electric-sql/pglite'

// Pilha atual completa, em PostgreSQL isolado; não usa Auth/SMTP/Storage reais.
const db=await PGlite.create()
const admin='30000000-0000-4000-8000-000000000001',broker='30000000-0000-4000-8000-000000000002'
const sql=path=>readFile(new URL('../../'+path,import.meta.url),'utf8')
let migration,sequence=0
const payload=(patch={})=>({name:'Contato fictício',phone:'1298'+String(++sequence).padStart(7,'0'),email:'teste@example.test',subject:'Contato',message:'Atendimento fictício',website:'',property_id:null,...patch})
async function session(role='postgres',id=''){
  await db.exec('reset role')
  await db.query("select set_config('request.jwt.claims',$1,false),set_config('request.jwt.claim.sub',$2,false)",[JSON.stringify({role,sub:id}),id])
  if(role!=='postgres')await db.exec('set role '+role)
}
const count=async table=>Number((await db.query('select count(*) from '+table)).rows[0].count)
const submit=async(data,key=crypto.randomUUID())=>(await db.query('select public.submit_public_lead($1,$2) r',[key,data])).rows[0].r
const invalid=promise=>assert.rejects(promise,e=>e.code==='22023')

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
  for(const file of ['supabase/staging/empty-project-base.sql','supabase/migrations/20261201_existing_project_crm.sql','supabase/migrations/20261202_owner_intake.sql','supabase/migrations/20261203_property_identity_guard.sql','supabase/migrations/20261203_public_catalog.sql'])await db.exec(await sql(file))
  for(const id of [admin,broker]){
    await db.query('insert into auth.users(id,email) values($1,$2)',[id,id+'@example.test'])
    await db.query("update public.admin_users set role=$1,status='active' where id=$2",[id===admin?'admin':'corretor',id])
  }
  await db.query("insert into public.leads(name,phone,message) values('Histórico preservado','12999990000','Contato antigo')")
  await db.query("insert into public.properties(title,type,price_num,price_display,neighborhood,address,city,beds,baths,parking,area,image,status,moderation_status,created_by,broker_id) values('Título público do servidor','VENDA',1,'R$ 1','Centro','Rua fictícia','Taubaté',0,0,0,1,'/property-placeholder.svg','ativo','publicado',$1,$1),('Rascunho privado','VENDA',1,'R$ 1','Centro','Rua fictícia','Taubaté',0,0,0,1,'/property-placeholder.svg','rascunho','em_revisao',$1,$1)",[broker])
  migration=await sql('supabase/migrations/20261203_public_lead_intake.sql');await db.exec(migration)
})
after(async()=>{await db.close()})

test('RPC pública valida no servidor e não devolve identificador privado do lead',async()=>{
  await session('anon')
  assert.deepEqual((await db.query('select public.public_lead_intake_status() s')).rows[0].s,{version:1,direct_insert_blocked:true})
  const data=payload({name:'  Contato normalizado  ',phone:'+55 (12) 99999-0001'})
  const receipt=await submit(data)
  assert.deepEqual(Object.keys(receipt).sort(),['accepted','receipt']);assert.equal(receipt.accepted,true)
  await assert.rejects(db.query('select * from public.leads'),e=>e.code==='42501')
  await session()
  const row=(await db.query("select name,phone,email,status,history from public.leads where name='Contato normalizado'")).rows[0]
  assert.equal(row.phone,'12999990001');assert.equal(row.status,'novo');assert.equal(row.history[0].note,'Contato recebido pelo site')
})

test('reenvios iguais gravam um lead e um recibo; mudança de dados exige chave nova',async()=>{
  const data=payload(),key=crypto.randomUUID()
  await session();const before=await count('public.leads')
  await session('anon');const first=await submit(data,key)
  assert.deepEqual(await submit({...data,phone:'+55 '+data.phone},key),first)
  await invalid(submit({...data,message:'Outra solicitação'},key))
  const second=await submit(data)
  assert.notEqual(first.receipt,second.receipt)
  await session();assert.equal(await count('public.leads'),before+2)
  assert.equal(Number((await db.query('select count(*) from app_private.public_lead_receipts where request_id=$1',[key])).rows[0].count),1)
})

test('payload inválido, campos de permissão e honeypot não consomem gravações',async()=>{
  await session();const before=await count('public.leads')
  await session('anon')
  for(const patch of [{name:''},{phone:'123'},{email:'a@b'},{message:{}},{message:'x'.repeat(10001)},{website:'bot'},{broker_id:broker},{status:'fechado'},{history:[]},{property_id:'1'},{property_id:-1},{property_id:1.1},{property_id:9999999999},{property_id:{}}])await invalid(submit(payload(patch)))
  await session();assert.equal(await count('public.leads'),before)
})

test('interesse usa apenas imóvel publicado e título/responsável produzidos pelo servidor',async()=>{
  await session('anon')
  const data=payload({property_id:1,subject:'Título forjado'}),key=crypto.randomUUID()
  const first=await submit(data,key)
  for(const id of [2,999])await invalid(submit(payload({property_id:id})))
  await session()
  const lead=(await db.query('select * from public.leads where phone=$1',[data.phone])).rows[0]
  assert.equal(lead.property_title,'Título público do servidor');assert.equal(lead.broker_id,broker);assert.equal(lead.subject,'Interesse no imóvel #1')
  await db.query("update public.properties set status='inativo' where id=1")
  await session('anon');assert.deepEqual(await submit(data,key),first)
  await session();await db.query("update public.properties set status='ativo' where id=1")
})

test('INSERT direto e tabelas antigas não permitem contornar validação, inclusive autenticado',async()=>{
  for(const role of ['anon','authenticated']){
    await session(role,role==='authenticated'?admin:'')
    for(const statement of ["insert into public.leads(name,phone) values('Não gravar','12999990000')","insert into public.contact_forms(name,email,phone,subject,message) values('Não gravar','t@example.test','12999990000','X','X')","insert into public.property_inquiries(property_id,name,email,phone) values(1,'Não gravar','t@example.test','12999990000')"])
      await assert.rejects(db.query(statement),e=>e.code==='42501')
    for(const table of ['public_lead_receipts','public_lead_limits','public_lead_config'])await assert.rejects(db.query('select * from app_private.'+table),e=>e.code==='42501')
  }
  // Mesmo uma concessão e política permissiva futura não reabrem INSERT.
  await session();await db.exec('grant insert on public.leads to anon;create policy legacy_insert_test on public.leads for insert to anon with check(true)')
  await session('anon');await assert.rejects(db.query("insert into public.leads(name,phone) values('Não gravar','12999990000')"),e=>e.code==='42501')
  await session();await db.exec('revoke insert on public.leads from anon;drop policy legacy_insert_test on public.leads')
})

test('cota é do contato normalizado e reenvio válido não consome nova unidade',async()=>{
  await session();await db.exec('update app_private.public_lead_config set requests_per_hour=2')
  const data=payload(),key=crypto.randomUUID()
  await session('anon');const first=await submit(data,key)
  await submit({...data,message:'Nova solicitação legítima'})
  await assert.rejects(submit({...data,phone:'+55 '+data.phone}),e=>e.code==='P0001'&&e.detail==='public_lead_rate_limit')
  assert.deepEqual(await submit(data,key),first)
  await session();await db.exec("update app_private.public_lead_limits set window_start=now()-interval '2 hours';update app_private.public_lead_config set requests_per_hour=6")
  await session('anon');await submit(data)
})

test('falha intermediária reverte lead, recibo e cota; nova tentativa funciona uma vez',async()=>{
  await session()
  const tables=['public.leads','app_private.public_lead_receipts','app_private.public_lead_limits']
  const previous=await Promise.all(tables.map(count))
  await db.exec("create function public.qa_fail_intake() returns trigger language plpgsql as $$begin if new.name='QA falha' then raise exception 'Falha fictícia' using errcode='23514';end if;return new;end$$;create trigger qa_fail_intake before insert on public.leads for each row execute function public.qa_fail_intake()")
  const data=payload({name:'QA falha'}),key=crypto.randomUUID()
  await session('anon');await assert.rejects(submit(data,key),e=>e.code==='23514')
  await session();assert.deepEqual(await Promise.all(tables.map(count)),previous)
  await db.exec('drop trigger qa_fail_intake on public.leads;drop function public.qa_fail_intake()')
  await session('anon');const first=await submit(data,key);assert.deepEqual(await submit(data,key),first)
})

test('nova migração preserva CRM, captação de proprietário e reaplicação',async()=>{
  await session('authenticated',admin)
  await db.query("update public.leads set status='em_contato' where name='Histórico preservado'")
  assert.equal((await db.query("select status from public.leads where name='Histórico preservado'")).rows[0].status,'em_contato')
  await db.query('update public.agency_settings set owner_intake_enabled=true,owner_default_assignee=$1',[admin])
  await session('anon')
  const owner=(await db.query('select public.submit_owner_request($1,$2) r',[crypto.randomUUID(),{name:'Proprietário fictício',phone:'12999990005',city:'Taubaté',neighborhood:'Centro',property_type:'casa',goal:'vender',contact_consent:true,website:''}])).rows[0].r
  assert.equal(owner.accepted,true)
  await session();const before=await count('public.leads');await db.exec(migration);assert.equal(await count('public.leads'),before)
  assert.equal(await count('public.owner_notices'),1)
})
