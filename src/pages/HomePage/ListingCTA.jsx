import { useState } from 'react'
import { CheckCircle } from 'lucide-react'
import { submitContactForm } from '../../lib/api'
import toast from 'react-hot-toast'
import OwnerIntakeForm from '../../components/OwnerIntakeForm'
import { ownerIntakeEnabled } from '../../lib/ownerIntakeApi'

const BENEFITS = [
  'Conversa inicial sobre seu imóvel',
  'Orientação para preparar fotos e anúncio',
  'Alcance de compradores qualificados',
  'Corretor dedicado do anúncio ao fechamento',
]

export default function ListingCTA() {
  const [form, setForm] = useState({ nome: '', telefone: '', endereco: '', tipo: '', objetivo: '' })
  const [sending, setSending] = useState(false)
  const [receipt, setReceipt] = useState('')
  const set = (k) => (e) => setForm(f => ({ ...f, [k]: e.target.value }))

  async function handleSubmit(e) {
    e.preventDefault()
    if (sending) return
    setSending(true)
    try {
      const result = await submitContactForm({ ...form, email: '', assunto: 'Avaliação de imóvel', mensagem: `${form.tipo} — ${form.objetivo}\nEndereço: ${form.endereco}` })
      setReceipt(result.local ? 'Demonstração: solicitação salva apenas neste navegador e disponível no painel de leads.' : 'Solicitação enviada para atendimento.')
      setForm({ nome: '', telefone: '', endereco: '', tipo: '', objetivo: '' })
    } catch (error) { toast.error(error.message) }
    finally { setSending(false) }
  }

  return (
    <section className="bg-warm-50 py-20 px-6">
      <div className="max-w-[1200px] mx-auto grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
        {/* Left */}
        <div>
          <p className="text-xs font-semibold tracking-[0.18em] uppercase text-gold-700 mb-4">Para proprietários</p>
          <h2 className="font-serif text-4xl md:text-5xl font-bold text-navy-900 leading-tight">Tem um imóvel para vender ou alugar?</h2>
          <p className="text-warm-600 mt-5 leading-relaxed text-base">
            Conte um pouco sobre seu imóvel. Nossa equipe poderá orientar os próximos passos para anunciar e acompanhar a venda ou locação.
          </p>
          <ul className="mt-8 flex flex-col gap-4">
            {BENEFITS.map(b => (
              <li key={b} className="flex items-center gap-3 text-warm-700">
                <CheckCircle size={20} className="text-gold-500 flex-none" />
                <span>{b}</span>
              </li>
            ))}
          </ul>
          <div className="mt-10 bg-navy-900 rounded-2xl p-6 text-white">
            <p className="font-serif text-2xl font-semibold">Atendimento personalizado</p>
            <p className="text-white/60 mt-1 text-sm">Do início ao fim do processo</p>
          </div>
        </div>

        {/* Right - Form */}
        <div className="bg-white rounded-2xl p-8 shadow-card">
          <h3 className="font-serif text-2xl font-semibold text-navy-900 mb-6">Vamos conhecer seu imóvel</h3>
          {ownerIntakeEnabled ? <OwnerIntakeForm /> : <>
          {receipt && <p role="status" className="mb-5 p-4 bg-gold-50 text-navy-900 border border-gold-200 rounded-xl text-sm">{receipt}</p>}
          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <input className="input-field" aria-label="Nome completo" autoComplete="name" type="text" placeholder="Nome completo *" value={form.nome} onChange={set('nome')} required />
            <input className="input-field" aria-label="Telefone ou WhatsApp" autoComplete="tel" type="tel" placeholder="Telefone / WhatsApp *" value={form.telefone} onChange={set('telefone')} required />
            <input className="input-field" aria-label="Endereço do imóvel" type="text" placeholder="Endereço do imóvel *" value={form.endereco} onChange={set('endereco')} required />
            <select className="input-field" aria-label="Tipo do imóvel" value={form.tipo} onChange={set('tipo')} required>
              <option value="">Tipo do imóvel *</option>
              <option>Apartamento</option><option>Casa</option><option>Cobertura</option><option>Terreno</option><option>Sala Comercial</option>
            </select>
            <select className="input-field" aria-label="Objetivo do anúncio" value={form.objetivo} onChange={set('objetivo')} required>
              <option value="">Objetivo *</option>
              <option>Quero vender</option><option>Quero alugar</option><option>Quero os dois</option>
            </select>
            <button type="submit" disabled={sending} className="btn btn-primary w-full py-4 text-base justify-center mt-2">{sending ? 'Enviando...' : 'Solicitar avaliação'}</button>
            <p className="text-xs text-warm-500 text-center">Usaremos seu contato para conversar sobre esta solicitação.</p>
          </form>
          </>}
        </div>
      </div>
    </section>
  )
}
