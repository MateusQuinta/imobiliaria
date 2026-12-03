import { test, expect } from './fixtures'
import { readFile } from 'node:fs/promises'

test('produção sem backend não expõe demo nem confirma envio inexistente', async ({ page }) => {
  await page.goto('/admin/login')
  await expect(page.getByRole('button', { name: 'Entrar como Admin' })).toHaveCount(0)
  await page.locator('input[type=email]').fill('admin@vivabelle.com.br')
  await page.locator('input[type=password]').fill('Admin123!')
  await page.getByRole('button', { name: 'Acessar Painel' }).click()
  await expect(page.getByText('Acesso temporariamente indisponível. Tente novamente mais tarde.')).toBeVisible()
  await page.goto('/imoveis')
  await expect(page.locator('.property-card')).toHaveCount(0)
  await page.goto('/contato')
  await page.getByLabel('Nome completo').fill('Teste sem envio')
  await page.getByLabel('E-mail', { exact: false }).first().fill('teste@example.com')
  await page.getByLabel('Telefone / WhatsApp').fill('12999990000')
  await page.getByLabel('Mensagem', { exact: false }).fill('Teste.')
  await page.getByRole('checkbox', { name: /Li o aviso de privacidade/ }).check()
  await page.getByRole('button', { name: 'Enviar mensagem', exact: true }).click()
  await expect(page.getByText('O envio está temporariamente indisponível. Tente novamente mais tarde.')).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Mensagem enviada com sucesso!' })).toHaveCount(0)
  await page.goto('/vender')
  await expect(page.getByLabel('Assunto',{exact:true})).toHaveValue('Anunciar meu imóvel')
  await expect(page.getByLabel('Cidade do imóvel',{exact:true})).toHaveCount(0)
  await expect(page.getByRole('heading',{name:'Anuncie seu imóvel',exact:true})).toBeVisible()
  await page.goto('/admin/esqueci-senha')
  await page.locator('input[type=email]').fill('teste@example.com')
  await page.getByRole('button', { name: 'Enviar instruções' }).click()
  await expect(page.getByText(/Nenhum e-mail foi enviado\./)).toBeVisible()
  await expect(page.getByRole('heading', { name: 'E-mail enviado!' })).toHaveCount(0)
})

test('cabeçalhos de publicação permitem abrir o app e as fontes sem código inline', async ({ page }) => {
  const config = JSON.parse(await readFile('vercel.json','utf8'))
  const securityHeaders = Object.fromEntries(config.headers[0].headers.map(header => [header.key,header.value]))
  const violations = []
  await page.addInitScript(() => {
    window.cspViolations = []
    document.addEventListener('securitypolicyviolation',event => window.cspViolations.push(event.violatedDirective + ': ' + event.blockedURI))
  })
  await page.route('http://127.0.0.1:5191/**',async route => {
    const response = await route.fetch()
    await route.fulfill({ response,headers:{ ...response.headers(),...securityHeaders } })
  })
  await page.goto('/')
  await expect(page.getByRole('heading',{ level:1 })).toBeVisible()
  violations.push(...await page.evaluate(() => window.cspViolations))
  expect(violations).toEqual([])
  expect(securityHeaders['Content-Security-Policy']).not.toContain("'unsafe-eval'")
})
