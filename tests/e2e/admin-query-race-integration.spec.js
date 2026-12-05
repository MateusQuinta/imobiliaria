import {test,expect} from './fixtures'
import {mockSupabase,essentials,demoProperty,userId} from './mockSupabase'

for(const oldFails of [false,true]){
  test('filtro novo de imóveis prevalece sobre resposta antiga, erro antigo='+oldFails,async({page})=>{
    await mockSupabase(page,{profile:{role:'admin',status:'active'}})
    let release,oldStarted=false
    const held=new Promise(resolve=>{release=resolve})
    await page.route('https://e2e.supabase.co/rest/v1/properties**',async route=>{
      if(route.request().method()!=='GET')return route.fallback()
      const status=new URL(route.request().url()).searchParams.get('status')
      if(status==='eq.ativo'){
        oldStarted=true;await held
        return oldFails?route.fulfill({status:403,json:{code:'42501',message:'Falha fictícia da consulta antiga'}}):route.fulfill({json:[{...demoProperty,title:'Ativo da resposta antiga'}]})
      }
      if(status==='eq.inativo')return route.fulfill({json:[{...demoProperty,title:'Pausado da consulta atual',status:'inativo'}]})
      return route.fallback()
    })
    try{
      await page.goto('/admin/properties');await essentials(page)
      await expect(page.getByText(demoProperty.title,{exact:true})).toBeVisible()
      const filter=page.getByRole('combobox',{name:'Filtrar imóveis por situação',exact:true})
      await filter.selectOption('ativo');await expect.poll(()=>oldStarted).toBe(true)
      await filter.selectOption('inativo')
      await expect(page.getByText('Pausado da consulta atual',{exact:true})).toBeVisible()
      const oldResponse=page.waitForResponse(response=>new URL(response.url()).searchParams.get('status')==='eq.ativo')
      release();await(await oldResponse).finished()
      await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))))
      await expect(filter).toHaveValue('inativo')
      await expect(page.getByText('Pausado da consulta atual',{exact:true})).toBeVisible()
      await expect(page.getByText('Ativo da resposta antiga',{exact:true})).toHaveCount(0)
      await expect(page.getByRole('alert')).toHaveCount(0)
    }finally{release()}
  })
}

for(const table of ['properties','commissions']){
  test('mudança para corretor descarta resposta administrativa atrasada de '+table,async({page})=>{
    const backend=await mockSupabase(page,{profile:{role:'admin',status:'active'}})
    let release,oldStarted=false
    const held=new Promise(resolve=>{release=resolve})
    const property={...demoProperty,title:'Imóvel permitido ao corretor',created_by:userId}
    const commission={id:'55555555-5555-4555-8555-555555555555',property_title:'Comissão permitida ao corretor',deal_value:1000,commission_rate:6,commission_amount:60,status:'a_receber',closed_at:'2026-01-01',broker_id:userId}
    const visible=table==='properties'?property.title:commission.property_title
    const forbidden='Registro da antiga consulta administrativa'
    await page.route('https://e2e.supabase.co/rest/v1/'+table+'**',async route=>{
      if(route.request().method()!=='GET')return route.fallback()
      const params=new URL(route.request().url()).searchParams
      if(table==='properties'&&params.get('select')!=='*')return route.fallback()
      const scoped=params.has(table==='properties'?'created_by':'broker_id')
      if(scoped)return route.fulfill({json:[table==='properties'?property:commission]})
      oldStarted=true;await held
      return route.fulfill({json:[table==='properties'?{...property,title:forbidden,created_by:'22222222-2222-4222-8222-222222222222'}:{...commission,property_title:forbidden,broker_id:'22222222-2222-4222-8222-222222222222'}]})
    })
    try{
      await page.goto('/admin/'+table);await essentials(page)
      await expect.poll(()=>oldStarted).toBe(true)
      backend.profile.role='corretor'
      await page.evaluate(async()=>{const {supabase}=await import('/src/lib/supabase.js');await supabase.auth.refreshSession()})
      await expect(page.getByRole('heading',{name:table==='properties'?'Meus Imóveis':'Minhas comissões',exact:true})).toBeVisible()
      await expect(page.getByText(visible,{exact:true})).toBeVisible()
      const oldResponse=page.waitForResponse(response=>{
        const url=new URL(response.url())
        return url.pathname==='/rest/v1/'+table&&!url.searchParams.has(table==='properties'?'created_by':'broker_id')
      })
      release();await(await oldResponse).finished()
      await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))))
      await expect(page.getByText(visible,{exact:true})).toBeVisible()
      await expect(page.getByText(forbidden,{exact:true})).toHaveCount(0)
    }finally{release()}
  })
}
