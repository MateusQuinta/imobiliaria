import { supabase,isDemoMode,isSupabaseConfigured } from './supabase'
import { readWithDeadline } from './readDeadline'
import { isAcceptedReceipt } from './submissionReceipt'
import { createLocalLead,getMockLeads,updateLocalLead } from './localAuth'
import { normalizeOwnerRequest,ownerResponseDraft } from './ownerIntake'
import { getStoredProperties,updateStoredPropertyStatus } from './propertiesStorage'

export const ownerIntakeEnabled = isDemoMode || import.meta.env.VITE_OWNER_INTAKE_ENABLED === 'true'

export async function getOwnerIntakeStatus() {
  if(isDemoMode) {
    const settings=JSON.parse(localStorage.getItem('vivabelle_agency_settings') || '{}')
    return {version:1,enabled:settings.owner_intake_enabled!==false,ready:settings.owner_intake_enabled!==false}
  }
  const {data,error}=await readWithDeadline(supabase.rpc('owner_intake_status'),10000)
  if(error || data?.version!==1)throw new Error('O atendimento de proprietários ainda não está disponível neste ambiente.')
  return data
}

export async function submitOwnerRequest(input,key) {
  const data=normalizeOwnerRequest(input)
  if (!key) throw new Error('Não foi possível preparar o envio. Tente novamente.')
  if (isDemoMode) {
    const previous=getMockLeads().find(lead=>lead.id===key)
    if (previous) return {accepted:true,receipt:previous.owner_receipt,local:true}
    const settings=JSON.parse(localStorage.getItem('vivabelle_agency_settings') || '{}')
    if(settings.owner_intake_enabled===false)throw new Error('A captação de proprietários está temporariamente indisponível.')
    const now=new Date().toISOString()
    const lead=createLocalLead({ name:data.name,phone:data.phone,subject:'Solicitação de proprietário',origin:'owner',status:'novo',broker_id:settings.owner_default_assignee || 'admin-001',
      message:`${data.city}, ${data.neighborhood} — ${data.property_type} — ${data.goal}`,
      history:[{date:now,note:'Solicitação de proprietário recebida.'}],owner_receipt:crypto.randomUUID(),
      owner_notice:{lead_id:key,created_at:now},owner_request:{lead_id:key,city:data.city,neighborhood:data.neighborhood,property_type:data.property_type,goal:data.goal,
        due_at:new Date(Date.now()+Number(settings.owner_response_hours || 24)*3600000).toISOString(),reminder_status:'scheduled',
        response_draft:ownerResponseDraft(data),contact_consent_at:now,contact_consent_version:'owner-contact-v1',advertising_authorized:false,photos_authorized:false} },key)
    return {accepted:true,receipt:lead.owner_receipt,local:true}
  }
  if (!isSupabaseConfigured || !ownerIntakeEnabled) throw new Error('A solicitação está temporariamente indisponível. Tente novamente mais tarde.')
  const {data:receipt,error}=await supabase.rpc('submit_owner_request',{p_request_id:key,p_data:data}).abortSignal(AbortSignal.timeout(15000))
  if (error || !isAcceptedReceipt(receipt)) throw new Error(error?.code === 'P0001' && error.details==='owner_rate_limit' ? 'Muitas solicitações deste contato. Aguarde antes de enviar uma nova.' : 'Não foi possível registrar a solicitação. Seus dados foram mantidos; tente novamente.')
  return {...receipt,local:false}
}

export async function getOwnerWorkflow(lead) {
  if (isDemoMode) { const saved=getMockLeads().find(row=>row.id===lead.id);return {request:saved?.owner_request,notice:saved?.owner_notice} }
  const [request,notice]=await Promise.all([
    readWithDeadline(supabase.from('owner_requests').select('*').eq('lead_id',lead.id).single()),
    readWithDeadline(supabase.from('owner_notices').select('lead_id,created_at').eq('lead_id',lead.id).single()),
  ])
  if (request.error || notice.error) throw new Error('Não foi possível carregar este atendimento.')
  return {request:request.data,notice:notice.data}
}

export async function getOwnerSummaries(leads) {
  const owners=leads.filter(lead=>lead.origin==='owner')
  if (isDemoMode) return owners.map(lead=>lead.owner_request)
  if (!owners.length) return []
  const {data,error}=await readWithDeadline(supabase.from('owner_requests').select('lead_id,due_at,attended_at,reminder_status').in('lead_id',owners.map(lead=>lead.id)))
  if (error) throw new Error('Não foi possível carregar os prazos de atendimento.')
  return data || []
}

export async function updateOwnerCrm(lead,changes) {
  if(isDemoMode) {updateLocalLead(lead.id,changes);return getMockLeads().find(row=>row.id===lead.id)}
  const updates={}
  if(Object.hasOwn(changes,'status')) {updates.status=changes.status;updates.loss_reason=changes.loss_reason || null}
  else if(changes.history?.length)updates.note=changes.history.at(-1).note
  if(Object.hasOwn(changes,'broker_id'))updates.assignee=changes.broker_id
  const {data,error}=await supabase.rpc('update_owner_crm',{p_lead_id:lead.id,p_changes:updates})
  if(error || !data)throw new Error('Não foi possível atualizar o atendimento.')
  return data
}

export async function updateOwnerFollowup(lead,action,text,granted,profile) {
  if (!isDemoMode) {
    const {data,error}=await supabase.rpc('update_owner_followup',{p_lead_id:lead.id,p_action:action,p_text:text || null,p_granted:granted ?? null})
    if (error || !data) throw new Error('Não foi possível registrar a alteração. Confira sua permissão e os campos.')
    return data
  }
  const current=getMockLeads().find(row=>row.id===lead.id)
  if (!profile || (profile.role!=='admin' && current?.broker_id!==profile.id)) throw new Error('Atendimento indisponível para esta conta.')
  const now=new Date().toISOString(),request={...current.owner_request}
  if (action==='draft') {
    if (!text?.trim()) throw new Error('Revise o rascunho.')
    Object.assign(request,{response_draft:text.trim(),draft_reviewed_at:now,draft_reviewed_by:profile.id})
  } else if (action==='attend') {
    if(request.attended_at)return request
    if (!request.draft_reviewed_at || text.trim().length<5) throw new Error('Revise o rascunho e descreva o atendimento realizado.')
    Object.assign(request,{attended_at:now,attended_by:profile.id,attendance_note:text.trim(),reminder_status:'cancelled',reminder_cancelled_at:now})
  } else if (['advertising','photos'].includes(action)) {
    if (profile.role!=='admin' || text.trim().length<5) throw new Error('Registre a evidência após revisão administrativa.')
    Object.assign(request,{[action+'_authorized']:granted,[action+'_evidence']:text.trim(),[action+'_recorded_at']:now,[action+'_recorded_by']:profile.id})
    if(!granted)for(const property of getStoredProperties().filter(row=>row.owner_lead_id===lead.id && row.status==='ativo'))updateStoredPropertyStatus(property.id,'inativo')
  } else throw new Error('Ação inválida.')
  updateLocalLead(lead.id,{owner_request:request,status:action==='attend' && current.status==='novo'?'em_contato':current.status,history:[...(current.history || []),{date:now,by:profile.name,note:action==='attend'?'Primeiro atendimento registrado; lembrete cancelado.':action==='draft'?'Rascunho revisado; nenhuma mensagem enviada.':'Autorização de '+(action==='photos'?'fotos':'anúncio')+' registrada: '+granted}]})
  return request
}
