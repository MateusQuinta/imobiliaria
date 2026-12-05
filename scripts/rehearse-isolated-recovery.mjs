// Ensaio Windows EXCLUSIVO com fixtures: nunca conecta a Supabase ou aceita um destino externo.
import assert from 'node:assert/strict'
import path from 'node:path'
import net from 'node:net'
import {fileURLToPath} from 'node:url'
import {randomBytes,randomUUID,createHash} from 'node:crypto'
import {spawn} from 'node:child_process'
import {mkdir,readFile,writeFile} from 'node:fs/promises'
import {invoke,privateDirectory,verifyTool,encryptedArchive} from './backup-staging-database.mjs'

const root=fileURLToPath(new URL('../',import.meta.url))
const admin='40000000-0000-4000-8000-000000000001'
const broker='40000000-0000-4000-8000-000000000002'
const other='40000000-0000-4000-8000-000000000003'
const sqlLiteral=value=>"'"+String(value).replaceAll("'","''")+"'"
const digest=bytes=>createHash('sha256').update(bytes).digest('hex')
const session=(role,id='')=>`SET request.jwt.claim.sub=${sqlLiteral(id)};SET request.jwt.claims=${sqlLiteral(JSON.stringify({role,sub:id}))};SET ROLE ${role};`
const migrations=['20261201_existing_project_crm.sql','20261202_owner_intake.sql','20261203_property_identity_guard.sql','20261203_public_catalog.sql','20261203_public_lead_intake.sql','20261204_private_crm_rpc.sql','20261204_photo_listing.sql','20261204_lead_history_guard.sql','20261204_lead_history_status.sql','20261205_lead_history_authorship.sql']

async function unusedLocalPort(){
  const server=net.createServer()
  await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve)})
  const port=server.address().port
  await new Promise((resolve,reject)=>server.close(error=>error?reject(error):resolve()))
  return port
}

const interfaces=`
CREATE ROLE anon;CREATE ROLE authenticated;CREATE ROLE service_role BYPASSRLS;
CREATE SCHEMA auth;CREATE SCHEMA storage;
CREATE TABLE auth.users(id uuid PRIMARY KEY,email text,raw_user_meta_data jsonb DEFAULT '{}');
CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$SELECT nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
CREATE FUNCTION auth.role() RETURNS text LANGUAGE sql STABLE AS $$SELECT current_setting('request.jwt.claims',true)::jsonb->>'role'$$;
CREATE TABLE storage.buckets(id text PRIMARY KEY,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
CREATE TABLE storage.objects(id uuid DEFAULT gen_random_uuid() PRIMARY KEY,bucket_id text REFERENCES storage.buckets(id),name text,owner_id text,UNIQUE(bucket_id,name));
ALTER TABLE storage.objects ENABLE ROW LEVEL SECURITY;
CREATE FUNCTION storage.foldername(text) RETURNS text[] LANGUAGE sql IMMUTABLE AS $$SELECT (string_to_array($1,'/'))[1:array_length(string_to_array($1,'/'),1)-1]$$;
GRANT USAGE ON SCHEMA auth,storage TO anon,authenticated;GRANT ALL ON storage.objects TO anon,authenticated;
`

// Não instala função persistente nem inclui OIDs próprios de cada cluster na comparação.
const inventory=`
CREATE FUNCTION pg_temp.effective_acl(aclitem[],"char",oid) RETURNS jsonb LANGUAGE sql STABLE AS $acl$
 SELECT coalesce(jsonb_agg(jsonb_build_array(grantor::regrole::text,CASE WHEN grantee=0 THEN 'PUBLIC' ELSE grantee::regrole::text END,privilege_type,is_grantable) ORDER BY grantor::regrole::text,CASE WHEN grantee=0 THEN 'PUBLIC' ELSE grantee::regrole::text END,privilege_type,is_grantable),'[]')
 FROM aclexplode(coalesce($1,acldefault($2,$3)))
$acl$;
CREATE FUNCTION pg_temp.fixture_inventory() RETURNS jsonb LANGUAGE plpgsql AS $$
DECLARE object_row record; row_count bigint; fingerprint text; tables jsonb:='{}'; seqs jsonb:='{}';
BEGIN
 FOR object_row IN SELECT schemaname,tablename FROM pg_tables WHERE schemaname IN ('public','app_private','auth','storage') ORDER BY schemaname,tablename LOOP
  EXECUTE format('SELECT count(*),md5(coalesce(jsonb_agg(to_jsonb(r) ORDER BY to_jsonb(r)::text)::text,''[]'')) FROM %I.%I r',object_row.schemaname,object_row.tablename) INTO row_count,fingerprint;
  tables:=tables||jsonb_build_object(object_row.schemaname||'.'||object_row.tablename,jsonb_build_object('count',row_count,'digest',fingerprint));
 END LOOP;
 FOR object_row IN SELECT schemaname,sequencename,start_value,min_value,max_value,increment_by,cycle,cache_size FROM pg_sequences WHERE schemaname IN ('public','app_private','auth','storage') ORDER BY schemaname,sequencename LOOP
  EXECUTE format('SELECT jsonb_build_object(''last_value'',last_value,''is_called'',is_called)::text FROM %I.%I',object_row.schemaname,object_row.sequencename) INTO fingerprint;
  seqs:=seqs||jsonb_build_object(object_row.schemaname||'.'||object_row.sequencename,jsonb_build_object('state',fingerprint::jsonb,'settings',to_jsonb(object_row)-'schemaname'-'sequencename'));
 END LOOP;
 RETURN jsonb_build_object('tables',tables,'sequences',seqs,
 'schemas',(SELECT jsonb_agg(jsonb_build_array(nspname,pg_get_userbyid(nspowner),pg_temp.effective_acl(nspacl,'n',nspowner)) ORDER BY nspname) FROM pg_namespace WHERE nspname IN ('public','app_private','auth','storage')),
 'columns',(SELECT jsonb_agg(jsonb_build_array(n.nspname,c.relname,a.attname,a.attnum,a.atttypid::regtype::text,a.atttypmod,a.attnotnull,a.attidentity,a.attgenerated,pg_get_expr(d.adbin,d.adrelid),pg_temp.effective_acl(a.attacl,'c',c.relowner)) ORDER BY n.nspname,c.relname,a.attnum) FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace JOIN pg_attribute a ON a.attrelid=c.oid AND a.attnum>0 AND NOT a.attisdropped LEFT JOIN pg_attrdef d ON d.adrelid=c.oid AND d.adnum=a.attnum WHERE n.nspname IN ('public','app_private','auth','storage') AND c.relkind IN ('r','v')),
 'constraints',(SELECT jsonb_agg(jsonb_build_array(n.nspname,c.relname,k.conname,pg_get_constraintdef(k.oid)) ORDER BY n.nspname,c.relname,k.conname) FROM pg_constraint k JOIN pg_class c ON c.oid=k.conrelid JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname IN ('public','app_private','auth','storage')),
 'views',(SELECT jsonb_agg(jsonb_build_array(n.nspname,c.relname,pg_get_viewdef(c.oid),c.reloptions) ORDER BY n.nspname,c.relname) FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname IN ('public','app_private','auth','storage') AND c.relkind='v'),
 'triggers',(SELECT jsonb_agg(jsonb_build_array(n.nspname,c.relname,t.tgname,t.tgenabled,pg_get_triggerdef(t.oid)) ORDER BY n.nspname,c.relname,t.tgname) FROM pg_trigger t JOIN pg_class c ON c.oid=t.tgrelid JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname IN ('public','app_private','auth','storage') AND NOT t.tgisinternal),
 'roles',(SELECT jsonb_agg(jsonb_build_array(rolname,rolsuper,rolinherit,rolcreaterole,rolcreatedb,rolcanlogin,rolreplication,rolbypassrls,rolconnlimit,rolvaliduntil,rolconfig) ORDER BY rolname) FROM pg_roles WHERE rolname IN ('postgres','anon','authenticated','service_role','fixture_source_admin')),
 'relations',(SELECT jsonb_agg(jsonb_build_array(n.nspname,c.relname,c.relkind,c.relrowsecurity,c.relforcerowsecurity,pg_get_userbyid(c.relowner),pg_temp.effective_acl(c.relacl,CASE WHEN c.relkind='S' THEN 's' ELSE 'r' END::"char",c.relowner)) ORDER BY n.nspname,c.relname) FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname IN ('public','app_private','auth','storage')),
 'policies',(SELECT jsonb_agg(to_jsonb(p) ORDER BY schemaname,tablename,policyname) FROM pg_policies p WHERE schemaname IN ('public','app_private','auth','storage')),
 'functions',(SELECT jsonb_agg(jsonb_build_array(n.nspname,p.proname,pg_get_functiondef(p.oid),pg_temp.effective_acl(p.proacl,'f',p.proowner),pg_get_userbyid(p.proowner)) ORDER BY n.nspname,p.proname,p.oid::regprocedure::text) FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace WHERE n.nspname IN ('public','app_private','auth','storage')));
END $$;SELECT pg_temp.fixture_inventory();`

async function main(){
  if(process.platform!=='win32'||process.argv.length!==2)throw new Error('Ensaio local Windows sem argumentos; não aceita URL, projeto ou destino informado.')
  const lock=JSON.parse(await readFile(path.join(root,'scripts/backup-tools.lock.json'),'utf8'))
  const zip=path.join(root,'tmp.local/postgresql-17.12-3-windows-x64-binaries.zip')
  const zipSource=lock.sources.find(item=>item.url.endsWith('/postgresql-17.12-3-windows-x64-binaries.zip'))
  assert.ok(zipSource)
  await verifyTool(zip,zipSource.sha256)
  const sevenEntry=lock.files.find(item=>item.path.endsWith('/7za.exe'))
  assert.ok(sevenEntry)
  const seven=path.join(root,sevenEntry.path)
  await verifyTool(seven,sevenEntry.sha256)
  const runRoot=path.join('D:/VivaBelleBackups/isolated-drill',randomUUID())
  await privateDirectory(runRoot)
  const tools=path.join(runRoot,'tools')
  await mkdir(tools)
  await invoke(seven,['x',zip,'-o'+tools,'pgsql\\bin\\*','pgsql\\lib\\*','pgsql\\share\\*','-y'],{label:'Extração do pacote verificado'})
  const bin=path.join(tools,'pgsql/bin')
  const executable=name=>path.join(bin,name+'.exe')
  const baseEnv=Object.fromEntries(Object.entries(process.env).filter(([key])=>!/^PG/i.test(key)))
  Object.assign(baseEnv,{TEMP:path.join(root,'tmp.local'),TMP:path.join(root,'tmp.local'),PGCONNECT_TIMEOUT:'5',PGCLIENTENCODING:'UTF8',PGSSLMODE:'disable',PGAPPNAME:'vivabelle-isolated-fixtures'})
  const clusters=[]
  let report
  let failure
  // pg_ctl inicia um processo persistente; não esperar EOF de pipes herdados pelo servidor.
  function control(args,allowed=[0]){
    return new Promise((resolve,reject)=>{
      const child=spawn(executable('pg_ctl'),args,{env:baseEnv,windowsHide:true,stdio:'ignore'})
      let finished=false
      const finish=(error,code)=>{
        if(finished)return
        finished=true
        clearTimeout(timer)
        if(error)reject(error)
        else resolve(code)
      }
      const timer=setTimeout(()=>{child.kill();finish(new Error('Controle de cluster fictício excedeu o prazo.'))},30000)
      child.once('error',()=>finish(new Error('Controle de cluster fictício não iniciou.')))
      child.once('exit',code=>allowed.includes(code)?finish(null,code):finish(new Error('Controle de cluster fictício recusado (código '+code+').')))
    })
  }
  async function start(name){
    const data=path.join(runRoot,name),user='fixture_'+name+'_admin',password=randomBytes(32).toString('hex')
    const port=await unusedLocalPort()
    console.log('Inicializando cluster fictício: '+name)
    await invoke(executable('initdb'),['-D',data,'-U',user,'--encoding=UTF8','--locale=C','--auth-host=reject','--auth-local=reject','--no-instructions'],{env:baseEnv,label:'Inicialização '+name,timeout:60000})
    // Modo single-user não abre rede. Senha transitória só por stdin; nunca em arquivo/argv.
    await invoke(executable('postgres'),['--single','-D',data,'-c','exit_on_error=true','postgres'],{env:baseEnv,input:`ALTER ROLE ${user} PASSWORD ${sqlLiteral(password)};\n`,label:'Credencial transitória '+name,timeout:20000})
    await writeFile(path.join(data,'pg_hba.conf'),`host all ${user} 127.0.0.1/32 scram-sha-256\nhost all all 0.0.0.0/0 reject\nhost all all ::0/0 reject\n`)
    const entry={name,data,user,port,env:{...baseEnv,PGPASSWORD:password},started:false}
    clusters.push(entry)
    // Sem serviço, firewall ou PATH; conexões somente no loopback e sempre autenticadas.
    await control(['start','-D',data,'-l',path.join(runRoot,name+'.log'),'-w','-t','20','-o',`-h 127.0.0.1 -p ${port} -c max_connections=10 -c shared_buffers=16MB -c log_min_error_statement=panic`])
    entry.started=true
    await query(entry,`SELECT CASE WHEN current_setting('data_directory')=${sqlLiteral(data.replaceAll('\\','/'))} THEN 1 ELSE 0 END;`,'postgres').then(value=>assert.equal(value.trim(),'1'))
    await query(entry,'CREATE DATABASE fixture;','postgres')
    return entry
  }
  async function query(cluster,sql,database='fixture',applicationName='vivabelle-isolated-fixtures'){
    assert.ok(clusters.includes(cluster))
    const output=await invoke(executable('psql'),['-X','-qAt','-v','ON_ERROR_STOP=1','-h','127.0.0.1','-p',String(cluster.port),'-U',cluster.user,'-d',database],{env:{...cluster.env,PGAPPNAME:applicationName},input:(cluster.sqlRole?'SET ROLE postgres;':'')+sql,label:'SQL fictício '+cluster.name,timeout:60000})
    return output.toString('utf8').trim()
  }
  const asJson=async(cluster,sql,applicationName)=>JSON.parse(await query(cluster,sql,'fixture',applicationName))
  async function waitForSql(cluster,sql,label){
    for(let attempt=0;attempt<20;attempt++){
      const result=await query(cluster,sql)
      if(result==='1')return
      if(result!=='0')throw new Error('Consulta de barreira não retornou um indicador válido.')
      await new Promise(resolve=>setTimeout(resolve,100))
    }
    throw new Error('Barreira de concorrência local não foi comprovada: '+label)
  }
  try{
    const source=await start('source')
    await query(source,'CREATE ROLE postgres SUPERUSER NOLOGIN;')
    source.sqlRole=true
    await query(source,interfaces)
    await query(source,await readFile(path.join(root,'supabase/staging/empty-project-base.sql'),'utf8'))
    for(const migration of migrations){
      console.log('Pilha local: '+migration)
      await query(source,await readFile(path.join(root,'supabase/migrations',migration),'utf8'))
    }
    await query(source,`INSERT INTO auth.users(id,email,raw_user_meta_data) VALUES ${[admin,broker,other].map((id,index)=>`(${sqlLiteral(id)},'fixture${index}@example.test','{"name":"Profissional fictício"}')`).join(',')};UPDATE public.admin_users SET role=CASE WHEN id='${admin}' THEN 'admin' ELSE 'corretor' END,status='active';UPDATE public.agency_settings SET owner_intake_enabled=true,owner_default_assignee='${broker}';`)
    const requestId=randomUUID(),payload={name:'Proprietário fictício de recuperação',phone:'12999990000',city:'Taubaté',neighborhood:'Centro',property_type:'casa',goal:'vender',contact_consent:true,website:''}
    const submit=session('anon')+`SELECT jsonb_build_object('pid',pg_backend_pid(),'receipt',public.submit_owner_request('${requestId}',${sqlLiteral(JSON.stringify(payload))}));`
    const barrierApp='fixture-barrier-'+requestId,submitApp='fixture-submit-'+requestId
    // Segurar a mesma trava da RPC garante sobreposição, não apenas dois PIDs sequenciais.
    const barrier=query(source,`BEGIN;SELECT pg_advisory_xact_lock(hashtextextended('${requestId}',0));SELECT pg_sleep(10);COMMIT;`,'fixture',barrierApp).then(()=>({ok:true}),error=>({error}))
    await waitForSql(source,`SELECT CASE WHEN EXISTS(SELECT 1 FROM pg_stat_activity WHERE wait_event='PgSleep' AND application_name='${barrierApp}') THEN 1 ELSE 0 END;`,'trava inicial')
    const submissions=Promise.all([asJson(source,submit,submitApp),asJson(source,submit,submitApp)]).then(values=>({values}),error=>({error}))
    await waitForSql(source,`SELECT CASE WHEN count(DISTINCT w.pid)=2 THEN 1 ELSE 0 END FROM pg_locks w JOIN pg_locks h ON h.locktype=w.locktype AND h.database=w.database AND h.classid=w.classid AND h.objid=w.objid AND h.objsubid=w.objsubid JOIN pg_stat_activity holder ON holder.pid=h.pid JOIN pg_stat_activity waiter ON waiter.pid=w.pid WHERE w.locktype='advisory' AND NOT w.granted AND h.granted AND holder.application_name='${barrierApp}' AND waiter.application_name='${submitApp}';`,'duas requisições aguardando a mesma trava')
    const [submitted,released]=await Promise.all([submissions,barrier])
    if(submitted.error)throw submitted.error
    if(released.error)throw released.error
    const concurrent=submitted.values
    assert.notEqual(concurrent[0].pid,concurrent[1].pid)
    assert.deepEqual(concurrent[0].receipt,concurrent[1].receipt)
    const lead=(await query(source,'SELECT id FROM public.leads;')).trim()
    assert.match(lead,/^[a-f0-9-]{36}$/)
    await query(source,session('authenticated',admin)+`SELECT public.update_owner_followup('${lead}','draft','Rascunho fictício sem envio',NULL);SELECT public.update_owner_followup('${lead}','attend','Atendimento fictício',NULL);`)
    // Fixture preparada como proprietário SQL; o INSERT direto continua revogado da equipe.
    await query(source,`INSERT INTO public.leads(name,phone,message,broker_id) VALUES('Contato alheio fictício','12999990001','Preservar histórico','${other}'),('Contato sem responsável fictício','12999990002','Não atribuído',NULL);INSERT INTO public.properties(title,type,price_num,price_display,neighborhood,address,city,beds,baths,parking,area,image,status,moderation_status,created_by,broker_id) VALUES('Rascunho fictício de recuperação','VENDA',1000.50,'R$ 1.000,50','Centro','Rua fictícia','Taubaté',0,0,0,1,'/property-placeholder.svg','rascunho','em_revisao','${broker}','${broker}');INSERT INTO public.visits(broker_id,property_id,property_title,client_name,client_phone,scheduled_date,status) VALUES('${broker}',1,'Rascunho fictício de recuperação','Visita fictícia','12999990000','2099-12-01T13:00:00Z','cancelada');INSERT INTO public.commissions(broker_id,property_id,property_title,deal_value,commission_rate,commission_amount,status,closed_at) VALUES('${broker}',1,'Rascunho fictício de recuperação',1000.50,6.25,0,'processando','2026-12-05');`)
    const objectName=broker+'/creci/front-fixture.png'
    await query(source,`INSERT INTO storage.objects(bucket_id,name,owner_id) VALUES('broker-documents','${objectName}','${broker}');`)
    const before=await asJson(source,inventory)
    assert.equal(before.tables['public.leads'].count,3)
    assert.equal(before.tables['public.owner_notices'].count,1)
    const plain=path.join(runRoot,'plaintext')
    await mkdir(path.join(plain,'storage-fixture'),{recursive:true})
    const image=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aM0YAAAAASUVORK5CYII=','base64')
    await writeFile(path.join(plain,'storage-fixture/front.png'),image)
    await writeFile(path.join(plain,'storage-fixture/manifest.json'),JSON.stringify({scope:'fixture-only',bucket:'broker-documents',objectName,sha256:digest(image)}))
    const connection=['-h','127.0.0.1','-p',String(source.port),'-U',source.user]
    await invoke(executable('pg_dump'),[...connection,'-d','fixture','--format=custom','--file',path.join(plain,'database.dump')],{env:source.env,label:'Exportação da fixture'})
    await invoke(executable('pg_dumpall'),[...connection,'--roles-only','--no-role-passwords','--file',path.join(plain,'roles.sql')],{env:source.env,label:'Papéis fictícios sem senhas'})
    const archive=path.join(runRoot,'fixture.7z'),archivePassword=randomBytes(32).toString('hex')
    await encryptedArchive(seven,archive,plain,archivePassword)
    const recovered=path.join(runRoot,'recovered')
    await mkdir(recovered)
    await invoke(seven,['x',archive,'-o'+recovered,'-y','-sccUTF-8'],{input:archivePassword+'\n',label:'Recuperação da fixture criptografada'})
    const copied=await readFile(path.join(recovered,'storage-fixture/front.png'))
    assert.equal(digest(copied),digest(image))
    const target=await start('restore')
    await query(target,await readFile(path.join(recovered,'roles.sql'),'utf8'),'postgres')
    await invoke(executable('pg_restore'),['-h','127.0.0.1','-p',String(target.port),'-U',target.user,'-d','fixture','--exit-on-error','--single-transaction',path.join(recovered,'database.dump')],{env:target.env,label:'Restauração da fixture',timeout:60000})
    target.sqlRole=true
    const after=await asJson(target,inventory)
    assert.deepEqual(after,before)
    // Provas negativas: normalizar ACL nula não pode esconder grants indevidos.
    const changedColumn=await asJson(target,'BEGIN;GRANT SELECT(cpf) ON public.admin_users TO authenticated;'+inventory+'ROLLBACK;')
    assert.notDeepEqual(changedColumn.columns,before.columns)
    const changedFunction=await asJson(target,'BEGIN;GRANT EXECUTE ON FUNCTION public.update_owner_crm(uuid,jsonb) TO anon;'+inventory+'ROLLBACK;')
    assert.notDeepEqual(changedFunction.functions,before.functions)
    const retry=await asJson(target,submit)
    assert.deepEqual(retry.receipt,concurrent[0].receipt)
    assert.deepEqual(await asJson(target,inventory),before)
    await query(target,session('anon')+`DO $$DECLARE private_table text;BEGIN FOREACH private_table IN ARRAY ARRAY['properties','leads','owner_requests','owner_notices','admin_users','visits','commissions','audit_logs','agency_settings'] LOOP BEGIN EXECUTE format('SELECT 1 FROM public.%I LIMIT 1',private_table);RAISE EXCEPTION 'Leitura privada indevidamente permitida: %',private_table;EXCEPTION WHEN insufficient_privilege THEN NULL;END;END LOOP;IF (SELECT count(*) FROM public.property_catalog)<>0 THEN RAISE EXCEPTION 'Rascunho publicado';END IF;END$$;`)
    await query(target,session('authenticated',broker)+`DO $$DECLARE n int;BEGIN IF (SELECT count(*) FROM public.leads)<>1 OR NOT EXISTS(SELECT 1 FROM public.leads WHERE id='${lead}' AND broker_id='${broker}') OR EXISTS(SELECT 1 FROM public.leads WHERE broker_id IS DISTINCT FROM '${broker}'::uuid) THEN RAISE EXCEPTION 'Isolamento de responsável incorreto';END IF;UPDATE public.leads SET status='em_contato' WHERE broker_id='${other}';GET DIAGNOSTICS n=ROW_COUNT;IF n<>0 THEN RAISE EXCEPTION 'Gravação alheia';END IF;BEGIN PERFORM cpf FROM public.admin_users;RAISE EXCEPTION 'Coluna privada permitida';EXCEPTION WHEN insufficient_privilege THEN NULL;END;BEGIN UPDATE public.admin_users SET role='admin' WHERE id='${broker}';RAISE EXCEPTION 'Autopromoção permitida';EXCEPTION WHEN insufficient_privilege THEN NULL;END;END$$;`)
    await query(target,session('authenticated',admin)+`DO $$BEGIN IF (SELECT count(*) FROM public.leads)<>3 THEN RAISE EXCEPTION 'Administração sem os três contatos';END IF;BEGIN UPDATE public.leads SET history='[]' WHERE id='${lead}';RAISE EXCEPTION 'Histórico sobrescrito';EXCEPTION WHEN serialization_failure THEN NULL;END;IF (SELECT reminder_status FROM public.owner_requests WHERE lead_id='${lead}')<>'cancelled' THEN RAISE EXCEPTION 'Lembrete não preservado';END IF;IF (SELECT commission_amount FROM public.commissions LIMIT 1)<>62.53 THEN RAISE EXCEPTION 'Centavos não preservados';END IF;END$$;`)
    assert.deepEqual(await asJson(target,inventory),before)
    // Uma nota nova continua vinculada ao ator depois de recuperar. O ensaio
    // transitório é revertido e não acrescenta contatos ao inventário final.
    const probe='40000000-0000-4000-8000-000000000004'
    const authorship=await asJson(target,`BEGIN;INSERT INTO public.leads(id,name,phone,broker_id) VALUES('${probe}','Contato fictício de autoria','12999990003','${broker}');`+session('authenticated',broker)+`UPDATE public.leads SET history='[{"note":"Nota técnica após recuperar","by":"Ator falso","date":"2099-01-01T00:00:00Z","actor_id":"${admin}"}]'::jsonb WHERE id='${probe}';SELECT jsonb_build_object('actor',history->0->>'actor_id','name',history->0->>'by','server_time',(history->0->>'date')::timestamptz BETWEEN statement_timestamp()-interval '1 minute' AND clock_timestamp()) FROM public.leads WHERE id='${probe}';ROLLBACK;`)
    assert.equal(authorship.actor,broker)
    assert.notEqual(authorship.name,'Ator falso')
    assert.equal(authorship.server_time,true)
    assert.deepEqual(await asJson(target,inventory),before)
    report={scope:'isolated-fixtures-only',postgresql:'17.12',migrations:migrations.length,fixtureRestoreValidated:true,fixtureStorageBytesRecovered:true,parallelRequestsOneLeadOneNotice:true,bothRequestsObservedWaitingOnLock:true,tableDataFunctionsPoliciesOwnersAclsSequencesEqual:true,postRestoreIdempotencyAndPermissionsPassed:true,postRestoreHistoryAuthorshipPassed:true,privateReadDenials:9,negativeAclProbes:2,realStagingBackup:false,realStagingRestoreValidated:false,managedAuthStorageSmtpValidated:false,runRoot,finishedAt:new Date().toISOString()}
  }catch(error){
    failure=error
  }finally{
    const stopped=await Promise.allSettled(clusters.map(async cluster=>{
      // pg_ctl só recebe o diretório único criado pelo ensaio, nunca uma instância existente.
      try{
        if(await control(['status','-D',cluster.data],[0,3])===0)await control(['stop','-D',cluster.data,'-m','fast','-w','-t','20'])
        assert.equal(await control(['status','-D',cluster.data],[0,3]),3)
      }finally{
        delete cluster.env.PGPASSWORD
      }
    }))
    if(stopped.some(result=>result.status==='rejected'))failure=new Error('Não foi possível comprovar o encerramento de um cluster fictício. Conferir diretório privado do ensaio.')
  }
  if(failure)throw failure
  if(report){report.clustersStopped=true;await writeFile(path.join(runRoot,'report.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report))}
}

main().catch(error=>{console.error('Ensaio local recusado/falhou: '+error.message);process.exitCode=1})
