export class LeadConflictError extends Error {
  constructor() {
    super('Este lead mudou ou seu acesso foi alterado. Atualize os dados antes de salvar novamente.')
    this.name='LeadConflictError'
  }
}

// O filtro contém somente a versão, nunca notas/histórico na URL.
export async function updateLeadRecord(client,current,changes) {
  if(!current?.id || !current.updated_at)throw new LeadConflictError()
  const {data,error}=await client.from('leads')
    .update({...changes,updated_at:new Date().toISOString()})
    .eq('id',current.id).eq('updated_at',current.updated_at).select('*').single()
  if(error?.code==='PGRST116'||error?.code==='40001')throw new LeadConflictError()
  if(error)throw error
  if(data?.id!==current.id||!data.updated_at||!Array.isArray(data.history))throw new Error('Resposta de gravação inválida.')
  return data
}
