import { Link, useParams } from 'react-router-dom'
import { MessageCircle, UserRound } from 'lucide-react'
import Header from '../../components/Header'
import Footer from '../../components/Footer'
import SEOHelmet from '../../components/SEOHelmet'
import { usePublicBrokers } from '../../hooks/usePublicBrokers'
import { usePublicProperties } from '../../hooks/usePublicProperties'
import { whatsappLink } from '../../lib/agency'

export default function BrokerPublicProfilePage() {
  const { id } = useParams()
  const { brokers,loading,error } = usePublicBrokers()
  const { properties } = usePublicProperties()
  const broker = brokers.find(item => String(item.id) === id)
  const listings = properties.filter(property => String(property.broker_id) === id)
  const whatsapp = broker ? whatsappLink(broker.phone,'Olá! Vi seu perfil no site e gostaria de conversar sobre imóveis.') : ''
  return <><SEOHelmet title={broker?.name || 'Perfil profissional'} path={'/corretor/' + id} noIndex={!broker} /><Header />
    <main className="bg-warm-50 pt-32 pb-20 px-6 min-h-[70vh]"><div className="max-w-[1100px] mx-auto">
      {loading ? <p role="status">Carregando perfil...</p> : !broker ? <div className="bg-white rounded-2xl border border-warm-200 p-8 max-w-xl"><h1 className="font-serif text-3xl text-navy-900">{error ? 'Perfil indisponível' : 'Perfil não encontrado'}</h1><p className="text-warm-600 mt-4">{error || 'Este profissional não possui um perfil público disponível.'}</p><Link className="btn btn-secondary mt-6" to="/contato">Falar com a equipe</Link></div> : <>
        <section className="bg-navy-950 rounded-2xl p-6 sm:p-10 text-white flex flex-col sm:flex-row gap-8 items-start">
          {broker.avatar_url ? <img src={broker.avatar_url} alt={broker.name} className="w-32 h-32 rounded-2xl object-cover border border-gold-400" /> : <div className="bg-white/10 w-28 h-28 rounded-2xl flex items-center justify-center"><UserRound size={45} aria-hidden="true" /></div>}
          <div className="max-w-2xl"><p className="text-sm text-gold-300 mb-3">Perfil profissional</p><h1 className="font-serif text-4xl">{broker.name}</h1><p className="text-gold-300 mt-3">{broker.creci && 'CRECI-' + (broker.creci_uf || 'SP') + ' ' + broker.creci}{broker.city && ' · ' + broker.city}</p>{broker.bio && <p className="text-white/80 leading-relaxed mt-5 whitespace-pre-wrap">{broker.bio}</p>}{whatsapp && <a href={whatsapp} target="_blank" rel="noopener noreferrer" className="btn btn-primary mt-6"><MessageCircle size={17} />Conversar pelo WhatsApp</a>}</div>
        </section>
        <section className="mt-12"><h2 className="font-serif text-3xl text-navy-900 mb-6">Imóveis deste profissional</h2>{listings.length ? <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">{listings.map(property => <Link key={property.id} to={'/imoveis/' + property.id} className="property-card bg-white border border-warm-200 rounded-2xl overflow-hidden"><img src={property.image} alt={property.title} loading="lazy" className="w-full aspect-[4/3] object-cover" /><div className="p-5"><h3 className="font-serif text-xl text-navy-900">{property.title}</h3><p className="font-semibold text-navy-900 mt-3">{property.priceDisplay}</p><p className="text-sm text-warm-600 mt-2">{property.neighborhood} · {property.city}</p></div></Link>)}</div> : <p className="text-warm-600">Nenhum imóvel deste profissional está disponível no catálogo agora.</p>}</section>
      </>}
    </div></main><Footer /></>
}
