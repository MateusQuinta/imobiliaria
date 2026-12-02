import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowRight, Building2, CheckCircle2, ShieldCheck } from 'lucide-react'
import toast from 'react-hot-toast'
import { useAuth } from '../../hooks/useAuth'
import { isSupabaseConfigured } from '../../lib/supabase'
import Header from '../../components/Header'
import Footer from '../../components/Footer'
import SEOHelmet from '../../components/SEOHelmet'

const STATES = 'AC AL AP AM BA CE DF ES GO MA MT MS MG PA PB PR PE PI RJ RN RS RO RR SC SP SE TO'.split(' ')
export default function SejaUmCorretorPage() {
  const { signup, user, profile } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({ name:'', email:'', password:'', phone:'', city:'', creci:'', creci_uf:'SP', creci_type:'definitivo', accepted:false })
  const [sending, setSending] = useState(false)
  const [confirmation, setConfirmation] = useState(false)
  const change = key => event => setForm(previous => ({ ...previous, [key]:event.target.value }))
  async function submit(event) {
    event.preventDefault()
    if (sending) return
    if (!isSupabaseConfigured) { toast.error('O cadastro depende do serviço de autenticação. Nenhuma conta foi criada na demonstração.'); return }
    if (!form.accepted) return
    if (!/[a-zA-Z]/.test(form.password) || !/[0-9]/.test(form.password)) { toast.error('Use uma senha com pelo menos 8 caracteres, letras e números.'); return }
    setSending(true)
    try {
      const result = await signup(form.email.trim(), form.password, {
        name:form.name.trim(), phone:form.phone.trim(), city:form.city.trim(),
        creci:form.creci.trim(), creci_uf:form.creci_uf, creci_type:form.creci_type,
        terms_accepted:true, terms_version:'2026-12-02',
      })
      setForm(previous => ({ ...previous, password:'' }))
      if (result?.session) navigate('/cadastro-em-analise')
      else setConfirmation(true)
    } catch (error) { toast.error(error.message || 'Não foi possível enviar o cadastro. Tente novamente.') }
    finally { setSending(false) }
  }
  return <>
    <SEOHelmet title="Seja um Corretor Parceiro" description="Solicite seu credenciamento para trabalhar com imóveis e atendimento pelo painel da imobiliária." path="/seja-um-corretor" />
    <Header />
    <main>
      <section className="bg-navy-950 pt-32 pb-16 px-6 text-white"><div className="max-w-[1100px] mx-auto"><p className="text-xs uppercase tracking-widest text-gold-300 mb-4">Parceria profissional</p><h1 className="font-serif text-4xl sm:text-5xl max-w-2xl leading-tight">Vamos construir boas oportunidades juntos.</h1><p className="mt-6 text-white/80 max-w-xl leading-relaxed">Solicite seu credenciamento. Depois de confirmar o e-mail e enviar seus documentos com acesso privado, a administração poderá analisar seu cadastro.</p></div></section>
      <section className="py-16 px-6 bg-warm-50"><div className="max-w-[1100px] mx-auto grid lg:grid-cols-[.8fr_1.2fr] gap-12 items-start">
        <aside className="space-y-6"><h2 className="font-serif text-3xl text-navy-900">Seu espaço de trabalho</h2>
          <div className="flex gap-4"><Building2 className="text-gold-600 shrink-0" /><p className="text-warm-600 leading-relaxed">Organize anúncios, acompanhe os contatos atribuídos a você e agende visitas.</p></div>
          <div className="flex gap-4"><ShieldCheck className="text-gold-600 shrink-0" /><p className="text-warm-600 leading-relaxed">O acesso ao painel depende de aprovação. Os documentos profissionais ficam restritos ao titular e à administração.</p></div>
          <p className="text-sm text-warm-600">Já tem cadastro? <Link to="/admin/login" className="text-navy-900 underline underline-offset-4">Entre na sua conta.</Link></p>
        </aside>
        <div className="bg-white border border-warm-200 rounded-2xl p-6 sm:p-8 shadow-card">
          {user ? <div className="space-y-5"><h2 className="font-serif text-2xl text-navy-900">Você já está conectado</h2><p className="text-warm-600">Acompanhe seu cadastro ou acesse seu painel.</p><Link className="btn btn-primary" to={profile?.status === 'pending' ? '/cadastro-em-analise' : '/admin/dashboard'}>Continuar <ArrowRight size={17} /></Link></div>
          : confirmation ? <div role="status" className="py-6 space-y-5"><CheckCircle2 className="text-emerald-600" size={38} /><h2 className="font-serif text-2xl text-navy-900">Verifique seu e-mail</h2><p className="text-warm-600 leading-relaxed">Se o endereço puder receber um novo cadastro, você receberá a confirmação por e-mail. Abra o link enviado para continuar. Se já possui uma conta, entre pelo acesso abaixo.</p><p className="text-sm text-warm-600">Após confirmar seu acesso, envie as imagens do CRECI na área de acompanhamento.</p><Link to="/admin/login" className="btn btn-secondary">Ir para o acesso</Link></div>
          : <form onSubmit={submit} className="space-y-5">
            <h2 className="font-serif text-2xl text-navy-900">Solicitar credenciamento</h2>
            <div><label htmlFor="broker-name" className="block text-sm font-medium text-navy-900 mb-2">Nome completo</label><input id="broker-name" autoComplete="name" required maxLength={200} className="input-field" value={form.name} onChange={change('name')} /></div>
            <div className="grid sm:grid-cols-2 gap-5">
              <div><label htmlFor="broker-email" className="block text-sm font-medium text-navy-900 mb-2">E-mail profissional</label><input id="broker-email" autoComplete="email" type="email" required maxLength={320} className="input-field" value={form.email} onChange={change('email')} /></div>
              <div><label htmlFor="broker-phone" className="block text-sm font-medium text-navy-900 mb-2">Telefone / WhatsApp</label><input id="broker-phone" autoComplete="tel" type="tel" required maxLength={30} className="input-field" value={form.phone} onChange={change('phone')} /></div>
            </div>
            <div><label htmlFor="broker-password" className="block text-sm font-medium text-navy-900 mb-2">Senha de acesso</label><input id="broker-password" type="password" autoComplete="new-password" required minLength={8} maxLength={128} aria-describedby="password-help" className="input-field" value={form.password} onChange={change('password')} /><p id="password-help" className="text-xs text-warm-500 mt-2">Pelo menos 8 caracteres, incluindo letras e números.</p></div>
            <div className="grid sm:grid-cols-2 gap-5">
              <div><label htmlFor="broker-creci" className="block text-sm font-medium text-navy-900 mb-2">Número do CRECI</label><input id="broker-creci" required maxLength={30} className="input-field" value={form.creci} onChange={change('creci')} /></div>
              <div><label htmlFor="broker-state" className="block text-sm font-medium text-navy-900 mb-2">UF do CRECI</label><select id="broker-state" className="input-field" value={form.creci_uf} onChange={change('creci_uf')}>{STATES.map(state => <option key={state}>{state}</option>)}</select></div>
            </div>
            <div><label htmlFor="broker-type" className="block text-sm font-medium text-navy-900 mb-2">Tipo de registro</label><select id="broker-type" className="input-field" value={form.creci_type} onChange={change('creci_type')}><option value="definitivo">Definitivo</option><option value="provisorio">Provisório / estágio</option></select></div>
            <div><label htmlFor="broker-city" className="block text-sm font-medium text-navy-900 mb-2">Cidade de atuação</label><input id="broker-city" required maxLength={120} className="input-field" value={form.city} onChange={change('city')} /></div>
            <label className="flex items-start gap-3 text-sm text-warm-600 leading-relaxed"><input type="checkbox" required checked={form.accepted} className="mt-1 accent-navy-900 shrink-0" onChange={event => setForm(previous => ({ ...previous, accepted:event.target.checked }))} /><span>Li os <Link className="underline text-navy-900" to="/termos">termos de uso</Link> e o <Link className="underline text-navy-900" to="/privacidade">aviso de privacidade</Link> e solicito a análise dos meus dados profissionais.</span></label>
            <button type="submit" disabled={sending} className="btn btn-primary w-full justify-center py-3.5">{sending ? 'Enviando...' : 'Criar conta e continuar'}<ArrowRight size={17} /></button>
          </form>}
        </div>
      </div></section>
    </main>
    <Footer />
  </>
}
