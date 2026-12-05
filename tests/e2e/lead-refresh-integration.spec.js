import {test,expect} from './fixtures'
import {mockSupabase,essentials,userId} from './mockSupabase'

for(const laterAction of ['anotação','reatribuição']){
 for(const oldFails of [false,true]){
  test(`releitura antiga do CRM preserva ${laterAction} posterior, erro antigo=${oldFails}`,async({page})=>{
    await mockSupabase(page,{profile:{role:'admin',status:'active'}})
    const row={id:'60000000-0000-4000-8000-000000000001',name:'Contato de releitura fictício',phone:'12999990000',origin:'contact',status:'novo',broker_id:userId,created_at:'2026-01-01T00:00:00Z',updated_at:'2026-01-01T00:00:00.000001+00:00',history:[]}
    let reads=0,writes=0,started=false,release
    const held=new Promise(resolve=>{release=resolve})
    await page.route('https://e2e.supabase.co/rest/v1/leads?*',async route=>{
      const request=route.request(),params=new URL(request.url()).searchParams
      if(request.method()==='GET'){
        const snapshot=structuredClone(row)
        if(++reads===2){
          started=true;await held
          if(oldFails)return route.fulfill({status:403,json:{code:'42501',message:'Falha fictícia de leitura antiga'}})
        }
        return route.fulfill({json:[snapshot]})
      }
      if(request.method()!=='PATCH')return route.fallback()
      if(params.get('updated_at')!=='eq.'+row.updated_at)return route.fulfill({status:406,json:{code:'PGRST116',message:'Versão antiga fictícia'}})
      Object.assign(row,request.postDataJSON(),{updated_at:`2026-01-01T00:00:0${++writes}.000002+00:00`})
      return route.fulfill({json:row})
    })
    try{
      await page.goto('/admin/leads');await essentials(page)
      await page.getByRole('heading',{name:row.name,exact:true}).click()
      const dialog=page.getByRole('dialog',{name:'Ficha do lead',exact:true})
      await dialog.getByLabel('Corretor responsável',{exact:true}).selectOption('')
      await expect.poll(()=>started).toBe(true)
      if(laterAction==='anotação'){
        await dialog.getByLabel('Adicionar nova anotação',{exact:true}).fill('Anotação posterior à consulta pendente')
        await dialog.getByRole('button',{name:'Salvar',exact:true}).click()
        await expect(dialog.getByText('Anotação posterior à consulta pendente',{exact:true})).toBeVisible()
      }else{
        await dialog.getByLabel('Corretor responsável',{exact:true}).selectOption(userId)
        await expect(page.getByText('Carregando funil de oportunidades...',{exact:true})).toHaveCount(0)
      }
      const response=page.waitForResponse(response=>response.request().method()==='GET'&&new URL(response.url()).pathname==='/rest/v1/leads')
      release();await(await response).finished()
      await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))))
      if(laterAction==='anotação')await expect(dialog.getByText('Anotação posterior à consulta pendente',{exact:true})).toBeVisible()
      else await expect(dialog.getByLabel('Corretor responsável',{exact:true})).toHaveValue(userId)
      await expect(page.getByText('Não foi possível carregar o funil de leads. Tente novamente.',{exact:true})).toHaveCount(0)
      await dialog.getByLabel('Adicionar nova anotação',{exact:true}).fill('Segunda anotação usa a versão atual')
      await dialog.getByRole('button',{name:'Salvar',exact:true}).click()
      await expect(dialog.getByText('Segunda anotação usa a versão atual',{exact:true})).toBeVisible()
      expect(row.history.map(entry=>entry.note)).toEqual(laterAction==='anotação'?['Anotação posterior à consulta pendente','Segunda anotação usa a versão atual']:['Segunda anotação usa a versão atual'])
      expect(writes).toBe(3)
    }finally{release()}
  })
 }
}
