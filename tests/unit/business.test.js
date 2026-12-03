import test from 'node:test'
import assert from 'node:assert/strict'
import { moneyToInput, formatMoneyInput, parseMoneyInput,commissionAmount } from '../../src/lib/money.js'
import { csvContent } from '../../src/lib/csv.js'
import { normalizeAgency, whatsappLink, emailLink, safeHttpsUrl } from '../../src/lib/agency.js'
import { validateBrokerDocument, isPrivateDocumentPath } from '../../src/lib/documentValidation.js'

test('links externos recusam protocolos ativos, HTTP e credenciais sem alterar HTTPS legítimo',()=>{
  for(const input of ['javascript:alert(1)','data:text/html,unsafe','http://example.test/video','//example.test/tour','https://user:password@example.test/tour',null,{}]) assert.equal(safeHttpsUrl(input),'')
  assert.equal(safeHttpsUrl(' https://example.test/tour?id=1#sala '),'https://example.test/tour?id=1#sala')
  assert.equal(normalizeAgency({instagram_url:'https://user:password@example.test/'}).instagram_url,'')
})

test('editar valores vindos do banco preserva os centavos e a ordem de grandeza', () => {
  for (const amount of [1000.5, 1850000.99, 0.01, 1050.9, 0, 10000000]) {
    assert.equal(parseMoneyInput(moneyToInput(amount)),amount)
  }
  assert.equal(parseMoneyInput(formatMoneyInput('1.850.000,99')),1850000.99)
  assert.equal(formatMoneyInput('1050,'),'1.050,')
  assert.ok(Number.isNaN(parseMoneyInput('-100')))
  assert.ok(Number.isNaN(parseMoneyInput('1.000,2,3')))
})

test('dados públicos vazios não inventam telefone, CRECI ou redes sociais', () => {
  const agency = normalizeAgency({ company_name:' Empresa ',company_phone:null, instagram_url:'javascript:alert(1)',facebook_url:'http://example.com' })
  assert.equal(agency.company_name,'Empresa')
  assert.equal(agency.company_phone,'')
  assert.equal(agency.company_creci,'')
  assert.equal(agency.instagram_url,'')
  assert.equal(agency.facebook_url,'')
  assert.equal(whatsappLink(''),'')
  assert.equal(whatsappLink('(12) 99999-0000','Olá & bom dia'),'https://wa.me/5512999990000?text=Ol%C3%A1%20%26%20bom%20dia')
  assert.equal(emailLink('teste@example.com\r\nBcc:someone@example.com'),'')
})

test('documentos aceitam apenas caminho privado do titular, tipo e tamanho permitidos', () => {
  const owner = '11111111-1111-4111-8111-111111111111'
  const other = '22222222-2222-4222-8222-222222222222'
  const path = owner + '/creci/front-' + other + '.pdf'
  assert.ok(isPrivateDocumentPath(path,owner))
  for (const invalid of [other + '/creci/front-' + owner + '.pdf',owner + '/creci/../../secret.pdf', 'https://example.com/doc.pdf',owner + '/creci/front-' + other + '.svg']) assert.equal(isPrivateDocumentPath(invalid,owner),false)
  assert.doesNotThrow(() => validateBrokerDocument({ type:'application/pdf',size:500 }))
  assert.throws(() => validateBrokerDocument({ type:'image/svg+xml',size:500 }))
  assert.throws(() => validateBrokerDocument({ type:'image/png',size:6*1024*1024 }))
  assert.throws(() => validateBrokerDocument({ type:'image/png',size:0 }))
})

test('comissões arredondam ao centavo e rejeitam percentuais fora do intervalo', () => {
  assert.equal(commissionAmount(1000.50,6.25),62.53)
  assert.equal(commissionAmount(0.05,10),0.01)
  assert.equal(commissionAmount(100,0),0)
  for (const rate of [-1,101,NaN]) assert.ok(Number.isNaN(commissionAmount(100,rate)))
})

test('CSV preserva colunas e aspas e neutraliza fórmulas de planilha', () => {
  const csv = csvContent([{ nome:'=2+2',nota:'Olá; "cliente"\nsegunda linha' },{ nome:'Ana',telefone:'+5511999990000',nota:'\t@formula' }])
  assert.match(csv,/"'\=2\+2"/)
  assert.match(csv,/"Olá; ""cliente""\nsegunda linha"/)
  assert.match(csv,/"'\+5511999990000"/)
  assert.match(csv,/"telefone"/)
})
