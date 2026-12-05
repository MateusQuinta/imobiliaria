// Habilitar somente após a migração public_catalog no mesmo ambiente.
// Não há fallback em caso de falha da view: uma falha não pode expor a tabela.
export const publicCatalogSource = import.meta.env.VITE_PUBLIC_CATALOG_VIEW_ENABLED === 'true'
  ? 'property_catalog' : 'properties'

// Manter a projeção explícita também no cliente. Novas colunas internas não
// devem passar a fazer parte da resposta pública por um SELECT * legado.
export const publicPropertyColumns='id,title,type,category,price_num,price_display,city,neighborhood,address,beds,suites,baths,parking,area,condo_fee,iptu,status,moderation_status,featured,description,video_url,tour_url,image,gallery,tags,amenities,broker_name,broker_creci,created_at,broker_id'
