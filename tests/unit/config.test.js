import test from 'node:test'
import assert from 'node:assert/strict'
import { isPublicSupabaseKey, assertSafeFrontendEnv, publicSiteOrigin, isSupabaseUrl } from '../../src/lib/config.js'
const jwt = role => 'header.' + Buffer.from(JSON.stringify({ role })).toString('base64url') + '.signature'

test('frontend rejeita chaves secretas e só aceita chave publicável ou JWT anon', () => {
  assert.ok(isPublicSupabaseKey('sb_publishable_fixture_public_key_12345678'))
  assert.ok(isPublicSupabaseKey(jwt('anon')))
  for (const key of ['sb_secret_fixture_not_a_real_key',jwt('service_role'),jwt('authenticated'),'texto inválido']) {
    assert.equal(isPublicSupabaseKey(key),false)
    assert.throws(() => assertSafeFrontendEnv({ VITE_SUPABASE_ANON_KEY:key }))
  }
})
test('domínio de publicação deve ser HTTPS real e sem credenciais ou exemplos', () => {
  for (const value of ['https://localhost','http://empresa.com.br','https://yourdomain.com','https://example.com','https://empresa.test','https://user:password@empresa.com.br']) assert.equal(publicSiteOrigin(value),'')
  assert.equal(publicSiteOrigin('https://imoveis.empresa.com.br/'),'https://imoveis.empresa.com.br')
  assert.equal(isSupabaseUrl('http://127.0.0.1:54321',true),true)
  assert.equal(isSupabaseUrl('http://127.0.0.1:54321',false),false)
})

test('nenhuma variável VITE pode ser reservada a credenciais de servidor',()=>{
  for(const name of ['VITE_SUPABASE_SERVICE_ROLE_KEY','VITE_SUPABASE_SECRET_KEY','VITE_SMTP_PASSWORD','VITE_DATABASE_URL','VITE_DB_URL','VITE_BACKUP_PRIVATE_KEY']){
    assert.throws(()=>assertSafeFrontendEnv({[name]:'somente-fixture'}),/Variáveis VITE_/)
  }
})

test('credenciais reconhecíveis são recusadas mesmo com nome público genérico',()=>{
  for(const value of ['sb_secret_fixture_not_real_123456',jwt('service_role'),jwt('authenticated'),'-----BEGIN PRIVATE KEY-----\nfixture','postgresql://fixture:fixture@127.0.0.1/db','https://fixture:fixture@example.test']){
    let error
    try{assertSafeFrontendEnv({VITE_OTHER:value})}catch(caught){error=caught}
    assert.ok(error,'Configuração deve ser recusada')
    assert.match(error.message,/Variáveis VITE_/)
    assert.ok(!error.message.includes(value),'O erro não pode revelar a credencial')
  }
})

test('configurações públicas e variáveis exclusivas do servidor continuam permitidas',()=>{
  assert.doesNotThrow(()=>assertSafeFrontendEnv({VITE_SUPABASE_ANON_KEY:jwt('anon'),VITE_SITE_URL:'https://imoveis.empresa.com.br',VITE_GA_MEASUREMENT_ID:'G-TEST123',VITE_RECAPTCHA_SITE_KEY:'fixture-public-key',VITE_SMTP_PASSWORD:'',DATABASE_URL:'postgresql://fixture:fixture@127.0.0.1/db'}))
})
