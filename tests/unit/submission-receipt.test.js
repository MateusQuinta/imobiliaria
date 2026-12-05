import test from 'node:test'
import assert from 'node:assert/strict'
import {isAcceptedReceipt} from '../../src/lib/submissionReceipt.js'

test('recibo público exige aceite booleano e protocolo UUID, sem coerção de tipos',()=>{
  const receipt='9abcdef0-1abc-4def-8abc-abcdef000001'
  assert.equal(isAcceptedReceipt({accepted:true,receipt}),true)
  assert.equal(isAcceptedReceipt({accepted:true,receipt:receipt.toUpperCase()}),true)
  for(const value of [null,undefined,{},[],true,'true',{accepted:false,receipt},{accepted:'true',receipt},{accepted:1,receipt},{accepted:true},{accepted:true,receipt:''},{accepted:true,receipt:'protocolo-inválido'},{accepted:true,receipt:123},{accepted:true,receipt:{}},{accepted:true,receipt:[receipt]},{accepted:true,receipt:' '+receipt},{accepted:true,receipt:receipt+'\n'}])assert.equal(isAcceptedReceipt(value),false)
})
