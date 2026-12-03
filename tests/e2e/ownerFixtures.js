import { mockSupabase,userId } from './mockSupabase'

// Contrato HTTP simulado: não representa execução no Supabase real.
export async function mockOwnerIntake(page,{loseFirstResponse=false,overdue=false}={}) {
  const base=await mockSupabase(page,{profile:{role:'admin',status:'active'},seedSession:false})
  const state={leads:[],details:new Map(),notices:new Map(),receipts:new Map(),submissions:[],actions:[],propertyWrites:0}
  const json=(route,data,status=200)=>route.fulfill({status,contentType:'application/json',body:JSON.stringify(data)})
  await page.route('https://e2e.supabase.co/rest/v1/rpc/submit_owner_request',async route=>{
    const body=route.request().postDataJSON(),{p_request_id:key,p_data:data}=body
    state.submissions.push(body)
    if(!state.receipts.has(key)) {
      const id=crypto.randomUUID(),now=new Date().toISOString()
      state.leads.push({id,name:data.name,phone:data.phone,origin:'owner',status:'novo',broker_id:userId,created_at:now,history:[{date:now,note:'Solicitação de proprietário recebida.'}]})
      state.details.set(id,{lead_id:id,city:data.city,neighborhood:data.neighborhood,property_type:data.property_type,goal:data.goal,response_draft:`Olá, ${data.name}! Vamos conversar sobre seu imóvel?`,due_at:new Date(Date.now()+(overdue?-60000:86400000)).toISOString(),reminder_status:'scheduled',advertising_authorized:false,photos_authorized:false})
      state.notices.set(id,{lead_id:id,created_at:now})
      state.receipts.set(key,{accepted:true,receipt:crypto.randomUUID()})
    }
    if(loseFirstResponse && state.submissions.length===1)return json(route,{code:'TEST_RESPONSE_LOST',message:'Falha após gravação simulada'},503)
    return json(route,state.receipts.get(key))
  })
  await page.route('https://e2e.supabase.co/rest/v1/leads**',route=>json(route,state.leads))
  await page.route('https://e2e.supabase.co/rest/v1/owner_requests**',route=>{
    const filter=new URL(route.request().url()).searchParams.get('lead_id')
    return json(route,filter?.startsWith('eq.')?state.details.get(filter.slice(3)):[...state.details.values()])
  })
  await page.route('https://e2e.supabase.co/rest/v1/owner_notices**',route=>{
    const id=new URL(route.request().url()).searchParams.get('lead_id')?.slice(3)
    return json(route,state.notices.get(id))
  })
  await page.route('https://e2e.supabase.co/rest/v1/rpc/update_owner_followup',route=>{
    const body=route.request().postDataJSON(),{p_lead_id:id,p_action:action,p_text:text,p_granted:granted}=body
    state.actions.push(body)
    const request=state.details.get(id),lead=state.leads.find(row=>row.id===id),now=new Date().toISOString()
    if(action==='draft')Object.assign(request,{response_draft:text,draft_reviewed_at:now,draft_reviewed_by:userId})
    if(action==='attend')Object.assign(request,{attended_at:now,attended_by:userId,attendance_note:text,reminder_status:'cancelled',reminder_cancelled_at:now})
    if(['advertising','photos'].includes(action))Object.assign(request,{[action+'_authorized']:granted,[action+'_evidence']:text})
    lead.history.push({date:now,by:'Profissional de Teste',note:action==='attend'?'Primeiro atendimento registrado em teste de contrato.':action==='draft'?'Rascunho revisado.':'Autorização registrada.'})
    return json(route,request)
  })
  await page.route('https://e2e.supabase.co/rest/v1/rpc/update_owner_crm',route=>{
    const {p_lead_id:id,p_changes:changes}=route.request().postDataJSON(),lead=state.leads.find(row=>row.id===id)
    if(changes.assignee)lead.broker_id=changes.assignee
    if(changes.status)lead.status=changes.status
    lead.history.push({date:new Date().toISOString(),by:'Profissional de Teste',note:changes.note || 'Situação atualizada.'})
    return json(route,lead)
  })
  await page.route('https://e2e.supabase.co/rest/v1/properties**',async route=>{
    if(route.request().method()!=='GET')state.propertyWrites++
    await route.fallback()
  })
  return {...state,base}
}
