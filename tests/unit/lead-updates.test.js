import test from 'node:test'
import assert from 'node:assert/strict'
import {LeadConflictError,updateLeadRecord} from '../../src/lib/leadUpdates.js'

const lead={id:'lead-fixture',updated_at:'2026-12-04T12:00:00.123456+00:00',history:[{note:'Anterior'}]}
function fixture(result){
  const filters=[],payloads=[]
  const query={update(value){payloads.push(value);return this},eq(...args){filters.push(args);return this},select(){return this},async single(){return result}}
  return {client:{from:()=>query},filters,payloads}
}
test('CRM usa versão exata e retorna histórico/versão confirmados sem notas na URL',async()=>{
  const saved={...lead,updated_at:'2026-12-04T12:00:01+00:00',history:[...lead.history,{note:'Nova'}]}
  const f=fixture({data:saved,error:null})
  assert.deepEqual(await updateLeadRecord(f.client,lead,{history:saved.history}),saved)
  assert.deepEqual(f.filters,[['id',lead.id],['updated_at',lead.updated_at]])
  assert.equal(f.payloads[0].history[1].note,'Nova')
  assert.ok(f.payloads[0].updated_at)
})
test('CRM recusa versão ausente sem tentar gravação',async()=>{
  const f=fixture({})
  await assert.rejects(updateLeadRecord(f.client,{id:lead.id},{status:'fechado'}),LeadConflictError)
  assert.equal(f.payloads.length,0)
})
test('CRM distingue conflitos sem linhas e proteção de histórico de sucesso',async()=>{
  for(const code of ['PGRST116','40001']){
    const f=fixture({data:null,error:{code}})
    await assert.rejects(updateLeadRecord(f.client,lead,{history:[]}),LeadConflictError)
  }
})
test('erro de permissão ou resposta incompleta nunca confirma gravação',async()=>{
  const denied={code:'42501',message:'Recusado'}
  await assert.rejects(updateLeadRecord(fixture({error:denied}).client,lead,{}),error=>error===denied)
  for(const data of [null,{id:lead.id},{...lead,history:null}])await assert.rejects(updateLeadRecord(fixture({data}).client,lead,{}),/Resposta de gravação inválida/)
})
