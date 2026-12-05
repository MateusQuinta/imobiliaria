import { useState, useEffect } from 'react'
import { useNavigate, useParams,useSearchParams } from 'react-router-dom'
import { supabase } from '../../lib/supabase'
import { readWithDeadline } from '../../lib/readDeadline'
import { useAuth } from '../../hooks/useAuth'
import { getAgencySettings, logAuditEvent } from '../../lib/api'
import { safeHttpsUrl } from '../../lib/agency'
import { saveStoredProperty, getStoredPropertyById } from '../../lib/propertiesStorage'
import ImageUploader from '../../components/Admin/ImageUploader'
import { getOwnerWorkflow,ownerIntakeEnabled } from '../../lib/ownerIntakeApi'
import { OWNER_TYPES } from '../../lib/ownerIntake'
import {
  Building2,
  MapPin,
  Maximize2,
  Video,
  ShieldCheck,
  Save,
  ArrowLeft,
  Check
} from 'lucide-react'
import toast from 'react-hot-toast'
import { formatMoneyInput, moneyToInput, parseMoneyInput } from '../../lib/money'

const CITIES = [
  'Taubaté',
  'Pindamonhangaba',
  'Tremembé',
  'Caçapava',
  'Jacareí',
  'São José dos Campos',
  'Campos do Jordão'
]

const NEIGHBORHOODS_BY_CITY = {
  'Taubaté': [
    'Jardim das Nações',
    'Areão',
    'Quiririm',
    'Parque da Independência',
    'Chácara Silvestre',
    'Centro',
    'Chácara Urbana',
    'Alto das Pombas',
    'Jaboticabeiras',
    'Parque São João',
    'São Gonçalo',
    'Barranco',
    'Bonfim'
  ],
  'São José dos Campos': [
    'Jardim Aquarius',
    'Urbanova',
    'Vila Ema',
    'Jardim das Colinas',
    'Vila Adyana',
    'Esplanada',
    'Jardim das Indústrias'
  ],
  'Jacareí': [
    'Villa Branca',
    'Jardim Flórida',
    'Jardim Santa Maria',
    'Centro',
    'Parque Santo Antônio'
  ],
  'Campos do Jordão': [
    'Capivari',
    'Jaguaribe',
    'Abernéssia',
    'Alto do Capivari'
  ]
}

const AMENITIES_LIST = [
  { id: 'pool', label: 'Piscina Privativa / Condomínio' },
  { id: 'gym', label: 'Academia Completa' },
  { id: 'gourmet', label: 'Varanda / Espaço Gourmet' },
  { id: 'home-office', label: 'Espaço Home Office' },
  { id: 'pets', label: 'Aceita Pets' },
  { id: 'garden', label: 'Jardim / Quintal' },
  { id: 'security', label: 'Portaria 24h & Blindada' },
  { id: 'solar', label: 'Energia Solar / Sustentável' },
  { id: 'air-conditioning', label: 'Ar Condicionado Instalado' },
  { id: 'elevator', label: 'Elevador Privativo' }
]

export default function PropertyFormPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { user, profile, isAdmin, isLocalMode } = useAuth()
  const isEdit = !!id
  const [searchParams]=useSearchParams()
  const ownerQuery=searchParams.get('ownerLead') || ''
  const [ownerSource,setOwnerSource]=useState('')
  const [ownerPermissions,setOwnerPermissions]=useState(null)

  const [formData, setFormData] = useState({
    title: '',
    type: 'VENDA',
    category: 'Apartamento',
    city: 'Taubaté',
    neighborhood: 'Jardim das Nações',
    cep: '',
    address: '',
    number: '',
    complement: '',
    priceNum: '',
    condoFee: '',
    iptu: '',
    beds: 0,
    suites: 0,
    baths: 0,
    parking: 0,
    area: '',
    description: '',
    videoUrl: '',
    tourUrl: '',
    featured: false,
    status: 'ativo',
    amenities: []
  })

  const [images, setImages] = useState([])
  const [existingProperty, setExistingProperty] = useState(null)
  const announcementBrokerName = isEdit ? existingProperty?.broker_name || '' : profile?.name || ''
  const announcementBrokerCreci = isEdit ? existingProperty?.broker_creci || '' : profile?.creci ? `${profile.creci}-${profile.creci_uf || 'SP'}` : ''
  const [loading, setLoading] = useState(false)
  const [uploadingImages, setUploadingImages] = useState(false)
  const [moderationRequired, setModerationRequired] = useState(false)
  const [initializing, setInitializing] = useState(isEdit || Boolean(ownerQuery))

  useEffect(() => {
    async function init() {
      // Carregar configurações de moderação
      const settings = await getAgencySettings()
      setModerationRequired(settings.require_property_moderation)

      // Se for edição, carregar dados do imóvel
      if (isEdit) {
        let data = isLocalMode ? getStoredPropertyById(id) : null
        if (!isLocalMode) {
          const res = await readWithDeadline(supabase
            .from('properties')
            .select('*')
            .eq('id', id)
            .single())
          if (res.error) throw res.error
          data = res.data
        }

        if (!data) {
          toast.error('Imóvel não encontrado ou sem permissão de acesso.')
          navigate('/admin/properties')
          return
        }

        if (data) {
          setExistingProperty(data)
          setFormData({
            title: data.title || '',
            type: data.type || 'VENDA',
            category: data.category || '',
            city: data.city || '',
            neighborhood: data.neighborhood || '',
            cep: data.cep || '',
            address: data.address || '',
            number: data.number || '',
            complement: data.complement || '',
            priceNum: moneyToInput(data.price_num),
            condoFee: moneyToInput(data.condo_fee),
            iptu: moneyToInput(data.iptu),
            beds: data.beds ?? 0,
            suites: data.suites ?? 0,
            baths: data.baths ?? 0,
            parking: data.parking ?? 0,
            area: data.area || '',
            description: data.description || '',
            videoUrl: data.video_url || '',
            tourUrl: data.tour_url || '',
            featured: data.featured || false,
            status: data.status || 'ativo',
            amenities: data.amenities || data.tags || []
          })

          const initialImages = data.gallery && data.gallery.length > 0 
            ? data.gallery 
            : data.image ? [data.image] : []
          setImages(initialImages)
          if (data.owner_lead_id) {
            const workflow=await getOwnerWorkflow({id:data.owner_lead_id})
            setOwnerSource(data.owner_lead_id);setOwnerPermissions(workflow.request)
          }
        }
      } else if(ownerQuery) {
        if(!ownerIntakeEnabled)throw new Error('Fluxo de proprietário indisponível neste ambiente.')
        const workflow=await getOwnerWorkflow({id:ownerQuery})
        if(!workflow.request)throw new Error('Solicitação indisponível.')
        setOwnerSource(ownerQuery);setOwnerPermissions(workflow.request)
        setFormData(previous=>({...previous,status:'rascunho',city:workflow.request.city,neighborhood:workflow.request.neighborhood,category:OWNER_TYPES[workflow.request.property_type] || '',type:workflow.request.goal==='alugar'?'ALUGUEL':'VENDA'}))
      }
    }

    init().catch(() => { toast.error('Não foi possível carregar o anúncio.'); navigate('/admin/properties') }).finally(() => setInitializing(false))
  }, [id, isEdit, isLocalMode, navigate,ownerQuery])

  const toggleAmenity = (id) => {
    setFormData(prev => ({
      ...prev,
      amenities: prev.amenities.includes(id)
        ? prev.amenities.filter(a => a !== id)
        : [...prev.amenities, id]
    }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (loading || uploadingImages) return

    if (images.length === 0) {
      toast.error('Adicione ao menos 1 foto principal para o imóvel.')
      return
    }

    setLoading(true)

    try {
      const videoUrl = safeHttpsUrl(formData.videoUrl)
      const tourUrl = safeHttpsUrl(formData.tourUrl)
      if ((formData.videoUrl.trim() && !videoUrl) || (formData.tourUrl.trim() && !tourUrl)) {
        throw new Error('Use links HTTPS sem usuário ou senha para vídeo e tour.')
      }
      if(ownerSource) {
        const workflow=await getOwnerWorkflow({id:ownerSource})
        if(!workflow.request?.advertising_authorized || !workflow.request?.photos_authorized)throw new Error('Confira as autorizações de anúncio e fotos antes de preparar o anúncio.')
      }
      const priceVal = parseMoneyInput(formData.priceNum)
      const condoFee = parseMoneyInput(formData.condoFee)
      const iptu = parseMoneyInput(formData.iptu)
      if (!Number.isFinite(priceVal) || priceVal <= 0 || !Number.isFinite(condoFee) || !Number.isFinite(iptu)) throw new Error('Informe valores monetários válidos. Use vírgula para os centavos.')
      const priceDisplay = formData.type === 'ALUGUEL'
        ? `R$ ${priceVal.toLocaleString('pt-BR')}/mês`
        : `R$ ${priceVal.toLocaleString('pt-BR')}`

      // Se moderação ativa e corretor não é admin, status vai como em_revisao
      let finalStatus = formData.status
      let moderationStatus = 'publicado'
      if (!isAdmin && (moderationRequired || ownerSource)) {
        finalStatus = 'rascunho'
        moderationStatus = 'em_revisao'
      }

      const brokerName = announcementBrokerName
      const brokerCreci = announcementBrokerCreci

      const propertyData = {
        title: formData.title,
        type: formData.type,
        category: formData.category,
        price_num: priceVal,
        price_display: priceDisplay,
        city: formData.city,
        neighborhood: formData.neighborhood,
        cep: formData.cep,
        address: formData.address,
        number: formData.number,
        complement: formData.complement,
        beds: Number(formData.beds) || 0,
        suites: Number(formData.suites) || 0,
        baths: Number(formData.baths) || 0,
        parking: Number(formData.parking) || 0,
        area: Number(formData.area) || 0,
        condo_fee: condoFee,
        iptu,
        status: finalStatus,
        moderation_status: moderationStatus,
        ...(ownerSource ? {owner_lead_id:ownerSource} : {}),
        featured: formData.featured,
        description: formData.description,
        video_url: videoUrl,
        tour_url: tourUrl,
        image: images[0],
        gallery: images,
        tags: formData.amenities,
        amenities: formData.amenities,
        broker_id: isEdit ? existingProperty?.broker_id || null : user?.id,
        broker_name: brokerName,
        broker_creci: brokerCreci,
        updated_by: user?.id,
        updated_at: new Date().toISOString()
      }

      if (!isEdit) {
        propertyData.created_by = user?.id
        propertyData.created_at = new Date().toISOString()
      }

      // Tenta salvar no Supabase primeiro (se não estiver em modo local)
      let error = null
      let savedProperty = null

      if (!isLocalMode) {
        try {
          if (isEdit) {
            const res = await supabase.from('properties').update(propertyData).eq('id', id).select().single()
            error = res.error
            savedProperty = res.data
          } else {
            const res = await supabase.from('properties').insert(propertyData).select().single()
            error = res.error
            savedProperty = res.data
          }
        } catch (dbErr) {
          console.error('Erro ao salvar no Supabase:', dbErr)
          error = dbErr
        }

        if (error) {
          console.error('Erro ao salvar no Supabase:', error)
          toast.error(`Erro ao salvar no banco: ${error.message}`)
          setLoading(false)
          return
        }

      }

      const savedLocal = isLocalMode ? saveStoredProperty(propertyData, isEdit ? id : null) : savedProperty

      await logAuditEvent({
        userId: user?.id,
        userName: profile?.name,
        userRole: profile?.role,
        action: isEdit ? 'atualizacao_imovel' : 'criacao_imovel',
        targetType: 'properties',
        targetId: id || savedLocal.id || 'novo',
        details: { title: formData.title, price: priceDisplay, broker: brokerName }
      })

      if (savedLocal.moderation_status === 'em_revisao') {
        toast.success('Anúncio salvo e encaminhado para revisão.')
      } else if (savedLocal.status === 'ativo') {
        toast.success(isEdit ? 'Anúncio atualizado e publicado.' : 'Anúncio publicado.')
      } else {
        toast.success('Anúncio salvo com situação: ' + savedLocal.status)
      }

      navigate('/admin/properties')
    } catch (err) {
      console.error(err)
      toast.error('Erro ao salvar anúncio: ' + (err.message || ''))
    } finally {
      setLoading(false)
    }
  }

  const currentNeighborhoods = NEIGHBORHOODS_BY_CITY[formData.city] || [
    'Jardim das Nações', 'Areão', 'Quiririm', 'Parque da Independência', 'Centro'
  ]

  if (initializing) return <p role="status" className="p-8 text-navy-900">Carregando anúncio...</p>

  return (
    <div className="max-w-4xl space-y-8">
      <div className="flex justify-between items-center">
        <div>
          <button
            onClick={() => navigate('/admin/properties')}
            className="text-xs font-semibold text-warm-500 hover:text-navy-900 flex items-center gap-1.5 mb-2 transition"
          >
            <ArrowLeft size={14} /> Voltar para Meus Imóveis
          </button>
          <h1 className="font-serif text-3xl font-bold text-navy-900">
            {isEdit ? 'Editar Anúncio de Imóvel' : 'Cadastrar Novo Imóvel'}
          </h1>
          <p className="text-warm-500 text-sm mt-0.5">
            Cadastre os dados, fotos e valores do imóvel. Confira a identificação profissional e revise as informações antes de publicar.
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-8">
        {ownerSource && <div className="p-5 rounded-2xl bg-navy-50 border border-warm-200 text-sm text-navy-900"><p className="font-semibold">Anúncio vinculado à solicitação de proprietário</p><p className="mt-2">Confira endereço, fotos, condições e responsável. O anúncio começa como rascunho e exige revisão humana antes de publicar.</p><p className="text-xs mt-2">Anúncio: {ownerPermissions?.advertising_authorized?'autorização registrada':'sem autorização'}. Fotos: {ownerPermissions?.photos_authorized?'autorização registrada':'sem autorização'}.</p></div>}
        {/* Bloco 1: Informações Básicas e Preço */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-sm border border-warm-200 space-y-6">
          <h2 className="font-serif text-xl font-bold text-navy-900 flex items-center gap-2 pb-3 border-b border-warm-100">
            <Building2 size={20} className="text-gold-500" /> 1. Dados Principais
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-navy-900 uppercase tracking-wider mb-1.5">
                Título do Anúncio *
              </label>
              <input
                type="text"
                required
                value={formData.title}
                onChange={e => setFormData({ ...formData, title: e.target.value })}
                placeholder="Ex: Apartamento de Alto Padrão no Jardim das Nações com Varanda Gourmet"
                className="input-field"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-navy-900 uppercase tracking-wider mb-1.5">
                Finalidade *
              </label>
              <select
                value={formData.type}
                  aria-label="Tipo de negócio"
                onChange={e => setFormData({ ...formData, type: e.target.value })}
                className="input-field"
              >
                <option value="VENDA">Venda</option>
                <option value="ALUGUEL">Aluguel / Locação</option>
                <option value="LANÇAMENTO">Lançamento na Planta</option>
              </select>
            </div>

            <div>
              <label htmlFor="property-category" className="block text-xs font-semibold text-navy-900 mb-1.5">Tipo de imóvel</label>
              <select required id="property-category" className="input-field" value={formData.category} onChange={e => setFormData({ ...formData, category: e.target.value })}>
                <option value="">Selecione o tipo</option>
                {['Apartamento', 'Casa', 'Cobertura', 'Studio', 'Sala Comercial', 'Terreno'].map(category => <option key={category}>{category}</option>)}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-navy-900 uppercase tracking-wider mb-1.5">
                Valor do Imóvel (R$) *
              </label>
              <input
                type="text"
                required
                min="0"
                value={formData.priceNum}
                inputMode="decimal"
                onChange={e => setFormData({ ...formData, priceNum: formatMoneyInput(e.target.value) })}
                placeholder="Ex: 1.850.000"
                className="input-field font-semibold text-navy-900"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-navy-900 uppercase tracking-wider mb-1.5">
                Condomínio Mensal (R$)
              </label>
              <input
                type="text"
                min="0"
                value={formData.condoFee}
                inputMode="decimal"
                onChange={e => setFormData({ ...formData, condoFee: formatMoneyInput(e.target.value) })}
                placeholder="Ex: 850"
                className="input-field"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-navy-900 uppercase tracking-wider mb-1.5">
                IPTU Anual (R$)
              </label>
              <input
                type="text"
                min="0"
                value={formData.iptu}
                inputMode="decimal"
                onChange={e => setFormData({ ...formData, iptu: formatMoneyInput(e.target.value) })}
                placeholder="Ex: 1.600"
                className="input-field"
              />
            </div>
          </div>
        </div>

        {/* Bloco 2: Localização no Vale do Paraíba */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-sm border border-warm-200 space-y-6">
          <h2 className="font-serif text-xl font-bold text-navy-900 flex items-center gap-2 pb-3 border-b border-warm-100">
            <MapPin size={20} className="text-gold-500" /> 2. Localização (Vale do Paraíba)
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-navy-900 uppercase tracking-wider mb-1.5">
                Cidade *
              </label>
              <input required maxLength={120} list="property-cities" value={formData.city} aria-label="Cidade do imóvel" onChange={event => setFormData({ ...formData,city:event.target.value })} className="input-field" />
              <datalist id="property-cities">{CITIES.map(city => <option key={city} value={city} />)}</datalist>
            </div>

            <div>
              <label htmlFor="property-neighborhood" className="block text-xs font-semibold text-navy-900 uppercase tracking-wider mb-1.5">Bairro / Condomínio *</label>
              <input required maxLength={150} id="property-neighborhood" list="property-neighborhoods" value={formData.neighborhood} aria-label="Bairro do imóvel" onChange={event => setFormData({ ...formData,neighborhood:event.target.value })} className="input-field" />
              <datalist id="property-neighborhoods">{currentNeighborhoods.map(neighborhood => <option key={neighborhood} value={neighborhood} />)}</datalist>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-navy-900 uppercase tracking-wider mb-1.5">
                Endereço (Rua) *
              </label>
              <input
                type="text"
                required
                value={formData.address}
                onChange={e => setFormData({ ...formData, address: e.target.value })}
                placeholder="Ex: Av. Cassiano Ricardo"
                className="input-field"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-navy-900 uppercase tracking-wider mb-1.5">
                  CEP *
                </label>
                <input
                  type="text"
                  required
                  value={formData.cep}
                  onChange={e => setFormData({ ...formData, cep: e.target.value })}
                  placeholder="Ex: 12245-000"
                  className="input-field"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-navy-900 uppercase tracking-wider mb-1.5">
                  Número *
                </label>
                <input
                  type="text"
                  required
                  value={formData.number}
                  onChange={e => setFormData({ ...formData, number: e.target.value })}
                  placeholder="Ex: 1400"
                  className="input-field"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-navy-900 uppercase tracking-wider mb-1.5">
                  Complemento
                </label>
                <input
                  type="text"
                  value={formData.complement}
                  onChange={e => setFormData({ ...formData, complement: e.target.value })}
                  placeholder="Ex: Apto 84"
                  className="input-field"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Bloco 3: Características e Medidas */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-sm border border-warm-200 space-y-6">
          <h2 className="font-serif text-xl font-bold text-navy-900 flex items-center gap-2 pb-3 border-b border-warm-100">
            <Maximize2 size={20} className="text-gold-500" /> 3. Dimensões & Cômodos
          </h2>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
            <div>
              <label className="block text-xs font-semibold text-navy-900 uppercase tracking-wider mb-1.5">
                Área Útil (m²) *
              </label>
              <input
                type="number"
                required
                min="1"
                value={formData.area}
                onChange={e => setFormData({ ...formData, area: e.target.value })}
                placeholder="Ex: 142"
                className="input-field"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-navy-900 uppercase tracking-wider mb-1.5">
                Quartos
              </label>
              <input
                type="number"
                min="0"
                value={formData.beds}
                aria-label="Dormitórios"
                onChange={e => setFormData({ ...formData, beds: e.target.value })}
                className="input-field"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-navy-900 uppercase tracking-wider mb-1.5">
                Suítes
              </label>
              <input
                type="number"
                min="0"
                value={formData.suites}
                aria-label="Suítes"
                onChange={e => setFormData({ ...formData, suites: e.target.value })}
                className="input-field"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-navy-900 uppercase tracking-wider mb-1.5">
                Banheiros
              </label>
              <input
                type="number"
                min="0"
                value={formData.baths}
                aria-label="Banheiros"
                onChange={e => setFormData({ ...formData, baths: e.target.value })}
                className="input-field"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-navy-900 uppercase tracking-wider mb-1.5">
                Vagas
              </label>
              <input
                type="number"
                min="0"
                value={formData.parking}
                aria-label="Vagas de garagem"
                onChange={e => setFormData({ ...formData, parking: e.target.value })}
                className="input-field"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-navy-900 uppercase tracking-wider mb-1.5">
              Descrição Completa do Imóvel
            </label>
            <textarea
              rows={5}
              value={formData.description}
              onChange={e => setFormData({ ...formData, description: e.target.value })}
              placeholder="Descreva os acabamentos, marcenaria, vista, incidência solar e diferenciais do condomínio..."
              className="input-field text-sm"
            />
          </div>

          {/* Comodidades */}
          <div>
            <label className="block text-xs font-semibold text-navy-900 uppercase tracking-wider mb-3">
              Comodidades e Atributos de Lazer
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
              {AMENITIES_LIST.map(amenity => {
                const checked = formData.amenities.includes(amenity.id)
                return (
                  <button
                    key={amenity.id}
                    type="button"
                    onClick={() => toggleAmenity(amenity.id)}
                    className={`flex items-center gap-2.5 p-3 rounded-xl border text-xs text-left transition ${
                      checked
                        ? 'border-gold-500 bg-gold-50/60 font-semibold text-navy-900'
                        : 'border-warm-200 bg-warm-50/50 text-warm-600 hover:border-warm-300'
                    }`}
                  >
                    <div className={`w-4 h-4 rounded flex items-center justify-center border ${
                      checked ? 'bg-gold-500 border-gold-500 text-white' : 'border-warm-300 bg-white'
                    }`}>
                      {checked && <Check size={12} />}
                    </div>
                    <span>{amenity.label}</span>
                  </button>
                )
              })}
            </div>
          </div>
        </div>

        {/* Bloco 4: Fotos (até 20) e Vídeo Tour */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-sm border border-warm-200 space-y-6">
          <h2 className="font-serif text-xl font-bold text-navy-900 flex items-center gap-2 pb-3 border-b border-warm-100">
            <Video size={20} className="text-gold-500" /> 4. Fotos (Até 20) & Vídeo Tour
          </h2>

          <ImageUploader
            propertyId={id || 'new'}
            existingImages={images}
            onImagesChange={setImages}
            onUploadingChange={setUploadingImages}
            disabled={loading || Boolean(ownerSource && (!ownerPermissions?.advertising_authorized || !ownerPermissions?.photos_authorized))}
          />

          <div className="pt-4 border-t border-warm-100">
            <label className="block text-xs font-semibold text-navy-900 uppercase tracking-wider mb-1.5">
              Vídeo do imóvel (YouTube, Vimeo ou MP4) — opcional
            </label>
            <input
              type="url"
              value={formData.videoUrl}
              onChange={e => setFormData({ ...formData, videoUrl: e.target.value })}
              placeholder="https://www.youtube.com/watch?v=..."
              className="input-field"
            />
          </div>
          <div className="pt-4 border-t border-warm-100">
            <label htmlFor="property-tour-url" className="block text-xs font-semibold text-navy-900 mb-1.5">Tour virtual deste imóvel — opcional</label>
            <input id="property-tour-url" type="url" value={formData.tourUrl} onChange={e => setFormData({ ...formData, tourUrl: e.target.value })} placeholder="https://..." className="input-field" />
            <p className="text-xs text-warm-500 mt-2">Adicione somente um passeio que represente este imóvel. Sem link, o botão não aparece no anúncio.</p>
          </div>
        </div>

        {/* Bloco 5: Corretor Responsável & Publicação */}
        <div role="group" aria-label="Identificação profissional do anúncio" className="bg-warm-50 rounded-3xl p-6 sm:p-8 border border-warm-200 space-y-4">
          <div className="flex items-center gap-2.5 text-navy-900 font-semibold text-sm">
            <ShieldCheck size={18} className="text-gold-500" />
            <span>Identificação profissional do anúncio</span>
          </div>

          <p className="text-xs text-warm-600">
            Nome e registro profissional vinculados ao anúncio:
            <br />
            <strong>{announcementBrokerName || 'Não informado'}</strong> &middot; CRECI: {announcementBrokerCreci || 'Não informado'}
          </p>

          <div className="pt-2 flex items-center gap-6">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={formData.featured}
                onChange={e => setFormData({ ...formData, featured: e.target.checked })}
                className="w-4 h-4 text-gold-500 rounded border-warm-300"
              />
              <span className="text-xs font-semibold text-navy-900">
                Destacar este imóvel na página inicial
              </span>
            </label>

            {isAdmin && (
              <div className="flex items-center gap-2">
                <span className="text-xs text-warm-500">Status:</span>
                <select
                  value={formData.status}
                aria-label="Situação do anúncio"
                  onChange={e => setFormData({ ...formData, status: e.target.value })}
                  className="input-field text-xs py-1.5 bg-white"
                >
                  <option value="ativo">Publicado / Ativo</option>
                  <option value="rascunho">Rascunho</option>
                  <option value="vendido">Vendido</option>
                  <option value="alugado">Alugado</option>
                  <option value="inativo">Inativo</option>
                </select>
              </div>
            )}
          </div>
        </div>

        {/* Botões de Ação */}
        <div className="flex justify-end gap-3">
          <button
            type="button"
            onClick={() => navigate('/admin/properties')}
            disabled={loading || uploadingImages}
            className="btn btn-secondary text-xs py-3 px-6"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={loading || uploadingImages}
            className="btn btn-primary gap-2 text-xs py-3.5 px-8 font-semibold shadow-lg"
          >
            <Save size={16} />
            {uploadingImages ? 'Aguarde o envio das fotos...' : loading ? 'Salvando Anúncio...' : (isEdit ? 'Atualizar Imóvel' : formData.status === 'rascunho' ? 'Salvar rascunho' : formData.status === 'ativo' ? 'Publicar Imóvel' : 'Salvar imóvel')}
          </button>
        </div>
      </form>
    </div>
  )
}
