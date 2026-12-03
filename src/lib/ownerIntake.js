export const OWNER_TYPES = { apartamento:'Apartamento',casa:'Casa',cobertura:'Cobertura',terreno:'Terreno',sala_comercial:'Sala Comercial' }
export const OWNER_GOALS = { vender:'Vender',alugar:'Alugar',vender_e_alugar:'Avaliar venda e locação' }
const KEY = 'vivabelle_owner_request'
let volatileRequest=null

export function normalizeOwnerRequest(input) {
  for(const key of ['name','phone','city','neighborhood','property_type','goal']) if(typeof input[key]!=='string')throw new Error('Revise os dados da solicitação.')
  let phone=String(input.phone || '').replace(/\D/g,'')
  if ([12,13].includes(phone.length) && phone.startsWith('55')) phone=phone.slice(2)
  const data={ name:String(input.name || '').trim(),phone,city:String(input.city || '').trim(),neighborhood:String(input.neighborhood || '').trim(),property_type:input.property_type,goal:input.goal,contact_consent:input.contact_consent === true,website:String(input.website || '') }
  if (data.name.length<2 || data.name.length>200 || !/^[1-9]\d{9,14}$/.test(data.phone)) throw new Error('Informe nome e telefone válido com DDD.')
  if (data.city.length<2 || data.city.length>120 || data.neighborhood.length<2 || data.neighborhood.length>160) throw new Error('Informe cidade e bairro do imóvel.')
  if (!Object.hasOwn(OWNER_TYPES,data.property_type) || !Object.hasOwn(OWNER_GOALS,data.goal)) throw new Error('Escolha o tipo do imóvel e seu objetivo.')
  if (!data.contact_consent || data.website) throw new Error('Revise os dados e a autorização de contato.')
  return data
}

// Só o hash e a chave ficam na sessão, sem guardar nome ou telefone nesse registro.
function requestStorage(storage) {
  if (storage !== undefined) return storage
  try { return globalThis.sessionStorage } catch { return null }
}
export async function ownerRequestKey(input,storage) {
  storage=requestStorage(storage)
  const data=normalizeOwnerRequest(input)
  const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(data)))
  const hash=Array.from(new Uint8Array(digest),byte=>byte.toString(16).padStart(2,'0')).join('')
  let previous
  try { previous=JSON.parse(storage.getItem(KEY) || 'null') || volatileRequest } catch { previous=volatileRequest }
  if (previous?.hash===hash && /^[\da-f]{8}-[\da-f]{4}-[\da-f]{4}-[\da-f]{4}-[\da-f]{12}$/i.test(previous.key)) {volatileRequest=previous;return previous.key}
  const key=crypto.randomUUID()
  volatileRequest={hash,key}
  try { storage.setItem(KEY,JSON.stringify(volatileRequest)) } catch { /* Preserva reenvios nesta página quando a sessão não permite armazenamento. */ }
  return key
}
export function resetOwnerRequest(storage) { volatileRequest=null;try{requestStorage(storage)?.removeItem(KEY)}catch{/* Sessão sem armazenamento. */} }
export function ownerResponseDraft(data) {
  return `Olá, ${data.name}! Recebemos sua solicitação sobre o imóvel em ${data.neighborhood}, ${data.city}. Gostaríamos de conhecer melhor o imóvel e combinar os próximos passos para a avaliação. Qual seria um bom horário para conversarmos?`
}
