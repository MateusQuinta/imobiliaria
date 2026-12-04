import test from 'node:test'
import assert from 'node:assert/strict'
import {privateAccessChecks} from '../../scripts/lib/private-access-checks.mjs'

const response=(status,body)=>new Response(JSON.stringify(body),{status,headers:{'Content-Type':'application/json'}})

test('publicação exige recusa das nove tabelas privadas sem consultar valores',async()=>{
  const paths=[]
  const checks=await privateAccessChecks(async path=>{
    paths.push(path)
    return response(401,{code:'42501',message:'permission denied'})
  })
  assert.equal(checks.length,9)
  assert.equal(checks.every(check=>check.passed),true)
  assert.equal(paths.every(path=>new URL(path,'https://example.test').searchParams.get('limit')==='0'),true)
  for(const table of ['leads','owner_requests','owner_notices','admin_users','properties','agency_settings'])assert.ok(paths.some(path=>path.startsWith('/rest/v1/'+table+'?')))
})

test('HTTP 200 vazio em tabela privada bloqueia publicação em vez de aprovar esquema',async()=>{
  const checks=await privateAccessChecks(async path=>path.startsWith('/rest/v1/leads?')?response(200,[]):response(403,{code:'42501'}))
  assert.deepEqual(checks.filter(check=>!check.passed).map(check=>check.message),['Leitura anônima explicitamente negada: leads'])
})

test('chave inválida, tabela ausente ou corpo inválido não são confundidos com ACL correta',async()=>{
  for(const [status,body] of [[401,{code:'PGRST301'}],[404,{code:'42P01'}],[403,{message:'forbidden'}]]){
    assert.equal((await privateAccessChecks(async()=>response(status,body))).some(check=>check.passed),false)
  }
  assert.equal((await privateAccessChecks(async()=>new Response('not json',{status:403}))).some(check=>check.passed),false)
})
