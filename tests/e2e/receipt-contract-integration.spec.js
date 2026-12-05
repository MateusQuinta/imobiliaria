import {test,expect} from './fixtures'
import {mockSupabase,essentials} from './mockSupabase'

const cases=[
  {flow:'contato',name:'protocolo vazio',response:{accepted:true,receipt:''}},
  {flow:'contato',name:'protocolo inválido',response:{accepted:true,receipt:'protocolo-inválido'}},
  {flow:'proprietário',name:'aceite textual',response:{accepted:'true',receipt:'90000000-0000-4000-8000-000000000001'}},
  {flow:'proprietário',name:'protocolo como objeto',response:{accepted:true,receipt:{invalid:true}}},
]

for(const scenario of cases){
  test(`${scenario.flow} recusa ${scenario.name}, mantém campos e reenvia sem duplicar`,async({page})=>{
    await mockSupabase(page)
    const owner=scenario.flow==='proprietário',attempts=[],records=new Map()
    await page.route('https://e2e.supabase.co/rest/v1/rpc/'+(owner?'submit_owner_request':'submit_public_lead'),async route=>{
      const body=route.request().postDataJSON();attempts.push(body)
      if(!records.has(body.p_request_id))records.set(body.p_request_id,{accepted:true,receipt:crypto.randomUUID()})
      return route.fulfill({json:attempts.length===1?scenario.response:records.get(body.p_request_id)})
    })
    await page.goto(owner?'/':'/contato');await essentials(page)
    await page.getByLabel('Nome completo',{exact:true}).fill('Solicitante técnico fictício')
    if(owner){
      await page.getByLabel('Telefone ou WhatsApp',{exact:true}).fill('12999990000')
      await page.getByLabel('Cidade do imóvel',{exact:true}).fill('Taubaté')
      await page.getByLabel('Bairro do imóvel',{exact:true}).fill('Centro')
      await page.getByLabel('Tipo do imóvel',{exact:true}).selectOption('casa')
      await page.getByLabel('Objetivo do anúncio',{exact:true}).selectOption('vender')
      await page.getByRole('checkbox',{name:/Li o aviso de privacidade e autorizo o contato sobre esta avaliação/}).check()
    }else{
      await page.getByLabel('E-mail',{exact:true}).fill('qa@example.test')
      await page.getByLabel('Telefone / WhatsApp',{exact:true}).fill('12999990000')
      await page.getByLabel('Mensagem',{exact:true}).fill('Solicitação técnica fictícia preservada.')
      await page.getByRole('checkbox',{name:/Li o aviso de privacidade/}).check()
    }
    const submit=page.getByRole('button',{name:owner?'Solicitar avaliação':'Enviar mensagem',exact:true})
    await submit.click()
    await expect(page.getByText(owner?'Não foi possível registrar a solicitação. Seus dados foram mantidos; tente novamente.':'Não foi possível enviar sua solicitação. Tente novamente.',{exact:true})).toBeVisible()
    await expect(page.getByLabel('Nome completo',{exact:true})).toHaveValue('Solicitante técnico fictício')
    await expect(page.getByText(owner?'Solicitação registrada':'Mensagem enviada com sucesso!',{exact:true})).toHaveCount(0)
    expect(attempts).toHaveLength(1);expect(records.size).toBe(1)
    await submit.click()
    await expect(page.getByText(owner?'Solicitação registrada':'Mensagem enviada com sucesso!',{exact:true})).toBeVisible()
    expect(attempts).toHaveLength(2);expect(records.size).toBe(1)
    expect(attempts[1].p_request_id).toBe(attempts[0].p_request_id)
  })
}
