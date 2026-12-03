import { useEffect,useState } from 'react'
import { Link } from 'react-router-dom'
import toast from 'react-hot-toast'
import { submitOwnerRequest } from '../lib/api'
import { OWNER_TYPES,OWNER_GOALS,ownerRequestKey,resetOwnerRequest } from '../lib/ownerIntake'
import { getOwnerIntakeStatus } from '../lib/ownerIntakeApi'

const emptyForm=()=>({name:'',phone:'',city:'',neighborhood:'',property_type:'',goal:'',contact_consent:false,website:''})
export default function OwnerIntakeForm({initialContact}) {
  const [form,setForm]=useState(()=>({...emptyForm(),name:initialContact?.name || '',phone:initialContact?.phone || ''}))
  const [sending,setSending]=useState(false)
  const [receipt,setReceipt]=useState(null)
  const [available,setAvailable]=useState(null)
  const [availabilityError,setAvailabilityError]=useState('')
  useEffect(()=>{
    let active=true
    getOwnerIntakeStatus().then(status=>{if(active)setAvailable(Boolean(status.enabled && status.ready))}).catch(error=>{if(active){setAvailable(false);setAvailabilityError(error.message)}})
    return()=>{active=false}
  },[])
  const change=key=>event=>setForm(previous=>({...previous,[key]:event.target.value}))
  async function submit(event) {
    event.preventDefault()
    if (sending) return
    setSending(true)
    try {
      const key=await ownerRequestKey(form)
      const result=await submitOwnerRequest(form,key)
      setReceipt(result)
    } catch (error) { toast.error(error.message || 'Não foi possível registrar a solicitação. Seus dados foram mantidos.') }
    finally { setSending(false) }
  }
  if (receipt) return <div className="space-y-4">
    <div role="status" className="p-5 bg-gold-50 border border-gold-200 rounded-xl text-navy-900">
      <p className="font-semibold">{receipt.local?'Solicitação salva na demonstração':'Solicitação registrada'}</p>
      <p className="text-sm mt-2">{receipt.local?'Os dados ficam neste navegador e podem ser conferidos no CRM local.':'Nossa equipe recebeu os dados para avaliar e organizar o atendimento.'}</p>
      <p className="text-xs mt-3 break-all">Protocolo: {receipt.receipt}</p>
      <p className="text-sm mt-3">O anúncio e o uso das fotos serão combinados separadamente com você.</p>
    </div>
    <button type="button" className="btn btn-secondary w-full" onClick={()=>{resetOwnerRequest();setForm(emptyForm());setReceipt(null)}}>Nova solicitação</button>
  </div>
  if(available===null)return <p role="status" className="text-sm text-warm-600">Preparando formulário...</p>
  if(!available)return <p role="status" className="text-sm text-warm-600">{availabilityError || 'As solicitações de avaliação estão temporariamente indisponíveis.'}</p>
  return <form onSubmit={submit}>
    <fieldset disabled={sending} className="flex flex-col gap-4">
      <legend className="sr-only">Solicitação de proprietário</legend>
      <input className="input-field" aria-label="Nome completo" autoComplete="name" required minLength={2} maxLength={200} placeholder="Nome completo *" value={form.name} onChange={change('name')} />
      <input className="input-field" aria-label="Telefone ou WhatsApp" autoComplete="tel" type="tel" required maxLength={30} placeholder="Telefone / WhatsApp *" value={form.phone} onChange={change('phone')} />
      <div className="grid sm:grid-cols-2 gap-4">
        <input className="input-field" aria-label="Cidade do imóvel" autoComplete="address-level2" required minLength={2} maxLength={120} placeholder="Cidade *" value={form.city} onChange={change('city')} />
        <input className="input-field" aria-label="Bairro do imóvel" required minLength={2} maxLength={160} placeholder="Bairro *" value={form.neighborhood} onChange={change('neighborhood')} />
      </div>
      <p className="text-xs text-warm-600 -mt-2">O endereço completo será solicitado quando for necessário para a avaliação.</p>
      <select className="input-field" aria-label="Tipo do imóvel" required value={form.property_type} onChange={change('property_type')}><option value="">Tipo do imóvel *</option>{Object.entries(OWNER_TYPES).map(([value,label])=><option key={value} value={value}>{label}</option>)}</select>
      <select className="input-field" aria-label="Objetivo do anúncio" required value={form.goal} onChange={change('goal')}><option value="">Seu objetivo *</option>{Object.entries(OWNER_GOALS).map(([value,label])=><option key={value} value={value}>{label}</option>)}</select>
      <div hidden aria-hidden="true"><label>Website<input name="website" tabIndex={-1} autoComplete="off" value={form.website} onChange={change('website')} /></label></div>
      <label className="flex items-start gap-3 text-xs leading-relaxed text-warm-600"><input type="checkbox" required className="mt-1 accent-navy-900 shrink-0" checked={form.contact_consent} onChange={event=>setForm(previous=>({...previous,contact_consent:event.target.checked}))} /><span>Li o <Link to="/privacidade" className="underline text-navy-900">aviso de privacidade</Link> e autorizo o contato sobre esta avaliação. Isso não autoriza publicar um anúncio ou usar fotos do imóvel.</span></label>
      <button type="submit" className="btn btn-primary w-full py-4 justify-center mt-2">{sending?'Enviando...':'Solicitar avaliação'}</button>
    </fieldset>
  </form>
}
