import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readWithDeadline,ReadDeadlineError,READ_DEADLINE_MS} from '../../src/lib/readDeadline.js'

test('leitura concluída preserva o resultado e retira o prazo',async t=>{
  t.mock.timers.enable({apis:['setTimeout']})
  let signal
  const response={data:[{id:'fixture'}],error:null}
  const result=await readWithDeadline({abortSignal(value){signal=value;return Promise.resolve(response)}})
  assert.equal(result,response)
  t.mock.timers.tick(READ_DEADLINE_MS)
  assert.equal(signal.aborted,false)
})

test('prazo rejeita consulta que nunca termina mesmo se o transporte ignorar cancelamento',async t=>{
  t.mock.timers.enable({apis:['setTimeout']})
  let signal
  const pending=readWithDeadline({abortSignal(value){signal=value;return new Promise(()=>{})}})
  const rejected=assert.rejects(pending,ReadDeadlineError)
  t.mock.timers.tick(READ_DEADLINE_MS)
  await rejected
  assert.equal(signal.aborted,true)
})

test('falha original da leitura é preservada e não deixa cancelamento tardio',async t=>{
  t.mock.timers.enable({apis:['setTimeout']})
  let signal
  const failure=new Error('Falha fictícia')
  await assert.rejects(readWithDeadline({abortSignal(value){signal=value;return Promise.reject(failure)}}),error=>error===failure)
  t.mock.timers.tick(READ_DEADLINE_MS)
  assert.equal(signal.aborted,false)
})
