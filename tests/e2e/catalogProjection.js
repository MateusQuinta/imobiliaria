import {demoProperty} from './mockSupabase'

// Contrato do endpoint: somente os campos de divulgação da view SQL revisada.
// A fixture recusa acesso amplo em vez de ocultar uma consulta desnecessária.
const publicFields=new Set('id,title,type,category,price_num,price_display,city,neighborhood,address,beds,suites,baths,parking,area,condo_fee,iptu,status,moderation_status,featured,description,video_url,tour_url,image,gallery,tags,amenities,broker_name,broker_creci,created_at,broker_id'.split(','))

export async function enforceCatalogProjection(page,source){
  const queries=[]
  await page.route('https://e2e.supabase.co/rest/v1/'+source+'?*',async route=>{
    const fields=(new URL(route.request().url()).searchParams.get('select') || '').split(',')
    queries.push(fields)
    if(!fields.length||fields.some(field=>!publicFields.has(field)))return route.fulfill({status:403,json:{code:'42501',message:'Consulta ampla recusada pela fixture de catálogo'}})
    const property={...demoProperty,number:'123',complement:'Complemento técnico privado',cep:'00000000',owner_lead_id:'80000000-0000-4000-8000-000000000001'}
    return route.fulfill({json:[Object.fromEntries(fields.filter(field=>Object.hasOwn(property,field)).map(field=>[field,property[field]]))]})
  })
  return queries
}
