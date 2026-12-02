import { supabase } from './supabase'
import { DOCUMENT_TYPES, validateBrokerDocument, isPrivateDocumentPath } from './documentValidation'
export { validateBrokerDocument, isPrivateDocumentPath } from './documentValidation'

export const BROKER_DOCUMENT_BUCKET = 'broker-documents'
export async function uploadBrokerDocument(file, userId, side) {
  validateBrokerDocument(file)
  if (!userId || !['front','back'].includes(side)) throw new Error('Entre novamente para enviar o documento.')
  const path = userId + '/creci/' + side + '-' + crypto.randomUUID() + '.' + DOCUMENT_TYPES[file.type]
  const { error } = await supabase.storage.from(BROKER_DOCUMENT_BUCKET).upload(path, file, { contentType:file.type, upsert:false })
  if (error) throw new Error('Não foi possível enviar o documento privado. Tente novamente.')
  return path
}
export async function brokerDocumentUrl(path, userId) {
  if (!isPrivateDocumentPath(path, userId)) throw new Error('Este anexo antigo precisa ser reenviado pelo canal privado.')
  const { data, error } = await supabase.storage.from(BROKER_DOCUMENT_BUCKET).createSignedUrl(path, 60)
  if (error || !data?.signedUrl) throw new Error('Não foi possível abrir este documento. Verifique seu acesso.')
  return data.signedUrl
}
