import {test,expect} from './fixtures'
import {mockSupabase,essentials,userId} from './mockSupabase'

const frame=page=>page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))))
for(const action of ['concluir','criar']){
  test(`renovar a mesma sessão durante ${action} visita preserva a gravação`,async({page})=>{
    const backend=await mockSupabase(page,{profile:{role:'admin',status:'active'}})
    const rows=[{id:'a0000000-0000-4000-8000-000000000001',client_name:'Visita técnica existente',client_phone:'12999990000',property_title:'Casa de teste',scheduled_date:'2099-12-01T13:00:00Z',status:'agendada',broker_id:userId}]
    let reads=0,writing=false,finishRead,finishWrite
    const oldRead=new Promise(resolve=>{finishRead=resolve}),write=new Promise(resolve=>{finishWrite=resolve})
    await page.route('https://e2e.supabase.co/rest/v1/visits**',async route=>{
      const request=route.request()
      if(request.method()==='GET'){
        const snapshot=structuredClone(rows)
        if(++reads===2)await oldRead
        try{await route.fulfill({json:snapshot})}catch{ /* Encerra somente a fixture pendente. */ }
        return
      }
      if(!['PATCH','POST'].includes(request.method()))return route.fallback()
      writing=true;await write
      const body=request.postDataJSON()
      if(request.method()==='PATCH'){
        Object.assign(rows[0],body)
        return route.fulfill({json:{id:rows[0].id}})
      }
      const saved={...body,id:'a0000000-0000-4000-8000-000000000002'}
      rows.push(saved);return route.fulfill({json:saved})
    })
    try{
      await page.goto('/admin/visits');await essentials(page)
      await expect(page.getByText('Visita técnica existente',{exact:true})).toBeVisible()
      if(action==='concluir')await page.getByRole('button',{name:'Marcar como Realizada',exact:true}).click()
      else{
        await page.getByRole('button',{name:'Agendar Nova Visita',exact:true}).click()
        const dialog=page.getByRole('dialog',{name:'Agendar nova visita',exact:true})
        await dialog.getByLabel('Imóvel',{exact:true}).selectOption('99')
        await dialog.getByLabel('Nome do Cliente',{exact:true}).fill('Visita técnica criada')
        await dialog.getByLabel('WhatsApp do Cliente',{exact:true}).fill('12999990000')
        await dialog.getByLabel('Data',{exact:true}).fill('2099-12-02')
        await dialog.getByRole('button',{name:'Salvar Visita',exact:true}).click()
      }
      await expect.poll(()=>writing).toBe(true)
      backend.profile.name='Perfil técnico renovado'
      await page.evaluate(async()=>{const {supabase}=await import('/src/lib/supabase.js');await supabase.auth.refreshSession()})
      await expect(page.getByText('Perfil técnico renovado',{exact:true})).toBeVisible()
      await frame(page)
      const savedResponse=page.waitForResponse(response=>new URL(response.url()).pathname==='/rest/v1/visits'&&response.request().method()===(action==='concluir'?'PATCH':'POST'))
      finishWrite();await(await savedResponse).finished();await frame(page)
      const staleResponse=reads>1?page.waitForResponse(response=>new URL(response.url()).pathname==='/rest/v1/visits'&&response.request().method()==='GET'):null
      finishRead();if(staleResponse)await(await staleResponse).finished()
      await frame(page)
      if(action==='concluir'){
        await expect(page.getByText('realizada',{exact:true})).toBeVisible()
        await expect(page.getByRole('link',{name:'Confirmar',exact:true})).toHaveCount(0)
      }else await expect(page.getByText('Visita técnica criada',{exact:true})).toBeVisible()
      expect(reads).toBe(1)
      await page.reload()
      await expect(page.getByText(action==='concluir'?'realizada':'Visita técnica criada',{exact:true})).toBeVisible()
    }finally{finishRead();finishWrite()}
  })
}
