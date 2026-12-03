import {test,expect} from './fixtures'
import {mockSupabase,essentials,demoProperty} from './mockSupabase'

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
