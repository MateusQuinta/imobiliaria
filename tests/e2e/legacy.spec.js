import {test,expect} from './fixtures'
import {mockSupabase} from './mockSupabase'

test('compatibilidade anterior à migração mantém contato sem enviar coluna inexistente de honeypot',async({page})=>{
  const backend=await mockSupabase(page)
  // Esta prévia não configura Analytics, portanto não apresenta consentimento GA.
  await page.goto('/contato')
  await page.getByLabel('Nome completo',{exact:true}).fill('Contato fictício legado')
  await page.getByLabel('E-mail',{exact:true}).fill('teste@example.test')
  await page.getByLabel('Telefone / WhatsApp',{exact:true}).fill('12999990000')
  await page.getByLabel('Mensagem',{exact:true}).fill('Contrato anterior à migração.')
  await page.getByRole('checkbox',{name:/Li o aviso de privacidade/}).check()
  await page.getByRole('button',{name:'Enviar mensagem',exact:true}).click()
  await expect(page.getByRole('heading',{name:'Mensagem enviada com sucesso!'})).toBeVisible()
  expect(backend.leads).toHaveLength(1)
  expect(backend.leads[0]).not.toHaveProperty('website')
  expect(backend.requests.some(r=>r.path==='/rest/v1/rpc/submit_public_lead')).toBe(false)
})
