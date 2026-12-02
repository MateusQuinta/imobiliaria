import { useEffect, useState } from 'react'

const measurementId = import.meta.env.VITE_GA_MEASUREMENT_ID
const configured = /^G-[A-Z0-9]+$/.test(measurementId || '')
const key = 'vivabelle_analytics_consent'
function readChoice() { try { return localStorage.getItem(key) || '' } catch { return 'denied' } }

export function Analytics() {
  const [choice, setChoice] = useState(readChoice)
  const [open, setOpen] = useState(false)
  useEffect(() => {
    const change = () => setChoice(readChoice())
    const reopen = () => setOpen(true)
    window.addEventListener('storage',change)
    window.addEventListener('vivabelle:analytics-preferences',reopen)
    return () => { window.removeEventListener('storage',change); window.removeEventListener('vivabelle:analytics-preferences',reopen) }
  }, [])
  useEffect(() => {
    if (!configured) return
    window['ga-disable-' + measurementId] = choice !== 'granted'
    if (choice !== 'granted') {
      window.gtag?.('consent','update',{ analytics_storage:'denied', ad_storage:'denied' })
      return
    }
    window.dataLayer ||= []
    if (!window.gtag) {
      window.gtag = function () { window.dataLayer.push(arguments) }
      window.gtag('consent','default',{ analytics_storage:'denied', ad_storage:'denied', ad_user_data:'denied', ad_personalization:'denied' })
    }
    window.gtag('consent','update',{ analytics_storage:'granted', ad_storage:'denied', ad_user_data:'denied', ad_personalization:'denied' })
    window.gtag('js',new Date())
    window.gtag('config',measurementId)
    const script = document.createElement('script')
    script.async = true
    script.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(measurementId)
    document.head.appendChild(script)
    return () => { script.remove(); window['ga-disable-' + measurementId] = true }
  }, [choice])
  function choose(value) {
    try { localStorage.setItem(key,value); setChoice(value) }
    catch { setChoice('denied') }
    setOpen(false)
  }
  if (!configured || (choice && !open)) return null
  return <aside aria-label="Preferências de estatísticas" className="fixed bottom-4 inset-x-4 z-[100] max-w-xl sm:left-6 sm:right-auto bg-white border border-warm-200 shadow-xl rounded-2xl p-5">
    <h2 className="font-semibold text-navy-900">Estatísticas opcionais</h2>
    <p className="text-sm text-warm-700 mt-2 leading-relaxed">Podemos usar o Google Analytics para entender o uso do site. Favoritos e atendimento funcionam sem aceitar estatísticas.</p>
    <div className="flex flex-wrap gap-3 mt-4"><button type="button" onClick={() => choose('denied')} className="btn btn-secondary text-sm">Somente essenciais</button><button type="button" onClick={() => choose('granted')} className="btn btn-primary text-sm">Aceitar estatísticas</button><a href="/privacidade" className="text-sm text-navy-900 underline self-center">Privacidade</a></div>
  </aside>
}

export function useAnalytics() {
  const trackEvent = (name,parameters = {}) => {
    if (readChoice() === 'granted') window.gtag?.('event',name,parameters)
  }
  return { trackEvent, trackPageView:(path,title) => trackEvent('page_view',{ page_path:path,page_title:title }) }
}
