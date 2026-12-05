import { supabase, isDemoMode, isSupabaseConfigured } from './supabase'
import { readWithDeadline } from './readDeadline'
import { createLocalLead } from './localAuth'
import { updateLocalRecord } from './localRecords'
import { normalizePublicLead,publicLeadRequestKey } from './publicLead'
import { isAcceptedReceipt } from './submissionReceipt'
export { submitOwnerRequest } from './ownerIntakeApi'

export async function updateManagedRecord(table, id, changes, local) {
  if (local && import.meta.env.DEV) { updateLocalRecord(table, id, changes); return { error: null } }
  return supabase.from(table).update(changes).eq('id', id).select('id').single()
}

async function submitLead(data) {
  if (!data.name?.trim() || !data.phone?.trim()) throw new Error('Informe nome e telefone.')
  const phoneDigits = data.phone.replace(/\D/g, '')
  if (phoneDigits.length < 10 || phoneDigits.length > 15) throw new Error('Informe um telefone válido com DDD.')
  if (data.name.trim().length > 200 || (data.message || '').length > 10000) throw new Error('Revise o tamanho dos campos antes de enviar.')
  if (data.website) throw new Error('Revise os dados da solicitação.')
  const lead = { name:data.name.trim(),phone:data.phone,email:data.email,subject:data.subject,message:data.message,
    property_id:data.property_id,property_title:data.property_title,status:'novo',history:[{date:new Date().toISOString(),status:'novo',note:data.subject}] }
  if (isDemoMode) {
    createLocalLead(lead)
    return { success: true, local: true }
  }
  if (!isSupabaseConfigured) throw new Error('O envio está temporariamente indisponível. Tente novamente mais tarde.')
  if (import.meta.env.VITE_PUBLIC_LEAD_RPC_ENABLED === 'true') {
    const payload = normalizePublicLead(data)
    const key = await publicLeadRequestKey(payload)
    const {data:receipt,error} = await supabase.rpc('submit_public_lead',{p_request_id:key,p_data:payload}).abortSignal(AbortSignal.timeout(15000))
    if (error || !isAcceptedReceipt(receipt)) {
      throw new Error(error?.code === 'P0001' && error.details === 'public_lead_rate_limit'
        ? 'Muitas solicitações deste contato. Aguarde antes de enviar uma nova.'
        : 'Não foi possível enviar sua solicitação. Tente novamente.')
    }
    return {success:true,local:false,receipt:receipt.receipt}
  }
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), 10000)
  try {
    const { error } = await supabase.from('leads').insert(lead).abortSignal(controller.signal)
    if (error) throw new Error('Não foi possível enviar sua solicitação. Tente novamente.')
    return { success: true, local: false }
  } finally { clearTimeout(timeout) }
}

export async function submitContactForm(formData) {
  return submitLead({
      name: formData.nome,
      email: formData.email,
      phone: formData.telefone,
      subject: formData.assunto || 'Contato pelo Site',
      message: formData.mensagem,
      website: formData.website || '',
  })
}

export async function submitPropertyInquiry(propertyId, formData, propertyTitle = '') {
  return submitLead({
      property_id: propertyId,
      name: formData.nome,
      email: formData.email,
      phone: formData.telefone,
      message: formData.mensagem,
      subject: `Interesse no imóvel #${propertyId}`,
      property_title: propertyTitle,
      website: formData.website || '',
  })
}

export async function logAuditEvent({ userId, userName, userRole, action, targetType, targetId, details }) {
  if (isDemoMode) {
    const id = crypto.randomUUID()
    updateLocalRecord('audit_logs',id,{ user_id:userId,user_name:userName,user_role:userRole,action,target_type:targetType,target_id:targetId ? String(targetId) : null,details:details || {},created_at:new Date().toISOString() })
    return
  }
  if (!isSupabaseConfigured) return
  try {
    const { error } = await supabase.from('audit_logs').insert({
      user_id: userId,
      user_name: userName,
      user_role: userRole,
      action,
      target_type: targetType,
      target_id: targetId ? String(targetId) : null,
      details: details || {}
    })
    if (error) throw error
  } catch (error) {
    console.warn('Não foi possível registrar o evento de auditoria:', error)
  }
}

export async function getAgencySettings() {
  if (!isSupabaseConfigured) {
    if (!import.meta.env.DEV) throw new Error('Configurações indisponíveis sem conexão com o servidor.')
    try { return JSON.parse(localStorage.getItem('vivabelle_agency_settings') || '{}') } catch { return {} }
  }
  const { data, error } = await readWithDeadline(supabase.from('agency_settings').select('*').limit(1).maybeSingle(),10000)
  if (error) throw new Error('Não foi possível carregar as configurações da imobiliária.')
  return data || {}
}
