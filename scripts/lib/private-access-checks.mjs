// Consultas de metadados sem valores de registros (limit=0). A aplicação
// revisada exige ACL privada nestas tabelas; HTTP 200 vazio não comprova isso.
export async function privateAccessChecks(request) {
  const tables = [
    ['properties','number,complement,cep'],
    ['leads','id,history,broker_id'],
    ['owner_requests','lead_id,response_draft'],
    ['owner_notices','lead_id'],
    ['admin_users','id,email,name'],
    ['visits','id,scheduled_date'],
    ['commissions','id,commission_amount'],
    ['audit_logs','id,action'],
    ['agency_settings','id,privacy_retention'],
  ]
  return Promise.all(tables.map(async ([table,fields]) => {
    const response = await request('/rest/v1/' + table + '?select=' + fields + '&limit=0')
    let error
    try { error = await response.json() } catch { /* Não é prova de ACL. */ }
    return {
      passed:[401,403].includes(response.status) && error?.code === '42501',
      message:'Leitura anônima explicitamente negada: ' + table,
    }
  }))
}
