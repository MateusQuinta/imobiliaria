const STORAGE_KEY = 'vivabelle_public_lead_request'
let volatileRequest = null

export function normalizePublicLead(input) {
  for (const field of ['name','phone']) if (typeof input?.[field] !== 'string') throw new Error('Informe nome e telefone.')
  for (const field of ['email','subject','message','website']) if (input[field] != null && typeof input[field] !== 'string') throw new Error('Revise os dados da solicitação.')
  let phone = input.phone.replace(/\D/g,'')
  if ([12,13].includes(phone.length) && phone.startsWith('55')) phone = phone.slice(2)
  const data = {name:input.name.trim(),phone,email:(input.email || '').trim(),subject:(input.subject || 'Contato pelo Site').trim(),message:(input.message || '').trim(),website:input.website || '',property_id:input.property_id ?? null}
  if (data.name.length < 2 || data.name.length > 200 || !/^[1-9]\d{9,14}$/.test(phone)) throw new Error('Informe nome e telefone válido com DDD.')
  if (data.email.length > 320 || (data.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email))) throw new Error('Informe um e-mail válido.')
  if (data.subject.length > 500 || data.message.length > 10000 || data.website) throw new Error('Revise os dados da solicitação.')
  if (data.property_id !== null && (!Number.isSafeInteger(data.property_id) || data.property_id < 1 || data.property_id > 2147483647)) throw new Error('Imóvel inválido para esta solicitação.')
  return data
}

function session(storage) {
  if (storage !== undefined) return storage
  try { return globalThis.sessionStorage } catch { return null }
}

// Guarda somente hash, chave e prazo; nunca os campos preenchidos.
export async function publicLeadRequestKey(input, storage, now = Date.now()) {
  const data = normalizePublicLead(input)
  const digest = await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(data)))
  const hash = Array.from(new Uint8Array(digest),byte=>byte.toString(16).padStart(2,'0')).join('')
  let previous
  try { previous = JSON.parse(session(storage)?.getItem(STORAGE_KEY) || 'null') || volatileRequest } catch { previous = volatileRequest }
  if (previous?.hash === hash && previous.expires > now && /^[\da-f]{8}-[\da-f]{4}-[\da-f]{4}-[\da-f]{4}-[\da-f]{12}$/i.test(previous.key)) {
    volatileRequest = previous
    return previous.key
  }
  volatileRequest = {hash,key:crypto.randomUUID(),expires:now + 86400000}
  try { session(storage)?.setItem(STORAGE_KEY,JSON.stringify(volatileRequest)) } catch { /* Reenvio ainda funciona nesta página. */ }
  return volatileRequest.key
}

export function resetPublicLeadRequest(storage) {
  volatileRequest = null
  try { session(storage)?.removeItem(STORAGE_KEY) } catch { /* Sessão indisponível. */ }
}
