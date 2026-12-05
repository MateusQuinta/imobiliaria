import { useEffect, useState } from 'react'
import { supabase, isSupabaseConfigured, isDemoMode } from '../lib/supabase'
import { getStoredProperties, normalizeProperty } from '../lib/propertiesStorage'
import { publicCatalogSource,publicPropertyColumns } from '../lib/publicCatalog'

export function usePublicProperties() {
  const [properties, setProperties] = useState(() => isDemoMode ? getStoredProperties().filter(p => p.status === 'ativo') : [])
  const [loading, setLoading] = useState(isSupabaseConfigured)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!isSupabaseConfigured) return
    let active = true
    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), 8000)
    supabase.from(publicCatalogSource).select(publicPropertyColumns).eq('status', 'ativo').order('created_at', { ascending: false })
      .abortSignal(controller.signal).then(({ data, error: queryError }) => {
        if (!active) return
        if (queryError) setError('Não foi possível carregar os imóveis. Tente novamente.')
        else setProperties((data || []).map(normalizeProperty))
      }).catch(() => { if (active) setError('Não foi possível carregar os imóveis. Tente novamente.') })
      .finally(() => { clearTimeout(timeout); if (active) setLoading(false) })
    return () => { active = false; clearTimeout(timeout); controller.abort() }
  }, [])
  return { properties, loading, error }
}
