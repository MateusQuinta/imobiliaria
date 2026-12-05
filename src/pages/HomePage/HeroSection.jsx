import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Search } from 'lucide-react'

export default function HeroSection() {
  const [tab, setTab] = useState('comprar')
  const [form, setForm] = useState({ busca: '', tipo: '', preco: '', quartos: '' })
  const [backgroundFailed,setBackgroundFailed] = useState(false)
  const navigate = useNavigate()

  function handleSearch(e) {
    e.preventDefault()
    const params = new URLSearchParams()
    if (tab === 'alugar') params.set('tipo', 'aluguel')
    else params.set('tipo', 'venda')
    if (form.busca) params.set('busca', form.busca)
    if (form.tipo) params.set('categoria', form.tipo)
    if (form.preco) params.set('preco', form.preco)
    if (form.quartos) params.set('quartos', form.quartos)
    navigate(`/imoveis?${params.toString()}`)
  }

  return (
    <section className="relative bg-navy-950 pt-32 pb-14 sm:pt-40 sm:pb-20 overflow-hidden">
      {/* Background photo */}
      {!backgroundFailed && <img
        src="https://images.unsplash.com/photo-1512917774080-9991f1c4c750?w=1800&q=80"
        alt=""
        aria-hidden="true"
        onError={()=>setBackgroundFailed(true)}
        className="absolute inset-0 w-full h-full object-cover"
        loading="eager"
      />}
      {/* Dual gradient overlay */}
      <div className="absolute inset-0" style={{background: 'linear-gradient(90deg, rgba(9,27,51,0.96) 0%, rgba(9,27,51,0.75) 48%, rgba(9,27,51,0.28) 100%), linear-gradient(0deg, rgba(9,27,51,0.9), transparent 65%)'}} />

      {/* Content */}
      <div className="relative z-10 max-w-[1200px] mx-auto text-white px-6">
        <p className="text-sm font-medium text-gold-300 mb-5 flex items-center gap-3">
          <span className="w-10 h-px bg-gold-400" aria-hidden="true" /> Taubaté e Vale do Paraíba
        </p>
        <h1 className="font-serif text-5xl md:text-6xl lg:text-7xl font-medium text-white leading-[1.08] max-w-3xl" style={{textWrap: 'balance'}}>
          Seu novo capítulo<br />começa aqui.
        </h1>
        <p className="text-base md:text-lg text-white/85 mt-6 max-w-lg leading-relaxed">
          Encontre seu lugar para viver. Casas e apartamentos para comprar ou alugar, com orientação em cada etapa da escolha.
        </p>
      </div>

      {/* Search stays inside the hero at every viewport. */}
      <div className="relative mt-10 sm:mt-14 z-20 px-6">
        <form onSubmit={handleSearch} aria-label="Buscar imóveis" className="max-w-[1152px] mx-auto bg-white rounded-2xl shadow-[0_20px_60px_rgba(0,0,0,0.2)] overflow-hidden border border-white/30">
          {/* Tabs */}
          <div className="flex border-b border-warm-100 px-2 pt-2">
            {[['comprar', 'Comprar'], ['alugar', 'Alugar']].map(([val, label]) => (
              <button
                key={val}
                type="button"
                onClick={() => setTab(val)}
                aria-pressed={tab === val}
                className={`px-6 py-3 text-sm font-semibold border-b-2 -mb-px transition-colors ${
                  tab === val
                    ? 'border-gold-500 text-navy-900'
                    : 'border-transparent text-warm-400 hover:text-warm-600'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          {/* Fields */}
          <div className="grid grid-cols-2 md:flex items-stretch">
            <div className="col-span-2 flex items-center flex-1 min-w-[180px] px-4 py-3 gap-3">
              <Search size={18} className="text-warm-400 flex-none" />
              <input
                type="text"
                placeholder="Bairro, rua ou endereço..."
                aria-label="Bairro, rua ou endereço"
                value={form.busca}
                onChange={e => setForm(f => ({...f, busca: e.target.value}))}
                className="flex-1 bg-transparent border-0 outline-none text-sm text-warm-900 placeholder-warm-400 min-w-0"
              />
            </div>
            <div className="hidden md:block w-px bg-warm-100 self-stretch my-3" />
            <select
              aria-label="Tipo de imóvel"
              value={form.tipo}
              onChange={e => setForm(f => ({...f, tipo: e.target.value}))}
              className="border-0 outline-none bg-transparent text-sm text-warm-600 px-4 py-3 cursor-pointer min-w-0"
            >
              <option value="">Tipo de imóvel</option>
              <option>Apartamento</option>
              <option>Casa</option>
              <option>Cobertura</option>
              <option>Studio</option>
              <option>Sala Comercial</option>
            </select>
            <div className="hidden md:block w-px bg-warm-100 self-stretch my-3" />
            <select
              aria-label="Faixa de preço"
              value={form.preco}
              onChange={e => setForm(f => ({...f, preco: e.target.value}))}
              className="border-0 outline-none bg-transparent text-sm text-warm-600 px-4 py-3 cursor-pointer min-w-0"
            >
              <option value="">Faixa de preço</option>
              <option>Até R$ 500k</option>
              <option>R$ 500k – R$ 1M</option>
              <option>R$ 1M – R$ 2M</option>
              <option>R$ 2M – R$ 5M</option>
              <option>Acima de R$ 5M</option>
            </select>
            <div className="hidden md:block w-px bg-warm-100 self-stretch my-3" />
            <select
              aria-label="Quartos"
              value={form.quartos}
              onChange={e => setForm(f => ({...f, quartos: e.target.value}))}
              className="border-0 outline-none bg-transparent text-sm text-warm-600 px-4 py-3 cursor-pointer min-w-0"
            >
              <option value="">Quartos</option>
              <option>1+</option>
              <option>2+</option>
              <option>3+</option>
              <option>4+</option>
            </select>
            <div className="col-span-2 p-3">
              <button
                type="submit"
                className="bg-gold-500 hover:bg-gold-600 text-navy-950 font-semibold text-sm px-8 h-full w-full rounded-xl flex justify-center items-center gap-2 whitespace-nowrap transition-colors duration-200"
                style={{minHeight: 48}}
              >
                <Search size={16} /> Buscar
              </button>
            </div>
          </div>
        </form>
      </div>

    </section>
  )
}
