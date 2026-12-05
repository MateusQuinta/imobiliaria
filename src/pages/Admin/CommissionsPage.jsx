import { useCallback, useEffect, useState } from 'react'
import { Plus, Download, Pencil, X } from 'lucide-react'
import toast from 'react-hot-toast'
import { supabase } from '../../lib/supabase'
import { readWithDeadline } from '../../lib/readDeadline'
import { useAuth } from '../../hooks/useAuth'
import { getMockCommissions, getMockBrokers } from '../../lib/localAuth'
import { getStoredProperties } from '../../lib/propertiesStorage'
import { updateLocalRecord } from '../../lib/localRecords'
import { moneyToInput,formatMoneyInput,parseMoneyInput,commissionAmount } from '../../lib/money'
import { downloadCSV } from '../../lib/csv'
import { getAgencySettings } from '../../lib/api'
import Modal from '../../components/Modal'

const formatBRL = value => Number(value || 0).toLocaleString('pt-BR',{ style:'currency',currency:'BRL' })
const statusLabels = { a_receber:'A receber',processando:'Processando',pago:'Pago' }
const emptyForm = () => ({ property_id:'',property_title:'',broker_id:'',deal_value:'',commission_rate:'',closed_at:new Date().toLocaleDateString('en-CA'),status:'a_receber' })

export default function CommissionsPage() {
  const { user,profile,isAdmin,isLocalMode } = useAuth()
  const identity = user?.id || profile?.id
  const [commissions,setCommissions] = useState([])
  const [properties,setProperties] = useState([])
  const [brokers,setBrokers] = useState([])
  const [loading,setLoading] = useState(true)
  const [error,setError] = useState('')
  const [editing,setEditing] = useState(null)
  const [form,setForm] = useState(emptyForm)
  const [saving,setSaving] = useState(false)
  const [defaultRate,setDefaultRate] = useState('')
  const fetchRecords = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      if (isAdmin) {
        const settings = await getAgencySettings()
        setDefaultRate(moneyToInput(settings.default_commission_rate ?? 6))
      }
      if (isLocalMode) {
        setCommissions(getMockCommissions(isAdmin ? null : identity))
        setProperties(getStoredProperties())
        setBrokers(getMockBrokers().filter(row => row.status === 'active'))
      } else {
        let query = supabase.from('commissions').select('*').order('closed_at',{ ascending:false })
        if (!isAdmin) query = query.eq('broker_id',identity)
        const { data,error } = await readWithDeadline(query)
        if (error) throw error
        setCommissions(data || [])
        if (isAdmin) {
          const [props,staff] = await Promise.all([
            supabase.from('properties').select('id,title').order('title'),
            supabase.from('admin_users').select('id,name,status').in('status',['active','approved'])
          ].map(query=>readWithDeadline(query)))
          if (props.error || staff.error) throw props.error || staff.error
          setProperties(props.data || [])
          setBrokers(staff.data || [])
        }
      }
    } catch { setError('Não foi possível carregar os lançamentos. Tente novamente.') }
    finally { setLoading(false) }
  },[isLocalMode,isAdmin,identity])
  useEffect(() => { fetchRecords() },[fetchRecords])

  function openRecord(record) {
    setForm(record ? { ...record,property_id:String(record.property_id || ''),deal_value:moneyToInput(record.deal_value),commission_rate:moneyToInput(record.commission_rate) } : { ...emptyForm(),commission_rate:defaultRate })
    setEditing(record?.id || 'new')
  }
  const amount = commissionAmount(parseMoneyInput(form.deal_value),parseMoneyInput(form.commission_rate))
  async function save(event) {
    event.preventDefault()
    if (saving) return
    const value = parseMoneyInput(form.deal_value)
    const rate = parseMoneyInput(form.commission_rate)
    if (!form.property_title.trim() || !form.broker_id || !form.closed_at || !form.commission_rate || !(value > 0) || !Number.isFinite(amount) || rate > 100) {
      toast.error('Informe o imóvel, responsável, data, valor positivo e percentual entre 0 e 100.')
      return
    }
    setSaving(true)
    try {
      const payload = {
        property_id:form.property_id || null,property_title:form.property_title.trim(),broker_id:form.broker_id,
        deal_value:value,commission_rate:rate,commission_amount:amount,status:form.status,closed_at:form.closed_at.slice(0,10)
      }
      let record
      if (isLocalMode) {
        record = { ...payload,id:editing === 'new' ? crypto.randomUUID() : editing }
        updateLocalRecord('commissions',record.id,record)
      } else {
        const query = editing === 'new' ? supabase.from('commissions').insert(payload) : supabase.from('commissions').update(payload).eq('id',editing)
        const result = await query.select().single()
        if (result.error) throw result.error
        record = result.data
      }
      setCommissions(rows => [record,...rows.filter(row => row.id !== record.id)])
      setEditing(null)
      toast.success('Lançamento salvo.')
    } catch { toast.error('Não foi possível salvar o lançamento. Nenhuma confirmação de pagamento foi emitida.') }
    finally { setSaving(false) }
  }
  const total = status => commissions.filter(row => status.includes(row.status)).reduce((sum,row) => sum + Number(row.commission_amount),0)
  return <div className="space-y-6">
    <div className="flex flex-wrap justify-between items-start gap-4">
      <div><h1 className="font-serif text-3xl font-bold text-navy-900">{isAdmin ? 'Comissões e repasses' : 'Minhas comissões'}</h1>
        <p className="text-sm text-warm-600 mt-1">Controle dos valores registrados pela imobiliária. O site não realiza transferências.</p></div>
      <div className="flex gap-2 flex-wrap">
        <button className="btn btn-secondary gap-2 text-xs" disabled={loading || !!error || !commissions.length} onClick={() => downloadCSV('comissoes.csv',commissions)}><Download size={16} />Exportar comissões</button>
        {isAdmin && <button className="btn btn-primary gap-2 text-xs" disabled={loading || !!error} onClick={() => openRecord(null)}><Plus size={16} />Novo lançamento</button>}
      </div>
    </div>
    {error ? <div role="alert" className="p-6 bg-red-50 rounded-2xl text-red-800">{error}<button className="btn btn-secondary ml-3" onClick={fetchRecords}>Tentar novamente</button></div>
      : loading ? <p role="status">Carregando lançamentos...</p> : <>
      <div className="grid sm:grid-cols-3 gap-4">
        {[['Registrado como pago',total(['pago'])],['Pendente de repasse',total(['a_receber','processando'])],['Volume negociado',commissions.reduce((sum,row) => sum + Number(row.deal_value),0)]].map(([label,value]) => <div key={label} className="bg-white border border-warm-200 rounded-2xl p-6"><p className="text-sm text-warm-600">{label}</p><p className="font-bold text-2xl text-navy-900 mt-3">{formatBRL(value)}</p></div>)}
      </div>
      <div className="bg-white rounded-2xl border border-warm-200 overflow-hidden">
        <div className="overflow-x-auto"><table className="w-full text-sm text-left">
          <caption className="text-left p-5 font-serif text-lg font-bold text-navy-900">Lançamentos registrados</caption>
          <thead className="bg-warm-50 text-xs text-warm-600"><tr>{['Imóvel','Data','Valor do negócio','Percentual','Comissão','Situação',...(isAdmin ? ['Ações'] : [])].map(label => <th key={label} scope="col" className="p-4 whitespace-nowrap">{label}</th>)}</tr></thead>
          <tbody className="divide-y divide-warm-100">{commissions.map(row => <tr key={row.id}>
            <td className="p-4 min-w-48 font-medium text-navy-900">{row.property_title}{isAdmin && <p className="text-xs font-normal text-warm-600 mt-1">{brokers.find(broker => broker.id === row.broker_id)?.name || 'Responsável indisponível'}</p>}</td>
            <td className="p-4 whitespace-nowrap">{String(row.closed_at).slice(0,10).split('-').reverse().join('/')}</td>
            <td className="p-4 whitespace-nowrap">{formatBRL(row.deal_value)}</td><td className="p-4">{moneyToInput(row.commission_rate)}%</td>
            <td className="p-4 font-semibold whitespace-nowrap">{formatBRL(row.commission_amount)}</td>
            <td className="p-4 whitespace-nowrap">{statusLabels[row.status]}</td>
            {isAdmin && <td className="p-4"><button className="btn btn-secondary text-xs gap-1" aria-label={'Editar lançamento de ' + row.property_title} onClick={() => openRecord(row)}><Pencil size={14} />Editar</button></td>}
          </tr>)}</tbody>
        </table></div>
        {!commissions.length && <p className="p-8 text-center text-warm-600">Nenhum lançamento registrado.</p>}
      </div>
    </>}
    {editing && <Modal label="Lançamento de comissão" onClose={() => { if (!saving) setEditing(null) }} className="w-[calc(100%_-_2rem)] max-w-xl max-h-[90dvh] overflow-y-auto rounded-2xl p-6 backdrop:bg-black/50">
      <div className="flex justify-between gap-4 mb-5"><h2 className="font-serif text-2xl text-navy-900">{editing === 'new' ? 'Novo lançamento' : 'Editar lançamento'}</h2><button aria-label="Fechar lançamento" disabled={saving} onClick={() => setEditing(null)}><X /></button></div>
      <form onSubmit={save} className="space-y-4">
        <label className="block text-sm">Imóvel do catálogo<select className="input-field mt-1" value={form.property_id} onChange={event => { const id = event.target.value;setForm({ ...form,property_id:id,property_title:properties.find(row => String(row.id) === id)?.title || form.property_title }) }}><option value="">Registro sem vínculo com o catálogo</option>{properties.map(row => <option key={row.id} value={row.id}>{row.title}</option>)}</select></label>
        <label className="block text-sm">Identificação do imóvel<input className="input-field mt-1" required maxLength={300} value={form.property_title} onChange={event => setForm({ ...form,property_title:event.target.value })} /></label>
        <label className="block text-sm">Responsável<select aria-label="Responsável" required className="input-field mt-1" value={form.broker_id} onChange={event => setForm({ ...form,broker_id:event.target.value })}><option value="">Selecione</option>{brokers.map(row => <option key={row.id} value={row.id}>{row.name}</option>)}{form.broker_id && !brokers.some(row => row.id === form.broker_id) && <option value={form.broker_id}>Responsável original (inativo)</option>}</select></label>
        <div className="grid sm:grid-cols-2 gap-4">
          <label className="block text-sm">Valor do negócio (R$)<input required inputMode="decimal" className="input-field mt-1" value={form.deal_value} onChange={event => setForm({ ...form,deal_value:formatMoneyInput(event.target.value) })} /></label>
          <label className="block text-sm">Percentual de comissão (%)<input required inputMode="decimal" className="input-field mt-1" value={form.commission_rate} onChange={event => setForm({ ...form,commission_rate:formatMoneyInput(event.target.value) })} /></label>
          <label className="block text-sm">Data do fechamento<input required type="date" className="input-field mt-1" value={form.closed_at.slice(0,10)} onChange={event => setForm({ ...form,closed_at:event.target.value })} /></label>
          <label className="block text-sm">Situação<select aria-label="Situação" className="input-field mt-1" value={form.status} onChange={event => setForm({ ...form,status:event.target.value })}>{Object.entries(statusLabels).map(([value,label]) => <option key={value} value={value}>{label}</option>)}</select></label>
        </div>
        <p className="bg-warm-50 p-3 rounded-xl text-sm">Comissão calculada: <output className="font-bold text-navy-900">{Number.isFinite(amount) ? formatBRL(amount) : 'Revise os valores'}</output></p>
        <p className="text-xs text-warm-600">A situação “Pago” registra uma informação administrativa. Confirme o repasse pelos meios utilizados pela imobiliária antes de alterá-la.</p>
        <div className="flex gap-3 justify-end"><button type="button" className="btn btn-secondary" disabled={saving} onClick={() => setEditing(null)}>Cancelar</button><button className="btn btn-primary" disabled={saving}>{saving ? 'Salvando...' : 'Salvar lançamento'}</button></div>
      </form>
    </Modal>}
  </div>
}
