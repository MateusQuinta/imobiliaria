import {test,expect} from './fixtures'
import {mockSupabase,essentials,userId} from './mockSupabase'

for(const firstFails of [false,true]){
  test('alteração da visita impede ações concorrentes e recupera falha='+firstFails,async({page})=>{
    await mockSupabase(page,{profile:{role:'admin',status:'active'}})
    const visits=[1,2].map(number=>({id:`33333333-3333-4333-8333-33333333333${number}`,client_name:`Visita concorrente ${number}`,client_phone:'11999990000',property_title:'Casa fictícia',scheduled_date:'2099-12-01T13:00:00Z',status:'agendada',broker_id:userId}))
    const writes=[]
    let release
    const held=new Promise(resolve=>{release=resolve})
    await page.route('https://e2e.supabase.co/rest/v1/visits**',async route=>{
      if(route.request().method()==='GET')return route.fulfill({json:visits})
      if(route.request().method()!=='PATCH')return route.fallback()
      const id=new URL(route.request().url()).searchParams.get('id').slice(3)
      const changes=route.request().postDataJSON()
      writes.push({id,...changes})
      if(writes.length===1){
        await held
        if(firstFails)return route.fulfill({status:403,json:{code:'42501',message:'Falha fictícia'}})
      }
      Object.assign(visits.find(visit=>visit.id===id),changes)
      return route.fulfill({json:{id}})
    })
    try{
      await page.goto('/admin/visits');await essentials(page)
      const card=page.getByText('Visita concorrente 1',{exact:true}).locator('..').locator('..')
      const done=card.getByRole('button',{name:'Marcar como Realizada',exact:true})
      const cancel=card.getByRole('button',{name:'Marcar como Cancelada',exact:true})
      await expect(card.getByRole('link',{name:'Confirmar',exact:true})).toBeVisible()
      await done.click();await expect.poll(()=>writes.length).toBe(1)
      await expect(done).toBeDisabled();await expect(cancel).toBeDisabled()
      // Outra visita continua operável enquanto a primeira aguarda o servidor.
      const otherCard=page.getByText('Visita concorrente 2',{exact:true}).locator('..').locator('..')
      await otherCard.getByRole('button',{name:'Marcar como Cancelada',exact:true}).click()
      await expect(otherCard.getByText('cancelada',{exact:true})).toBeVisible()
      expect(writes).toHaveLength(2)
      release()
      if(firstFails){
        await expect(page.getByText('Erro ao atualizar status.',{exact:true})).toBeVisible()
        await expect(card.getByText('agendada',{exact:true})).toBeVisible()
        await expect(done).toBeEnabled();await expect(cancel).toBeEnabled()
        await expect(card.getByRole('link',{name:'Confirmar',exact:true})).toBeVisible()
        await cancel.click()
        await expect(card.getByText('cancelada',{exact:true})).toBeVisible()
        expect(writes).toHaveLength(3)
      }else{
        await expect(card.getByText('realizada',{exact:true})).toBeVisible()
        expect(writes).toHaveLength(2)
      }
      await page.reload()
      const savedCard=page.getByText('Visita concorrente 1',{exact:true}).locator('..').locator('..')
      await expect(savedCard.getByText(firstFails?'cancelada':'realizada',{exact:true})).toBeVisible()
      await expect(savedCard.getByRole('link',{name:'Confirmar',exact:true})).toHaveCount(0)
    }finally{release()}
  })
}
