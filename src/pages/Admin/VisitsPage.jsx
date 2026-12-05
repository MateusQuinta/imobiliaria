import { useCallback, useEffect, useRef, useState } from 'react'
import { supabase } from '../../lib/supabase'
import { readWithDeadline } from '../../lib/readDeadline'
import { useAuth } from '../../hooks/useAuth'
import { getMockVisits } from '../../lib/localAuth'
import { getStoredProperties } from '../../lib/propertiesStorage'
import { updateLocalRecord } from '../../lib/localRecords'
import { updateManagedRecord } from '../../lib/api'
import { 
  Calendar, 
  Clock, 
  Plus, 
  MapPin, 
  User, 
  Phone, 
  MessageCircle, 
  CheckCircle2, 
  XCircle, 
  Building2,
  CalendarCheck
} from 'lucide-react'
import toast from 'react-hot-toast'
import Modal from '../../components/Modal'
import { whatsappLink } from '../../lib/agency'
import { publicCatalogSource } from '../../lib/publicCatalog'

export default function VisitsPage() {
  const { user, profile, isAdmin, isLocalMode } = useAuth()
  const currentUserId=user?.id,profileId=profile?.id
  const [visits, setVisits] = useState([])
  const [properties, setProperties] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const loadState=useRef({version:0})
  const pendingVisitIds=useRef(new Set())
  const [pendingVisits,setPendingVisits]=useState(new Set())
  const [loadError,setLoadError] = useState('')
  const [modalOpen, setModalOpen] = useState(false)

  const [formData, setFormData] = useState({
    property_id: '',
    client_name: '',
    client_phone: '',
    date: '',
    time: '10:00',
    notes: ''
  })

  const fetchVisitsAndProperties=useCallback(async()=>{
    const state=loadState.current
    const version=++state.version
    const isCurrent=()=>state.version===version
    setLoading(true)
    setLoadError('')
    try {
      if (isLocalMode) {
        setVisits(getMockVisits(isAdmin ? null : profileId))
        setProperties(getStoredProperties().filter(p => p.status === 'ativo'))
        return
      }

      // 1. Buscar imóveis disponíveis para agendamento
      const { data: propsData,error:propsError } = await readWithDeadline(supabase
        .from(isAdmin ? 'properties' : publicCatalogSource)
        .select('id, title, address, neighborhood, city')
        .order('title'))
      if (propsError) throw propsError
      if(!isCurrent())return
      setProperties(propsData || [])

      // 2. Buscar visitas
      let query = supabase.from('visits').select('*').order('scheduled_date', { ascending: true })
      if (!isAdmin && currentUserId) {
        query = query.eq('broker_id', currentUserId)
      }

      const { data, error } = await readWithDeadline(query)
      if (error) throw error
      if(isCurrent())setVisits(data || [])
    } catch (err) {
      if(!isCurrent())return
      console.error(err)
      setLoadError('Não foi possível carregar a agenda. Tente novamente.')
    } finally {
      if(isCurrent())setLoading(false)
    }
  },[currentUserId,profileId,isAdmin,isLocalMode])

  // A renovação troca o objeto Auth, mas não a identidade nem o escopo da agenda.
  useEffect(()=>{
    const state=loadState.current
    void fetchVisitsAndProperties()
    return()=>{state.version++}
  },[fetchVisitsAndProperties])

  const handleCreateVisit = async (e) => {
    e.preventDefault()
    if (saving) return
    setSaving(true)
    try {
      const selectedProp = properties.find(p => String(p.id) === String(formData.property_id))
      if (!selectedProp || !formData.client_name.trim() || !/^\d{10,15}$/.test(formData.client_phone.replace(/\D/g,''))) throw new Error('Informe o imóvel, nome e telefone com DDD.')
      const combinedDateTime = new Date(`${formData.date}T${formData.time}:00`).toISOString()

      const newVisit = {
        broker_id: user?.id || profile?.id,
        property_id: formData.property_id || null,
        property_title: selectedProp.title,
        client_name: formData.client_name.trim(),
        client_phone: formData.client_phone,
        scheduled_date: combinedDateTime,
        status: 'agendada',
        notes: formData.notes
      }

      if (new Date(combinedDateTime) <= new Date()) throw new Error('Escolha uma data futura.')
      let savedVisit
      if (isLocalMode) {
        savedVisit = { ...newVisit, id: crypto.randomUUID() }
        updateLocalRecord('visits', savedVisit.id, savedVisit)
      } else {
        const { data, error } = await supabase.from('visits').insert(newVisit).select().single()
        if (error) throw error
        savedVisit = data
      }

      toast.success('Visita agendada com sucesso!')
      setVisits(prev => [savedVisit, ...prev])
      setModalOpen(false)
      setFormData({ property_id: '', client_name: '', client_phone: '', date: '', time: '10:00', notes: '' })
    } catch (err) {
      toast.error(err.message || 'Erro ao agendar visita.')
    } finally { setSaving(false) }
  }

  const handleUpdateStatus = async (visitId, newStatus) => {
    if(pendingVisitIds.current.has(visitId))return
    pendingVisitIds.current.add(visitId)
    setPendingVisits(new Set(pendingVisitIds.current))
    try {
      const { error } = await updateManagedRecord('visits', visitId, { status: newStatus }, isLocalMode)
      if (error) throw error
      setVisits(prev => prev.map(v => v.id === visitId ? { ...v, status: newStatus } : v))
      toast.success(`Visita marcada como ${newStatus}`)
    } catch (err) {
      toast.error('Erro ao atualizar status.')
    } finally {
      pendingVisitIds.current.delete(visitId)
      setPendingVisits(new Set(pendingVisitIds.current))
    }
  }

  const getConfirmationWhatsApp = (visit) => {
    const dateFormatted = new Date(visit.scheduled_date).toLocaleDateString('pt-BR')
    const timeFormatted = new Date(visit.scheduled_date).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
    const brokerName = profile?.name || 'Viva Belle Imobiliária'
    const msg = `Olá, ${visit.client_name}! Aqui é ${brokerName} da Viva Belle Imobiliária. Passando para confirmar nossa visita agendada ao imóvel "${visit.property_title}" no dia ${dateFormatted} às ${timeFormatted}. Podemos confirmar?`
    return whatsappLink(visit.client_phone,msg)
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="font-serif text-3xl font-bold text-navy-900">Agenda de Visitas</h1>
          <p className="text-warm-500 text-sm mt-0.5">
            Acompanhe os compromissos agendados com seus clientes.
          </p>
        </div>

        <button
          disabled={loading || !!loadError}
          onClick={() => setModalOpen(true)}
          className="btn btn-primary gap-2 text-xs py-3 px-5 shadow-sm"
        >
          <Plus size={16} /> Agendar Nova Visita
        </button>
      </div>

      {loadError ? <div role="alert" className="p-6 bg-red-50 text-red-800 rounded-xl">{loadError}<button className="btn btn-secondary ml-3" onClick={fetchVisitsAndProperties}>Tentar novamente</button></div> : loading ? (
        <div className="p-16 text-center text-warm-500 bg-white rounded-2xl border border-warm-200">
          Carregando agenda...
        </div>
      ) : visits.length === 0 ? (
        <div className="p-16 text-center text-warm-500 bg-white rounded-2xl border border-warm-200">
          <CalendarCheck size={40} className="mx-auto text-warm-300 mb-3" />
          <h3 className="font-semibold text-navy-900">Nenhuma visita agendada</h3>
          <p className="text-xs text-warm-400 mt-1">Clique no botão acima para registrar uma visita com um cliente.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {visits.map(visit => {
            const dateObj = new Date(visit.scheduled_date)
            return (
              <div key={visit.id} className="bg-white rounded-2xl p-6 shadow-sm border border-warm-200 space-y-4 hover:shadow-md transition">
                <div className="flex justify-between items-start">
                  <div className="flex items-center gap-2 text-xs font-semibold text-gold-700 bg-gold-50 px-2.5 py-1 rounded-lg">
                    <Calendar size={14} />
                    {dateObj.toLocaleDateString('pt-BR')} &middot; {dateObj.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
                  </div>
                  <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                    visit.status === 'realizada' ? 'bg-emerald-100 text-emerald-800' :
                    visit.status === 'cancelada' ? 'bg-red-100 text-red-800' :
                    'bg-purple-100 text-purple-800'
                  }`}>
                    {visit.status}
                  </span>
                </div>

                <div>
                  <h3 className="font-semibold text-base text-navy-900">{visit.client_name}</h3>
                  <p className="text-xs text-warm-500 mt-0.5 flex items-center gap-1.5">
                    <Phone size={12} /> {visit.client_phone}
                  </p>
                </div>

                <div className="bg-warm-50 p-3 rounded-xl border border-warm-100 space-y-1">
                  <div className="flex items-center gap-1.5 text-xs font-medium text-navy-900 truncate">
                    <Building2 size={13} className="text-gold-500 shrink-0" />
                    <span className="truncate">{visit.property_title}</span>
                  </div>
                  {visit.notes && (
                    <p className="text-[11px] text-warm-500 line-clamp-2">
                      Nota: {visit.notes}
                    </p>
                  )}
                </div>

                {visit.status === 'agendada' && <div className="pt-3 border-t border-warm-100 flex items-center justify-between gap-2">
                  <a
                    href={getConfirmationWhatsApp(visit)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn-secondary min-h-11 text-xs gap-1.5 bg-emerald-50 text-emerald-800 hover:bg-emerald-100 border-emerald-200 py-1.5 px-3"
                  >
                    <MessageCircle size={14} className="text-emerald-600" /> Confirmar
                  </a>

                    <div className="flex gap-1.5" aria-busy={pendingVisits.has(visit.id)}>
                      <button
                        disabled={pendingVisits.has(visit.id)}
                        onClick={() => handleUpdateStatus(visit.id, 'realizada')}
                        title="Marcar como Realizada"
                        className="min-h-11 min-w-11 inline-flex items-center justify-center rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100 disabled:opacity-50 disabled:cursor-wait"
                      >
                        <CheckCircle2 size={16} />
                      </button>
                      <button
                        disabled={pendingVisits.has(visit.id)}
                        onClick={() => handleUpdateStatus(visit.id, 'cancelada')}
                        title="Marcar como Cancelada"
                        className="min-h-11 min-w-11 inline-flex items-center justify-center rounded-lg bg-red-50 text-red-700 hover:bg-red-100 disabled:opacity-50 disabled:cursor-wait"
                      >
                        <XCircle size={16} />
                      </button>
                    </div>
                </div>}
              </div>
            )
          })}
        </div>
      )}

      {/* Modal de Agendamento */}
      {modalOpen && (
        <Modal label="Agendar nova visita" onClose={() => { if (!saving) setModalOpen(false) }} className="max-w-md w-[calc(100%_-_2rem)] max-h-[90dvh] overflow-y-auto rounded-3xl backdrop:bg-black/50">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-md w-full shadow-2xl border border-warm-200">
            <h3 className="font-serif text-2xl font-bold text-navy-900 mb-4">
              Agendar Nova Visita
            </h3>

            <form onSubmit={handleCreateVisit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-navy-900 mb-1">Imóvel *</label>
                <select
                  aria-label="Imóvel"
                  required
                  value={formData.property_id}
                  onChange={e => setFormData({...formData, property_id: e.target.value})}
                  className="input-field text-xs bg-white"
                >
                  <option value="">Selecione o imóvel...</option>
                  {properties.map(p => (
                    <option key={p.id} value={p.id}>{p.title} ({p.neighborhood})</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-navy-900 mb-1">Nome do Cliente *</label>
                <input
                  type="text"
                  aria-label="Nome do Cliente"
                  maxLength={200}
                  required
                  value={formData.client_name}
                  onChange={e => setFormData({...formData, client_name: e.target.value})}
                  placeholder="Ex: Dra. Mariana Albuquerque"
                  className="input-field text-xs bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-navy-900 mb-1">WhatsApp do Cliente *</label>
                <input
                  type="tel"
                  aria-label="WhatsApp do Cliente"
                  maxLength={25}
                  required
                  value={formData.client_phone}
                  onChange={e => setFormData({...formData, client_phone: e.target.value})}
                  placeholder="(12) 99999-9999"
                  className="input-field text-xs bg-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-navy-900 mb-1">Data *</label>
                  <input
                    type="date"
                    aria-label="Data"
                    required
                    value={formData.date}
                    onChange={e => setFormData({...formData, date: e.target.value})}
                    className="input-field text-xs bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-navy-900 mb-1">Horário *</label>
                  <input
                    type="time"
                    aria-label="Horário"
                    required
                    value={formData.time}
                    onChange={e => setFormData({...formData, time: e.target.value})}
                    className="input-field text-xs bg-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-navy-900 mb-1">Notas / Lembretes</label>
                <textarea
                  aria-label="Notas / Lembretes"
                  maxLength={5000}
                  rows={2}
                  value={formData.notes}
                  onChange={e => setFormData({...formData, notes: e.target.value})}
                  placeholder="Ex: Pegar chaves na portaria do Hyde Park..."
                  className="input-field text-xs bg-white"
                />
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => setModalOpen(false)}
                  className="btn btn-secondary flex-1 justify-center text-xs py-2.5"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="btn btn-primary flex-1 justify-center text-xs py-2.5"
                >
                  {saving ? 'Salvando...' : 'Salvar Visita'}
                </button>
              </div>
            </form>
          </div>
        </Modal>
      )}
    </div>
  )
}
