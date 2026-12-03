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
import { createContext, useContext, useEffect, useState, useCallback, useRef } from 'react'
import { supabase, isSupabaseConfigured } from '../lib/supabase'
import { ADMIN_PROFILE_FIELDS } from '../lib/adminProfile'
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

  const sessionVersion = useRef(0)
  const sessionUserId = useRef(null)

  // Busca perfil do Supabase
  const fetchProfile = useCallback(async (currentUser) => {
    if (!currentUser) return null
    try {
      const { data, error } = await supabase
        .from('admin_users')
        .select(ADMIN_PROFILE_FIELDS)
        .eq('id', currentUser.id)
        .maybeSingle()
        .abortSignal(AbortSignal.timeout(10000))

      return error ? null : data
    } catch { return null }
  }, [])

  const applySession = useCallback(async (session) => {
    const version = ++sessionVersion.current
    const currentUser = session?.user ?? null
    const sameUser = currentUser !== null && sessionUserId.current === currentUser.id
    sessionUserId.current = currentUser?.id ?? null
    // Renovar o token da mesma conta não desmonta formulários em edição.
    // O perfil continua sendo revalidado; falha/suspensão retira o acesso.
    if (!sameUser) {
      setLoading(true)
      setProfile(null)
    }
    setUser(currentUser)
    const result = await fetchProfile(currentUser)
    if (version === sessionVersion.current) {
      // Dados idênticos conservam a referência para não reinicializar editores de perfil.
      setProfile(previous => sameUser && previous && result &&
        Object.keys(previous).length === Object.keys(result).length &&
        Object.entries(result).every(([field,value]) => Object.is(previous[field],value))
        ? previous : result)
      setLoading(false)
    }
    return result
  },[fetchProfile])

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
    supabase.auth.getSession().then(({ data, error }) => {
      if (error) throw error
      if (active) return applySession(data.session)
    }).catch(() => { if (active) setLoading(false) })
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'INITIAL_SESSION' || !active) return
      // Consulta o perfil fora do callback para liberar o lock do Auth.
      clearTimeout(profileTimer)
      profileTimer = setTimeout(() => { void applySession(session) }, 0)
    })
    return () => { active = false; sessionVersion.current++; clearTimeout(profileTimer); subscription.unsubscribe() }
  }, [applySession])

  const login = async (email, password) => {
    if (!isSupabaseConfigured && !import.meta.env.DEV) throw new Error('Acesso temporariamente indisponível. Tente novamente mais tarde.')
    if (useLocalMode) {
      const profile = localAuthLogin(email, password) // lança erro se inválido
      setUser({ id: profile.id, email: profile.email })
      setProfile(profile)
      return { user: profile,profile }
    }
    const { data, error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) throw error
    const resolvedProfile = await applySession(data.session)
    return { ...data,profile:resolvedProfile }
  }

  const signup = async (email, password, metadata) => {
    if (!isSupabaseConfigured || useLocalMode) {
      throw new Error('Cadastro desabilitado em modo local. Configure o Supabase para cadastrar novos usuários.')
    }
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: metadata, emailRedirectTo: window.location.origin + '/cadastro-em-analise' }
    })
    if (error) throw error
    return data
  }

  const logout = async () => {
    if (useLocalMode) {
      localAuthLogout()
    } else {
      const { error } = await supabase.auth.signOut()
      if (error) throw error
    }
    sessionVersion.current++
    sessionUserId.current = null
    setUser(null)
    setProfile(null)
    setLoading(false)
  }

  const refreshProfile = async () => {
    if (useLocalMode) {
      const local = localAuthGetSession()
      if (local) setProfile(local)
      return local
    }
    if (user) {
      const id = sessionVersion.current
      const result = await fetchProfile(user)
      if (id === sessionVersion.current) setProfile(result)
      return result
    }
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
