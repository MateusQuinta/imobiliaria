import {test,expect} from './fixtures'
import {mockSupabase,essentials} from './mockSupabase'

async function fillContact(page){
  await page.getByLabel('Nome completo',{exact:true}).fill('Contato fictício de reenvio')
  await page.getByLabel('E-mail',{exact:true}).fill('teste@example.test')
  await page.getByLabel('Telefone / WhatsApp',{exact:true}).fill('12999990000')
  await page.getByLabel('Mensagem',{exact:true}).fill('Solicitação fictícia para o teste.')
  await page.getByRole('checkbox',{name:/Li o aviso de privacidade/}).check()
}

test('resposta perdida conserva campos e chave; reenvio não duplica; nova mensagem explícita é independente',async({page})=>{
  const backend=await mockSupabase(page),records=new Map(),attempts=[]
  await page.route('https://e2e.supabase.co/rest/v1/rpc/submit_public_lead',async route=>{
    const body=route.request().postDataJSON();attempts.push(body)
    if(!records.has(body.p_request_id))records.set(body.p_request_id,{accepted:true,receipt:crypto.randomUUID()})
    if(attempts.length===1)return route.fulfill({status:503,json:{message:'Resposta perdida depois da gravação fictícia'}})
    return route.fulfill({json:records.get(body.p_request_id)})
  })
  await page.goto('/contato');await essentials(page);await fillContact(page)
  await page.getByRole('button',{name:'Enviar mensagem',exact:true}).click()
  await expect(page.getByText('Não foi possível enviar sua solicitação. Tente novamente.',{exact:true})).toBeVisible()
  await expect(page.getByLabel('Nome completo',{exact:true})).toHaveValue('Contato fictício de reenvio')
  await expect(page.getByRole('heading',{name:'Mensagem enviada com sucesso!'})).toHaveCount(0)
  await page.getByRole('button',{name:'Enviar mensagem',exact:true}).click()
  await expect(page.getByRole('heading',{name:'Mensagem enviada com sucesso!'})).toBeVisible()
  expect(records.size).toBe(1);expect(attempts[0].p_request_id).toBe(attempts[1].p_request_id)
  await page.reload();await fillContact(page)
  await page.getByRole('button',{name:'Enviar mensagem',exact:true}).click()
  await expect(page.getByRole('heading',{name:'Mensagem enviada com sucesso!'})).toBeVisible()
  expect(records.size).toBe(1);expect(attempts[2].p_request_id).toBe(attempts[0].p_request_id)
  await page.getByRole('button',{name:'Enviar outra mensagem',exact:true}).click();await fillContact(page)
  await page.getByRole('button',{name:'Enviar mensagem',exact:true}).click()
  await expect(page.getByRole('heading',{name:'Mensagem enviada com sucesso!'})).toBeVisible()
  expect(records.size).toBe(2);expect(attempts[3].p_request_id).not.toBe(attempts[0].p_request_id)
  expect(backend.requests.filter(r=>r.path==='/rest/v1/leads'&&r.method==='POST')).toHaveLength(0)
  expect(attempts[0].p_data).not.toHaveProperty('history')
  expect(attempts[0].p_data).not.toHaveProperty('broker_id')
})

for(const mode of ['quota','invalid-receipt']){
  test(`contato mantém os dados sem fallback de gravação após ${mode}`,async({page})=>{
    const backend=await mockSupabase(page)
    await page.route('https://e2e.supabase.co/rest/v1/rpc/submit_public_lead',route=>route.fulfill(mode==='quota'
      ? {status:400,json:{code:'P0001',details:'public_lead_rate_limit',message:'Limite fictício'}}
      : {json:{accepted:false}}))
    await page.goto('/contato');await essentials(page);await fillContact(page)
    await page.getByRole('button',{name:'Enviar mensagem',exact:true}).click()
    await expect(page.getByText(mode==='quota'?'Muitas solicitações deste contato. Aguarde antes de enviar uma nova.':'Não foi possível enviar sua solicitação. Tente novamente.',{exact:true})).toBeVisible()
    await expect(page.getByLabel('Mensagem',{exact:true})).toHaveValue('Solicitação fictícia para o teste.')
    await expect(page.getByRole('heading',{name:'Mensagem enviada com sucesso!'})).toHaveCount(0)
    expect(backend.requests.filter(r=>r.path==='/rest/v1/leads'&&r.method==='POST')).toHaveLength(0)
  })
}

test('interesse no anúncio usa a RPC sem enviar campos de CRM ou título como autoridade',async({page})=>{
  const backend=await mockSupabase(page)
  await page.goto('/imoveis/99');await essentials(page)
  await page.getByLabel('Nome completo para interesse',{exact:true}).fill('Interesse fictício')
  await page.getByLabel('E-mail para interesse',{exact:true}).fill('teste@example.test')
  await page.getByLabel('Telefone para interesse',{exact:true}).fill('12999990000')
  await page.getByRole('button',{name:'Enviar interesse',exact:true}).click()
  await expect(page.getByText('Sua solicitação foi registrada para atendimento.',{exact:true})).toBeVisible()
  const request=backend.requests.find(r=>r.path==='/rest/v1/rpc/submit_public_lead')
  expect(request.body.p_data.property_id).toBe(99)
  for(const field of ['property_title','status','broker_id','history'])expect(request.body.p_data).not.toHaveProperty(field)
  expect(backend.requests.filter(r=>r.path==='/rest/v1/leads'&&r.method==='POST')).toHaveLength(0)
})
