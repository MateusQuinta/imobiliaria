import { Link } from 'react-router-dom'
import { MapPin, Phone, Mail, Clock } from 'lucide-react'
import { LogoWordmark } from './Logo'
import { useAgency } from '../hooks/useAgency'
import { emailLink, phoneLink, whatsappLink } from '../lib/agency'

const groups = [
  ['Comprar', [['Apartamentos','/imoveis?categoria=apartamento&tipo=venda'],['Casas','/imoveis?categoria=casa&tipo=venda'],['Coberturas','/imoveis?categoria=cobertura&tipo=venda'],['Lançamentos','/imoveis?tipo=lancamento']]],
  ['Alugar', [['Apartamentos','/imoveis?categoria=apartamento&tipo=aluguel'],['Casas','/imoveis?categoria=casa&tipo=aluguel'],['Salas comerciais','/imoveis?categoria=sala+comercial&tipo=aluguel'],['Todos para locação','/imoveis?tipo=aluguel']]],
  ['Empresa', [['Sobre nós','/sobre'],['Nossa equipe','/sobre#equipe'],['Seja um Corretor','/seja-um-corretor'],['Área do Corretor / Admin','/admin/login'],['Anunciar meu imóvel','/vender'],['Fale conosco','/contato']]],
]
const socialNetworks = [['instagram_url','Instagram'],['facebook_url','Facebook'],['linkedin_url','LinkedIn'],['youtube_url','YouTube']]

export default function Footer() {
  const { agency } = useAgency()
  const phone = phoneLink(agency.company_phone)
  const email = emailLink(agency.company_email)
  const whatsapp = whatsappLink(agency.company_whatsapp)
  return <footer className="bg-navy-950 text-white">
    <div className="max-w-[1200px] mx-auto px-6 py-14">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-10">
        <div className="lg:col-span-2">
          <LogoWordmark size="sm" dark />
          <p className="text-white/75 text-sm leading-relaxed mt-4 max-w-sm">Orientação para comprar, vender ou alugar. Converse com nossa equipe sobre o imóvel que você procura.</p>
          <div className="flex gap-3 mt-5">
            {socialNetworks.filter(([key]) => agency[key]).map(([key,label]) => <a key={key} href={agency[key]} target="_blank" rel="noopener noreferrer" className="p-2.5 bg-white/10 rounded-lg text-xs hover:bg-gold-500 hover:text-navy-950">{label}</a>)}
          </div>
          <address className="not-italic mt-5 space-y-3 text-sm text-white/75">
            {agency.company_address && <p className="flex gap-2"><MapPin size={17} className="shrink-0 text-gold-300" />{agency.company_address}</p>}
            {phone && <a href={phone} className="flex gap-2 items-center"><Phone size={17} className="text-gold-300" />{agency.company_phone}</a>}
            {whatsapp && <a href={whatsapp} target="_blank" rel="noopener noreferrer" className="block underline underline-offset-4">Conversar pelo WhatsApp</a>}
            {email && <a href={email} className="flex gap-2 items-center break-all"><Mail size={17} className="shrink-0 text-gold-300" />{agency.company_email}</a>}
            {agency.office_hours && <p className="flex gap-2"><Clock size={17} className="shrink-0 text-gold-300" />{agency.office_hours}</p>}
          </address>
        </div>
        {groups.map(([title,links]) => <nav key={title} aria-label={title + ' no rodapé'}>
          <h2 className="text-xs font-semibold uppercase tracking-widest text-gold-300 mb-5">{title}</h2>
          <ul className="space-y-3">{links.map(([label,to]) => <li key={to}><Link to={to} className="text-sm text-white/75 hover:text-gold-300">{label}</Link></li>)}</ul>
        </nav>)}
      </div>
      <div className="mt-10 pt-6 border-t border-white/15 flex flex-col sm:flex-row gap-4 justify-between text-xs text-white/70">
        <p>© {new Date().getFullYear()} {agency.company_name}{agency.company_cnpj && ' · CNPJ ' + agency.company_cnpj}{agency.company_creci && ' · CRECI ' + agency.company_creci}</p>
        <div className="flex flex-wrap gap-5"><Link to="/privacidade">Privacidade</Link><Link to="/termos">Termos de uso</Link>{/^G-[A-Z0-9]+$/.test(import.meta.env.VITE_GA_MEASUREMENT_ID || '') && <button type="button" onClick={() => window.dispatchEvent(new Event('vivabelle:analytics-preferences'))}>Preferências de estatísticas</button>}</div>
      </div>
    </div>
  </footer>
}
