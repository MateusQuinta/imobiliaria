import AxeBuilder from '@axe-core/playwright'
import {test,expect} from './fixtures'
import {mockSupabase,essentials,demoProperty,userId} from './mockSupabase'

for(const [path,table,error,empty,record,visible] of [
  ['/admin/approvals','admin_users','Não foi possível carregar a fila de aprovação. Tente novamente.','Fila limpa! Nenhuma aprovação pendente.',{id:'22222222-2222-4222-8222-222222222222',name:'Profissional pendente de teste',email:'pending@example.test',status:'pending',role:'corretor',created_at:'2026-01-01T00:00:00Z'},'Profissional pendente de teste'],
  ['/admin/brokers','admin_users','Não foi possível carregar a equipe. Tente novamente.','Nenhum corretor encontrado com os filtros aplicados.',{id:userId,name:'Profissional de teste recuperado',email:'broker@example.test',status:'active',role:'admin'},'Profissional de teste recuperado'],
  ['/admin/properties','properties','Não foi possível carregar os imóveis. Tente novamente.','Nenhum imóvel encontrado com os critérios selecionados.',demoProperty,demoProperty.title],
  ['/admin/audit','audit_logs','Não foi possível carregar o histórico de auditoria. Tente novamente.','Nenhum evento registrado ainda.',{id:'33333333-3333-4333-8333-333333333333',action:'evento_ficticio_recuperado',created_at:'2026-01-01T00:00:00Z',target_type:'properties',details:{}},'evento_ficticio_recuperado'],
  ['/admin/leads','leads','Não foi possível carregar o funil de leads. Tente novamente.','Nenhum lead',{id:'44444444-4444-4444-8444-444444444444',name:'Contato fictício recuperado',phone:'12999990000',status:'novo',origin:'contact',created_at:'2026-01-01T00:00:00Z',history:[]},'Contato fictício recuperado'],
]){
  test('falha de carregamento não vira lista vazia e permite recuperar '+path,async({page})=>{
    const backend=await mockSupabase(page,{profile:{role:'admin',status:'active'}})
    let failed=true
    await page.route('https://e2e.supabase.co/rest/v1/'+table+'?*',route=>{
      const request=route.request(),url=new URL(request.url())
      // Perfil do Auth continua disponível; falha apenas a consulta da tela.
      if(request.method()!=='GET'||url.searchParams.has('id'))return route.fallback()
      return failed ? route.fulfill({status:403,json:{code:'42501',message:'Consulta recusada no teste'}}) : route.fulfill({json:[record]})
    })
    await page.goto(path);await essentials(page)
    const alert=page.getByRole('alert')
    await expect(alert).toContainText(error)
    await expect(page.getByText(empty,{exact:true})).toHaveCount(0)
    await expect(page.getByRole('table')).toHaveCount(0)
    if(path==='/admin/brokers')await expect(page.getByText(/Total:.*0.*profissionais cadastrados/)).toHaveCount(0)
    if(path==='/admin/audit')await expect(page.getByRole('button',{name:'Exportar Auditoria (CSV)',exact:true})).toBeDisabled()
    const a11y=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21aa']).analyze()
    expect(a11y.violations.map(rule=>rule.id)).toEqual([])
    failed=false
    await alert.getByRole('button',{name:'Tentar novamente',exact:true}).click()
    await expect(page.getByText(visible,{exact:true})).toBeVisible()
    await expect(page.getByRole('alert')).toHaveCount(0)
    if(path==='/admin/audit')await expect(page.getByRole('button',{name:'Exportar Auditoria (CSV)',exact:true})).toBeEnabled()
    expect(backend.requests.filter(request=>['PATCH','POST','DELETE'].includes(request.method)&&request.path==='/rest/v1/'+table)).toHaveLength(0)
  })
}
