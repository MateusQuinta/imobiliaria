// Habilitar somente após a migração public_catalog no mesmo ambiente.
// Não há fallback em caso de falha da view: uma falha não pode expor a tabela.
export const publicCatalogSource = import.meta.env.VITE_PUBLIC_CATALOG_VIEW_ENABLED === 'true'
  ? 'property_catalog' : 'properties'
