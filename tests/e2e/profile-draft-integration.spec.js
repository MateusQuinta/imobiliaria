import {test,expect} from './fixtures'
import {mockSupabase,essentials,userId} from './mockSupabase'

for(const upload of [false,true]){
  test('perfil preserva edições quando o cadastro é revalidado, upload='+upload,async({page})=>{
    const backend=await mockSupabase(page,{profile:{role:'admin',status:'active',city:'Taubaté',bio:'Texto anterior',avatar_url:''}})
    let release,uploadStarted=false
    const held=new Promise(resolve=>{release=resolve})
    await page.route('https://e2e.supabase.co/storage/v1/object/property-photos/**',async route=>{
      uploadStarted=true;await held
      await route.fulfill({json:{Key:'property-photos/fixture-profile.png'}})
    })
    try{
      await page.goto('/admin/profile');await essentials(page)
      await expect(page.getByLabel('Nome de exibição',{exact:true})).toHaveValue('Profissional de Teste')
      await page.getByLabel('Nome de exibição',{exact:true}).fill('Nome em rascunho do perfil')
      await page.locator('textarea').fill('Biografia ainda em edição, sem perda de texto.')
      if(upload){
        await page.getByLabel('Foto de perfil',{exact:true}).setInputFiles({name:'fixture-profile.png',mimeType:'image/png',buffer:Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aM0YAAAAASUVORK5CYII=','base64')})
        await expect.poll(()=>uploadStarted).toBe(true)
      }
      // Outra alteração do cadastro chega pelo servidor; não é uma edição local.
      backend.profile.creci='ATUALIZAÇÃO-TÉCNICA'
      backend.profile.city='Cidade atualizada no cadastro'
      await page.evaluate(async()=>{const {supabase}=await import('/src/lib/supabase.js');await supabase.auth.refreshSession()})
      await expect(page.getByText('CRECI: ATUALIZAÇÃO-TÉCNICA',{exact:true})).toBeVisible()
      await expect(page.getByLabel('Nome de exibição',{exact:true})).toHaveValue('Nome em rascunho do perfil')
      await expect(page.locator('textarea')).toHaveValue('Biografia ainda em edição, sem perda de texto.')
      await expect(page.getByPlaceholder('Taubaté',{exact:true})).toHaveValue('Cidade atualizada no cadastro')
      if(upload){
        release()
        await expect(page.getByText('Foto enviada. Salve o perfil para publicá-la.',{exact:true})).toBeVisible()
      }
      await page.getByRole('button',{name:'Salvar Alterações',exact:true}).click()
      await expect(page.getByText('Perfil atualizado com sucesso!',{exact:true})).toBeVisible()
      const writes=backend.requests.filter(request=>request.path==='/rest/v1/admin_users'&&request.method==='PATCH')
      expect(writes).toHaveLength(1)
      expect(writes[0].body).toMatchObject({name:'Nome em rascunho do perfil',bio:'Biografia ainda em edição, sem perda de texto.',city:'Cidade atualizada no cadastro'})
      expect(writes[0].body).not.toHaveProperty('creci')
      if(upload)expect(writes[0].body.avatar_url).toContain('/property-photos/avatars/'+userId+'/avatar-')
      await page.reload()
      await expect(page.getByLabel('Nome de exibição',{exact:true})).toHaveValue('Nome em rascunho do perfil')
      await expect(page.locator('textarea')).toHaveValue('Biografia ainda em edição, sem perda de texto.')
    }finally{release()}
  })
}
