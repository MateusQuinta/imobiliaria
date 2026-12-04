import { existsSync } from 'node:fs'
import { createServer,loadEnv } from 'vite'

const root=process.cwd()
if(!existsSync('.env.homologacao.local')) throw new Error('Configure .env.homologacao.local antes de iniciar homologação.')
const env=loadEnv('homologacao',root,'VITE_')
if(env.VITE_SUPABASE_URL!=='https://gbdhtzofzycpfqbaokdy.supabase.co') {
  throw new Error('Homologação recusada: URL não corresponde ao projeto separado aprovado.')
}
if(!/^sb_publishable_[A-Za-z0-9_-]+$/.test(env.VITE_SUPABASE_ANON_KEY||'')) {
  throw new Error('Homologação exige a chave publicável do projeto separado.')
}
if(env.VITE_OWNER_INTAKE_ENABLED!=='true') throw new Error('Defina a opção do fluxo estruturado na configuração de homologação.')
if(env.VITE_PUBLIC_CATALOG_VIEW_ENABLED!=='true') throw new Error('Homologação exige a projeção pública do catálogo migrada e habilitada.')
if(env.VITE_PUBLIC_LEAD_RPC_ENABLED!=='true') throw new Error('Homologação exige a RPC de contatos migrada e habilitada.')
const server=await createServer({root,mode:'homologacao',server:{host:'127.0.0.1',port:5175,strictPort:true}})
await server.listen()
server.printUrls()
