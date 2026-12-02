import { useLocation } from 'react-router-dom'
import { MessageCircle } from 'lucide-react'
import { useAgency } from '../hooks/useAgency'
import { whatsappLink } from '../lib/agency'

export default function WhatsAppFloat() {
  const { pathname } = useLocation()
  const { agency } = useAgency()
  const whatsapp = whatsappLink(agency.company_whatsapp, 'Olá! Estou no site e gostaria de atendimento.')

  // Não exibir dentro do painel admin
  if (!whatsapp || pathname.startsWith('/admin') || pathname.startsWith('/cadastro-') || pathname.startsWith('/conta-')) {
    return null
  }

  return (
    <a
      href={whatsapp}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Falar pelo WhatsApp"
      title="Falar com um corretor pelo WhatsApp"
      className="fixed bottom-6 right-6 z-40 flex items-center gap-2.5 bg-[#127B42] hover:bg-[#0f6937] text-white font-semibold text-sm px-4 py-3.5 rounded-full shadow-xl hover:scale-105 transition-all duration-200"
    >
      <MessageCircle size={22} />
      <span className="hidden sm:inline">Fale Conosco</span>
    </a>
  )
}
