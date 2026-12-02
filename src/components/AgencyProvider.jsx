import { useEffect, useState } from 'react'
import { supabase, isDemoMode, isSupabaseConfigured } from '../lib/supabase'
import { DEMO_AGENCY, EMPTY_AGENCY, normalizeAgency } from '../lib/agency'
import { AgencyContext } from '../hooks/useAgency'

export default function AgencyProvider({ children }) {
  const [agency, setAgency] = useState(() => {
    if (!isDemoMode) return EMPTY_AGENCY
    try { return normalizeAgency({ ...DEMO_AGENCY, ...JSON.parse(localStorage.getItem('vivabelle_agency_settings') || '{}') }) } catch { return DEMO_AGENCY }
  })
  const [loading, setLoading] = useState(isSupabaseConfigured)
  const [error, setError] = useState('')
  useEffect(() => {
    const saved = event => { setAgency(normalizeAgency(event.detail)); setError('') }
    window.addEventListener('vivabelle:agency-saved', saved)
    return () => window.removeEventListener('vivabelle:agency-saved', saved)
  }, [])
  useEffect(() => {
    if (!isSupabaseConfigured) return
    let active = true
    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), 10000)
    supabase.rpc('public_agency_info').abortSignal(controller.signal).then(({ data, error }) => {
      if (!active) return
      if (error) setError('Dados de atendimento indisponíveis no momento.')
      else setAgency(normalizeAgency(data || {}))
    }).catch(() => { if (active) setError('Dados de atendimento indisponíveis no momento.') })
      .finally(() => { clearTimeout(timeout); if (active) setLoading(false) })
    return () => { active = false; clearTimeout(timeout); controller.abort() }
  }, [])
  return <AgencyContext.Provider value={{ agency, loading, error }}>{children}</AgencyContext.Provider>
}
