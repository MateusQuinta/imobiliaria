import {test,expect} from './fixtures'
import {mockSupabase,essentials} from './mockSupabase'

const agency={company_name:'VivaBelle prévia',company_creci:'339376-F/SP',company_cnpj:'',company_address:'',company_phone:'12988880000',company_email:'publico@example.test',privacy_retention:'Conservação fictícia para teste',require_property_moderation:true,default_commission_rate:6,lead_distribution_rule:'manual'}

test('configurações aceitam pessoa física sem CNPJ ou endereço de escritório',async({page})=>{
  const state=await mockSupabase(page,{profile:{role:'admin',status:'active'},publicAgency:agency})
  await page.goto('/admin/settings');await essentials(page)
  await expect(page.getByLabel('CRECI do responsável / empresa',{exact:true})).toHaveValue('339376-F/SP')
  await expect(page.getByLabel('CNPJ (se houver)',{exact:true})).toHaveValue('')
  await expect(page.getByLabel('Endereço de atendimento (se houver)',{exact:true})).toHaveValue('')
  await page.getByRole('button',{name:'Salvar configurações',exact:true}).click()
  await expect(page.getByText('Configurações da imobiliária salvas.',{exact:true})).toBeVisible()
  const saved=state.requests.find(r=>r.path==='/rest/v1/agency_settings'&&r.method==='POST')
  expect(saved.body).toMatchObject({company_creci:'339376-F/SP',company_cnpj:'',company_address:''})
})

test('configurações recusam identificador pessoal no CNPJ e preservam os campos',async({page})=>{
  const state=await mockSupabase(page,{profile:{role:'admin',status:'active'},publicAgency:agency})
  await page.goto('/admin/settings');await essentials(page)
  await page.getByLabel('CNPJ (se houver)',{exact:true}).fill('111.222.333-44')
  await page.getByRole('button',{name:'Salvar configurações',exact:true}).click()
  await expect(page.getByText('Informe um CNPJ no formato de 14 posições ou deixe o campo em branco. Não use CPF.',{exact:true})).toBeVisible()
  await expect(page.getByLabel('CNPJ (se houver)',{exact:true})).toHaveValue('111.222.333-44')
  expect(state.requests.filter(r=>r.path==='/rest/v1/agency_settings'&&r.method==='POST')).toHaveLength(0)
})
