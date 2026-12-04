import { before, after, test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { PGlite } from '@electric-sql/pglite'

// PostgreSQL isolado em memória. Auth/Storage abaixo reproduzem apenas as
// interfaces SQL usadas nas políticas; não substituem testes no Supabase real.
const db = await PGlite.create()
const ids = {
  admin:'00000000-0000-4000-8000-000000000001',
  a:'00000000-0000-4000-8000-000000000002',
  b:'00000000-0000-4000-8000-000000000003',
  pending:'00000000-0000-4000-8000-000000000004',
  suspended:'00000000-0000-4000-8000-000000000005',
}
const sqlFile = path => readFile(new URL('../../' + path,import.meta.url),'utf8')
let migration
async function owner() {
  await db.exec('reset role')
  await db.query("select set_config('request.jwt.claims','{}',false),set_config('request.jwt.claim.sub','',false)")
}
async function as(role,id) {
  await owner()
  assert.ok(['anon','authenticated'].includes(role))
  await db.exec('set role ' + role)
  await db.query("select set_config('request.jwt.claims',$1,false),set_config('request.jwt.claim.sub',$2,false)",[JSON.stringify({ role,sub:id || '' }),id || ''])
}
const count = async sql => Number((await db.query(sql)).rows[0].count)
const denied = async sql => assert.rejects(db.query(sql),error => error.code === '42501')
async function insertProperty(title,creator,status = 'ativo') {
  return (await db.query("insert into public.properties(title,type,price_num,price_display,neighborhood,address,city,beds,baths,parking,area,image,created_by,broker_id,status) values($1,'VENDA',1000.50,'R$ 1.000,50','Centro','Endereço de teste','Taubaté',2,1,1,80,'/property-placeholder.svg',$2,$2,$3) returning *",[title,creator,status])).rows[0]
}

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
    grant usage on schema auth,storage to anon,authenticated;
    grant all on storage.objects to anon,authenticated;
    create policy legacy_storage_global on storage.objects for all to anon,authenticated using(true) with check(true);`)
  await db.exec(await sqlFile('supabase/schema.sql'))
  await db.exec(await sqlFile('supabase/schema-admin.sql'))
  await db.exec(await sqlFile('supabase/add-address-fields.sql'))
  // Gatilho legado encontrado no Supabase real: deve coexistir com o novo CRM.
  await db.exec(`create table public.profiles(id uuid primary key,nome text,email text,creci text,role text default 'corretor',aprovado boolean default false,created_at timestamptz default now());
    create function public.handle_new_user() returns trigger language plpgsql security definer set search_path=public as $$ begin insert into public.profiles(id,nome,email,creci) values(new.id,new.raw_user_meta_data->>'nome',new.email,new.raw_user_meta_data->>'creci'); return new; end $$;
    create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();`)
  await db.exec('grant all on all tables in schema public to anon,authenticated; grant usage,select on all sequences in schema public to anon,authenticated;')
  for (const [key,id] of Object.entries(ids)) {
    await db.query('insert into auth.users(id,email,raw_user_meta_data) values($1,$2,$3)',[id,key + '@example.test',{ name:key,role:'admin',status:'active' }])
    if (!['pending','suspended'].includes(key)) await db.query("insert into public.admin_users(id,email,password_hash,name,role,status) values($1,$2,'fixture',$3,$4,'active')",[id,key + '@example.test',key,key === 'admin' ? 'admin' : 'corretor'])
  }
  await db.query("insert into public.contact_forms(name,email,phone,subject,message) values('Contato histórico','old@example.test','11999990000','Teste','Preservar registro')")
  migration = await sqlFile('supabase/migrations/20261201_existing_project_crm.sql')
  await db.exec(migration)
  await db.exec(await sqlFile('supabase/migrations/20261203_property_identity_guard.sql'))
  await db.exec(await sqlFile('supabase/migrations/20261203_public_catalog.sql'))
  await db.query("update public.admin_users set status='suspended' where id=$1",[ids.suspended])
  await insertProperty('Anúncio público',ids.a)
  await insertProperty('Rascunho privado',ids.b,'rascunho')
  await db.query("update public.agency_settings set company_name='Empresa de teste',company_email='contato@example.test',privacy_retention='Critério de teste'")
})
after(async () => { await db.close() })

test('frontend autenticado não consegue ler ou alterar hashes e CPF legados',async () => {
  await as('authenticated',ids.admin)
  await denied('select password_hash from public.admin_users')
  await denied('select cpf from public.admin_users')
  await denied("update public.admin_users set password_hash='forged'")
  assert.ok((await db.query('select id,name,status from public.admin_users')).rows.length > 0)
})

test('migração roda novamente sem perder anúncios, contas ou contatos históricos', async () => {
  await owner()
  await db.exec(migration)
  await db.exec(await sqlFile('supabase/migrations/20261203_property_identity_guard.sql'))
  await db.exec(await sqlFile('supabase/migrations/20261203_public_catalog.sql'))
  assert.equal(await count('select count(*) from public.properties'),2)
  assert.equal(await count('select count(*) from public.contact_forms'),1)
  assert.equal(await count('select count(*) from public.admin_users'),5)
  assert.equal(await count("select count(*) from public.leads where name='Contato histórico'"),1)
})

test('anônimo vê só anúncios ativos e não lê perfis ou contatos privados', async () => {
  await as('anon')
  assert.equal(await count('select count(*) from public.property_catalog'),1)
  await denied('select * from public.properties')
  await denied('select * from public.admin_users')
  await denied('select * from public.leads')
  assert.equal(await count('select count(*) from public.contact_forms'),0)
})

test('dados públicos da imobiliária não contêm regras internas; perfis exigem opção do titular', async () => {
  await as('anon')
  const data = (await db.query('select public.public_agency_info() as info')).rows[0].info
  assert.equal(data.company_name,'Empresa de teste')
  assert.equal(data.default_commission_rate,undefined)
  assert.equal(await count('select count(*) from public.public_brokers'),0)
  await as('authenticated',ids.a)
  await db.query('update public.admin_users set public_profile_enabled=true where id=$1',[ids.a])
  await as('anon')
  const rows = (await db.query('select * from public.public_brokers')).rows
  assert.equal(rows.length,1)
  assert.equal(rows[0].password_hash,undefined)
  assert.equal(rows[0].email,undefined)
  assert.equal(rows[0].creci_card_front,undefined)
  await as('authenticated',ids.admin)
  await db.query('update public.admin_users set public_profile_enabled=true where id=$1',[ids.admin])
  await as('anon')
  assert.equal(await count('select count(*) from public.public_brokers'),2)
})

test('contato público é salvo e atribuído ao responsável sem permitir forjar responsável', async () => {
  await as('anon')
  await db.query("insert into public.leads(id,name,phone,property_id) values('10000000-0000-4000-8000-000000000001','Contato de teste','11999990000',1)")
  await denied("insert into public.leads(name,phone,broker_id) values('Ataque de teste','11999990000','" + ids.b + "')")
  await owner()
  assert.equal((await db.query("select broker_id from public.leads where id='10000000-0000-4000-8000-000000000001'")).rows[0].broker_id,ids.a)
  await db.query('insert into public.leads(name,phone,broker_id) values($1,$2,$3)',['Contato B','11999990000',ids.b])
})

test('corretor aprovado lê e atualiza somente contatos atribuídos a ele', async () => {
  await as('authenticated',ids.a)
  assert.equal(await count('select count(*) from public.leads'),1)
  const update = await db.query("update public.leads set status='proposta' where name='Contato B' returning id")
  assert.equal(update.rows.length,0)
  await db.query("update public.leads set status='em_contato' where name='Contato de teste'")
  await denied("update public.leads set broker_id='" + ids.b + "' where name='Contato de teste'")
})

test('pendentes e suspensos não ganham acesso aos contatos nem publicam anúncios', async () => {
  for (const id of [ids.pending,ids.suspended]) {
    await as('authenticated',id)
    assert.equal(await count('select count(*) from public.leads'),0)
    await assert.rejects(insertProperty('Não deve publicar',id),error => error.code === '42501')
  }
})

test('revisão de anúncios é aplicada no servidor e não aceita trocar criador por outro usuário', async () => {
  await as('authenticated',ids.a)
  const property = await insertProperty('Revisão obrigatória',ids.admin,'ativo')
  assert.equal(property.status,'rascunho')
  assert.equal(property.moderation_status,'em_revisao')
  assert.equal(property.created_by,ids.a)
  await db.query('update public.properties set created_by=$1,broker_id=$1,featured=true where id=$2',[ids.b,property.id])
  const row = (await db.query('select * from public.properties where id=$1',[property.id])).rows[0]
  assert.equal(row.created_by,ids.a)
  assert.equal(row.broker_id,ids.a)
  assert.equal(row.featured,false)
})

test('perfil não pode se promover e administrador não se bloqueia pelo próprio painel', async () => {
  await as('authenticated',ids.b)
  await denied("update public.admin_users set role='admin' where id='" + ids.b + "'")
  await as('authenticated',ids.admin)
  await denied("update public.admin_users set status='suspended' where id='" + ids.admin + "'")
  await db.query('update public.admin_users set bio=$1 where id=$2',['Biografia de teste',ids.b])
})

test('cadastro com metadados de administrador sempre cria corretor pendente', async () => {
  await owner()
  const id = '00000000-0000-4000-8000-000000000006'
  await db.query('insert into auth.users(id,email,raw_user_meta_data) values($1,$2,$3)',[id,'new@example.test',{ name:'Novo profissional',role:'admin',status:'active',terms_accepted:true }])
  const profile = (await db.query('select role,status from public.admin_users where id=$1',[id])).rows[0]
  assert.deepEqual(profile,{ role:'corretor',status:'pending' })
  const legacy = (await db.query('select role,aprovado from public.profiles where id=$1',[id])).rows[0]
  assert.deepEqual(legacy,{ role:'corretor',aprovado:false })
})

test('comissão é calculada pelo banco com centavos e não aceita valor forjado',async () => {
  await as('authenticated',ids.admin)
  const result = await db.query("insert into public.commissions(broker_id,property_title,deal_value,commission_rate,commission_amount) values($1,'Teste de cálculo',1000.50,6.25,999999) returning commission_amount",[ids.admin])
  assert.equal(Number(result.rows[0].commission_amount),62.53)
  await assert.rejects(db.query("insert into public.commissions(property_title,deal_value,commission_amount) values('Inválido','NaN',1)"),error => error.code === '23514')
})

test('documentos ficam privados mesmo com uma política antiga global permissiva', async () => {
  const path = ids.pending + '/creci/front-10000000-0000-4000-8000-000000000001.pdf'
  await as('authenticated',ids.pending)
  await db.query("insert into storage.objects(bucket_id,name,owner_id) values('broker-documents',$1,$2)",[path,ids.pending])
  assert.equal(await count("select count(*) from storage.objects where bucket_id='broker-documents'"),1)
  await denied("insert into storage.objects(bucket_id,name) values('broker-documents','" + ids.b + "/creci/front-outro.pdf')")
  await as('authenticated',ids.b)
  assert.equal(await count("select count(*) from storage.objects where bucket_id='broker-documents'"),0)
  await as('anon')
  assert.equal(await count("select count(*) from storage.objects where bucket_id='broker-documents'"),0)
  await as('authenticated',ids.admin)
  assert.equal(await count("select count(*) from storage.objects where bucket_id='broker-documents'"),1)
})

test('fotos públicas exigem equipe aprovada e pasta do titular no upload', async () => {
  await as('authenticated',ids.a)
  const path = 'properties/' + ids.a + '/draft/teste.png'
  await db.query("insert into storage.objects(bucket_id,name) values('property-photos',$1)",[path])
  await denied("insert into storage.objects(bucket_id,name) values('property-photos','properties/" + ids.b + "/draft/teste.png')")
  assert.equal((await db.query("delete from storage.objects where name=$1 returning id",[path])).rows.length,0)
  await as('authenticated',ids.pending)
  await denied("insert into storage.objects(bucket_id,name) values('property-photos','properties/" + ids.pending + "/draft/teste.png')")
  await as('anon')
  assert.equal(await count("select count(*) from storage.objects where bucket_id='property-photos'"),1)
})

test('fotos legadas continuam públicas mas contas do site não apagam nem sobrescrevem os arquivos',async () => {
  await owner()
  await db.exec("insert into storage.buckets(id,name,public) values('property-images','property-images',true),('new','new',true); insert into storage.objects(bucket_id,name) values('property-images','legacy.jpg'),('new','old.jpg');")
  await as('authenticated',ids.pending)
  await denied("insert into storage.objects(bucket_id,name) values('property-images','ataque.jpg')")
  assert.equal((await db.query("delete from storage.objects where bucket_id in ('property-images','new') returning id")).rows.length,0)
  assert.equal((await db.query("update storage.objects set name='alterado.jpg' where bucket_id='property-images' returning id")).rows.length,0)
  await as('anon')
  assert.equal(await count("select count(*) from storage.objects where bucket_id in ('property-images','new')"),2)
})

test('comissão e configurações só podem ser modificadas pela administração', async () => {
  await owner()
  await db.query("insert into public.commissions(broker_id,property_title,deal_value,commission_amount) values($1,'Negócio de teste',1000,60)",[ids.b])
  await as('authenticated',ids.a)
  assert.equal(await count('select count(*) from public.commissions'),0)
  assert.equal((await db.query('update public.agency_settings set default_commission_rate=99 returning id')).rows.length,0)
  await denied("insert into public.commissions(property_title,deal_value,commission_amount) values('Teste',1000,999)")
  await as('authenticated',ids.b)
  assert.equal(await count('select count(*) from public.commissions'),1)
})

test('logs registram o ator da sessão em vez do ator declarado no payload', async () => {
  await as('authenticated',ids.a)
  await db.query("insert into public.audit_logs(user_id,user_name,user_role,action,target_type) values($1,'Admin falso','admin','teste','leads')",[ids.admin])
  assert.equal(await count('select count(*) from public.audit_logs'),0)
  await as('authenticated',ids.admin)
  const row = (await db.query("select user_id,user_role from public.audit_logs where action='teste'")).rows[0]
  assert.deepEqual(row,{ user_id:ids.a,user_role:'corretor' })
})

test('rodízio usa apenas corretores aprovados e alterna a atribuição de contatos novos', async () => {
  await as('authenticated',ids.admin)
  await db.query("update public.agency_settings set lead_distribution_rule='round_robin'")
  await as('anon')
  await db.query("insert into public.leads(name,phone) values('Rodízio 1','11999990000')")
  await db.query("insert into public.leads(name,phone) values('Rodízio 2','11999990000')")
  await owner()
  const rows = (await db.query("select broker_id from public.leads where name like 'Rodízio %' order by name")).rows
  assert.equal(rows.length,2)
  assert.ok(rows.every(row => [ids.a,ids.b].includes(row.broker_id)))
  assert.notEqual(rows[0].broker_id,rows[1].broker_id)
})

test('histórico público não pode injetar objetos nem se passar por um profissional', async () => {
  await as('anon')
  await db.query("insert into public.leads(name,phone,history) values('Histórico seguro','11999990000',$1)",[{ arbitrary:'object',by:{ malicious:'object' } }])
  await owner()
  const history = (await db.query("select history from public.leads where name='Histórico seguro'")).rows[0].history
  assert.ok(Array.isArray(history))
  assert.equal(history[0].note,'Contato recebido pelo site')
  await as('authenticated',ids.admin)
  await assert.rejects(db.query("update public.leads set history='[{\"note\":{\"object\":true}}]'::jsonb where name='Histórico seguro'"),error => error.code === '23514')
})

test('aprovação exige CRECI e ambos os anexos privados vinculados ao titular', async () => {
  await as('authenticated',ids.admin)
  await assert.rejects(db.query("update public.admin_users set status='active' where id=$1",[ids.pending]),error => error.code === '23514')
  await as('authenticated',ids.pending)
  const front = ids.pending + '/creci/front-10000000-0000-4000-8000-000000000001.pdf'
  const back = ids.pending + '/creci/back-10000000-0000-4000-8000-000000000002.pdf'
  await db.query("insert into storage.objects(bucket_id,name) values('broker-documents',$1)",[back])
  await db.query('update public.admin_users set creci=$1,creci_card_front=$2,creci_card_back=$3 where id=$4',['QA-F',front,back,ids.pending])
  await as('authenticated',ids.admin)
  await db.query("update public.admin_users set status='active' where id=$1",[ids.pending])
  assert.equal((await db.query('select status from public.admin_users where id=$1',[ids.pending])).rows[0].status,'active')
})

test('corretor não falsifica a identidade profissional exibida no anúncio',async()=>{
  await owner()
  await db.query("update public.admin_users set name='Corretor responsável',creci='QA-IDENTIDADE',creci_uf='SP' where id=$1",[ids.a])
  await as('authenticated',ids.a)
  const property=await insertProperty('Identidade protegida',ids.a,'rascunho')
  assert.equal(property.broker_name,'Corretor responsável')
  assert.equal(property.broker_creci,'QA-IDENTIDADE-SP')
  const forged=(await db.query("update public.properties set broker_name='Outra pessoa',broker_creci='REGISTRO-FORJADO' where id=$1 returning broker_name,broker_creci",[property.id])).rows[0]
  assert.deepEqual(forged,{broker_name:'Corretor responsável',broker_creci:'QA-IDENTIDADE-SP'})
})

test('catálogo público não expõe unidade, CEP ou dados internos do cadastro',async()=>{
  await owner()
  await db.exec('create policy legacy_global_read_test on public.properties for select to authenticated using (true)')
  await db.query("update public.properties set number='731',complement='UNIDADE PRIVADA DE TESTE',cep='12000-000' where id=1")
  await as('anon')
  await denied('select number,complement,cep from public.properties where id=1')
  const published=(await db.query('select * from public.property_catalog where id=1')).rows[0]
  assert.equal(published.title,'Anúncio público')
  for(const field of ['number','complement','cep','updated_by','owner_lead_id','created_by']) assert.equal(Object.hasOwn(published,field),false)
  await as('authenticated',ids.pending)
  assert.equal(await count('select count(*) from public.properties where id=1'),0)
  assert.equal(await count('select count(*) from public.property_catalog where id=1'),1)
  await as('authenticated',ids.b)
  assert.equal(await count('select count(*) from public.properties where id=1'),0)
  assert.equal(await count('select count(*) from public.property_catalog where id=1'),1)
  await as('authenticated',ids.a)
  assert.equal((await db.query('select complement from public.properties where id=1')).rows[0].complement,'UNIDADE PRIVADA DE TESTE')
  await owner()
  await db.exec('drop policy legacy_global_read_test on public.properties')
})

test('projeção pública não divulga rascunhos nem anúncios ainda em revisão',async()=>{
  await owner()
  const review=await insertProperty('Ainda em revisão',ids.a)
  await db.query("update public.properties set moderation_status='em_revisao' where id=$1",[review.id])
  await as('anon')
  assert.equal(await count('select count(*) from public.property_catalog where id=2'),0)
  assert.equal((await db.query('select count(*) from public.property_catalog where id=$1',[review.id])).rows[0].count,0)
  await as('authenticated',ids.admin)
  assert.equal((await db.query('select title from public.properties where id=$1',[review.id])).rows[0].title,'Ainda em revisão')
})
