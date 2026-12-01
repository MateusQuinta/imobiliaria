/**
 * useSupabaseAuth — Autenticação Híbrida
 * 
 * Usa Supabase quando configurado. A demonstração local fica disponível
 * somente em desenvolvimento e sem credenciais de backend.
 *
 * Credenciais de acesso em modo local:
 *   Admin:    admin@vivabelle.com.br   / Admin123!
 *   Corretor: corretor@vivabelle.com.br / Corretor123!
 */
import { createContext, useContext, useEffect, useState, useCallback } from 'react'
import { supabase, isSupabaseConfigured } from '../lib/supabase'
import { 
  localAuthLogin, 
  localAuthGetSession, 
  localAuthLogout 
} from '../lib/localAuth'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(true)
  const [useLocalMode, setUseLocalMode] = useState(false)

  // Busca perfil do Supabase
  const fetchProfile = useCallback(async (currentUser) => {
    if (!currentUser) { setProfile(null); return null }
    try {
      const { data, error } = await supabase
        .from('admin_users')
        .select('*')
        .eq('id', currentUser.id)
        .maybeSingle()

      if (!error && data) { setProfile(data); return data }

      if (currentUser.email) {
        const { data: byEmail } = await supabase
          .from('admin_users')
          .select('*')
          .eq('email', currentUser.email)
          .maybeSingle()
        if (byEmail) { setProfile(byEmail); return byEmail }
      }
      setProfile(null); return null
    } catch {
      setProfile(null); return null
    }
  }, [])

  // Inicialização: verifica Supabase ou usa sessão local
  useEffect(() => {
    if (!isSupabaseConfigured) {
      setUseLocalMode(import.meta.env.DEV)
      const localSession = import.meta.env.DEV ? localAuthGetSession() : null
      if (localSession) {
        setUser({ id: localSession.id, email: localSession.email })
        setProfile(localSession)
      }
      setLoading(false)
      return
    }

    let active = true
    let profileTimer
    async function applySession(session) {
      if (!active) return
      const currentUser = session?.user ?? null
      setUser(currentUser)
      if (currentUser) await fetchProfile(currentUser)
      else setProfile(null)
      if (active) setLoading(false)
    }
    supabase.auth.getSession().then(({ data, error }) => {
      if (error) throw error
      return applySession(data.session)
    }).catch(() => { if (active) setLoading(false) })
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'INITIAL_SESSION' || !active) return
      // Consulta o perfil fora do callback para liberar o lock do Auth.
      clearTimeout(profileTimer)
      profileTimer = setTimeout(() => { void applySession(session) }, 0)
    })
    return () => { active = false; clearTimeout(profileTimer); subscription.unsubscribe() }
  }, [fetchProfile])

  const login = async (email, password) => {
    if (!isSupabaseConfigured && !import.meta.env.DEV) throw new Error('Acesso temporariamente indisponível. Tente novamente mais tarde.')
    if (useLocalMode) {
      const profile = localAuthLogin(email, password) // lança erro se inválido
      setUser({ id: profile.id, email: profile.email })
      setProfile(profile)
      return { user: profile }
    }
    const { data, error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) throw error
    if (data?.user) await fetchProfile(data.user)
    return data
  }

  const signup = async (email, password, metadata) => {
    if (!isSupabaseConfigured || useLocalMode) {
      throw new Error('Cadastro desabilitado em modo local. Configure o Supabase para cadastrar novos usuários.')
    }
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: metadata }
    })
    if (error) throw error
    return data
  }

  const logout = async () => {
    if (useLocalMode) {
      localAuthLogout()
    } else {
      await supabase.auth.signOut()
    }
    setUser(null)
    setProfile(null)
  }

  const refreshProfile = async () => {
    if (useLocalMode) {
      const local = localAuthGetSession()
      if (local) setProfile(local)
      return local
    }
    if (user) return await fetchProfile(user)
  }

  return (
    <AuthContext.Provider value={{
      user,
      profile,
      loading,
      login,
      signup,
      logout,
      refreshProfile,
      isLocalMode: useLocalMode,
      isAdmin: profile?.role === 'admin',
      isApproved: profile?.status === 'active' || profile?.status === 'approved',
      isPending: profile?.status === 'pending',
      isSuspended: profile?.status === 'suspended' || profile?.status === 'rejected'
    }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useSupabaseAuth = () => {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useSupabaseAuth must be used within AuthProvider')
  return context
}
