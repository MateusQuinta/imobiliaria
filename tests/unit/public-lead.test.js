import test from 'node:test'
import assert from 'node:assert/strict'
import {normalizePublicLead,publicLeadRequestKey,resetPublicLeadRequest} from '../../src/lib/publicLead.js'

const data={name:' Contato fictício ',phone:'+55 (12) 99999-0000',email:' teste@example.test ',subject:' Teste ',message:' Mensagem ',website:''}
function storage(){const map=new Map();return {map,getItem:key=>map.get(key),setItem:(key,value)=>map.set(key,value),removeItem:key=>map.delete(key)}}

test('contato normaliza dados sem aceitar campos de CRM como parte do envio público',()=>{
  assert.deepEqual(normalizePublicLead({...data,broker_id:'forged',status:'ganho'}),{name:'Contato fictício',phone:'12999990000',email:'teste@example.test',subject:'Teste',message:'Mensagem',website:'',property_id:null})
  for(const patch of [{name:' '},{phone:'123'},{email:'a@b'},{message:'x'.repeat(10001)},{subject:{}},{website:'bot'},{property_id:'1'},{property_id:0},{property_id:1.5}])assert.throws(()=>normalizePublicLead({...data,...patch}))
})

test('reenvio normalizado mantém chave sem guardar nome, mensagem ou telefone',async()=>{
  const s=storage();resetPublicLeadRequest(s)
  const first=await publicLeadRequestKey(data,s,1000)
  assert.equal(await publicLeadRequestKey({...data,phone:'12999990000'},s,2000),first)
  const saved=[...s.map.values()].join('')
  for(const value of ['Contato fictício','12999990000','Mensagem','teste@example.test'])assert.ok(!saved.includes(value))
  assert.notEqual(await publicLeadRequestKey({...data,message:'Outra solicitação legítima'},s,2000),first)
})

test('nova mensagem explícita e prazo expirado permitem solicitação nova com os mesmos dados',async()=>{
  const s=storage();resetPublicLeadRequest(s)
  const first=await publicLeadRequestKey(data,s,1000)
  resetPublicLeadRequest(s)
  const second=await publicLeadRequestKey(data,s,2000)
  assert.notEqual(first,second)
  assert.notEqual(await publicLeadRequestKey(data,s,86403000),second)
})

test('sessão bloqueada conserva chave de reenvio durante a página',async()=>{
  const blocked={getItem(){throw Error('SecurityError')},setItem(){throw Error('SecurityError')},removeItem(){throw Error('SecurityError')}}
  resetPublicLeadRequest(blocked)
  const key=await publicLeadRequestKey(data,blocked)
  assert.equal(await publicLeadRequestKey(data,blocked),key)
  resetPublicLeadRequest(blocked)
})
