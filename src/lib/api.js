import { supabase, isDemoMode, isSupabaseConfigured } from './supabase'
import { createLocalLead } from './localAuth'
import { updateLocalRecord } from './localRecords'

export async function updateManagedRecord(table, id, changes, local) {
  if (local && import.meta.env.DEV) { updateLocalRecord(table, id, changes); return { error: null } }
  return supabase.from(table).update(changes).eq('id', id)
}

async function submitLead(data) {
  if (!data.name?.trim() || !data.phone?.trim()) throw new Error('Informe nome e telefone.')
  const lead = { ...data, name: data.name.trim(), status: 'novo', history: [{ date: new Date().toISOString(), status: 'novo', note: data.subject }] }
  if (isDemoMode) {
    createLocalLead(lead)
    return { success: true, local: true }
  }
  if (!isSupabaseConfigured) throw new Error('O envio está temporariamente indisponível. Tente novamente mais tarde.')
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
  })
}

export async function logAuditEvent({ userId, userName, userRole, action, targetType, targetId, details }) {
  if (!isSupabaseConfigured) return
  try {
    await supabase.from('audit_logs').insert({
      user_id: userId,
      user_name: userName,
      user_role: userRole,
      action,
      target_type: targetType,
      target_id: targetId ? String(targetId) : null,
      details: details || {}
    })
  } catch (error) {
    console.warn('Audit log error (ignorable in dev):', error)
  }
}

export async function getAgencySettings() {
  if (!isSupabaseConfigured) {
    try { return JSON.parse(localStorage.getItem('vivabelle_agency_settings') || '{}') } catch { return {} }
  }
  try {
    const { data, error } = await supabase.from('agency_settings').select('*').limit(1).single()
    if (error || !data) {
      return {
        require_property_moderation: false,
        default_commission_rate: 6.0,
        lead_distribution_rule: 'round_robin',
        company_name: 'Viva Belle Imobiliária',
        company_creci: '12345-J',
        company_phone: '(12) 3632-4000',
        company_whatsapp: '5512997778899',
        company_email: 'contato@vivabelle.com.br'
      }
    }
    return data
  } catch (err) {
    return {
      require_property_moderation: false,
      default_commission_rate: 6.0,
      lead_distribution_rule: 'round_robin',
      company_name: 'Viva Belle Imobiliária',
      company_creci: '12345-J',
      company_phone: '(12) 3632-4000',
      company_whatsapp: '5512997778899',
      company_email: 'contato@vivabelle.com.br'
    }
  }
}
