import { useState } from 'react'
import toast from 'react-hot-toast'
import { updateManagedRecord } from '../../lib/api'

export default function BrokerPendingDetails({ profile, onSaved }) {
  const [form, setForm] = useState({ name:profile.name || '',phone:profile.phone || '',city:profile.city || '',creci:profile.creci || '',creci_uf:profile.creci_uf || 'SP',creci_type:profile.creci_type || 'definitivo' })
  const [saving, setSaving] = useState(false)
  const fields = [['name','Nome completo'],['phone','Telefone profissional'],['city','Cidade de atuação'],['creci','Número do CRECI']]
  async function save(event) {
    event.preventDefault()
    if (saving) return
    setSaving(true)
    try {
      const { error } = await updateManagedRecord('admin_users',profile.id,form,false)
      if (error) throw error
      await onSaved()
      toast.success('Dados profissionais atualizados.')
    } catch { toast.error('Não foi possível salvar os dados profissionais.') }
    finally { setSaving(false) }
  }
  return <form onSubmit={save} className="border border-warm-200 rounded-xl p-5 mt-6 space-y-5"><h2 className="font-serif text-xl text-navy-900">Dados profissionais</h2><div className="grid sm:grid-cols-2 gap-4">{fields.map(([key,label]) => <div key={key}><label htmlFor={'pending-' + key} className="block text-sm font-medium text-navy-900 mb-2">{label}</label><input id={'pending-' + key} required maxLength={key === 'name' ? 200 : key === 'city' ? 120 : 30} className="input-field" value={form[key]} onChange={event => setForm(previous => ({ ...previous, [key]:event.target.value }))} /></div>)}<div><label htmlFor="pending-uf" className="block text-sm font-medium text-navy-900 mb-2">UF do CRECI</label><select id="pending-uf" className="input-field" value={form.creci_uf} onChange={event => setForm(previous => ({ ...previous, creci_uf:event.target.value }))}>{'AC AL AP AM BA CE DF ES GO MA MT MS MG PA PB PR PE PI RJ RN RS RO RR SC SP SE TO'.split(' ').map(state => <option key={state}>{state}</option>)}</select></div><div><label htmlFor="pending-type" className="block text-sm font-medium text-navy-900 mb-2">Tipo de registro</label><select id="pending-type" className="input-field" value={form.creci_type} onChange={event => setForm(previous => ({ ...previous, creci_type:event.target.value }))}><option value="definitivo">Definitivo</option><option value="provisorio">Provisório / estágio</option></select></div></div><button type="submit" disabled={saving} className="btn btn-secondary">{saving ? 'Salvando...' : 'Salvar dados profissionais'}</button></form>
}
