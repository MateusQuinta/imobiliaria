import { Link } from 'react-router-dom'
import Header from '../components/Header'
import Footer from '../components/Footer'
import SEOHelmet from '../components/SEOHelmet'
import { useAgency } from '../hooks/useAgency'

export default function LegalPage({ privacy = false }) {
  const { agency } = useAgency()
  const title = privacy ? 'Aviso de privacidade' : 'Termos de uso'
  const sections = privacy ? [
    ['Quem trata os dados', 'As solicitações recebidas neste site são atendidas por ' + agency.company_name + '. Os canais disponíveis estão na página de contato.'],
    ['Dados enviados no atendimento', 'Ao preencher um formulário, você informa nome, telefone, e-mail, mensagem e, quando aplicável, o imóvel de interesse. Esses dados são utilizados para responder à solicitação e acompanhar o atendimento.'],
    ['Contas profissionais e documentos', 'O credenciamento usa dados de contato e registro profissional. A senha é processada pelo serviço de autenticação. As cópias do CRECI são enviadas após o acesso à conta, em armazenamento privado, para conferência pela administração. O perfil profissional só é exibido ao público quando habilitado pelo titular e o cadastro estiver aprovado.'],
    ['Armazenamento e acesso', 'O serviço Supabase é utilizado para autenticação, banco de dados e arquivos. O acesso aos registros de atendimento é restrito à administração e aos profissionais responsáveis, conforme as permissões da conta.'],
    ['Preferências neste navegador', 'A lista de favoritos é salva no próprio navegador. Se estatísticas de uso estiverem habilitadas, a escolha sobre o Google Analytics é solicitada antes de seu carregamento. A navegação essencial pode continuar sem aceitar estatísticas.'],
    ['Links para outros serviços', 'Ao abrir WhatsApp, mapas ou outros links externos, você passa a utilizar serviços com seus próprios avisos de privacidade. O site não envia uma mensagem por você ao abrir um desses links.'],
    ['Conservação e solicitações', agency.privacy_retention || 'Os dados são conservados pelo período necessário ao atendimento e às obrigações aplicáveis à operação. Para solicitar informações, correção ou exclusão, use o formulário de contato e identifique sua solicitação como privacidade. A equipe deverá avaliar o pedido e informar eventuais necessidades de conservação.'],
  ] : [
    ['Uso do catálogo', 'O site permite consultar imóveis, salvar favoritos e solicitar atendimento. As informações dos anúncios devem ser confirmadas com a equipe, incluindo disponibilidade, valores e características relevantes à negociação.'],
    ['Contato e negociação', 'O envio de uma solicitação registra um interesse de atendimento. Ele não reserva o imóvel, não aprova financiamento e não substitui a documentação e os acordos necessários à negociação.'],
    ['Informações enviadas', 'Informe dados de contato corretos e envie somente informações e arquivos que possa compartilhar para a finalidade solicitada. Não use os formulários para conteúdo abusivo, fraudulento ou alheio ao atendimento imobiliário.'],
    ['Acesso profissional', 'As contas de corretores dependem de conferência e aprovação pela administração. Cada profissional deve proteger suas credenciais e utilizar o painel apenas para registros aos quais tem acesso autorizado. A situação do cadastro pode ser acompanhada pela própria conta.'],
    ['Anúncios e imagens', 'O anunciante deve possuir autorização para divulgar textos, fotografias, vídeos e tours do imóvel. Vídeos e tours são opcionais por anúncio. As condições de intermediação devem ser acordadas com a imobiliária.'],
    ['Dúvidas e atendimento', 'Use os canais da página de contato para esclarecer dúvidas, apontar informações incorretas ou conversar com a equipe antes de tomar uma decisão sobre um imóvel.'],
  ]
  return <><SEOHelmet title={title} path={privacy ? '/privacidade' : '/termos'} /><Header /><main className="bg-warm-50 pt-32 pb-20 px-6"><article className="max-w-3xl mx-auto bg-white p-6 sm:p-10 rounded-2xl border border-warm-200"><p className="text-xs text-gold-700 uppercase tracking-widest mb-4">Informações do site</p><h1 className="font-serif text-4xl text-navy-900">{title}</h1><p className="text-sm text-warm-600 mt-4 mb-8">Versão de 2 de dezembro de 2026</p><div className="space-y-7">{sections.map(([heading,body]) => <section key={heading}><h2 className="font-serif text-xl text-navy-900 mb-2">{heading}</h2><p className="text-warm-700 leading-relaxed">{body}</p></section>)}</div><Link className="btn btn-secondary mt-9" to="/contato">Falar com a equipe</Link></article></main><Footer /></>
}
