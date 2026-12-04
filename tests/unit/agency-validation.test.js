import test from 'node:test'
import assert from 'node:assert/strict'
import {agencyPublicationChecks,creciPersonType,isCnpjFormat} from '../../src/lib/agencyValidation.js'

const individual={company_name:'Nome profissional fornecido',company_creci:'339376-F/SP',company_email:'contato@operacao.invalid',company_phone:'12988880000',privacy_retention:'Critérios efetivamente definidos pela operação',company_cnpj:'',company_address:''}

test('pessoa física sem CNPJ ou escritório mantém as demais checagens técnicas',()=>{
  assert.ok(agencyPublicationChecks(individual).every(item=>item.passed))
  for(const field of ['company_name','company_creci','company_email','company_phone','privacy_retention'])assert.ok(agencyPublicationChecks({...individual,[field]:''}).some(item=>!item.passed))
  for(const value of ['339376-F/SP','CRECI 339.376-F/SP','339376F','339376-F-SP'])assert.equal(creciPersonType(value),'F')
  for(const value of ['',null,{},'339376','Pessoa-F'])assert.equal(creciPersonType(value),null)
})

test('identificação jurídica exige CNPJ, sem transformar campo opcional em obrigação para PF',()=>{
  const business={...individual,company_creci:'98765-J/SP'}
  assert.ok(agencyPublicationChecks(business).some(item=>!item.passed&&item.message.startsWith('CNPJ')))
  assert.ok(agencyPublicationChecks({...business,company_cnpj:'45.678.901/0001-23'}).every(item=>item.passed))
})

test('CNPJ aceita formato numérico e alfanumérico, sem aceitar identificador pessoal ou declarar validade cadastral',()=>{
  for(const value of ['45.678.901/0001-23','45ABC901000123','AB.CDE.FGH/IJKL-12'])assert.equal(isCnpjFormat(value),true)
  for(const value of ['',null,{},'111.222.333-44','invalid','AB.CDE.FGH/IJKL-AA'])assert.equal(isCnpjFormat(value),false)
  assert.ok(agencyPublicationChecks({...individual,company_cnpj:'111.222.333-44'}).some(item=>!item.passed))
})

test('campos opcionais preenchidos com exemplos e valores sem tipo não passam silenciosamente',()=>{
  assert.ok(agencyPublicationChecks({...individual,company_address:'Endereço de teste'}).some(item=>!item.passed))
  assert.ok(agencyPublicationChecks({...individual,company_cnpj:'12.345.678/0001-90'}).some(item=>!item.passed))
  assert.ok(agencyPublicationChecks({...individual,company_name:{}}).some(item=>!item.passed))
  assert.ok(agencyPublicationChecks(null).some(item=>!item.passed))
})
