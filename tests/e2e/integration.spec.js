import AxeBuilder from '@axe-core/playwright'
import { test, expect } from './fixtures'
import { mockSupabase, essentials, userId,demoProperty } from './mockSupabase'

for(const path of ['/admin/properties/new','/admin/profile']) {
test('renovação da sessão preserva formulário aberto em '+path,async({page})=>{
  const backend=await mockSupabase(page,{profile:{role:'admin',status:'active'}})
  let holdProfile=false,profileRequested=false,finishProfile
  const pendingProfile=new Promise(resolve=>{finishProfile=resolve})
  await page.route('https://e2e.supabase.co/rest/v1/admin_users**',async route=>{
    if(!holdProfile)return route.fallback()
    profileRequested=true
    await pendingProfile
    await route.fulfill({json:[backend.profile]})
  })
  try {
    await page.goto(path);await essentials(page)
    const title=path==='/admin/profile'?page.getByLabel('Nome de exibição',{exact:true}):page.getByPlaceholder('Ex: Apartamento de Alto Padrão no Jardim das Nações com Varanda Gourmet',{exact:true})
    await title.fill('Rascunho em edição durante renovação')
    holdProfile=true
    await page.evaluate(async()=>{const {supabase}=await import('/src/lib/supabase.js');void supabase.auth.refreshSession()})
    await expect.poll(()=>profileRequested).toBe(true)
    await expect(title).toHaveValue('Rascunho em edição durante renovação')
    const refreshedProfile=page.waitForResponse(response=>response.url().includes('/rest/v1/admin_users'))
    finishProfile()
    await (await refreshedProfile).finished()
    await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))))
    await expect(title).toHaveValue('Rascunho em edição durante renovação')
  } finally {finishProfile()}
})
}

test('revalidação da sessão retira acesso à diretoria após mudança de papel',async({page})=>{
  const backend=await mockSupabase(page,{profile:{role:'admin',status:'active'}})
  await page.goto('/admin/settings');await essentials(page)
  await expect(page.getByRole('heading',{name:'Configurações da imobiliária',exact:true})).toBeVisible()
  backend.profile.role='corretor'
  await page.evaluate(async()=>{const {supabase}=await import('/src/lib/supabase.js');await supabase.auth.refreshSession()})
  await expect(page).toHaveURL('/admin/dashboard')
  await expect(page.getByRole('heading',{name:'Configurações da imobiliária',exact:true})).toHaveCount(0)
})

for(const status of ['suspended','unavailable']) {
  test('revalidação da sessão bloqueia acesso com perfil '+status,async({page})=>{
    const backend=await mockSupabase(page,{profile:{role:'admin',status:'active'}})
    await page.goto('/admin/properties/new');await essentials(page)
    await page.getByPlaceholder('Ex: Apartamento de Alto Padrão no Jardim das Nações com Varanda Gourmet',{exact:true}).fill('Rascunho privado')
    if(status==='suspended')backend.profile.status='suspended'
    else await page.route('https://e2e.supabase.co/rest/v1/admin_users**',route=>route.fulfill({status:503,json:{message:'Perfil indisponível no teste'}}))
    await page.evaluate(async()=>{const {supabase}=await import('/src/lib/supabase.js');await supabase.auth.refreshSession()})
    await expect(page).toHaveURL(status==='suspended'?'/conta-suspensa':'/admin/login',{timeout:12000})
    await expect(page.getByText('Rascunho privado',{exact:true})).toHaveCount(0)
    await expect(page.getByRole('button',{name:'Publicar Imóvel',exact:true})).toHaveCount(0)
  })
}

test('sair durante revalidação impede que uma resposta atrasada restaure o painel',async({page})=>{
  const backend=await mockSupabase(page,{profile:{role:'admin',status:'active'}})
  await page.goto('/admin/properties/new');await essentials(page)
  let profileRequested=false,finishProfile
  const pendingProfile=new Promise(resolve=>{finishProfile=resolve})
  await page.route('https://e2e.supabase.co/rest/v1/admin_users**',async route=>{
    profileRequested=true;await pendingProfile;await route.fulfill({json:[backend.profile]})
  })
  try {
    await page.evaluate(async()=>{const {supabase}=await import('/src/lib/supabase.js');void supabase.auth.refreshSession()})
    await expect.poll(()=>profileRequested).toBe(true)
    await page.getByRole('button',{name:'Encerrar Sessão',exact:true}).click()
    await expect(page).toHaveURL('/admin/login')
    const lateProfile=page.waitForResponse(response=>response.url().includes('/rest/v1/admin_users'))
    finishProfile()
    await (await lateProfile).finished()
    await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))))
    await page.goBack()
    await expect(page).toHaveURL('/admin/login')
  } finally {finishProfile()}
})

for (const failUpload of [false, true]) {
  test(`edição aguarda envio de foto e preserva galeria após falha=${failUpload}`, async ({ page }) => {
    await mockSupabase(page, { profile: { role: 'admin', status: 'active' } })
    let savedProperty
    await page.route('https://e2e.supabase.co/rest/v1/properties**', async route => {
      if (route.request().method() === 'PATCH') {
        savedProperty = route.request().postDataJSON()
        return route.fulfill({ json: { ...demoProperty, ...savedProperty } })
      }
      const single = new URL(route.request().url()).searchParams.has('id')
      await route.fulfill({ json: single ? demoProperty : [demoProperty] })
    })
    let finishUpload
    const pendingUpload = new Promise(resolve => { finishUpload = resolve })
    await page.route('https://e2e.supabase.co/storage/v1/object/property-photos/**', async route => {
      await pendingUpload
      await route.fulfill({ status: failUpload ? 503 : 200, json: failUpload ? { message: 'Falha de envio no teste' } : { Key: 'property-photos/test.png' } })
    })
    try {
      await page.goto('/admin/properties/99/edit')
      await essentials(page)
      await page.getByPlaceholder('Ex: 12245-000').fill('12020060')
      await page.getByPlaceholder('Ex: 1400').fill('10')
      await page.locator('input[type=file]').setInputFiles({ name: 'nova-foto.png', mimeType: 'image/png', buffer: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aM0YAAAAASUVORK5CYII=', 'base64') })
      await expect(page.getByRole('button', { name: 'Aguarde o envio das fotos...' })).toBeDisabled()
      await expect(page.getByTitle('Remover foto')).toBeDisabled()
      await page.getByPlaceholder('Ex: 1.850.000').press('Enter')
      expect(savedProperty).toBeUndefined()
      finishUpload()
      if (failUpload) await expect(page.getByText('Algumas fotos não foram enviadas. Tente novamente.', { exact: true })).toBeVisible()
      else await expect(page.getByAltText('Foto 2', { exact: true })).toBeVisible()
      await page.getByRole('button', { name: 'Atualizar Imóvel', exact: true }).click()
      await expect(page).toHaveURL('/admin/properties')
      expect(savedProperty.gallery).toHaveLength(failUpload ? 1 : 2)
      expect(savedProperty.gallery[0]).toBe(demoProperty.gallery[0])
    } finally { finishUpload() }
  })
}

for (const operation of ['pausa', 'exclusao']) {
  for (const denied of [false, true]) {
    test(`auditoria de ${operation} registra somente gravação confirmada: recusada=${denied}`, async ({ page }) => {
      const backend = await mockSupabase(page, { profile: { role: 'admin', status: 'active' } })
      let records = [{ ...demoProperty }]
      await page.route('https://e2e.supabase.co/rest/v1/properties**', async route => {
        const method = route.request().method()
        if (method === 'GET') return route.fulfill({ json: records })
        if (denied) return route.fulfill({ status: 403, json: { message: 'Gravação recusada no teste' } })
        if (method === 'PATCH') records[0].status = 'inativo'
        if (method === 'DELETE') records = []
        await route.fulfill({ json: { id: demoProperty.id } })
      })
      await page.goto('/admin/properties')
      await essentials(page)
      const row = page.getByRole('row').filter({ hasText: demoProperty.title })
      if (operation === 'exclusao') page.once('dialog', dialog => dialog.accept())
      await row.getByTitle(operation === 'pausa' ? 'Pausar anúncio' : 'Excluir imóvel').click()
      await expect(page.getByText(denied
        ? operation === 'pausa' ? 'Erro ao alterar status do imóvel.' : 'Erro ao excluir imóvel.'
        : operation === 'pausa' ? 'Imóvel pausado temporariamente.' : 'Imóvel removido com sucesso!', { exact: true })).toBeVisible()
      const events = backend.requests.filter(request => request.path === '/rest/v1/audit_logs' && request.method === 'POST')
      expect(events).toHaveLength(denied ? 0 : 1)
      if (!denied) expect(events[0].body).toMatchObject({ action: operation + '_imovel', target_type: 'properties', target_id: String(demoProperty.id), details: { title: demoProperty.title } })
      else await expect(row).toBeVisible()
    })
  }
}

for (const [role,status,target] of [['admin','active','/admin/dashboard'],['corretor','pending','/cadastro-em-analise'],['corretor','suspended','/conta-suspensa']]) {
  test('login consulta perfil vinculado ao Auth e encaminha ' + status,async ({ page }) => {
    const backend = await mockSupabase(page,{ profile:{ role,status },seedSession:false })
    await page.goto('/admin/login')
    await essentials(page)
    await page.locator('input[type=email]').fill('broker@example.test')
    await page.locator('input[type=password]').fill('FixturePass123!')
    await page.getByRole('button',{ name:'Acessar Painel' }).click()
    await expect(page).toHaveURL(target)
    expect(backend.requests.filter(request => request.path === '/rest/v1/admin_users' && request.search.includes('email=eq.'))).toHaveLength(0)
    if (status === 'active') {
      await page.getByRole('button',{ name:'Encerrar Sessão' }).click()
      await expect(page).toHaveURL('/admin/login')
      await page.goto('/admin/settings')
      await expect(page).toHaveURL('/admin/login')
    }
  })
}

test('contato usa dados públicos do servidor e registra lead sem leitura privada', async ({ page }) => {
  const backend = await mockSupabase(page)
  await page.goto('/contato')
  await essentials(page)
  await expect(page.getByText('equipe@example.test').first()).toBeVisible()
  await page.getByLabel('Nome completo',{ exact:true }).fill('Cliente de integração')
  await page.getByLabel('E-mail',{ exact:true }).fill('cliente@example.test')
  await page.getByLabel('Telefone / WhatsApp',{ exact:true }).fill('12999990000')
  await page.getByLabel('Mensagem',{ exact:true }).fill('Quero conhecer a casa de teste.')
  await page.getByRole('checkbox',{ name:/Li o aviso de privacidade/ }).check()
  await page.getByRole('button',{ name:'Enviar mensagem',exact:true }).click()
  await expect(page.getByRole('heading',{ name:'Mensagem enviada com sucesso!' })).toBeVisible()
  expect(backend.leads).toHaveLength(1)
  expect(backend.leads[0].name).toBe('Cliente de integração')
  expect(backend.requests.some(request => request.path === '/rest/v1/leads' && request.method === 'GET')).toBe(false)
})

test('falha real do envio mantém os campos e não confirma mensagem recebida',async ({ page }) => {
  await mockSupabase(page)
  await page.route('https://e2e.supabase.co/rest/v1/rpc/submit_public_lead',route => route.fulfill({ status:503,contentType:'application/json',body:JSON.stringify({ message:'Falha de teste' }) }))
  await page.goto('/contato')
  await essentials(page)
  await page.getByLabel('Nome completo',{ exact:true }).fill('Contato sem recibo falso')
  await page.getByLabel('Mensagem',{ exact:true }).fill('Mensagem de falha de teste.')
  await page.getByLabel('E-mail',{ exact:true }).fill('cliente@example.test')
  await page.getByLabel('Telefone / WhatsApp',{ exact:true }).fill('11999990000')
  await page.getByRole('checkbox',{ name:/Li o aviso de privacidade/ }).check()
  await page.getByRole('button',{ name:'Enviar mensagem',exact:true }).click()
  await expect(page.getByText('Não foi possível enviar sua solicitação. Tente novamente.',{ exact:true })).toBeVisible()
  await expect(page.getByRole('heading',{ name:'Mensagem enviada com sucesso!' })).toHaveCount(0)
  await expect(page.getByLabel('Nome completo',{ exact:true })).toHaveValue('Contato sem recibo falso')
})

test('erro ao carregar configurações impede sobrescrever os dados existentes',async ({ page }) => {
  const backend = await mockSupabase(page,{ profile:{ role:'admin',status:'active' } })
  await page.route('https://e2e.supabase.co/rest/v1/agency_settings**',route => route.fulfill({ status:503,contentType:'application/json',body:'{}' }))
  await page.goto('/admin/settings')
  await essentials(page)
  await expect(page.getByRole('alert')).toContainText('Não foi possível carregar as configurações',{ timeout:15000 })
  await expect(page.getByRole('button',{ name:'Salvar configurações' })).toHaveCount(0)
  expect(backend.requests.filter(request => request.path.endsWith('/agency_settings') && request.method !== 'GET')).toHaveLength(0)
})

test('falha do painel não aparece como totais zerados',async ({ page }) => {
  await mockSupabase(page,{ profile:{ role:'admin',status:'active' } })
  await page.route('https://e2e.supabase.co/rest/v1/commissions**',route => route.fulfill({ status:503,contentType:'application/json',body:'{}' }))
  await page.goto('/admin/dashboard')
  await essentials(page)
  await expect(page.getByRole('heading',{ name:'Painel indisponível' })).toBeVisible({ timeout:15000 })
  await expect(page.getByRole('alert')).toContainText('Os totais não estão disponíveis.')
})

test('gravação recusada mantém aberto o motivo de perda para nova tentativa',async ({ page }) => {
  await mockSupabase(page,{ profile:{ role:'admin',status:'active' } })
  await page.route('https://e2e.supabase.co/rest/v1/leads**',async route => {
    if (route.request().method() === 'PATCH') return route.fulfill({ status:406,contentType:'application/json',body:JSON.stringify({ code:'PGRST116',message:'Registro não disponível' }) })
    await route.fallback()
  })
  await page.goto('/admin/leads')
  await essentials(page)
  await page.getByLabel('Situação de Contato de teste').selectOption('perdido')
  const modal = page.getByRole('dialog',{ name:'Motivo da perda do lead' })
  await modal.getByLabel('Descrição do motivo de perda').fill('Teste de gravação recusada.')
  await modal.getByRole('button',{ name:'Confirmar Perda' }).click()
  await expect(modal.getByRole('alert')).toContainText('O lead mudou ou não está mais disponível.')
  await expect(modal).toBeVisible()
  await expect(modal.getByLabel('Descrição do motivo de perda')).toHaveValue('Teste de gravação recusada.')
})

test('recuperação de senha envia redirecionamento e não expõe existência de conta',async ({ page }) => {
  const backend = await mockSupabase(page)
  await page.goto('/admin/esqueci-senha')
  await essentials(page)
  await page.locator('input[type=email]').fill('recuperacao@example.test')
  await page.getByRole('button',{ name:'Enviar instruções' }).click()
  await expect(page.getByRole('heading',{ name:'Solicitação recebida' })).toBeVisible()
  await expect(page.getByText(/Se houver uma conta para/)).toBeVisible()
  const recover = backend.requests.find(request => request.path === '/auth/v1/recover')
  expect(recover.body.email).toBe('recuperacao@example.test')
  expect(decodeURIComponent(recover.search)).toContain('/admin/redefinir-senha')
})

test('credenciamento confirma e-mail e não publica documentos antes de autenticar', async ({ page }) => {
  const backend = await mockSupabase(page)
  await page.goto('/seja-um-corretor')
  await essentials(page)
  await expect(page.locator('input[type=file]')).toHaveCount(0)
  await page.getByLabel('Nome completo',{ exact:true }).fill('Profissional de integração')
  await page.getByLabel('E-mail profissional').fill('broker@example.test')
  await page.getByLabel('Telefone / WhatsApp').fill('12999990000')
  await page.getByLabel('Senha de acesso').fill('FixturePass123!')
  await page.getByLabel('Número do CRECI').fill('TESTE-F')
  await page.getByLabel('Cidade de atuação').fill('Taubaté')
  await page.getByRole('checkbox',{ name:/Li os termos de uso/ }).check()
  await page.getByRole('button',{ name:'Criar conta e continuar' }).click()
  await expect(page.getByRole('heading',{ name:'Verifique seu e-mail' })).toBeVisible()
  const signup = backend.requests.find(request => request.path === '/auth/v1/signup')
  expect(signup.body.data.role).toBeUndefined()
  expect(signup.body.data.cpf).toBeUndefined()
  expect(backend.requests.some(request => request.path.includes('/storage/'))).toBe(false)
  expect(backend.requests.some(request => request.path === '/rest/v1/admin_users' && request.method === 'POST')).toBe(false)
})

test('corretor pendente envia documento privado e recebe link temporário', async ({ page }) => {
  const backend = await mockSupabase(page,{ profile:{ status:'pending' } })
  await page.goto('/cadastro-em-analise')
  await essentials(page)
  await expect(page.getByRole('heading',{ name:'Cadastro em análise' })).toBeVisible()
  await page.getByLabel('Frente do CRECI',{ exact:true }).setInputFiles({ name:'frente.png',mimeType:'image/png',buffer:Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aM0YAAAAASUVORK5CYII=','base64') })
  await expect(page.getByText('Documento vinculado',{ exact:true })).toBeVisible()
  expect(backend.profile.creci_card_front).toMatch(new RegExp('^' + userId + '/creci/front-'))
  expect(backend.requests.some(request => request.path.includes('property-images'))).toBe(false)
  await page.getByRole('button',{ name:'Visualizar documento',exact:true }).click()
  await expect(page.getByRole('link',{ name:'Abrir documento privado ↗' })).toHaveAttribute('href',/\/object\/sign\/broker-documents\/.+token=/)
})

test('configuração administrativa atualiza o contato público após recarregar', async ({ page }) => {
  const backend = await mockSupabase(page,{ profile:{ role:'admin',status:'active' } })
  await page.goto('/admin/settings')
  await essentials(page)
  await page.getByLabel('Nome de divulgação').fill('Nome salvo no servidor')
  await page.getByLabel('Telefone principal').fill('12977770000')
  await page.getByLabel('Endereço de atendimento (se houver)',{exact:true}).fill('Endereço atualizado de teste')
  await page.getByRole('button',{ name:'Salvar configurações' }).click()
  await expect(page.getByText('Configurações da imobiliária salvas.',{ exact:true })).toBeVisible()
  expect(backend.agency.company_address).toBe('Endereço atualizado de teste')
  await page.goto('/contato')
  await expect(page.getByText('Endereço atualizado de teste').first()).toBeVisible()
  await expect(page.getByRole('link',{ name:/Telefone 12977770000/ })).toHaveAttribute('href','tel:+5512977770000')
})

test('estatísticas aguardam escolha e podem ser recusadas ou reativadas', async ({ page }) => {
  const backend = await mockSupabase(page)
  await page.goto('/')
  await expect(page.getByRole('heading',{ name:'Estatísticas opcionais' })).toBeVisible()
  expect(backend.gaRequests).toBe(0)
  await essentials(page)
  await page.reload()
  await expect(page.getByRole('heading',{ name:'Estatísticas opcionais' })).toHaveCount(0)
  expect(backend.gaRequests).toBe(0)
  await page.getByRole('button',{ name:'Preferências de estatísticas' }).click()
  await page.getByRole('button',{ name:'Aceitar estatísticas' }).click()
  await expect.poll(() => backend.gaRequests).toBe(1)
  await page.getByRole('button',{ name:'Preferências de estatísticas' }).click()
  await essentials(page)
  await expect.poll(() => page.evaluate(() => window['ga-disable-G-TEST1234'])).toBe(true)
  await page.getByRole('button',{ name:'Preferências de estatísticas' }).click()
  await page.getByRole('button',{ name:'Aceitar estatísticas' }).click()
  await expect.poll(() => backend.gaRequests).toBe(2)
  expect(await page.evaluate(() => [...window.dataLayer].some(entry => entry[0] === 'consent' && entry[1] === 'update' && entry[2]?.analytics_storage === 'granted'))).toBe(true)
})

test('corretor pendente corrige seus dados sem enviar campos de aprovação', async ({ page }) => {
  const backend = await mockSupabase(page,{ profile:{ status:'pending',correction_request:'Atualize o telefone profissional.' } })
  await page.goto('/cadastro-em-analise')
  await essentials(page)
  await expect(page.getByText('Atualize o telefone profissional.')).toBeVisible()
  await page.getByLabel('Telefone profissional',{ exact:true }).fill('12988880000')
  await page.getByRole('button',{ name:'Salvar dados profissionais' }).click()
  await expect(page.getByText('Dados profissionais atualizados.',{ exact:true })).toBeVisible()
  expect(backend.profile.phone).toBe('12988880000')
  const patch = backend.requests.find(request => request.path === '/rest/v1/admin_users' && request.method === 'PATCH')
  expect(patch.body.role).toBeUndefined()
  expect(patch.body.status).toBeUndefined()
})

test('páginas públicas atendem às verificações automatizadas de acessibilidade', async ({ page }) => {
  test.setTimeout(90000)
  await mockSupabase(page)
  const report = []
  for (const path of ['/','/contato','/sobre','/seja-um-corretor','/privacidade','/termos','/imoveis','/imoveis/99']) {
    await page.goto(path)
    if (path === '/') await essentials(page)
    await expect(page.getByRole('heading',{ level:1 })).toBeVisible()
    const results = await new AxeBuilder({ page }).withTags(['wcag2a','wcag2aa','wcag21aa']).analyze()
    if (results.violations.length) report.push({ path,violations:results.violations.map(item => ({ rule:item.id,nodes:item.nodes.map(node => ({ target:node.target,summary:node.failureSummary })) })) })
  }
  await test.info().attach('a11y-report',{ body:JSON.stringify(report,null,2),contentType:'application/json' })
  expect(report).toEqual([])
})

test('perfil público mostra só imóveis associados e mantém layout acessível no celular',async ({ page }) => {
  await mockSupabase(page,{ publicBrokers:[{ id:userId,name:'Profissional público de teste',phone:'5512988880000',creci:'TESTE-F',creci_uf:'SP',city:'Taubaté',bio:'Informações profissionais autorizadas para exibição.' }],properties:[{ ...demoProperty,broker_id:userId },{ ...demoProperty,id:100,title:'Imóvel de outro responsável',broker_id:'other' }] })
  await page.setViewportSize({ width:1280,height:800 })
  await page.goto('/corretor/' + userId)
  await essentials(page)
  await expect(page.getByRole('heading',{ name:'Profissional público de teste',exact:true })).toBeVisible()
  await expect(page.getByRole('link',{ name:/Casa de teste/ })).toHaveCount(1)
  await expect(page.getByRole('link',{ name:/Imóvel de outro responsável/ })).toHaveCount(0)
  await expect(page.getByRole('main').getByRole('link',{ name:'Conversar pelo WhatsApp' })).toHaveAttribute('href',/^https:\/\/wa.me\/5512988880000\?text=/)
  expect((await new AxeBuilder({ page }).withTags(['wcag2a','wcag2aa','wcag21aa']).analyze()).violations).toEqual([])
  await page.setViewportSize({ width:390,height:844 })
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBeTruthy()
  await page.screenshot({ path:test.info().outputPath('perfil-mobile.png'),fullPage:true })
  await page.goto('/')
  await expect(page.getByRole('button',{ name:'Buscar',exact:true })).toBeVisible()
  await page.screenshot({ path:test.info().outputPath('inicio-mobile.png'),fullPage:true })
  await page.setViewportSize({ width:1280,height:800 })
  await page.screenshot({ path:test.info().outputPath('inicio-desktop.png'),fullPage:true })
})

test('características chegam ao catálogo e filtros preservam centavos e categoria explícita',async ({ page }) => {
  await mockSupabase(page,{ properties:[
    { ...demoProperty,id:99,title:'Casa com jardim e piscina',price_num:1000.50,tags:['garden','pool'] },
    { ...demoProperty,id:100,title:'Casa de campo no terreno',category:'Terreno',price_num:1000.51,tags:['garden'] },
    { ...demoProperty,id:101,title:'Apartamento simples',category:'Apartamento',price_num:900,tags:[] }
  ] })
  await page.goto('/')
  await essentials(page)
  await page.getByRole('button',{ name:'Jardim',exact:true }).click()
  await page.getByRole('button',{ name:'Piscina',exact:true }).click()
  await page.getByRole('link',{ name:'Ver todos os resultados',exact:true }).click()
  await expect(page).toHaveURL(/tags=/)
  await expect(page.locator('.property-card')).toHaveCount(1)
  await expect(page.getByRole('checkbox',{ name:'Jardim',exact:true })).toBeChecked()
  await page.reload()
  await expect(page.getByRole('checkbox',{ name:'Piscina',exact:true })).toBeChecked()
  await expect(page.locator('.property-card')).toHaveCount(1)
  await page.getByRole('button',{ name:'Limpar tudo',exact:true }).click()
  await expect(page.locator('.property-card')).toHaveCount(3)
  await page.getByLabel('Preço máximo').fill('1.000,50')
  await expect(page.locator('.property-card')).toHaveCount(2)
  await page.getByLabel('Preço mínimo').fill('1.000,50')
  await expect(page.locator('.property-card')).toHaveCount(1)
  await page.getByRole('button',{ name:'Limpar tudo',exact:true }).click()
  await page.getByRole('checkbox',{ name:'Terreno',exact:true }).check()
  await expect(page.locator('.property-card')).toHaveCount(1)
  await expect(page.locator('.property-card')).toContainText('Casa de campo no terreno')
})
