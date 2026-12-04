export const userId = '11111111-1111-4111-8111-111111111111'
export const demoProperty = { id:99,title:'Casa de teste',status:'ativo',type:'VENDA',category:'Casa',price_num:1250000.90,price_display:'R$ 1.250.000,90',city:'Taubaté',neighborhood:'Centro',address:'Endereço de teste',beds:3,baths:2,parking:2,area:150,image:'/property-placeholder.svg',gallery:['/property-placeholder.svg'],tags:['garden'] }
const agency = { id:'00000000-0000-0000-0000-000000000001',company_name:'Imobiliária de Teste',company_phone:'(12) 98888-0000',company_whatsapp:'5512988880000',company_email:'equipe@example.test',company_address:'Endereço comercial de teste',company_creci:'TESTE-J',company_cnpj:'',office_hours:'Dias úteis',require_property_moderation:true,default_commission_rate:6,lead_distribution_rule:'manual' }

export async function mockSupabase(page, { profile = null, seedSession = true, publicAgency = agency, publicBrokers = [], properties = [demoProperty] } = {}) {
  const state = { profile:profile ? { id:userId,name:'Profissional de Teste',email:'broker@example.test',role:'corretor',status:'pending',creci:'TESTE-F',creci_uf:'SP',city:'Taubaté',phone:'12988880000',...profile } : null,agency:{ ...publicAgency },leads:[],requests:[],gaRequests:0,leadReceipts:new Map() }
  const user = { id:userId,email:'broker@example.test',aud:'authenticated',role:'authenticated',app_metadata:{ provider:'email',providers:['email'] },user_metadata:{ name:'Profissional de Teste' },created_at:'2026-01-01T00:00:00Z' }
  const accessToken = Buffer.from(JSON.stringify({ alg:'HS256',typ:'JWT' })).toString('base64url') + '.' + Buffer.from(JSON.stringify({ sub:userId,aud:'authenticated',role:'authenticated',exp:4102444800 })).toString('base64url') + '.test-signature'
  const session = { user,access_token:accessToken,refresh_token:'fixture-refresh',expires_at:4102444800,expires_in:3600,token_type:'bearer' }
  if (profile && seedSession) {
    await page.addInitScript(session => { if (!sessionStorage.getItem('e2e-auth-initialized')) { localStorage.setItem('sb-e2e-auth-token',JSON.stringify(session));sessionStorage.setItem('e2e-auth-initialized','1') } },session)
  }
  await page.route('https://www.googletagmanager.com/**',async route => { state.gaRequests++; await route.fulfill({ contentType:'application/javascript',body:'' }) })
  await page.route('https://e2e.supabase.co/**', async route => {
    const request = route.request()
    const url = new URL(request.url())
    const path = decodeURIComponent(url.pathname)
    let body
    if (request.headers()['content-type']?.includes('application/json')) { try { body = request.postDataJSON() } catch { /* Upload bodies are not JSON. */ } }
    state.requests.push({ path,method:request.method(),body,search:url.search })
    const json = (data,status = 200) => route.fulfill({ status,contentType:'application/json',body:JSON.stringify(data) })
    if (path === '/auth/v1/token') return json(session)
    if (path === '/auth/v1/logout') return json({})
    if (path === '/auth/v1/recover') return json({})
    if (path === '/auth/v1/signup') return json({ ...user,identities:[{ id:userId,provider:'email' }] })
    if (path === '/auth/v1/user') return json(user)
    if (path === '/rest/v1/rpc/public_agency_info') return json(state.agency)
    if (path === '/rest/v1/rpc/owner_intake_status') return json({version:1,enabled:true,ready:true})
    if (path === '/rest/v1/rpc/submit_public_lead') {
      const previous=state.leadReceipts.get(body.p_request_id)
      if(previous)return json(previous)
      state.leads.push(body.p_data)
      const receipt={accepted:true,receipt:crypto.randomUUID()}
      state.leadReceipts.set(body.p_request_id,receipt)
      return json(receipt)
    }
    if (path === '/rest/v1/public_brokers') return json(publicBrokers)
    if (path === '/rest/v1/properties' || path === '/rest/v1/property_catalog') return json(properties)
    if (path === '/rest/v1/admin_users') {
      if (request.method() === 'PATCH') { state.profile = { ...state.profile,...body }; return json({ id:userId }) }
      if (url.searchParams.has('id') || url.searchParams.has('email')) return json(state.profile ? [state.profile] : [])
      return json(state.profile ? [state.profile] : [])
    }
    if (path === '/rest/v1/agency_settings') {
      if (request.method() === 'POST') { state.agency = { ...state.agency,...body }; return json({ id:state.agency.id }) }
      return json([state.agency])
    }
    if (path === '/rest/v1/leads' && request.method() === 'POST') { state.leads.push(body); return json({},201) }
    if (path === '/rest/v1/leads') {
      state.crmLeads ||= [{ id:'22222222-2222-4222-8222-222222222222',name:'Contato de teste',phone:'11999990000',email:'cliente@example.test',status:'novo',subject:'Interesse de teste',history:[],created_at:'2026-01-01T00:00:00Z',updated_at:'2026-01-01T00:00:00+00:00',broker_id:userId }]
      if(request.method()==='PATCH'){
        const row=state.crmLeads.find(row=>url.searchParams.get('id')==='eq.'+row.id && url.searchParams.get('updated_at')==='eq.'+row.updated_at)
        if(!row)return json({code:'PGRST116',details:'The result contains 0 rows',message:'No rows returned'},406)
        Object.assign(row,body,{updated_at:new Date().toISOString()})
        return json(row)
      }
      return json(state.crmLeads)
    }
    if (path === '/rest/v1/visits') return json([{ id:'33333333-3333-4333-8333-333333333333',client_name:'Visita de teste',client_phone:'11999990000',property_title:'Casa de teste',scheduled_date:'2099-12-01T13:00:00Z',status:'agendada',broker_id:userId }])
    if (path === '/rest/v1/commissions') return json([{ id:'44444444-4444-4444-8444-444444444444',property_title:'Negócio de teste',deal_value:1000,commission_amount:60,commission_rate:6,status:'a_receber',closed_at:'2026-01-01',broker_id:userId }])
    if (path === '/rest/v1/audit_logs') return request.method() === 'GET' ? json([]) : json({},201)
    if (path.startsWith('/storage/v1/object/sign/broker-documents/')) return json({ signedURL:path.replace('/storage/v1','') + '?token=fixture-expiring-token' })
    if (path.startsWith('/storage/v1/object/broker-documents/')) return json({ Key:path.replace('/storage/v1/object/',''),Id:'22222222-2222-4222-8222-222222222222' },200)
    return json({ message:'Rota não prevista no teste',code:'MOCK_ROUTE_MISSING' },404)
  })
  return state
}

export async function essentials(page) {
  await page.getByRole('button',{ name:'Somente essenciais',exact:true }).click()
}
