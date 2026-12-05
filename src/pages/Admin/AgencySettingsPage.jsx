import { useEffect, useState } from 'react'
import { Save, RefreshCw } from 'lucide-react'
import toast from 'react-hot-toast'
import { supabase } from '../../lib/supabase'
import { readWithDeadline } from '../../lib/readDeadline'
import { useAuth } from '../../hooks/useAuth'
import { getAgencySettings, logAuditEvent } from '../../lib/api'
import { DEMO_AGENCY, EMPTY_AGENCY, normalizeAgency, safeHttpsUrl } from '../../lib/agency'
import { ownerIntakeEnabled } from '../../lib/ownerIntakeApi'
import { getMockBrokers } from '../../lib/localAuth'
import { isCnpjFormat } from '../../lib/agencyValidation'

const CONTACT_FIELDS = [
  ['company_name','Nome de divulgação','text'], ['company_creci','CRECI do responsável / empresa','text'],
  ['company_cnpj','CNPJ (se houver)','text'], ['company_phone','Telefone principal','tel'],
  ['company_whatsapp','WhatsApp oficial','tel'], ['company_email','E-mail institucional','email'],
  ['company_address','Endereço de atendimento (se houver)','text'], ['office_hours','Horário de atendimento','text'],
]
const SOCIAL_FIELDS = [['instagram_url','Instagram'],['facebook_url','Facebook'],['linkedin_url','LinkedIn'],['youtube_url','YouTube']]
export default function AgencySettingsPage() {
  const { user, profile, isLocalMode } = useAuth()
  const [settings, setSettings] = useState({ ...EMPTY_AGENCY, require_property_moderation:true, default_commission_rate:6, lead_distribution_rule:'manual' })
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [reload, setReload] = useState(0)
  const [ownerSchema,setOwnerSchema]=useState(false)
  const [assignees,setAssignees]=useState([])
  useEffect(() => {
    let active = true
    setLoading(true)
    getAgencySettings().then(async data => {
      const supportsOwner=ownerIntakeEnabled && (isLocalMode || Object.hasOwn(data,'owner_intake_enabled'))
      let staff=[]
      if(supportsOwner) {
        if(isLocalMode)staff=[{id:profile.id,name:profile.name},...getMockBrokers().filter(row=>row.status==='active' && row.id!==profile.id)]
        else {
          const result=await readWithDeadline(supabase.from('admin_users').select('id,name').in('status',['active','approved']))
          if(result.error)throw new Error('Não foi possível carregar os responsáveis pelo atendimento.')
          staff=result.data || []
        }
      }
      if (active) { setOwnerSchema(supportsOwner);setAssignees(staff);setSettings(previous => ({ ...previous, ...(isLocalMode ? DEMO_AGENCY : {}), ...(supportsOwner?{owner_intake_enabled:isLocalMode,owner_response_hours:24,owner_default_assignee:'',owner_requests_per_hour:10}:{}), ...data })); setError('') }
    }).catch(error => { if (active) setError(error.message) }).finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [isLocalMode,reload,profile.id,profile.name])
  const change = key => event => setSettings(previous => ({ ...previous, [key]:event.target.value }))
  async function save(event) {
    event.preventDefault()
    if (saving) return
    if (settings.company_cnpj?.trim() && !isCnpjFormat(settings.company_cnpj)) {
      toast.error('Informe um CNPJ no formato de 14 posições ou deixe o campo em branco. Não use CPF.'); return
    }
    for (const [key,label] of SOCIAL_FIELDS) {
      if (settings[key] && !safeHttpsUrl(settings[key])) { toast.error('Use um endereço HTTPS válido para ' + label + '.'); return }
    }
    const rate = Number(settings.default_commission_rate)
    if (!Number.isFinite(rate) || rate < 0 || rate > 100) { toast.error('Informe uma taxa entre 0 e 100.'); return }
    const business = normalizeAgency(settings)
    const payload = { ...business, id:settings.id || '00000000-0000-0000-0000-000000000001', require_property_moderation:settings.require_property_moderation, default_commission_rate:rate, lead_distribution_rule:settings.lead_distribution_rule, updated_at:new Date().toISOString() }
    if(ownerSchema) {
      const hours=Number(settings.owner_response_hours),limit=Number(settings.owner_requests_per_hour)
      if(!Number.isInteger(hours)||hours<1||hours>168||!Number.isInteger(limit)||limit<1||limit>60){toast.error('Confira o prazo de atendimento e o limite de solicitações.');return}
      if(!isLocalMode && settings.owner_intake_enabled && !settings.owner_default_assignee && settings.lead_distribution_rule!=='round_robin'){toast.error('Escolha um responsável padrão ou configure o rodízio antes de habilitar a captação.');return}
      Object.assign(payload,{owner_intake_enabled:Boolean(settings.owner_intake_enabled),owner_response_hours:hours,owner_default_assignee:settings.owner_default_assignee || null,owner_requests_per_hour:limit})
    }
    setSaving(true)
    try {
      if (isLocalMode) localStorage.setItem('vivabelle_agency_settings',JSON.stringify(payload))
      else {
        const { data, error } = await supabase.from('agency_settings').upsert(payload).select('id').single()
        if (error || !data) throw new Error('Não foi possível salvar as configurações. Verifique seu acesso.')
      }
      setSettings(payload)
      window.dispatchEvent(new CustomEvent('vivabelle:agency-saved',{ detail:business }))
      await logAuditEvent({ userId:user.id,userName:profile.name,userRole:profile.role,action:'atualizacao_configuracoes_imobiliaria',targetType:'agency_settings',targetId:payload.id,details:{ fields:Object.keys(business) } })
      toast.success(isLocalMode ? 'Configurações salvas neste navegador.' : 'Configurações da imobiliária salvas.')
    } catch (error) { toast.error(error.message || 'Não foi possível salvar as configurações.') }
    finally { setSaving(false) }
  }
  if (loading) return <p role="status" className="p-8">Carregando configurações...</p>
  if (error) return <div role="alert" className="p-6 bg-white rounded-xl border border-warm-200"><p className="text-navy-900">{error}</p><button type="button" className="btn btn-secondary mt-4" onClick={() => setReload(value => value + 1)}><RefreshCw size={16} />Tentar novamente</button></div>
  return <div className="max-w-4xl space-y-8">
    <header><h1 className="font-serif text-3xl text-navy-900">Configurações da imobiliária</h1><p className="text-warm-600 text-sm mt-2">Dados de atendimento publicados no site e regras de trabalho do painel.</p></header>
    <form onSubmit={save} className="space-y-7">
      <section className="bg-white border border-warm-200 rounded-2xl p-6 sm:p-8 space-y-6"><h2 className="font-serif text-xl text-navy-900">Operação</h2>
        <label className="flex gap-3 items-start text-sm text-navy-900"><input type="checkbox" className="mt-1 accent-navy-900" checked={settings.require_property_moderation} onChange={event => setSettings(previous => ({ ...previous, require_property_moderation:event.target.checked }))} /><span>Exigir revisão administrativa dos anúncios dos corretores<p className="text-warm-600 mt-1">Com a revisão ativa, anúncios criados ou editados por corretores aguardam publicação pela administração.</p></span></label>
        <div className="grid sm:grid-cols-2 gap-5">
          <div><label htmlFor="commission-rate" className="block text-sm font-medium mb-2">Taxa padrão de comissão (%)</label><input id="commission-rate" type="number" min="0" max="100" step="0.01" required className="input-field" value={settings.default_commission_rate} onChange={change('default_commission_rate')} /></div>
          <div><label htmlFor="lead-rule" className="block text-sm font-medium mb-2">Distribuição de novos contatos</label><select id="lead-rule" className="input-field" value={settings.lead_distribution_rule} onChange={change('lead_distribution_rule')}><option value="manual">Atribuição manual pela administração</option><option value="round_robin">Rodízio entre corretores aprovados</option></select></div>
        </div>
      </section>
      <section className="bg-white border border-warm-200 rounded-2xl p-6 sm:p-8"><h2 className="font-serif text-xl text-navy-900 mb-6">Dados públicos de atendimento</h2><div className="grid sm:grid-cols-2 gap-5">{CONTACT_FIELDS.map(([key,label,type]) => <div key={key}><label htmlFor={'agency-' + key} className="block text-sm font-medium text-navy-900 mb-2">{label}</label><input id={'agency-' + key} type={type} maxLength={500} className="input-field" value={settings[key]} onChange={change(key)} /></div>)}</div>
        <div className="mt-5"><label htmlFor="company-about" className="block text-sm font-medium text-navy-900 mb-2">Apresentação da imobiliária</label><textarea id="company-about" maxLength={4000} className="input-field min-h-32" value={settings.company_about} onChange={change('company_about')} /></div>
        <div className="mt-5"><label htmlFor="privacy-retention" className="block text-sm font-medium text-navy-900 mb-2">Conservação de dados no aviso de privacidade</label><textarea id="privacy-retention" maxLength={4000} className="input-field min-h-24" value={settings.privacy_retention} onChange={change('privacy_retention')} /><p className="text-xs text-warm-600 mt-2">Descreva os períodos e critérios efetivamente utilizados pela operação.</p></div>
      </section>
      <section className="bg-white border border-warm-200 rounded-2xl p-6 sm:p-8"><h2 className="font-serif text-xl text-navy-900 mb-6">Redes sociais</h2><p className="text-sm text-warm-600 mb-5">Deixe em branco os canais que ainda não utiliza.</p><div className="grid sm:grid-cols-2 gap-5">{SOCIAL_FIELDS.map(([key,label]) => <div key={key}><label htmlFor={'agency-' + key} className="block text-sm font-medium text-navy-900 mb-2">{label}</label><input id={'agency-' + key} type="url" placeholder="https://" maxLength={2000} className="input-field" value={settings[key]} onChange={change(key)} /></div>)}</div></section>
      {ownerSchema && <section className="bg-white border border-warm-200 rounded-2xl p-6 space-y-5"><h2 className="font-serif text-xl text-navy-900">Atendimento de proprietários</h2>
        <label className="flex gap-3 text-sm"><input type="checkbox" checked={Boolean(settings.owner_intake_enabled)} onChange={event=>setSettings(previous=>({...previous,owner_intake_enabled:event.target.checked}))} />Receber solicitações de proprietários</label>
        <label className="block text-sm">Responsável padrão<select aria-label="Responsável padrão" className="input-field mt-2" value={settings.owner_default_assignee || ''} onChange={change('owner_default_assignee')}><option value="">{isLocalMode?'Administração da demonstração':'Selecione um responsável ou use rodízio'}</option>{assignees.map(person=><option key={person.id} value={person.id}>{person.name}</option>)}</select></label>
        <label className="block text-sm">Prazo para primeiro atendimento (horas)<input className="input-field mt-2" type="number" min="1" max="168" step="1" required value={settings.owner_response_hours} onChange={change('owner_response_hours')} /></label>
        <p className="text-xs text-warm-600">O prazo vale para novas solicitações. Um lembrete interno fica pendente ao vencer e é cancelado quando o primeiro atendimento é registrado.</p>
        <label className="block text-sm">Limite de novas solicitações por contato em uma hora<input className="input-field mt-2" type="number" min="1" max="60" step="1" required value={settings.owner_requests_per_hour} onChange={change('owner_requests_per_hour')} /></label>
      </section>}
      <button type="submit" disabled={saving} className="btn btn-primary py-3"><Save size={17} />{saving ? 'Salvando...' : 'Salvar configurações'}</button>
    </form>
  </div>
}
