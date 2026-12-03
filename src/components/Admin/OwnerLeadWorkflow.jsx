import { useEffect,useState } from 'react'
import { Link } from 'react-router-dom'
import toast from 'react-hot-toast'
import { getOwnerWorkflow,updateOwnerFollowup } from '../../lib/ownerIntakeApi'
import { OWNER_TYPES,OWNER_GOALS } from '../../lib/ownerIntake'

export function OwnerLeadBadge({summary}) {
  return <div className="space-y-1"><span className="badge bg-navy-50 text-navy-900">Proprietário</span>{summary && <p className="text-xs text-warm-600">{summary.attended_at?'Primeiro atendimento registrado':'Primeiro contato até '+new Date(summary.due_at).toLocaleString('pt-BR',{dateStyle:'short',timeStyle:'short'})}</p>}</div>
}

export default function OwnerLeadWorkflow({lead,profile,isAdmin,onChanged}) {
  const leadId=lead.id
  const [request,setRequest]=useState(null)
  const [notice,setNotice]=useState(null)
  const [error,setError]=useState('')
  const [reload,setReload]=useState(0)
  const [draft,setDraft]=useState('')
  const [contactNote,setContactNote]=useState('')
  const [contactConfirmed,setContactConfirmed]=useState(false)
  const [authorization,setAuthorization]=useState({advertising:false,photos:false})
  const [evidence,setEvidence]=useState({advertising:'',photos:''})
  const [saving,setSaving]=useState(false)
  const [now,setNow]=useState(()=>Date.now())
  useEffect(()=>{const timer=setInterval(()=>setNow(Date.now()),60000);return()=>clearInterval(timer)},[])
  useEffect(()=>{
    let active=true
    getOwnerWorkflow({id:leadId}).then(data=>{
      if (!active) return
      if (!data.request || !data.notice) throw new Error('Dados do atendimento ainda não disponíveis.')
      setRequest(data.request);setNotice(data.notice);setDraft(data.request.response_draft)
      setAuthorization({advertising:data.request.advertising_authorized,photos:data.request.photos_authorized})
      setEvidence({advertising:data.request.advertising_evidence || '',photos:data.request.photos_evidence || ''})
    }).catch(failure=>{if(active)setError(failure.message)})
    return()=>{active=false}
  },[leadId,reload])
  async function save(action,text,granted) {
    if (saving) return
    setSaving(true)
    try {
      const updated=await updateOwnerFollowup(lead,action,text,granted,profile)
      setRequest(updated)
      toast.success(action==='attend'?'Atendimento registrado; lembrete cancelado.':action==='draft'?'Rascunho revisado e salvo. Nenhuma mensagem enviada.':'Autorização registrada.')
      await onChanged?.()
    } catch(failure) {toast.error(failure.message || 'Não foi possível registrar a alteração.')}
    finally {setSaving(false)}
  }
  if(error)return <section role="alert" className="p-4 rounded-xl border border-warm-200 bg-warm-50 text-sm"><p>{error}</p><button type="button" className="btn btn-secondary mt-3 text-xs" onClick={()=>{setRequest(null);setError('');setReload(value=>value+1)}}>Tentar carregar atendimento</button></section>
  if(!request)return <p role="status" className="text-sm text-warm-600">Carregando atendimento do proprietário...</p>
  const overdue=request.reminder_status==='scheduled' && new Date(request.due_at).getTime()<=now
  return <section className="space-y-5 border-t border-warm-200 pt-5">
    <h3 className="font-serif text-xl text-navy-900">Atendimento do proprietário</h3>
    {notice && <p className="text-xs text-navy-900 bg-navy-50 border border-warm-200 rounded-lg p-3">Aviso interno: solicitação de proprietário recebida.</p>}
    <dl className="grid grid-cols-2 gap-3 text-xs text-warm-700"><div><dt className="font-semibold text-navy-900">Localização</dt><dd>{request.neighborhood}, {request.city}</dd></div><div><dt className="font-semibold text-navy-900">Imóvel e objetivo</dt><dd>{OWNER_TYPES[request.property_type]} · {OWNER_GOALS[request.goal]}</dd></div></dl>
    <div role="status" className={'rounded-xl border p-3 text-sm '+(overdue?'bg-amber-50 border-amber-300 text-amber-900':'bg-warm-50 border-warm-200 text-navy-900')}>
      {request.reminder_status==='cancelled'?'Lembrete cancelado: primeiro atendimento registrado.':overdue?'Lembrete: primeiro atendimento ainda pendente.':'Lembrete agendado para '+new Date(request.due_at).toLocaleString('pt-BR',{dateStyle:'short',timeStyle:'short'})}
    </div>
    <form onSubmit={event=>{event.preventDefault();save('draft',draft)}}>
      <fieldset disabled={saving} className="space-y-3"><label className="block text-xs font-semibold text-navy-900">Primeira resposta em rascunho<textarea aria-label="Primeira resposta em rascunho" className="input-field mt-2 min-h-40 text-sm" value={draft} onChange={event=>setDraft(event.target.value)} maxLength={5000} required /></label><p className="text-xs text-warm-600">Revise o texto antes de usar o canal de atendimento. Salvar este rascunho não envia mensagens.</p><button className="btn btn-secondary text-xs">Salvar rascunho revisado</button></fieldset>
    </form>
    {!request.attended_at ? <form onSubmit={event=>{event.preventDefault();if(contactConfirmed)save('attend',contactNote)}}><fieldset disabled={saving} className="space-y-3"><label className="block text-xs font-semibold text-navy-900">Registro do primeiro atendimento<textarea aria-label="Registro do primeiro atendimento" className="input-field mt-2 text-sm" value={contactNote} onChange={event=>setContactNote(event.target.value)} minLength={5} maxLength={5000} required /></label><label className="flex gap-2 text-xs text-warm-600"><input type="checkbox" required checked={contactConfirmed} onChange={event=>setContactConfirmed(event.target.checked)} />Confirmo que o primeiro atendimento foi realizado por um canal autorizado.</label><button className="btn btn-primary text-xs" disabled={!request.draft_reviewed_at || !contactConfirmed}>Registrar primeiro atendimento</button></fieldset></form>
      : <p className="text-xs text-warm-600">Atendimento registrado em {new Date(request.attended_at).toLocaleString('pt-BR')}. {request.attendance_note}</p>}
    <div className="space-y-4"><h4 className="text-sm font-semibold text-navy-900">Autorizações do proprietário</h4><p className="text-xs text-warm-600">A solicitação de avaliação autoriza somente o contato. Publicação e uso de fotos dependem de autorizações separadas e revisão da administração.</p>
      {['advertising','photos'].map(kind=><div key={kind} className="border border-warm-200 rounded-xl p-3 space-y-2"><p className="text-xs text-navy-900 font-semibold">{kind==='advertising'?'Anúncio':'Uso de fotos'}: {request[kind+'_authorized']?'autorizado':'sem autorização registrada'}</p>
        {isAdmin && <form onSubmit={event=>{event.preventDefault();save(kind,evidence[kind],authorization[kind])}}><fieldset disabled={saving} className="space-y-3"><label className="flex gap-2 text-xs"><input type="checkbox" checked={authorization[kind]} onChange={event=>setAuthorization(previous=>({...previous,[kind]:event.target.checked}))} />{kind==='advertising'?'Autorização para anunciar conferida':'Autorização para usar fotos conferida'}</label><label className="block text-xs">{kind==='advertising'?'Evidência da autorização de anúncio':'Evidência da autorização de fotos'}<textarea aria-label={kind==='advertising'?'Evidência da autorização de anúncio':'Evidência da autorização de fotos'} className="input-field mt-2 text-xs" required minLength={5} maxLength={2000} value={evidence[kind]} onChange={event=>setEvidence(previous=>({...previous,[kind]:event.target.value}))} /></label><button className="btn btn-secondary text-xs">{kind==='advertising'?'Registrar autorização de anúncio':'Registrar autorização de fotos'}</button></fieldset></form>}
      </div>)}
      {request.advertising_authorized && request.photos_authorized && <Link className="btn btn-secondary text-xs" to={'/admin/properties/new?ownerLead='+encodeURIComponent(lead.id)}>Preparar anúncio para revisão</Link>}
      <p className="text-xs text-warm-600">Nenhum anúncio ou lançamento de comissão é criado automaticamente.</p>
    </div>
  </section>
}
