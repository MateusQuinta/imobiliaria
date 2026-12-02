export const DOCUMENT_TYPES = { 'image/jpeg':'jpg', 'image/png':'png', 'image/webp':'webp', 'application/pdf':'pdf' }
export function validateBrokerDocument(file) {
  if (!file || !DOCUMENT_TYPES[file.type]) throw new Error('Selecione uma imagem JPG, PNG, WebP ou um PDF.')
  if (!file.size) throw new Error('O arquivo está vazio.')
  if (file.size > 5 * 1024 * 1024) throw new Error('O documento deve ter até 5 MB.')
}
export function isPrivateDocumentPath(path, userId) {
  const uuid = '[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}'
  if (typeof userId !== 'string' || !new RegExp('^' + uuid + '$','i').test(userId)) return false
  return typeof path === 'string' && path.startsWith(userId + '/creci/')
    && new RegExp('^' + uuid + '/creci/(front|back)-' + uuid + '\\.(jpg|png|webp|pdf)$','i').test(path)
}
