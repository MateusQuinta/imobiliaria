import {loadEnv} from 'vite'
import {isPublicSupabaseKey} from '../src/lib/config.js'

// Sem sessão administrativa. O projeto é fixo: nunca usar este comando em produção.
const env=loadEnv('homologacao',process.cwd(),'VITE_')
if(env.VITE_SUPABASE_URL!=='https://gbdhtzofzycpfqbaokdy.supabase.co' || !isPublicSupabaseKey(env.VITE_SUPABASE_ANON_KEY)) {
  throw new Error('Teste recusado: configure a URL e chave publicável da homologação separada.')
}
const args=process.argv.slice(2)
if(args.some(arg=>arg!=='--negative-write-probes'))throw new Error('Argumento de teste desconhecido.')
const writes=args.includes('--negative-write-probes')
let passed=0,failed=0
const record=(ok,label,detail='')=>{
  console.log((ok?'PASS ':'FAIL ')+label+(detail?' — '+detail:''))
  if(ok)passed++;else failed++
  return ok
}
async function request(path,body){
  const response=await fetch(env.VITE_SUPABASE_URL+path,{
    method:body===undefined?'GET':'POST',
    headers:{apikey:env.VITE_SUPABASE_ANON_KEY,...(body===undefined?{}:{'Content-Type':'application/json',Prefer:'return=minimal'})},
    body:body===undefined?undefined:JSON.stringify(body),signal:AbortSignal.timeout(15000),
  })
  let data;try{data=await response.json()}catch{/* Alguns endpoints negados não retornam JSON. */}
  return {status:response.status,ok:response.ok,data,contentType:response.headers.get('content-type')}
}
async function deniedTable(table){
  const r=await request('/rest/v1/'+table+'?select=*&limit=1')
  record([401,403].includes(r.status)&&r.data?.code==='42501','Leitura privada negada: '+table,'HTTP '+r.status)
}
const status=await request('/rest/v1/rpc/public_lead_intake_status',{})
const ready=record(status.ok&&status.data?.version===1&&status.data?.direct_insert_blocked===true,'RPC atual e INSERT direto desabilitado','HTTP '+status.status)
record(status.ok&&status.data?.history_guarded===true,'RPC confirma guarda de preservação do histórico instalada e habilitada')
await Promise.all(['leads','owner_requests','owner_notices','admin_users','visits','commissions','audit_logs','properties'].map(deniedTable))
const catalog=await request('/rest/v1/property_catalog?select=id,title&limit=1')
record(catalog.ok&&Array.isArray(catalog.data),'Projeção pública disponível','HTTP '+catalog.status)
const hidden=await request('/rest/v1/property_catalog?select=complement&limit=0')
record(hidden.status===400&&hidden.data?.code==='42703','Complemento ausente da projeção pública','HTTP '+hidden.status)
const auth=await request('/auth/v1/settings')
record(auth.ok&&auth.data?.external?.email===true,'Login por e-mail habilitado','HTTP '+auth.status)
record(auth.ok&&auth.data?.mailer_autoconfirm===false,'Confirmação de e-mail exigida na homologação')
const listing=await request('/storage/v1/object/list/property-photos',{prefix:'',limit:1,offset:0})
record(listing.ok&&Array.isArray(listing.data)&&listing.data.length===0,'Visitante não enumera fotos/pastas do bucket público','HTTP '+listing.status)

if(writes&&ready){
  for(const [rpc,body] of [
    ['update_owner_crm',{p_lead_id:'00000000-0000-4000-8000-000000000000',p_changes:{note:'Teste de recusa, não gravar'}}],
    ['update_owner_followup',{p_lead_id:'00000000-0000-4000-8000-000000000000',p_action:'draft',p_text:'Teste de recusa, não gravar',p_granted:null}],
  ]){
    const r=await request('/rest/v1/rpc/'+rpc,body)
    record([401,403].includes(r.status)&&r.data?.code==='42501'&&/permission denied for function/.test(r.data?.message||''),'EXECUTE anônimo revogado: '+rpc,'HTTP '+r.status)
  }
  // Estas tentativas DEVEM falhar. Se houver regressão, dados explicitamente
  // fictícios podem ser gravados; o identificador é informado para revisão.
  for(const table of ['leads','contact_forms','property_inquiries']){
    const id=crypto.randomUUID()
    const body={id,name:'TESTE SEGURANÇA API — não atender',email:'qa@example.test',phone:'12999990009',
      ...(table==='property_inquiries'?{property_id:2147483647}:{subject:'Teste de recusa',message:'Tentativa fictícia que deve ser negada.'})}
    const r=await request('/rest/v1/'+table,body)
    const ok=record([401,403].includes(r.status)&&r.data?.code==='42501','INSERT direto negado: '+table,'HTTP '+r.status)
    if(!ok)console.error('Identificador fictício para conferência: '+id)
  }
  const base={name:'TESTE SEGURANÇA API — não atender',phone:'12999990009',email:'qa@example.test',subject:'Teste',message:'Não gravar',website:'',property_id:null}
  for(const [label,data] of [['campo privilegiado',{...base,status:'fechado'}],['imóvel indisponível',{...base,property_id:2147483647}]]){
    const id=crypto.randomUUID(),r=await request('/rest/v1/rpc/submit_public_lead',{p_request_id:id,p_data:data})
    const ok=record(r.status===400&&r.data?.code==='22023','RPC recusa '+label,'HTTP '+r.status)
    if(!ok)console.error('Chave fictícia para conferência: '+id)
  }
  const id=crypto.randomUUID(),owner=await request('/rest/v1/rpc/submit_owner_request',{
    p_request_id:id,p_data:{name:'TESTE SEGURANÇA API — não atender',phone:'12999990009',city:{invalid:true},neighborhood:'Centro',property_type:'casa',goal:'vender',contact_consent:true,website:''},
  })
  if(!record(owner.status===400&&owner.data?.code==='22023','Proprietário recusa dados sem tipo válido','HTTP '+owner.status))console.error('Chave fictícia para conferência: '+id)
}else if(writes){
  record(false,'Tentativas de escrita não executadas: migração ainda não comprovada')
}

const documentPath=process.env.STAGING_PRIVATE_DOCUMENT_PATH
if(documentPath){
  if(!/^[a-f\d-]{36}\/creci\/(front|back)-[a-f\d-]{36}\.(png|jpg|webp|pdf)$/i.test(documentPath))throw new Error('Caminho de documento de teste inválido.')
  const encoded=documentPath.split('/').map(encodeURIComponent).join('/')
  for(const prefix of ['','public/']){
    const r=await request('/storage/v1/object/'+prefix+'broker-documents/'+encoded)
    record([400,401,403,404].includes(r.status),'Documento privado não é entregue ao visitante ('+(prefix?'rota pública':'rota autenticada')+')','HTTP '+r.status)
  }
}
const photoPath=process.env.STAGING_PUBLIC_PHOTO_PATH
if(photoPath){
  if(!/^(properties|avatars)\/[a-f\d-]{36}\/[A-Za-z\d_./-]+\.(png|jpg|webp)$/i.test(photoPath)||photoPath.includes('..'))throw new Error('Caminho de foto de teste inválido.')
  const r=await request('/storage/v1/object/public/property-photos/'+photoPath.split('/').map(encodeURIComponent).join('/'))
  record(r.ok&&r.contentType?.startsWith('image/'),'Foto pública continua disponível por URL','HTTP '+r.status)
}
console.log('\n'+passed+' verificações aprovadas; '+failed+' falhas. '+(writes?'Incluiu tentativas negativas de escrita fictícia.':'Somente leitura; use --negative-write-probes para exercitar as recusas de gravação.'))
if(failed)process.exitCode=1
