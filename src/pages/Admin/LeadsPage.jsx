import { useCallback, useEffect, useRef, useState } from 'react'
import { supabase } from '../../lib/supabase'
import { readWithDeadline } from '../../lib/readDeadline'
import { useAuth } from '../../hooks/useAuth'
import { logAuditEvent } from '../../lib/api'
import { getMockLeads, getMockBrokers, updateLocalLead } from '../../lib/localAuth'
import { 
  Kanban as KanbanIcon, 
  List, 
  Phone, 
  Mail, 
  MessageCircle, 
  Clock, 
  Building2, 
  AlertTriangle, 
  X, 
} from 'lucide-react'
import toast from 'react-hot-toast'
import Modal from '../../components/Modal'
import OwnerLeadWorkflow,{OwnerLeadBadge} from '../../components/Admin/OwnerLeadWorkflow'
import LoadError from '../../components/Admin/LoadError'
import { getOwnerSummaries,updateOwnerCrm } from '../../lib/ownerIntakeApi'
import {LeadConflictError,updateLeadRecord} from '../../lib/leadUpdates'

const KANBAN_COLUMNS = [
  { id: 'novo', title: 'Novo', color: 'border-blue-500 bg-blue-50 text-blue-900' },
  { id: 'em_contato', title: 'Em Contato', color: 'border-amber-500 bg-amber-50 text-amber-900' },
  { id: 'visita_agendada', title: 'Visita Agendada', color: 'border-purple-500 bg-purple-50 text-purple-900' },
  { id: 'proposta', title: 'Proposta', color: 'border-indigo-500 bg-indigo-50 text-indigo-900' },
  { id: 'fechado', title: 'Fechado / Ganho', color: 'border-emerald-500 bg-emerald-50 text-emerald-900' },
  { id: 'perdido', title: 'Perdido', color: 'border-red-500 bg-red-50 text-red-900' },
]

class LeadWritePendingError extends Error {}

export default function LeadsPage() {
  const { user, profile, isAdmin, isLocalMode } = useAuth()
  const profileId = profile?.id
  const currentUserId = user?.id
  const [leads, setLeads] = useState([])
  const [brokers, setBrokers] = useState([])
  const [ownerSummaries,setOwnerSummaries] = useState([])
  const [clock,setClock] = useState(()=>Date.now())
  useEffect(()=>{const timer=setInterval(()=>setClock(Date.now()),60000);return()=>clearInterval(timer)},[])
  const [loading, setLoading] = useState(true)
  const [loadError,setLoadError] = useState('')
  const [conflicts,setConflicts] = useState({})
  const [viewMode, setViewMode] = useState('kanban') // 'kanban' | 'list'

  // Modais de ação
  const [selectedLead, setSelectedLead] = useState(null)
  const [lossDialog,setLossDialog] = useState(null)
  const lossModalOpen=Boolean(lossDialog)
  const lossReason=lossDialog?.reason || ''
  const [noteDrafts,setNoteDrafts] = useState({})
  const newNote=selectedLead ? noteDrafts[selectedLead.id] || '' : ''
  const conflict=selectedLead ? Boolean(conflicts[selectedLead.id]) : Object.keys(conflicts).length>0
  const pendingWrites=useRef(new Set())
  const [pendingLeadIds,setPendingLeadIds]=useState(new Set())
  const loadState=useRef({active:false,generation:0,mutations:0})

  async function saveLead(leadId, changes) {
    if(pendingWrites.current.has(leadId))throw new LeadWritePendingError()
    pendingWrites.current.add(leadId)
    loadState.current.mutations++
    setPendingLeadIds(new Set(pendingWrites.current))
    try{
      const current=leads.find(lead=>lead.id===leadId)
      if(conflicts[leadId])throw new LeadConflictError()
      if(current?.origin==='owner')return await updateOwnerCrm(current,changes)
      if (isLocalMode) {
        updateLocalLead(leadId, changes)
        return
      }
      return await updateLeadRecord(supabase,current,changes)
    }finally{
      loadState.current.mutations++
      pendingWrites.current.delete(leadId)
      setPendingLeadIds(new Set(pendingWrites.current))
    }
  }

  function reportSaveError(error,message,leadId) {
    if(error instanceof LeadWritePendingError)return
    if(error instanceof LeadConflictError){setConflicts(previous=>({...previous,[leadId]:true}));toast.error(error.message)}
    else toast.error(message)
  }

  const applyLoadedLeads=useCallback((rows,summaries)=>{
    const visibleIds=new Set(rows.map(row=>String(row.id)))
    setLeads(rows)
    setOwnerSummaries(summaries)
    setSelectedLead(previous=>previous ? rows.find(row=>row.id===previous.id) || null : null)
    // Rascunhos ficam só em memória e apenas para contatos ainda acessíveis.
    setNoteDrafts(previous=>Object.fromEntries(Object.entries(previous).filter(([id])=>visibleIds.has(id))))
    setLossDialog(previous=>previous && visibleIds.has(String(previous.leadId)) ? previous : null)
    setConflicts({})
  },[])

  const fetchLeadsAndBrokers = useCallback(async () => {
    const state=loadState.current
    if(!state.active)return
    const generation=++state.generation
    const isCurrent=()=>state.active&&state.generation===generation
    setLoading(true)
    setLoadError('')
    try {
      while(isCurrent()){
        const mutations=state.mutations
        try{
          let rows,staff=[]
          if (isLocalMode) {
            rows=getMockLeads(isAdmin ? null : profileId)
            if(isAdmin)staff=getMockBrokers().filter(b=>b.status==='active')
          }else{
            if(isAdmin){
              const {data,error}=await readWithDeadline(supabase.from('admin_users').select('id, name, email, creci').in('status',['active','approved']))
              if(error)throw error
              if(!isCurrent())return
              staff=data || []
            }
            let query=supabase.from('leads').select('*').order('created_at',{ascending:false})
            if(!isAdmin&&currentUserId)query=query.eq('broker_id',currentUserId)
            const {data,error}=await readWithDeadline(query)
            if(error)throw error
            rows=data || []
          }
          if(!isCurrent())return
          const summaries=await getOwnerSummaries(rows)
          if(!isCurrent())return
          // Uma gravação iniciada/concluída durante a leitura exige dados novos.
          // Não compare timestamps truncados nem reponha um snapshot antigo.
          if(state.mutations!==mutations)continue
          applyLoadedLeads(rows,summaries)
          if(isAdmin)setBrokers(staff)
          return
        }catch(err){
          if(!isCurrent())return
          if(state.mutations!==mutations)continue
          console.error('Error fetching leads:',err)
          setLoadError('Não foi possível carregar o funil de leads. Tente novamente.')
          toast.error('Erro ao carregar leads.')
          return
        }
      }
    } finally {
      if(isCurrent())setLoading(false)
    }
  }, [isLocalMode, isAdmin, profileId, currentUserId,applyLoadedLeads])

  useEffect(() => {
    const state=loadState.current
    state.active=true
    void fetchLeadsAndBrokers()
    return()=>{state.active=false;state.generation++}
  }, [fetchLeadsAndBrokers])

  // Mover status do Lead
  async function handleStatusChange(lead, newStatus) {
    if (newStatus === 'perdido') {
      // Abre modal obrigatório de motivo de perda
      setSelectedLead(lead)
      setLossDialog({leadId:lead.id,reason:'',key:crypto.randomUUID()})
      return
    }

    await applyStatusUpdate(lead.id, newStatus)
  }

  async function applyStatusUpdate(leadId, newStatus, reason = null) {
    try {
      const currentLead = leads.find(l => l.id === leadId)
      const newHistoryEntry = {
        date: new Date().toISOString(),
        status: newStatus,
        by: profile?.name || 'Corretor',
        note: reason ? `Motivo de perda: ${reason}` : `Alterado para ${newStatus}`
      }

      const updatedHistory = [...(currentLead?.history || []), newHistoryEntry]

      const saved=await saveLead(leadId, {
          status: newStatus,
          loss_reason: reason,
          history: updatedHistory,
          updated_at: new Date().toISOString()
        })

      toast.success(`Lead movido para "${KANBAN_COLUMNS.find(c => c.id === newStatus)?.title}"`)
      setLeads(prev => prev.map(l => l.id === leadId ? saved || { ...l, status: newStatus, loss_reason: reason, history: updatedHistory } : l))

      setSelectedLead(prev => prev?.id===leadId ? saved || { ...prev, status: newStatus, loss_reason: reason, history: updatedHistory } : prev)

      // Auditoria
      await logAuditEvent({
        userId: user?.id,
        userName: profile?.name,
        userRole: profile?.role,
        action: 'alteracao_status_lead',
        targetType: 'leads',
        targetId: leadId,
        details: { newStatus, reason }
      })
      return true
    } catch (err) {
      if(err instanceof LeadWritePendingError)return false
      console.error(err)
      reportSaveError(err,'Erro ao atualizar status do lead.',leadId)
      return false
    }
  }

  // Confirmar motivo de perda
  const handleConfirmLoss = async (e) => {
    e.preventDefault()
    const submitted=lossDialog
    if(!submitted)return
    if (!lossReason.trim()) {
      toast.error('Informe o motivo da perda do lead.')
      return
    }

    const saved = await applyStatusUpdate(submitted.leadId, 'perdido', submitted.reason)
    if (!saved) return
    // Uma resposta antiga não fecha uma nova janela nem descarta texto alterado.
    setLossDialog(current=>current?.key===submitted.key && current.reason===submitted.reason ? null : current)
  }

  // Adicionar anotação interna no lead
  const handleAddNote = async (leadId) => {
    const submitted=noteDrafts[leadId] || ''
    if (!submitted.trim()) return
    try {
      const currentLead = leads.find(l => l.id === leadId)
      const newHistoryEntry = {
        date: new Date().toISOString(),
        by: profile?.name || 'Corretor',
        note: submitted.trim()
      }
      const updatedHistory = [...(currentLead?.history || []), newHistoryEntry]

      const saved=await saveLead(leadId, { history: updatedHistory })

      toast.success('Anotação registrada com sucesso!')
      setLeads(prev => prev.map(l => l.id === leadId ? saved || { ...l, history: updatedHistory } : l))
      setSelectedLead(prev => prev?.id===leadId ? saved || { ...prev, history: updatedHistory } : prev)
      setNoteDrafts(previous=>{
        if(previous[leadId]!==submitted)return previous
        const next={...previous}
        delete next[leadId]
        return next
      })
    } catch (err) {
      reportSaveError(err,'Erro ao salvar anotação.',leadId)
    }
  }

  // Reatribuir lead para outro corretor (Admin)
  const handleReassign = async (leadId, brokerId) => {
    try {
      const targetBroker = brokers.find(b => b.id === brokerId)
      const saved=await saveLead(leadId, { broker_id: brokerId || null })
      setLeads(rows=>rows.map(row=>row.id===leadId ? saved || {...row,broker_id:brokerId || null} : row))
      setSelectedLead(prev => prev?.id === leadId ? saved || { ...prev, broker_id: brokerId || null } : prev)

      toast.success(`Lead reatribuído para ${targetBroker?.name || 'novo corretor'}`)
      fetchLeadsAndBrokers()
    } catch (err) {
      reportSaveError(err,'Erro ao reatribuir lead.',leadId)
    }
  }

  // Gerar link formatado do WhatsApp com mensagem inicial
  const conflictNotice=conflict ? <div role="alert" className="p-4 rounded-xl border border-amber-200 bg-amber-50 text-sm text-amber-900 space-y-3">
    <p>O lead mudou ou não está mais disponível. O texto digitado foi mantido. Atualize os dados e revise antes de tentar novamente.</p>
    <button type="button" disabled={loading} onClick={fetchLeadsAndBrokers} className="btn btn-secondary text-xs">Atualizar dados do funil</button>
  </div> : null
  const getWhatsAppLink = (lead) => {
    const cleanPhone = String(lead.phone || '').replace(/\D/g, '')
    const phone = cleanPhone.startsWith('55') && cleanPhone.length > 11 ? cleanPhone : `55${cleanPhone}`
    const brokerName = profile?.name || 'Viva Belle Imobiliária'
    const propertyRef = lead.property_title ? ` a respeito do imóvel "${lead.property_title}"` : ''
    const msg = `Olá, ${lead.name}! Sou ${brokerName}, consultor da Viva Belle Imobiliária. Vi seu contato${propertyRef} e estou à disposição para lhe atender. Como posso te ajudar hoje?`
    return `https://wa.me/${phone}?text=${encodeURIComponent(msg)}`
  }

  return (
    <div className="space-y-6">
      {/* Header da Página */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="font-serif text-3xl font-bold text-navy-900">Funil de Leads (CRM)</h1>
          <p className="text-warm-500 text-sm mt-0.5">
            Gerencie o ciclo de atendimento, propostas e conversão dos clientes interessados nos imóveis.
          </p>
        </div>

        <div className="flex items-center gap-2 bg-white p-1 rounded-xl border border-warm-200 shadow-sm">
          <button
            onClick={() => setViewMode('kanban')}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
              viewMode === 'kanban' ? 'bg-gold-500 text-navy-950 shadow-sm' : 'text-warm-600 hover:text-navy-900'
            }`}
          >
            <KanbanIcon size={14} /> Kanban
          </button>
          <button
            onClick={() => setViewMode('list')}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
              viewMode === 'list' ? 'bg-gold-500 text-navy-950 shadow-sm' : 'text-warm-600 hover:text-navy-900'
            }`}
          >
            <List size={14} /> Lista
          </button>
        </div>
      </div>

      {!loading && !loadError && ownerSummaries.some(summary=>summary && summary.reminder_status==='scheduled' && !summary.attended_at && new Date(summary.due_at).getTime()<=clock) && <p role="status" className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-sm">Há proprietários aguardando o primeiro atendimento após o prazo. Abra a ficha para revisar a resposta e registrar o contato realizado.</p>}
      {/* Conteúdo Principal: Visualização Kanban */}
      {!selectedLead && conflictNotice}
      {loading ? (
        <div className="p-16 text-center text-warm-500 bg-white rounded-2xl border border-warm-200">
          <div className="w-8 h-8 border-4 border-gold-500 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
          Carregando funil de oportunidades...
        </div>
      ) : loadError ? (
        <LoadError message={loadError} onRetry={fetchLeadsAndBrokers} />
      ) : viewMode === 'kanban' ? (
        <div className="grid grid-flow-col auto-cols-[280px] gap-4 items-start overflow-x-auto pb-4">
          {KANBAN_COLUMNS.map(col => {
            const columnLeads = leads.filter(l => (l.status || 'novo') === col.id)
            return (
              <div key={col.id} className="bg-warm-100/70 rounded-2xl p-3 border border-warm-200 flex flex-col min-w-[260px] max-h-[80vh] flex-1">
                {/* Header da Coluna */}
                <div className="flex justify-between items-center mb-3 px-1">
                  <div className="flex items-center gap-2">
                    <span className={`w-2.5 h-2.5 rounded-full ${col.id === 'fechado' ? 'bg-emerald-500' : col.id === 'perdido' ? 'bg-red-500' : 'bg-gold-500'}`} />
                    <h3 className="font-semibold text-xs uppercase tracking-wider text-navy-900">
                      {col.title}
                    </h3>
                  </div>
                  <span className="bg-white text-navy-900 text-[11px] font-bold px-2 py-0.5 rounded-full border border-warm-200">
                    {columnLeads.length}
                  </span>
                </div>

                {/* Cards da Coluna */}
                <div className="space-y-3 overflow-y-auto pr-1 flex-1">
                  {columnLeads.length === 0 ? (
                    <div className="p-4 text-center text-xs text-warm-400 italic bg-white/50 rounded-xl border border-dashed border-warm-200">
                      Nenhum lead
                    </div>
                  ) : (
                    columnLeads.map(lead => (
                      <div
                        key={lead.id}
                        onClick={() => setSelectedLead(lead)}
                        className="bg-white p-4 rounded-xl shadow-sm border border-warm-200 hover:shadow-md hover:border-gold-300 transition cursor-pointer space-y-3 group"
                      >
                        <div className="flex justify-between items-start">
                          <h4 className="min-w-0 flex-1 font-semibold text-sm text-navy-900 group-hover:text-gold-700 transition">
                            <button type="button" title={`Abrir ficha de ${lead.name}`} onClick={event=>{event.stopPropagation();setSelectedLead(lead)}} className="block min-h-11 w-full text-left truncate rounded-sm">{lead.name}</button>
                          </h4>
                          <span className="text-[10px] text-warm-400">
                            {new Date(lead.created_at).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })}
                          </span>
                        </div>

                        {lead.origin==='owner' && <OwnerLeadBadge summary={ownerSummaries.find(row=>row?.lead_id===lead.id)} />}
                        {lead.property_title && (
                          <div className="flex items-center gap-1.5 text-xs text-warm-600 bg-warm-50 p-1.5 rounded-lg">
                            <Building2 size={13} className="text-gold-500 shrink-0" />
                            <span className="truncate">{lead.property_title}</span>
                          </div>
                        )}

                        <p className="text-xs text-warm-500 line-clamp-2">
                          {lead.message || lead.subject || 'Interessado em agendar visita.'}
                        </p>

                        {/* Botões de Ação Rápida */}
                        <div className="pt-2 border-t border-warm-100 flex items-center justify-between">
                          {lead.origin!=='owner' && <a
                            href={getWhatsAppLink(lead)}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={e => e.stopPropagation()}
                            className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 px-2.5 py-1 rounded-lg transition"
                          >
                            <MessageCircle size={13} /> WhatsApp
                          </a>}

                          <select
                            aria-label={`Situação de ${lead.name}`}
                            disabled={pendingLeadIds.has(lead.id)||!!conflicts[lead.id]}
                            value={lead.status || 'novo'}
                            onChange={e => {
                              e.stopPropagation()
                              handleStatusChange(lead, e.target.value)
                            }}
                            onClick={e => e.stopPropagation()}
                            className="text-[10px] font-semibold bg-warm-50 border border-warm-200 rounded-lg px-2 py-1 outline-none text-navy-900 cursor-pointer"
                          >
                            {KANBAN_COLUMNS.map(c => (
                              <option key={c.id} value={c.id}>{c.title}</option>
                            ))}
                          </select>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )
          })}
        </div>
      ) : (
        /* Visualização em Lista */
        <div className="bg-white rounded-2xl shadow-sm border border-warm-200 overflow-hidden">
          <div className="divide-y divide-warm-200">
            {leads.map(lead => (
              <div
                key={lead.id}
                onClick={() => setSelectedLead(lead)}
                className="p-5 hover:bg-warm-50 transition cursor-pointer flex flex-col md:flex-row justify-between items-start md:items-center gap-4"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-3">
                    <h3 className="min-w-0 font-semibold text-navy-900 text-base"><button type="button" title={`Abrir ficha de ${lead.name}`} onClick={event=>{event.stopPropagation();setSelectedLead(lead)}} className="block min-h-11 w-full text-left truncate rounded-sm hover:text-gold-700">{lead.name}</button></h3>
                    <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                      lead.status === 'fechado' ? 'bg-emerald-100 text-emerald-800' :
                      lead.status === 'perdido' ? 'bg-red-100 text-red-800' :
                      'bg-gold-100 text-gold-800'
                    }`}>
                      {KANBAN_COLUMNS.find(c => c.id === lead.status)?.title || lead.status}
                    </span>
                  </div>
                  {lead.origin==='owner' && <OwnerLeadBadge summary={ownerSummaries.find(row=>row?.lead_id===lead.id)} />}
                  <div className="flex flex-wrap gap-4 text-xs text-warm-500 mt-1.5">
                    <span className="flex items-center gap-1"><Phone size={13} /> {lead.phone}</span>
                    {lead.email && <span className="flex items-center gap-1"><Mail size={13} /> {lead.email}</span>}
                    {lead.property_title && (
                      <span className="flex items-center gap-1 font-medium text-navy-800">
                        <Building2 size={13} /> {lead.property_title}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-3 shrink-0" onClick={e => e.stopPropagation()}>
                  {lead.origin!=='owner' && <a
                    href={getWhatsAppLink(lead)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn-secondary text-xs gap-1.5 bg-emerald-50 text-emerald-800 hover:bg-emerald-100 border-emerald-200 py-2"
                  >
                    <MessageCircle size={14} className="text-emerald-600" /> WhatsApp
                  </a>}

                  <select
                    aria-label={`Situação de ${lead.name}`}
                    disabled={pendingLeadIds.has(lead.id)||!!conflicts[lead.id]}
                    value={lead.status || 'novo'}
                    onChange={e => handleStatusChange(lead, e.target.value)}
                    className="input-field text-xs py-2 bg-white"
                  >
                    {KANBAN_COLUMNS.map(c => (
                      <option key={c.id} value={c.id}>{c.title}</option>
                    ))}
                  </select>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Drawer / Modal de Detalhes do Lead */}
      {selectedLead && !lossModalOpen && (
        <Modal label="Ficha do lead" onClose={() => setSelectedLead(null)} className="m-0 ml-auto max-w-lg w-full h-[100dvh] max-h-none backdrop:bg-black/40">
          <div className="bg-white w-full min-h-full shadow-2xl p-6 sm:p-8 overflow-y-auto flex flex-col justify-between">
            <div className="space-y-6">
              <div className="flex justify-between items-start pb-4 border-b border-warm-200">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-gold-700">
                    Ficha do Lead & Histórico
                  </span>
                  <h2 className="font-serif text-2xl font-bold text-navy-900 mt-0.5">
                    {selectedLead.name}
                  </h2>
                </div>
                <button
                  aria-label="Fechar ficha do lead"
                  onClick={() => setSelectedLead(null)}
                  className="p-1 rounded-lg hover:bg-warm-100 text-warm-500"
                >
                  <X size={20} />
                </button>
              </div>

              {/* Contatos */}
              {conflictNotice}
              <div className="space-y-2 text-sm bg-warm-50 p-4 rounded-xl border border-warm-200">
                <div className="flex items-center justify-between">
                  <span className="text-warm-500 text-xs">Telefone / WhatsApp:</span>
                  {selectedLead.origin==='owner' ? <span className="font-semibold text-navy-900">{selectedLead.phone}</span> : <a href={getWhatsAppLink(selectedLead)} target="_blank" rel="noopener noreferrer" className="font-semibold text-emerald-700 hover:underline flex items-center gap-1">
                    <MessageCircle size={14} /> {selectedLead.phone}
                  </a>}
                </div>
                {selectedLead.email && (
                  <div className="flex items-center justify-between">
                    <span className="text-warm-500 text-xs">E-mail:</span>
                    <span className="font-semibold text-navy-900">{selectedLead.email}</span>
                  </div>
                )}
                {selectedLead.property_title && (
                  <div className="flex items-center justify-between pt-2 border-t border-warm-200">
                    <span className="text-warm-500 text-xs">Imóvel de Interesse:</span>
                    <span className="font-semibold text-navy-900 text-right">{selectedLead.property_title}</span>
                  </div>
                )}
              </div>

              {/* Mensagem Inicial */}
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-navy-900 mb-2">Mensagem do Cliente</h4>
                <div className="bg-warm-100/50 p-3.5 rounded-xl text-xs text-warm-700 leading-relaxed border border-warm-200">
                  {selectedLead.message || selectedLead.subject || 'Sem mensagem adicional enviada.'}
                </div>
              </div>

              {/* Reatribuição para Admin */}
              {isAdmin && brokers.length > 0 && (
                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-navy-900 mb-2">Corretor Responsável</h4>
                  <select
                    aria-label="Corretor responsável"
                    disabled={pendingLeadIds.has(selectedLead.id)||!!conflicts[selectedLead.id]}
                    value={selectedLead.broker_id || ''}
                    onChange={e => handleReassign(selectedLead.id, e.target.value)}
                    className="input-field text-xs bg-white"
                  >
                    {selectedLead.origin!=='owner' && <option value="">Não atribuído (Disponível)</option>}
                    {selectedLead.broker_id && !brokers.some(b=>b.id===selectedLead.broker_id) && <option value={selectedLead.broker_id}>Responsável atual</option>}
                    {brokers.map(b => (
                      <option key={b.id} value={b.id}>{b.name} ({b.creci ? `CRECI ${b.creci}` : 'CRECI não informado'})</option>
                    ))}
                  </select>
                </div>
              )}

              {selectedLead.origin==='owner' && <OwnerLeadWorkflow key={selectedLead.id} lead={selectedLead} profile={profile} isAdmin={isAdmin} onChanged={fetchLeadsAndBrokers} />}
              {/* Histórico e Linha do Tempo */}
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-navy-900 mb-3 flex items-center gap-1.5">
                  <Clock size={14} className="text-gold-500" /> Histórico de Interações
                </h4>
                <div className="space-y-3">
                  {(selectedLead.history || []).map((entry, idx) => (
                    <div key={idx} className="bg-warm-50 p-3 rounded-xl border border-warm-200 text-xs">
                      <div className="flex justify-between items-center text-warm-400 mb-1">
                        <span className="font-semibold text-navy-800">{entry.by || 'Sistema'}</span>
                        <span>{new Date(entry.date).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}</span>
                      </div>
                      <p className="text-warm-700">{entry.note}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Adicionar Anotação */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-navy-900 mb-2">
                  Adicionar Nova Anotação
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    aria-label="Adicionar nova anotação"
                    maxLength={5000}
                    value={newNote}
                    onChange={e => {const note=e.target.value;const id=selectedLead.id;setNoteDrafts(previous=>({...previous,[id]:note}))}}
                    placeholder="Ex: Cliente prefere visitas no sábado de manhã..."
                    className="input-field text-xs"
                    onKeyDown={e => e.key === 'Enter' && handleAddNote(selectedLead.id)}
                  />
                  <button
                    onClick={() => handleAddNote(selectedLead.id)}
                    disabled={pendingLeadIds.has(selectedLead.id)||!!conflicts[selectedLead.id]}
                    aria-busy={pendingLeadIds.has(selectedLead.id)}
                    className="btn btn-primary text-xs py-2 px-4 shrink-0"
                  >
                    Salvar
                  </button>
                </div>
              </div>
            </div>

            {selectedLead.origin!=='owner' && <div className="pt-6 border-t border-warm-200 flex gap-3">
              <a
                href={getWhatsAppLink(selectedLead)}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-primary flex-1 justify-center gap-2 py-3 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold"
              >
                <MessageCircle size={16} /> Iniciar Conversa no WhatsApp
              </a>
            </div>}
          </div>
        </Modal>
      )}

      {/* Modal Obrigatório: Motivo de Perda do Lead */}
      {lossModalOpen && selectedLead && (
        <Modal label="Motivo da perda do lead" onClose={() => setLossDialog(null)} className="max-w-md w-[calc(100%_-_2rem)] max-h-[90dvh] overflow-y-auto rounded-3xl backdrop:bg-black/50">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-md w-full shadow-2xl border border-warm-200">
            <div className="w-12 h-12 bg-red-50 text-red-600 rounded-2xl flex items-center justify-center mb-4">
              <AlertTriangle size={24} />
            </div>

            <h3 className="font-serif text-2xl font-bold text-navy-900 mb-2">
              Motivo da Perda do Lead
            </h3>
            <p className="text-warm-600 text-xs leading-relaxed mb-6">
              Para qualificação de mercado e estatísticas de vendas, informe o motivo pelo qual a negociação com <strong>{selectedLead.name}</strong> não prosperou:
            </p>

            <form onSubmit={handleConfirmLoss} className="space-y-4">
              {conflictNotice}
              <div>
                <label className="block text-xs font-semibold text-navy-900 mb-1.5">
                  Selecione ou descreva o motivo *
                </label>
                <select
                  aria-label="Motivo da perda do contato"
                  value={lossReason}
                  onChange={e => {const reason=e.target.value;setLossDialog(previous=>previous ? {...previous,reason} : previous)}}
                  className="input-field mb-2 text-xs"
                >
                  <option value="">Selecione um motivo...</option>
                  <option value="Comprou imóvel com outra imobiliária">Comprou imóvel com outra imobiliária</option>
                  <option value="Preço acima da capacidade financeira / Sem aprovação de crédito">Preço acima da capacidade financeira / Sem aprovação de crédito</option>
                  <option value="Desistiu da compra no momento">Desistiu da compra no momento</option>
                  <option value="Não respondeu às tentativas de contato">Não respondeu às tentativas de contato</option>
                  <option value="Procurando imóvel em outra cidade fora do Vale">Procurando imóvel em outra cidade fora do Vale</option>
                  <option value="Imóvel não atendia especificações (vagas/área/lazer)">Imóvel não atendia especificações</option>
                </select>

                <textarea
                  rows={3}
                  aria-label="Descrição do motivo de perda"
                  maxLength={5000}
                  value={lossReason}
                  onChange={e => {const reason=e.target.value;setLossDialog(previous=>previous ? {...previous,reason} : previous)}}
                  placeholder="Ou detalhe outro motivo com suas próprias palavras..."
                  className="input-field text-xs"
                  required
                />
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setLossDialog(null)}
                  className="btn btn-secondary flex-1 justify-center text-xs py-2.5"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={pendingLeadIds.has(selectedLead.id)||!!conflicts[selectedLead.id]}
                  className="btn btn-primary flex-1 justify-center text-xs py-2.5 bg-red-600 hover:bg-red-700 text-white"
                >
                  Confirmar Perda
                </button>
              </div>
            </form>
          </div>
        </Modal>
      )}
    </div>
  )
}
