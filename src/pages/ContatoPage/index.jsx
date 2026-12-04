import { useState } from 'react'
import { Link } from 'react-router-dom'
import { MapPin, Phone, Mail, Clock, MessageCircle, Send, CheckCircle2 } from 'lucide-react'
import toast from 'react-hot-toast'
import Header from '../../components/Header'
import Footer from '../../components/Footer'
import SEOHelmet from '../../components/SEOHelmet'
import { useAgency } from '../../hooks/useAgency'
import { emailLink, phoneLink, whatsappLink } from '../../lib/agency'
import { submitContactForm } from '../../lib/api'
import OwnerIntakeForm from '../../components/OwnerIntakeForm'
import { ownerIntakeEnabled } from '../../lib/ownerIntakeApi'
import { resetPublicLeadRequest } from '../../lib/publicLead'

export default function ContatoPage({ownerIntake=false}) {
  const { agency } = useAgency()
  const [formData, setFormData] = useState({ nome:'', email:'', telefone:'', assunto:ownerIntake?'Anunciar meu imóvel':'Comprar um imóvel', mensagem:'', aceite:false })
  const structuredOwner=ownerIntakeEnabled && (ownerIntake || formData.assunto==='Anunciar meu imóvel')
  const [receipt, setReceipt] = useState(null)
  const [sending, setSending] = useState(false)
  const set = key => event => setFormData(previous => ({ ...previous, [key]:event.target.value }))
  const contacts = [
    [Phone,'Telefone',agency.company_phone,phoneLink(agency.company_phone)],
    [MessageCircle,'WhatsApp',agency.company_whatsapp,whatsappLink(agency.company_whatsapp)],
    [Mail,'E-mail',agency.company_email,emailLink(agency.company_email)],
  ].filter(([, , value, href]) => value && href)
  async function submit(event) {
    event.preventDefault()
    if (sending || !formData.aceite) return
    setSending(true)
    try {
      const result = await submitContactForm(formData)
      setReceipt(result)
      toast.success(result.local ? 'Demonstração: contato salvo neste navegador.' : 'Mensagem enviada com sucesso.')
    } catch (error) { toast.error(error.message || 'Não foi possível enviar a mensagem.') }
    finally { setSending(false) }
  }
  return <>
    <SEOHelmet title={ownerIntake?'Anuncie seu imóvel':'Fale conosco'} description="Converse com nossa equipe sobre compra, venda e locação de imóveis." path={ownerIntake?'/vender':'/contato'} />
    <Header />
    <main>
      <section className="bg-navy-900 pt-32 pb-16 px-6 text-white">
        <div className="max-w-[1200px] mx-auto"><p className="text-xs font-semibold uppercase tracking-widest text-gold-300 mb-3">{ownerIntake?'Para proprietários':'Canais de atendimento'}</p><h1 className="font-serif text-4xl sm:text-5xl">{ownerIntake?'Anuncie seu imóvel':'Fale conosco'}</h1><p className="text-white/80 mt-4 max-w-xl">{ownerIntake?'Conte sobre seu imóvel para organizar uma avaliação com nossa equipe. Anúncio e fotos dependem de sua autorização e revisão.':'Conte o que você procura. Nossa equipe poderá orientar sua busca ou os próximos passos para anunciar.'}</p></div>
      </section>
      <section className="bg-warm-50 py-16 px-6">
        <div className="max-w-[1200px] mx-auto grid lg:grid-cols-2 gap-12 items-start">
          <div>
            <h2 className="font-serif text-3xl text-navy-900 mb-6">Vamos conversar</h2>
            <p className="text-warm-600 mb-6 leading-relaxed">Envie sua solicitação pelo formulário. Se preferir, use um dos canais de atendimento disponíveis abaixo.</p>
            <div className="space-y-4">
              {contacts.map(([Icon,title,value,href]) => <a key={title} href={href} target={href.startsWith('https:') ? '_blank' : undefined} rel="noopener noreferrer" className="bg-white border border-warm-200 rounded-2xl p-5 flex gap-4 items-center hover:border-gold-400 transition-colors"><Icon size={23} className="text-gold-600 shrink-0" /><div><h3 className="font-semibold text-navy-900">{title}</h3><p className="text-warm-600 text-sm break-all mt-1">{value}</p></div></a>)}
              {agency.company_address && <div className="bg-white border border-warm-200 rounded-2xl p-5 flex gap-4"><MapPin className="text-gold-600 shrink-0" /><div><h3 className="font-semibold text-navy-900">Endereço</h3><p className="text-warm-600 text-sm mt-1">{agency.company_address}</p><a href={'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(agency.company_address)} target="_blank" rel="noopener noreferrer" className="inline-block mt-3 text-sm underline underline-offset-4 text-navy-900">Ver localização no mapa</a></div></div>}
              {agency.office_hours && <p className="flex gap-3 p-5 text-sm text-warm-600"><Clock size={20} className="shrink-0" />{agency.office_hours}</p>}
            </div>
          </div>
          <div className="bg-white border border-warm-200 rounded-2xl p-6 sm:p-8 shadow-card">
            {structuredOwner ? <><h2 className="font-serif text-2xl text-navy-900 mb-6">Vamos conhecer seu imóvel</h2><OwnerIntakeForm initialContact={{name:formData.nome,phone:formData.telefone}} />{!ownerIntake && <button type="button" className="btn btn-ghost mt-5 text-sm" onClick={()=>setFormData(previous=>({...previous,assunto:'Outro assunto'}))}>Voltar para outros assuntos</button>}</> : receipt ? <div role="status" className="py-8 text-center">
              <CheckCircle2 size={44} className="text-emerald-600 mx-auto mb-5" />
              <h2 className="font-serif text-2xl text-navy-900">{receipt.local ? 'Contato salvo na demonstração' : 'Mensagem enviada com sucesso!'}</h2>
              <p className="text-warm-600 mt-4 leading-relaxed">{receipt.local ? 'A solicitação ficou apenas neste navegador e está disponível no painel de leads. Nenhum envio externo ocorreu.' : 'Sua solicitação foi registrada para atendimento pela equipe.'}</p>
              <button onClick={() => { resetPublicLeadRequest(); setReceipt(null); setFormData({ nome:'', email:'', telefone:'', assunto:'Comprar um imóvel', mensagem:'', aceite:false }) }} className="btn btn-secondary mt-6">Enviar outra mensagem</button>
            </div> : <form onSubmit={submit} className="space-y-5">
              <div hidden aria-hidden="true"><label>Website<input name="website" tabIndex={-1} autoComplete="off" value={formData.website || ''} onChange={set('website')} /></label></div>
              <h2 className="font-serif text-2xl text-navy-900">Como podemos ajudar?</h2>
              <div><label htmlFor="contact-name" className="block text-sm font-medium text-navy-900 mb-2">Nome completo</label><input id="contact-name" name="name" autoComplete="name" className="input-field" required maxLength={200} value={formData.nome} onChange={set('nome')} /></div>
              <div className="grid sm:grid-cols-2 gap-5">
                <div><label htmlFor="contact-email" className="block text-sm font-medium text-navy-900 mb-2">E-mail</label><input id="contact-email" name="email" type="email" autoComplete="email" className="input-field" required maxLength={320} value={formData.email} onChange={set('email')} /></div>
                <div><label htmlFor="contact-phone" className="block text-sm font-medium text-navy-900 mb-2">Telefone / WhatsApp</label><input id="contact-phone" name="tel" type="tel" autoComplete="tel" className="input-field" required maxLength={30} value={formData.telefone} onChange={set('telefone')} /></div>
              </div>
              <div><label htmlFor="contact-subject" className="block text-sm font-medium text-navy-900 mb-2">Assunto</label><select id="contact-subject" className="input-field" value={formData.assunto} onChange={set('assunto')}><option>Comprar um imóvel</option><option>Alugar um imóvel</option><option>Anunciar meu imóvel</option><option>Outro assunto</option></select></div>
              <div><label htmlFor="contact-message" className="block text-sm font-medium text-navy-900 mb-2">Mensagem</label><textarea id="contact-message" className="input-field min-h-32 resize-y" required maxLength={10000} value={formData.mensagem} onChange={set('mensagem')} /></div>
              <label className="flex gap-3 text-sm text-warm-600 leading-relaxed"><input type="checkbox" className="mt-1 w-4 h-4 accent-navy-900 shrink-0" required checked={formData.aceite} onChange={event => setFormData(previous => ({ ...previous, aceite:event.target.checked }))} /><span>Li o <Link to="/privacidade" className="underline underline-offset-4 text-navy-900">aviso de privacidade</Link> e autorizo o contato sobre esta solicitação.</span></label>
              <button type="submit" disabled={sending} className="btn btn-primary justify-center w-full py-3.5"><Send size={17} />{sending ? 'Enviando...' : 'Enviar mensagem'}</button>
            </form>}
          </div>
        </div>
      </section>
    </main>
    <Footer />
  </>
}
