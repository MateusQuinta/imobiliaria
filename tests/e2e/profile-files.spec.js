import { test,expect } from './fixtures'
import { mockSupabase,essentials,userId } from './mockSupabase'

const png=()=>({name:'foto-teste.png',mimeType:'image/png',buffer:Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aM0YAAAAASUVORK5CYII=','base64')})

for(const failUpload of [false,true]) {
  test('perfil aguarda a foto e preserva dados após falha='+failUpload,async({page})=>{
    const previousAvatar='http://127.0.0.1:5192/avatar-placeholder.svg'
    const backend=await mockSupabase(page,{profile:{role:'admin',status:'active',avatar_url:previousAvatar}})
    let finishUpload
    const pendingUpload=new Promise(resolve=>{finishUpload=resolve})
    await page.route('https://e2e.supabase.co/storage/v1/object/property-photos/**',async route=>{
      await pendingUpload
      await route.fulfill({status:failUpload?503:200,json:failUpload?{message:'Falha de envio isolada'}:{Key:'property-photos/foto-teste.png'}})
    })
    try {
      await page.goto('/admin/profile');await essentials(page)
      await page.getByLabel('Nome de exibição',{exact:true}).fill('Nome em edição durante upload')
      await page.locator('input[type=file]').setInputFiles(png())
      await expect(page.getByRole('button',{name:'Aguarde o envio da foto...',exact:true})).toBeDisabled()
      await page.getByLabel('Nome de exibição',{exact:true}).press('Enter')
      expect(backend.requests.filter(row=>row.path==='/rest/v1/admin_users' && row.method==='PATCH')).toHaveLength(0)
      finishUpload()
      await expect(page.getByText(failUpload?'Erro ao enviar foto.':'Foto enviada. Salve o perfil para publicá-la.',{exact:true})).toBeVisible()
      await expect(page.getByLabel('Nome de exibição',{exact:true})).toHaveValue('Nome em edição durante upload')
      await page.getByRole('button',{name:'Salvar Alterações',exact:true}).click()
      await expect(page.getByText('Perfil atualizado com sucesso!',{exact:true})).toBeVisible()
      const writes=backend.requests.filter(row=>row.path==='/rest/v1/admin_users' && row.method==='PATCH')
      expect(writes).toHaveLength(1)
      expect(writes[0].body.name).toBe('Nome em edição durante upload')
      if(failUpload)expect(writes[0].body.avatar_url).toBe(previousAvatar)
      else expect(writes[0].body.avatar_url).toContain('/property-photos/avatars/'+userId+'/avatar-')
    } finally {finishUpload()}
  })
}

for(const delayedLink of [false,true]) {
  test('substituição de documento retira link anterior, resposta atrasada='+delayedLink,async({page})=>{
    const previousPath=userId+'/creci/front-aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa.png'
    const backend=await mockSupabase(page,{profile:{status:'pending',creci_card_front:previousPath}})
    let finishLink
    const pendingLink=new Promise(resolve=>{finishLink=resolve})
    if(delayedLink)await page.route('https://e2e.supabase.co/storage/v1/object/sign/broker-documents/'+previousPath,async route=>{
      await pendingLink
      await route.fulfill({json:{signedURL:'/object/sign/broker-documents/'+previousPath+'?token=old-test-link'}})
    })
    try {
      await page.goto('/cadastro-em-analise');await essentials(page)
      await page.getByRole('button',{name:'Visualizar documento',exact:true}).click()
      if(!delayedLink)await expect(page.getByRole('link',{name:'Abrir documento privado ↗'})).toHaveAttribute('href',new RegExp('aaaaaaaa-aaaa'))
      await page.getByLabel('Frente do CRECI',{exact:true}).setInputFiles(png())
      await expect.poll(()=>backend.profile.creci_card_front).not.toBe(previousPath)
      await expect(page.getByRole('button',{name:'Visualizar documento',exact:true})).toBeEnabled()
      if(delayedLink) {
        const lateResponse=page.waitForResponse(response=>response.url().includes(previousPath))
        finishLink();await (await lateResponse).finished()
        await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))))
      }
      await expect(page.getByRole('link',{name:'Abrir documento privado ↗'})).toHaveCount(0)
      await page.getByRole('button',{name:'Visualizar documento',exact:true}).click()
      await expect(page.getByRole('link',{name:'Abrir documento privado ↗'})).toHaveAttribute('href',new RegExp(backend.profile.creci_card_front.replaceAll('.','\\.')))
    } finally {finishLink()}
  })
}

test('falha ao salvar perfil conserva edições e permite nova tentativa sem confirmação falsa',async({page})=>{
  const backend=await mockSupabase(page,{profile:{role:'admin',status:'active'}})
  let refuseWrite=true
  await page.route('https://e2e.supabase.co/rest/v1/admin_users**',async route=>{
    if(route.request().method()==='PATCH' && refuseWrite)return route.fulfill({status:403,json:{message:'Gravação recusada em teste'}})
    return route.fallback()
  })
  await page.goto('/admin/profile');await essentials(page)
  await page.getByLabel('Nome de exibição',{exact:true}).fill('Edição a preservar')
  await page.getByRole('button',{name:'Salvar Alterações',exact:true}).click()
  await expect(page.getByText('Erro ao salvar alterações.',{exact:true})).toBeVisible()
  await expect(page.getByText('Perfil atualizado com sucesso!',{exact:true})).toHaveCount(0)
  await expect(page.getByLabel('Nome de exibição',{exact:true})).toHaveValue('Edição a preservar')
  expect(backend.profile.name).toBe('Profissional de Teste')
  refuseWrite=false
  await page.getByRole('button',{name:'Salvar Alterações',exact:true}).click()
  await expect(page.getByText('Perfil atualizado com sucesso!',{exact:true})).toBeVisible()
  expect(backend.profile.name).toBe('Edição a preservar')
})

test('falha ao vincular documento mantém referência anterior e não anuncia recebimento',async({page})=>{
  const previousPath=userId+'/creci/front-aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa.png'
  const backend=await mockSupabase(page,{profile:{status:'pending',creci_card_front:previousPath}})
  await page.route('https://e2e.supabase.co/rest/v1/admin_users**',async route=>{
    if(route.request().method()==='PATCH')return route.fulfill({status:403,json:{message:'Vínculo recusado em teste'}})
    return route.fallback()
  })
  await page.goto('/cadastro-em-analise');await essentials(page)
  await page.getByRole('button',{name:'Visualizar documento',exact:true}).click()
  const documentLink=page.getByRole('link',{name:'Abrir documento privado ↗'})
  const previousUrl=await documentLink.getAttribute('href')
  await page.getByLabel('Frente do CRECI',{exact:true}).setInputFiles(png())
  await expect(page.getByText('O arquivo foi enviado, mas não foi possível vinculá-lo ao cadastro. Tente novamente.',{exact:true})).toBeVisible()
  await expect(page.getByText('Documento privado recebido.',{exact:true})).toHaveCount(0)
  expect(backend.profile.creci_card_front).toBe(previousPath)
  await expect(documentLink).toHaveAttribute('href',previousUrl)
  await expect(page.getByLabel('Frente do CRECI',{exact:true})).toBeEnabled()
})
