export const EMPTY_AGENCY = {
  company_name: 'Viva Belle Imobiliária', company_creci: '', company_cnpj: '',
  company_phone: '', company_whatsapp: '', company_email: '', company_address: '',
  office_hours: '', company_about: '', privacy_retention: '', instagram_url: '', facebook_url: '', linkedin_url: '', youtube_url: '',
}

export const DEMO_AGENCY = {
  ...EMPTY_AGENCY, company_name: 'Viva Belle Imobiliária',
  company_phone: '(12) 3632-4000', company_whatsapp: '5512997778899',
  company_email: 'contato@vivabelle.com.br', company_creci: '12345-J',
  company_address: 'Rua Marechal Deodoro, 630 - Centro, Taubaté - SP',
  office_hours: 'Seg–Sex 9h–19h · Sáb 9h–14h',
}

export function safeHttpsUrl(value) {
  try {
    if (typeof value !== 'string') return ''
    const url = new URL(value)
    return url.protocol === 'https:' && !url.username && !url.password ? url.href : ''
  } catch { return '' }
}

export function normalizeAgency(input = {}) {
  const result = { ...EMPTY_AGENCY }
  for (const key of Object.keys(result)) {
    if (typeof input[key] === 'string') result[key] = input[key].trim()
    if (key.endsWith('_url')) result[key] = safeHttpsUrl(result[key])
  }
  result.company_name ||= EMPTY_AGENCY.company_name
  return result
}

export function whatsappLink(phone, message = '') {
  let digits = String(phone || '').replace(/\D/g, '')
  if (digits.length === 10 || digits.length === 11) digits = `55${digits}`
  if (digits.length < 12 || digits.length > 15) return ''
  return `https://wa.me/${digits}${message ? `?text=${encodeURIComponent(message)}` : ''}`
}

export function emailLink(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email || '') ? `mailto:${email}` : ''
}

export function phoneLink(phone) {
  const digits = String(phone || '').replace(/\D/g, '')
  return digits.length >= 10 && digits.length <= 15 ? `tel:+${digits.length <= 11 ? '55' : ''}${digits}` : ''
}
