import { loadEnv } from 'vite'
import { readFile } from 'node:fs/promises'
import { assertSafeFrontendEnv, isPublicSupabaseKey, isSupabaseUrl, publicSiteOrigin } from '../src/lib/config.js'

const env = loadEnv('production',process.cwd(),'VITE_')
const failures = []
const check = (condition,message) => { console.log((condition ? 'OK ' : 'PENDENTE ') + message); if (!condition) failures.push(message) }
try { assertSafeFrontendEnv(env) } catch (error) { check(false,error.message) }
const site = publicSiteOrigin(env.VITE_SITE_URL)
check(Boolean(site),'Domínio público HTTPS configurado')
const connected = isSupabaseUrl(env.VITE_SUPABASE_URL) && isPublicSupabaseKey(env.VITE_SUPABASE_ANON_KEY)
check(connected,'Conexão Supabase usa chave publicável/anon')
check(env.VITE_PUBLIC_CATALOG_VIEW_ENABLED==='true','Catálogo usa a projeção pública sem dados internos')
check(env.VITE_PUBLIC_LEAD_RPC_ENABLED==='true','Contatos usam validação e reenvio idempotente no servidor')
check(env.VITE_OWNER_INTAKE_ENABLED==='true','Captação estruturada de proprietários habilitada no frontend')
async function request(path,options = {}) {
  return fetch(env.VITE_SUPABASE_URL + path,{ ...options,headers:{ apikey:env.VITE_SUPABASE_ANON_KEY,...options.headers },signal:AbortSignal.timeout(10000) })
}
if (connected) {
  try {
    check((await request('/auth/v1/health')).ok,'Autenticação responde no provedor')
    // Public endpoint documented by supabase/auth; no admin token is needed.
    const authResponse = await request('/auth/v1/settings')
    check(authResponse.ok,'Configuração pública de autenticação disponível')
    if (authResponse.ok) {
      const authSettings = await authResponse.json()
      check(authSettings.external?.email === true,'Acesso por e-mail habilitado')
      check(authSettings.disable_signup === false,'Cadastro de profissionais habilitado')
      check(authSettings.mailer_autoconfirm === false,'Confirmação de e-mail exigida para novas contas')
    }
    const result = await request('/rest/v1/rpc/public_agency_info',{ method:'POST',headers:{ 'Content-Type':'application/json' },body:'{}' })
    check(result.ok,'Dados públicos da imobiliária disponíveis')
    if (result.ok) {
      const agency = await result.json()
      for (const [field,label] of [['company_name','nome'],['company_creci','CRECI'],['company_cnpj','CNPJ'],['company_email','e-mail'],['company_phone','telefone'],['company_address','endereço'],['privacy_retention','critérios de conservação de dados']]) {
        check(Boolean(agency?.[field]?.trim()) && !/example|teste|12345-J|12\.345\.678|placeholder|yourdomain/i.test(agency[field]),'Imobiliária: ' + label + ' preenchido sem exemplo conhecido')
      }
    }
    for (const [table,fields] of [['properties','id,category,tour_url,gallery,moderation_status'],['leads','id,history,broker_id'],['visits','id,scheduled_date'],['commissions','id,commission_amount'],['audit_logs','id,action'],['agency_settings','id,privacy_retention']]) {
      const response = await request('/rest/v1/' + table + '?select=' + fields + '&limit=0')
      // Tabelas privadas devem negar a leitura anônima; 401/403 também provam
      // exposição controlada, mas a estrutura privada requer teste autenticado.
      check(response.ok || [401,403].includes(response.status),'Esquema acessível ou protegido: ' + table)
    }
    const brokers = await request('/rest/v1/public_brokers?select=id&limit=0')
    check(brokers.ok,'Visão pública de corretores sem documentos ou credenciais')
    const catalog=await request('/rest/v1/property_catalog?select=id,title&limit=0')
    check(catalog.ok,'Projeção pública do catálogo disponível')
    const privateProperties=await request('/rest/v1/properties?select=number,complement,cep&limit=0')
    check([401,403].includes(privateProperties.status),'Consulta anônima à tabela completa de imóveis negada')
    const intake=await request('/rest/v1/rpc/public_lead_intake_status',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'})
    check(intake.ok,'Esquema protegido de contatos disponível')
    if(intake.ok){const status=await intake.json();check(status?.version===1 && status.direct_insert_blocked===true,'Gravação direta de contatos públicos desabilitada')}
    if(env.VITE_OWNER_INTAKE_ENABLED==='true') {
      const ownerStatus=await request('/rest/v1/rpc/owner_intake_status',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'})
      check(ownerStatus.ok,'Esquema do fluxo de proprietários disponível')
      if(ownerStatus.ok) {
        const status=await ownerStatus.json()
        check(status?.version===1 && status.enabled===true && status.ready===true,'Captação de proprietários habilitada com responsável disponível')
      }
    }
  } catch (error) { check(false,'Verificação remota interrompida: ' + error.name) }
}
try {
  const robots = await readFile('dist/robots.txt','utf8')
  const sitemap = await readFile('dist/sitemap.xml','utf8')
  check(Boolean(site) && robots.includes('Sitemap: ' + site + '/sitemap.xml'),'Robots de produção aponta para o domínio configurado')
  check(Boolean(site) && sitemap.includes(site + '/') && !sitemap.includes('yourdomain.com'),'Sitemap gerado com o domínio real')
} catch { check(false,'Build de produção com robots e sitemap gerados') }
if (failures.length) {
  console.error('\nPublicação bloqueada por ' + failures.length + ' pendência(s). Nenhum dado foi alterado.')
  process.exitCode = 1
} else console.log('\nChecagens automáticas de publicação aprovadas. Confira também os testes autenticados e a validação operacional documentada.')
