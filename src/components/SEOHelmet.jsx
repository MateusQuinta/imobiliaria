import { Helmet } from 'react-helmet-async'
import { useAgency } from '../hooks/useAgency'

const DEFAULT_META = {
  title: 'Viva Belle Imobiliária — Seu novo capítulo começa aqui | Taubaté e Vale do Paraíba',
  description: 'A Viva Belle Imobiliária conecta você aos melhores imóveis de médio e alto padrão em Taubaté e em todo o Vale do Paraíba. Compra, venda e locação com atendimento humano, transparente e exclusivo.',
  keywords: 'imobiliária Taubaté, imóveis Taubaté, Vale do Paraíba, Jardim das Nações, Areão, Quiririm, Parque da Independência, Chácara Silvestre, imóveis alto padrão, comprar casa Taubaté, alugar apartamento Taubaté, CRECI Taubaté',
  ogImage: '/vivabelle-logo.png',
}

export default function SEOHelmet({ title, description, path = '', noIndex = false }) {
  const { agency } = useAgency()
  const fullTitle = title ? `${title} | ${agency.company_name}` : `${agency.company_name} — Seu novo capítulo começa aqui`
  const fullDescription = description || DEFAULT_META.description
  let site = window.location.origin
  try { const configured = new URL(import.meta.env.VITE_SITE_URL); if (['https:','http:'].includes(configured.protocol)) site = configured.origin } catch { /* Use the current origin until a domain is configured. */ }
  const url = new URL(path || '/', site).href
  const image = new URL(DEFAULT_META.ogImage,site).href

  return (
    <Helmet>
      <title>{fullTitle}</title>
      <meta name="description" content={fullDescription} />
      <meta name="keywords" content={DEFAULT_META.keywords} />

      {/* Open Graph / Facebook */}
      <meta property="og:type" content="website" />
      <meta property="og:url" content={url} />
      <meta property="og:title" content={fullTitle} />
      <meta property="og:description" content={fullDescription} />
      <meta property="og:image" content={image} />

      {/* Twitter */}
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:url" content={url} />
      <meta name="twitter:title" content={fullTitle} />
      <meta name="twitter:description" content={fullDescription} />
      <meta name="twitter:image" content={image} />

      {/* Canonical URL */}
      <link rel="canonical" href={url} />

      {/* No index if needed */}
      {(noIndex || import.meta.env.DEV) && <meta name="robots" content="noindex, nofollow" />}
    </Helmet>
  )
}
