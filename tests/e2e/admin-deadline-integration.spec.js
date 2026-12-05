import {test,expect} from './fixtures'
import {mockSupabase,essentials,demoProperty,userId} from './mockSupabase'

const lead={id:'44444444-4444-4444-8444-444444444444',name:'Contato recuperado do prazo',phone:'12999990000',origin:'contact',status:'novo',created_at:'2026-01-01T00:00:00Z',history:[],broker_id:userId}
const staff={id:userId,name:'Profissional recuperado do prazo',email:'fixture@example.test',role:'corretor',status:'pending',created_at:'2026-01-01T00:00:00Z'}
const cases=[
  ['/admin/leads','leads','Não foi possível carregar o funil de leads.',lead,lead.name],
  ['/admin/properties','properties','Não foi possível carregar os imóveis.',demoProperty,demoProperty.title],
  ['/admin/approvals','admin_users','Não foi possível carregar a fila de aprovação.',staff,staff.name],
  ['/admin/brokers','admin_users','Não foi possível carregar a equipe.',staff,staff.name],
  ['/admin/audit','audit_logs','Não foi possível carregar o histórico de auditoria.',{id:lead.id,action:'evento_recuperado_do_prazo',created_at:'2026-01-01T00:00:00Z',target_type:'properties',details:{}},'evento_recuperado_do_prazo'],
  ['/admin/visits','visits','Não foi possível carregar a agenda.',{id:lead.id,client_name:'Visita recuperada do prazo',client_phone:lead.phone,property_title:demoProperty.title,scheduled_date:'2099-12-01T13:00:00Z',status:'agendada'},'Visita recuperada do prazo'],
  ['/admin/commissions','commissions','Não foi possível carregar os lançamentos.',{id:lead.id,property_title:'Comissão recuperada do prazo',deal_value:1000,commission_rate:6,commission_amount:60,status:'a_receber',closed_at:'2026-01-01'},'Comissão recuperada do prazo'],
  ['/admin/dashboard','leads','Não foi possível carregar o painel.',lead,lead.name],
]

for(const [path,table,message,record,visible] of cases){
  test('consulta sem resposta libera erro e nova tentativa em '+path,async({page})=>{
    await page.clock.install()
    const backend=await mockSupabase(page,{profile:{role:'admin',status:'active'}})
    let blocked=true,started=0,release
    const held=new Promise(resolve=>{release=resolve})
    await page.route('https://e2e.supabase.co/rest/v1/'+table+'?*',async route=>{
      const request=route.request(),params=new URL(request.url()).searchParams
      if(!['GET','HEAD'].includes(request.method())||(table==='admin_users'&&params.has('id')))return route.fallback()
      if(blocked){started++;await held}
      try{
        if(request.method()==='HEAD')return await route.fulfill({status:200,headers:{'content-range':'0-0/1'},body:''})
        await route.fulfill({json:[record]})
      }catch{ /* A consulta expirada já pode estar abortada. */ }
    })
    try{
      await page.goto(path);await essentials(page)
      await expect.poll(()=>started).toBeGreaterThan(0)
      await page.clock.fastForward(16000)
      const alert=page.getByRole('alert')
      const recovered=path==='/admin/commissions'?page.getByRole('row').filter({hasText:visible}):page.getByText(visible,{exact:true})
      await expect(alert).toContainText(message)
      await expect(recovered).toHaveCount(0)
      blocked=false
      await alert.getByRole('button',{name:'Tentar novamente',exact:true}).click()
      await expect(recovered).toBeVisible()
      await expect(page.getByRole('alert')).toHaveCount(0)
      expect(backend.requests.filter(request=>request.path==='/rest/v1/'+table&&['POST','PATCH','DELETE'].includes(request.method))).toHaveLength(0)
    }finally{release()}
  })
}

test('CRM também limita leitura cujo corpo nunca termina',async({page})=>{
  await page.clock.install()
  await mockSupabase(page,{profile:{role:'admin',status:'active'}})
  await page.addInitScript(()=>{
    const original=window.fetch.bind(window)
    window.fixtureHoldReadBody=true
    window.fetch=(input,options)=>{
      const url=new URL(typeof input==='string'?input:input.url)
      if(window.fixtureHoldReadBody&&url.hostname==='e2e.supabase.co'&&url.pathname==='/rest/v1/leads'&&(options?.method||'GET')==='GET'){
        window.fixtureReadBodyStarted=true
        return Promise.resolve(new Response(new ReadableStream({start(controller){controller.enqueue(new TextEncoder().encode('['))}}),{headers:{'Content-Type':'application/json'}}))
      }
      return original(input,options)
    }
  })
  await page.goto('/admin/leads');await essentials(page)
  await expect.poll(()=>page.evaluate(()=>window.fixtureReadBodyStarted)).toBe(true)
  await page.clock.fastForward(16000)
  const alert=page.getByRole('alert')
  await expect(alert).toContainText('Não foi possível carregar o funil de leads.')
  await page.evaluate(()=>{window.fixtureHoldReadBody=false})
  await alert.getByRole('button',{name:'Tentar novamente',exact:true}).click()
  await expect(page.getByText('Contato de teste',{exact:true})).toBeVisible()
})

test('atendimento do proprietário permite recuperar detalhes após consulta expirada',async({page})=>{
  await page.clock.install()
  const backend=await mockSupabase(page,{profile:{role:'admin',status:'active'}})
  const owner={...lead,origin:'owner'}
  backend.crmLeads=[owner]
  const request={lead_id:owner.id,city:'Taubaté',neighborhood:'Centro',property_type:'casa',goal:'vender',due_at:'2099-12-01T13:00:00Z',reminder_status:'scheduled',response_draft:'Resposta fictícia preservada no servidor.',advertising_authorized:false,photos_authorized:false}
  let blocked=true,started=false,release
  const held=new Promise(resolve=>{release=resolve})
  await page.route('https://e2e.supabase.co/rest/v1/owner_requests?*',async route=>{
    const detail=new URL(route.request().url()).searchParams.get('select')==='*'
    if(detail&&blocked){started=true;await held}
    try{await route.fulfill({json:detail?request:[request]})}catch{ /* Leitura anterior expirada. */ }
  })
  await page.route('https://e2e.supabase.co/rest/v1/owner_notices?*',route=>route.fulfill({json:{lead_id:owner.id,created_at:owner.created_at}}))
  try{
    await page.goto('/admin/leads');await essentials(page)
    await page.getByRole('heading',{name:owner.name,exact:true}).click()
    const dialog=page.getByRole('dialog',{name:'Ficha do lead',exact:true})
    await expect.poll(()=>started).toBe(true)
    await page.clock.fastForward(16000)
    await expect(dialog.getByRole('alert')).toContainText('A consulta demorou mais que o esperado.')
    await expect(dialog.getByRole('button',{name:'Salvar rascunho revisado',exact:true})).toHaveCount(0)
    blocked=false
    await dialog.getByRole('button',{name:'Tentar carregar atendimento',exact:true}).click()
    await expect(dialog.getByLabel('Primeira resposta em rascunho',{exact:true})).toHaveValue(request.response_draft)
    await expect(dialog.getByRole('alert')).toHaveCount(0)
    expect(backend.requests.filter(entry=>entry.path.includes('/rpc/update_owner_'))).toHaveLength(0)
  }finally{release()}
})
