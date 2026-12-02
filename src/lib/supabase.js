import { createClient } from '@supabase/supabase-js'
import { isPublicSupabaseKey, isSupabaseUrl } from './config'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

export const isSupabaseConfigured = Boolean(
  isSupabaseUrl(supabaseUrl,import.meta.env.DEV) && isPublicSupabaseKey(supabaseAnonKey)
)
export const isDemoMode = import.meta.env.DEV && !isSupabaseConfigured

if (isDemoMode) console.info('Demonstração local: dados salvos apenas neste navegador.')

export const supabase = createClient(
  isSupabaseConfigured ? supabaseUrl : 'https://mock.supabase.co',
  isSupabaseConfigured ? supabaseAnonKey : 'mock-key'
)

// Tabelas que serão criadas no Supabase:
// - properties (imóveis)
// - leads (contatos e interesse em imóveis, unificados para o CRM)
