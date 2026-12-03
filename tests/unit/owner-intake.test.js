import test from 'node:test'
import assert from 'node:assert/strict'
import { normalizeOwnerRequest,ownerRequestKey,resetOwnerRequest,ownerResponseDraft } from '../../src/lib/ownerIntake.js'
const data={name:'  Proprietário de teste  ',phone:'+55 (12) 99999-0000',city:' Taubaté ',neighborhood:' Centro ',property_type:'casa',goal:'vender',contact_consent:true,website:''}
function session() {const entries=new Map();return {getItem:key=>entries.get(key) || null,setItem:(key,value)=>entries.set(key,value),removeItem:key=>entries.delete(key),entries}}

test('proprietário usa dados estruturados sem exigir endereço completo ou autorização de anúncio',()=>{
  const result=normalizeOwnerRequest(data)
  assert.equal(result.name,'Proprietário de teste');assert.equal(result.phone,'12999990000')
  assert.equal(result.city,'Taubaté');assert.equal(result.neighborhood,'Centro')
  assert.equal(result.address,undefined);assert.equal(result.advertising_authorized,undefined)
  assert.match(ownerResponseDraft(result),/Centro, Taubaté/)
})
test('validação de proprietário não aceita contato, tipo, objetivo ou consentimento inválidos',()=>{
  for(const changes of [{name:''},{phone:'123'},{city:''},{neighborhood:''},{property_type:'constructor'},{goal:'publicar'},{contact_consent:false},{website:'bot'},{city:{malicious:'value'}}])assert.throws(()=>normalizeOwnerRequest({...data,...changes}))
})
test('reenvio normalizado mantém chave e só guarda hash na sessão',async()=>{
  const storage=session()
  const first=await ownerRequestKey(data,storage)
  assert.equal(await ownerRequestKey({...data,phone:'12999990000',city:'Taubaté'},storage),first)
  const saved=[...storage.entries.values()].join('')
  assert.ok(!saved.includes('Proprietário'));assert.ok(!saved.includes('12999990000'))
  assert.notEqual(await ownerRequestKey({...data,neighborhood:'Outro bairro'},storage),first)
})
test('nova solicitação explícita recebe outra chave mesmo com os mesmos dados',async()=>{
  const storage=session(),first=await ownerRequestKey(data,storage)
  resetOwnerRequest(storage)
  assert.notEqual(await ownerRequestKey(data,storage),first)
})
test('armazenamento indisponível ainda preserva a chave nos reenvios da página',async()=>{
  const blocked={getItem(){throw new Error('Indisponível')},setItem(){throw new Error('Indisponível')},removeItem(){throw new Error('Indisponível')}}
  resetOwnerRequest(blocked)
  const first=await ownerRequestKey(data,blocked)
  assert.equal(await ownerRequestKey(data,blocked),first)
  resetOwnerRequest(blocked)
  assert.notEqual(await ownerRequestKey(data,blocked),first)
})

test('navegador que bloqueia acesso à sessão ainda permite envio e reenvio',async()=>{
  const descriptor=Object.getOwnPropertyDescriptor(globalThis,'sessionStorage')
  Object.defineProperty(globalThis,'sessionStorage',{configurable:true,get(){throw new Error('SecurityError')}})
  try {
    resetOwnerRequest()
    const first=await ownerRequestKey(data)
    assert.equal(await ownerRequestKey(data),first)
    resetOwnerRequest()
    assert.notEqual(await ownerRequestKey(data),first)
  } finally {
    if(descriptor)Object.defineProperty(globalThis,'sessionStorage',descriptor)
    else delete globalThis.sessionStorage
  }
})
