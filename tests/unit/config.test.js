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
