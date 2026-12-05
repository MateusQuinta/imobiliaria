import {test,expect} from './fixtures'
import {mockSupabase,essentials,userId} from './mockSupabase'

const aId='50000000-0000-4000-8000-000000000001'
const bId='50000000-0000-4000-8000-000000000002'
const aName='Contato fictício A',bName='Contato fictício B'
const frame=page=>page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))))

async function fixture(page,{hold=false,conflict=false}={}){
  const base=await mockSupabase(page,{profile:{role:'admin',status:'active'}})
  const rows=[aId,bId].map((id,index)=>({id,name:index?aName.replace(' A',' B'):aName,phone:'12999990000',status:'novo',origin:'contact',created_at:'2026-01-01T00:00:00Z',updated_at:'2026-01-01T00:00:00.000001+00:00',broker_id:userId,history:[{date:'2026-01-01T00:00:00Z',note:'Origem preservada '+(index?'B':'A')}]}))
  let release,version=0,heldOnce=false
  const held=new Promise(resolve=>{release=resolve})
  const state={base,rows,writes:[],started:false,release}
  await page.route('https://e2e.supabase.co/rest/v1/leads?*',async route=>{
    const request=route.request(),params=new URL(request.url()).searchParams
    if(request.method()==='GET')return route.fulfill({json:rows})
    if(request.method()!=='PATCH')return route.fallback()
    const row=rows.find(row=>params.get('id')==='eq.'+row.id),body=request.postDataJSON()
    state.writes.push({id:row?.id,body})
    const pause=hold&&row?.id===aId&&!heldOnce
    let result,status=200
    if(pause&&conflict){
      row.history=[...row.history,{date:'2026-01-01T00:00:01Z',note:'Interação externa preservada'}]
      row.updated_at=`2026-01-01T00:00:0${++version}.000002+00:00`
      result={code:'PGRST116',message:'Versão antiga fictícia'};status=406
    }else if(!row||params.get('updated_at')!=='eq.'+row.updated_at){
      result={code:'PGRST116',message:'Versão antiga fictícia'};status=406
    }else{
      Object.assign(row,body,{updated_at:`2026-01-01T00:00:0${++version}.000002+00:00`})
      result=structuredClone(row)
    }
    if(pause){heldOnce=true;state.started=true;await held}
    try{await route.fulfill({status,json:result})}catch{ /* Fixture encerrada após liberar resposta pendente. */ }
  })
  await page.goto('/admin/leads');await essentials(page)
  await expect(page.getByRole('heading',{name:aName,exact:true})).toBeVisible()
  return state
}

async function open(page,name){
  await page.getByRole('heading',{name,exact:true}).click()
  const dialog=page.getByRole('dialog',{name:'Ficha do lead',exact:true})
  await expect(dialog.getByRole('heading',{name,exact:true})).toBeVisible()
  return dialog
}

async function finishA(page,backend){
  const response=page.waitForResponse(response=>response.request().method()==='PATCH'&&new URL(response.url()).searchParams.get('id')==='eq.'+aId)
  backend.release()
  await(await response).finished()
  await frame(page)
}

test('rascunhos pertencem à sua ficha e permanecem ao reabri-la',async({page})=>{
  const backend=await fixture(page)
  try{
    const first=await open(page,aName)
    await first.getByLabel('Adicionar nova anotação',{exact:true}).fill('Rascunho somente do contato A')
    await first.getByRole('button',{name:'Fechar ficha do lead',exact:true}).click()
    const second=await open(page,bName)
    await expect(second.getByLabel('Adicionar nova anotação',{exact:true})).toHaveValue('')
    await second.getByLabel('Adicionar nova anotação',{exact:true}).fill('Rascunho somente do contato B')
    await second.getByRole('button',{name:'Fechar ficha do lead',exact:true}).click()
    const reopened=await open(page,aName)
    await expect(reopened.getByLabel('Adicionar nova anotação',{exact:true})).toHaveValue('Rascunho somente do contato A')
    expect(backend.writes).toHaveLength(0)
  }finally{backend.release()}
})

for(const destination of ['outra ficha','lista']){
  test('resposta de anotação atrasada não muda '+destination,async({page})=>{
    const backend=await fixture(page,{hold:true})
    try{
      const first=await open(page,aName)
      await first.getByLabel('Adicionar nova anotação',{exact:true}).fill('Anotação enviada para A')
      await first.getByRole('button',{name:'Salvar',exact:true}).click()
      await expect.poll(()=>backend.started).toBe(true)
      await first.getByRole('button',{name:'Fechar ficha do lead',exact:true}).click()
      if(destination==='outra ficha'){
        const second=await open(page,bName)
        await second.getByLabel('Adicionar nova anotação',{exact:true}).fill('Rascunho ainda não salvo de B')
      }
      await finishA(page,backend)
      if(destination==='outra ficha'){
        const second=page.getByRole('dialog',{name:'Ficha do lead',exact:true})
        await expect(second.getByRole('heading',{name:bName,exact:true})).toBeVisible()
        await expect(second.getByLabel('Adicionar nova anotação',{exact:true})).toHaveValue('Rascunho ainda não salvo de B')
        await second.getByRole('button',{name:'Salvar',exact:true}).click()
        await expect(second.getByText('Rascunho ainda não salvo de B',{exact:true})).toBeVisible()
        expect(backend.rows[1].history.map(item=>item.note)).toEqual(['Origem preservada B','Rascunho ainda não salvo de B'])
      }else await expect(page.getByRole('dialog')).toHaveCount(0)
      expect(backend.rows[0].history.map(item=>item.note)).toEqual(['Origem preservada A','Anotação enviada para A'])
    }finally{backend.release()}
  })
}

test('concluir a anotação enviada preserva o novo texto já digitado na mesma ficha',async({page})=>{
  const backend=await fixture(page,{hold:true})
  try{
    const dialog=await open(page,aName),input=dialog.getByLabel('Adicionar nova anotação',{exact:true})
    await input.fill('Primeira anotação A');await dialog.getByRole('button',{name:'Salvar',exact:true}).click()
    await expect.poll(()=>backend.started).toBe(true)
    await input.fill('Próxima anotação A em digitação')
    await finishA(page,backend)
    await expect(input).toHaveValue('Próxima anotação A em digitação')
    await dialog.getByRole('button',{name:'Salvar',exact:true}).click()
    await expect(input).toHaveValue('')
    expect(backend.rows[0].history.map(item=>item.note)).toEqual(['Origem preservada A','Primeira anotação A','Próxima anotação A em digitação'])
  }finally{backend.release()}
})

test('gravação pendente bloqueia reenvio da mesma ficha e permite atender outra',async({page})=>{
  const backend=await fixture(page,{hold:true})
  try{
    const first=await open(page,aName),input=first.getByLabel('Adicionar nova anotação',{exact:true})
    await input.fill('Uma única anotação A');await first.getByRole('button',{name:'Salvar',exact:true}).click()
    await expect.poll(()=>backend.started).toBe(true)
    await expect(first.getByRole('button',{name:'Salvar',exact:true})).toBeDisabled()
    await input.press('Enter');await frame(page)
    expect(backend.writes).toHaveLength(1)
    await first.getByRole('button',{name:'Fechar ficha do lead',exact:true}).click()
    const second=await open(page,bName)
    await second.getByLabel('Adicionar nova anotação',{exact:true}).fill('Anotação B enquanto A aguarda')
    await second.getByRole('button',{name:'Salvar',exact:true}).click()
    await expect(second.getByText('Anotação B enquanto A aguarda',{exact:true})).toBeVisible()
    await finishA(page,backend)
    await expect(second.getByRole('heading',{name:bName,exact:true})).toBeVisible()
    expect(backend.writes.map(row=>row.id)).toEqual([aId,bId])
  }finally{backend.release()}
})

test('conflito atrasado de A não bloqueia B e permite revisar A sem perder o rascunho',async({page})=>{
  const backend=await fixture(page,{hold:true,conflict:true})
  try{
    const first=await open(page,aName)
    await first.getByLabel('Adicionar nova anotação',{exact:true}).fill('Rascunho A em conflito')
    await first.getByRole('button',{name:'Salvar',exact:true}).click()
    await expect.poll(()=>backend.started).toBe(true)
    await first.getByRole('button',{name:'Fechar ficha do lead',exact:true}).click()
    const second=await open(page,bName)
    await second.getByLabel('Adicionar nova anotação',{exact:true}).fill('B continua operável')
    await finishA(page,backend)
    await expect(second.getByRole('alert')).toHaveCount(0)
    await second.getByRole('button',{name:'Salvar',exact:true}).click()
    await expect(second.getByText('B continua operável',{exact:true})).toBeVisible()
    await second.getByRole('button',{name:'Fechar ficha do lead',exact:true}).click()
    const reopened=await open(page,aName)
    await expect(reopened.getByRole('alert')).toContainText('O texto digitado foi mantido.')
    await expect(reopened.getByLabel('Adicionar nova anotação',{exact:true})).toHaveValue('Rascunho A em conflito')
    await reopened.getByRole('button',{name:'Atualizar dados do funil',exact:true}).click()
    await expect(reopened.getByRole('alert')).toHaveCount(0)
    await reopened.getByRole('button',{name:'Salvar',exact:true}).click()
    await expect(reopened.getByText('Rascunho A em conflito',{exact:true})).toBeVisible()
    expect(backend.rows[0].history.map(item=>item.note)).toEqual(['Origem preservada A','Interação externa preservada','Rascunho A em conflito'])
  }finally{backend.release()}
})

test('perda concluída de A não fecha o motivo que está sendo preenchido para B',async({page})=>{
  const backend=await fixture(page,{hold:true})
  try{
    await page.getByRole('combobox',{name:'Situação de '+aName,exact:true}).selectOption('perdido')
    const loss=page.getByRole('dialog',{name:'Motivo da perda do lead',exact:true})
    await loss.getByLabel('Descrição do motivo de perda',{exact:true}).fill('Motivo fictício somente de A')
    await loss.getByRole('button',{name:/Confirmar/}).click()
    await expect.poll(()=>backend.started).toBe(true)
    await loss.getByRole('button',{name:'Cancelar',exact:true}).click()
    await page.getByRole('dialog',{name:'Ficha do lead',exact:true}).getByRole('button',{name:'Fechar ficha do lead',exact:true}).click()
    await page.getByRole('combobox',{name:'Situação de '+bName,exact:true}).selectOption('perdido')
    await loss.getByLabel('Descrição do motivo de perda',{exact:true}).fill('Motivo fictício somente de B')
    const audit=page.waitForResponse(response=>new URL(response.url()).pathname==='/rest/v1/audit_logs'&&response.request().method()==='POST')
    await finishA(page,backend);await(await audit).finished();await frame(page)
    await expect(loss).toContainText(bName)
    await expect(loss.getByLabel('Descrição do motivo de perda',{exact:true})).toHaveValue('Motivo fictício somente de B')
    await loss.getByRole('button',{name:/Confirmar/}).click()
    await expect(loss).toHaveCount(0)
    expect(backend.rows.map(row=>row.loss_reason)).toEqual(['Motivo fictício somente de A','Motivo fictício somente de B'])
  }finally{backend.release()}
})
