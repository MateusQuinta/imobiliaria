import AxeBuilder from '@axe-core/playwright'
import {test,expect} from './fixtures'
import {mockSupabase,essentials,userId} from './mockSupabase'

test('duas abas não perdem histórico; conflito preserva texto e atualização permite revisar e salvar',async({page})=>{
  const other=await page.context().newPage()
  let row={id:'22222222-2222-4222-8222-222222222222',name:'Contato de concorrência fictício',phone:'12999990000',status:'novo',origin:'contact',created_at:'2026-01-01T00:00:00Z',updated_at:'2026-01-01T00:00:00.000001+00:00',broker_id:userId,history:[{date:'2026-01-01T00:00:00Z',by:'Sistema',note:'Origem preservada'}]}
  let version=0
  const writes=[],errors=[]
  other.on('pageerror',error=>errors.push(error.message))
  for(const tab of [page,other]){
    await mockSupabase(tab,{profile:{role:'admin',status:'active'}})
    await tab.route('https://e2e.supabase.co/rest/v1/leads?*',route=>{
      const request=route.request(),url=new URL(request.url())
      if(request.method()==='GET')return route.fulfill({json:[row]})
      if(request.method()!=='PATCH')return route.fallback()
      const body=request.postDataJSON()
      writes.push({body,version:url.searchParams.get('updated_at')})
      if(url.searchParams.get('updated_at')!=='eq.'+row.updated_at)return route.fulfill({status:406,json:{code:'PGRST116',details:'The result contains 0 rows',message:'No rows returned'}})
      row={...row,...body,updated_at:`2026-01-01T00:00:0${++version}.000001+00:00`}
      return route.fulfill({json:row})
    })
  }
  await other.route('**/*',route=>{
    const url=new URL(route.request().url())
    if(url.hostname.endsWith('.supabase.co')&&url.hostname!=='e2e.supabase.co'){errors.push('Backend real não permitido');return route.abort()}
    return route.fallback()
  })
  try{
    await page.goto('/admin/leads');await essentials(page)
    await other.goto('/admin/leads')
    for(const tab of [page,other])await tab.getByRole('heading',{name:row.name,exact:true}).click()
    const first=page.getByRole('dialog',{name:'Ficha do lead'})
    for(const text of ['Primeira interação da aba A','Segunda interação da aba A']){
      await first.getByLabel('Adicionar nova anotação',{exact:true}).fill(text)
      await first.getByRole('button',{name:'Salvar',exact:true}).click()
      await expect(first.getByText(text,{exact:true})).toBeVisible()
    }
    expect(writes[1].version).toBe('eq.2026-01-01T00:00:01.000001+00:00')
    const second=other.getByRole('dialog',{name:'Ficha do lead'})
    const note=second.getByLabel('Adicionar nova anotação',{exact:true})
    await note.fill('Texto ainda não salvo da aba B')
    await second.getByRole('button',{name:'Salvar',exact:true}).click()
    await expect(second.getByRole('alert')).toContainText('O texto digitado foi mantido.')
    await expect(note).toHaveValue('Texto ainda não salvo da aba B')
    const a11y=await new AxeBuilder({page:other}).withTags(['wcag2a','wcag2aa','wcag21aa']).analyze()
    expect(a11y.violations.map(rule=>rule.id)).toEqual([])
    expect(row.history.map(item=>item.note)).toEqual(['Origem preservada','Primeira interação da aba A','Segunda interação da aba A'])
    await second.getByRole('button',{name:'Atualizar dados do funil',exact:true}).click()
    await expect(second.getByRole('alert')).toHaveCount(0)
    await expect(second.getByText('Segunda interação da aba A',{exact:true})).toBeVisible()
    await expect(note).toHaveValue('Texto ainda não salvo da aba B')
    await second.getByRole('button',{name:'Salvar',exact:true}).click()
    await expect(second.getByText('Texto ainda não salvo da aba B',{exact:true})).toBeVisible()
    await expect(note).toHaveValue('')
    expect(row.history.map(item=>item.note)).toEqual(['Origem preservada','Primeira interação da aba A','Segunda interação da aba A','Texto ainda não salvo da aba B'])
    expect(writes[3].version).toBe('eq.2026-01-01T00:00:02.000001+00:00')
    expect(errors).toEqual([])
  }finally{await other.close()}
})
