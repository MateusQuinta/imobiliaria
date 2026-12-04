const knownExample = /example|teste|12345-J|12\.345\.678|placeholder|yourdomain/i
const text = value => typeof value === 'string' ? value.trim() : ''
const filled = value => Boolean(text(value)) && !knownExample.test(text(value))

// Interpreta a identificação informada; não consulta nem aprova um registro.
export function creciPersonType(value) {
  const normalized = text(value).toUpperCase().replace(/^CRECI\s*:?\s*/,'').replace(/\./g,'')
  return /^\d{1,8}\s*-?\s*([FJ])(?:\s*[-/]\s*[A-Z]{2})?$/.exec(normalized)?.[1] || null
}

// Formato apenas, sem consulta cadastral ou conferência dos dígitos verificadores.
// Aceita o CNPJ alfanumérico: primeiras 12 posições alfanuméricas, últimas 2 numéricas.
export function isCnpjFormat(value) {
  return /^[A-Z0-9]{12}\d{2}$/i.test(text(value).replace(/[.\-/\s]/g,''))
}

export function agencyPublicationChecks(agency = {}) {
  const checks = [['company_name','nome'],['company_creci','CRECI'],['company_email','e-mail'],['company_phone','telefone'],['privacy_retention','critérios de conservação de dados']]
    .map(([field,label]) => ({passed:filled(agency?.[field]),message:'Atendimento: ' + label + ' preenchido sem exemplo conhecido'}))
  const type = creciPersonType(agency?.company_creci)
  checks.push({passed:Boolean(type),message:'CRECI informado identifica pessoa física (F) ou jurídica (J); validade exige conferência separada'})
  if (type === 'J' || text(agency?.company_cnpj)) {
    checks.push({passed:filled(agency?.company_cnpj) && isCnpjFormat(agency?.company_cnpj),message:'CNPJ informado para empresa em formato de 14 posições, sem exemplo conhecido'})
  }
  // Endereço de atendimento só é conferido quando informado; não pede endereço residencial.
  if (text(agency?.company_address)) checks.push({passed:filled(agency.company_address),message:'Endereço de atendimento informado sem exemplo conhecido'})
  return checks
}
