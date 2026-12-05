import {test,expect} from './fixtures'
import {mockSupabase,essentials,demoProperty} from './mockSupabase'
import {enforceCatalogProjection} from './catalogProjection'

test('detalhe preserva zero banheiros em vez de inventar uma unidade',async({page})=>{
  await mockSupabase(page,{properties:[{...demoProperty,baths:0}]})
  await page.goto('/imoveis/99');await essentials(page)
  await expect(page.getByText('Banheiros sociais',{exact:true}).locator('..')).toHaveText(/^0\s*Banheiros sociais$/)
})

test('anúncio novo informa CRECI ausente sem inventar registro ou validação legal',async({page})=>{
  await mockSupabase(page,{profile:{role:'admin',status:'active',creci:null}})
  await page.goto('/admin/properties/new');await essentials(page)
  const identity=page.getByRole('group',{name:'Identificação profissional do anúncio',exact:true})
  await expect(identity).toContainText('CRECI: Não informado')
  await expect(page.getByText('CRECI-SP SP',{exact:false})).toHaveCount(0)
})

test('edição exibe o profissional gravado no anúncio em vez do administrador revisor',async({page})=>{
  await mockSupabase(page,{profile:{role:'admin',status:'active',name:'Administrador revisor',creci:'QA-ADMIN'}})
  await page.route('https://e2e.supabase.co/rest/v1/properties?*',route=>{
    if(route.request().method()==='GET' && new URL(route.request().url()).searchParams.get('id')==='eq.99')return route.fulfill({json:{...demoProperty,broker_name:'Responsável do anúncio fictício',broker_creci:'QA-ANUNCIO/SP'}})
    return route.fallback()
  })
  await page.goto('/admin/properties/99/edit');await essentials(page)
  const identity=page.getByRole('group',{name:'Identificação profissional do anúncio',exact:true})
  await expect(identity).toContainText('Responsável do anúncio fictício')
  await expect(identity).toContainText('QA-ANUNCIO/SP')
  await expect(identity).not.toContainText('Administrador revisor')
})

test('links públicos de mídia descartam protocolos ativos e URLs com credenciais',async({page})=>{
  await mockSupabase(page,{properties:[{...demoProperty,video_url:'data:text/html,unsafe',tour_url:'https://user:password@example.test/tour'}]})
  await page.goto('/imoveis/99');await essentials(page)
  await expect(page.getByRole('heading',{name:'Casa de teste',exact:true})).toBeVisible()
  await expect(page.getByRole('link',{name:'Assistir ao vídeo deste imóvel',exact:true})).toHaveCount(0)
  await expect(page.getByRole('link',{name:'Explorar este imóvel',exact:true})).toHaveCount(0)
})

test('vídeo e tour HTTPS continuam disponíveis sem abrir o destino externo',async({page})=>{
  await mockSupabase(page,{properties:[{...demoProperty,video_url:'https://example.test/video?id=99',tour_url:'https://example.test/tour/99'}]})
  await page.goto('/imoveis/99');await essentials(page)
  await expect(page.getByRole('link',{name:'Assistir ao vídeo deste imóvel',exact:true})).toHaveAttribute('href','https://example.test/video?id=99')
  await expect(page.getByRole('link',{name:'Explorar este imóvel',exact:true})).toHaveAttribute('href','https://example.test/tour/99')
})

test('edição recusa mídia sem HTTPS antes de gravar e preserva o formulário',async({page})=>{
  const state=await mockSupabase(page,{profile:{role:'admin',status:'active'}})
  await page.route('https://e2e.supabase.co/rest/v1/properties?*',route=>{
    if(route.request().method()==='GET' && new URL(route.request().url()).searchParams.get('id')==='eq.99') {
      return route.fulfill({json:{...demoProperty,cep:'12000-000',number:'1',description:'Descrição fictícia para o teste de edição.'}})
    }
    return route.fallback()
  })
  await page.goto('/admin/properties/99/edit')
  await page.locator('#property-tour-url').fill('data:text/html,unsafe')
  await page.getByRole('button',{name:'Atualizar Imóvel',exact:true}).click()
  await expect(page.getByText('Erro ao salvar anúncio: Use links HTTPS sem usuário ou senha para vídeo e tour.',{exact:true})).toBeVisible()
  await expect(page.locator('#property-tour-url')).toHaveValue('data:text/html,unsafe')
  expect(state.requests.filter(r=>r.path==='/rest/v1/properties'&&r.method==='PATCH')).toHaveLength(0)
})

const htmlPayload='<img src=x onerror="document.documentElement.dataset.qaXss=\'executed\'">'

test('catálogo consulta a projeção pública e mantém o detalhe do imóvel',async({page})=>{
  const state=await mockSupabase(page)
  const queries=await enforceCatalogProjection(page,'property_catalog')
  await page.goto('/imoveis/99');await essentials(page)
  await expect(page.getByRole('heading',{name:'Casa de teste',exact:true})).toBeVisible()
  expect(queries.length).toBeGreaterThan(0)
  expect(state.requests.some(r=>r.path==='/rest/v1/properties')).toBe(false)
})

test('falha da projeção pública não tenta recuperar a tabela privada',async({page})=>{
  const state=await mockSupabase(page)
  await page.route('https://e2e.supabase.co/rest/v1/property_catalog?*',route=>route.fulfill({status:503,json:{message:'Indisponibilidade fictícia'}}))
  await page.goto('/imoveis/99');await essentials(page)
  // A SDK tenta novamente erros 503; o hook encerra o pedido após oito segundos.
  await expect(page.getByText('Não foi possível carregar os imóveis. Tente novamente.',{exact:true})).toBeVisible({timeout:12000})
  expect(state.requests.some(r=>r.path==='/rest/v1/properties')).toBe(false)
  await expect(page.getByRole('heading',{name:'Casa de teste',exact:true})).toHaveCount(0)
})
test('HTML recebido no título do anúncio é texto, sem executar código',async({page})=>{
  await mockSupabase(page,{properties:[{...demoProperty,title:htmlPayload,description:htmlPayload}]})
  await page.goto('/imoveis/99');await essentials(page)
  await expect(page.getByRole('heading',{name:htmlPayload,exact:true})).toBeVisible()
  await expect(page.locator('[onerror]')).toHaveCount(0)
  expect(await page.evaluate(()=>document.documentElement.dataset.qaXss)).toBeUndefined()
})

test('HTML recebido na mensagem e histórico do CRM não executa código',async({page})=>{
  await mockSupabase(page,{profile:{role:'admin',status:'active'}})
  await page.route('https://e2e.supabase.co/rest/v1/leads?*',route=>route.fulfill({json:[{
    id:'22222222-2222-4222-8222-222222222222',name:'Contato fictício XSS',phone:'12999990000',
    status:'novo',message:htmlPayload,created_at:'2026-01-01T00:00:00Z',
    history:[{by:'Teste',note:htmlPayload,date:'2026-01-01T00:00:00Z'}]
  }]}))
  await page.goto('/admin/leads');await essentials(page)
  await page.getByRole('heading',{name:'Contato fictício XSS',exact:true}).click()
  await expect(page.getByRole('dialog',{name:'Ficha do lead'}).getByText(htmlPayload,{exact:true})).toHaveCount(2)
  await expect(page.locator('[onerror]')).toHaveCount(0)
  expect(await page.evaluate(()=>document.documentElement.dataset.qaXss)).toBeUndefined()
})
