import { useEffect, useState } from 'react'
import { supabase, isDemoMode, isSupabaseConfigured } from '../lib/supabase'
import { getMockBrokers } from '../lib/localAuth'

export function usePublicBrokers() {
  const [brokers, setBrokers] = useState(() => isDemoMode ? getMockBrokers().filter(broker => ['corretor','admin'].includes(broker.role) && ['active','approved'].includes(broker.status) && broker.public_profile_enabled) : [])
  const [loading, setLoading] = useState(isSupabaseConfigured)
  const [error, setError] = useState('')
  useEffect(() => {
    if (!isSupabaseConfigured) return
    let active = true
    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), 10000)
    supabase.from('public_brokers').select('*').abortSignal(controller.signal).then(({ data,error }) => {
      if (!active) return
      if (error) setError('Não foi possível carregar os perfis profissionais.')
      else setBrokers(data || [])
    }).catch(() => { if (active) setError('Não foi possível carregar os perfis profissionais.') })
      .finally(() => { clearTimeout(timeout); if (active) setLoading(false) })
    return () => { active = false; clearTimeout(timeout); controller.abort() }
  }, [])
  return { brokers,loading,error }
}
