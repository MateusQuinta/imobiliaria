export function isPublicSupabaseKey(key) {
  if (/^sb_publishable_[A-Za-z0-9_-]{20,}$/.test(key || '')) return true
  try {
    const part = String(key).split('.')[1].replace(/-/g,'+').replace(/_/g,'/')
    return JSON.parse(atob(part)).role === 'anon'
  } catch { return false }
}

export function isSupabaseUrl(value, development = false) {
  try {
    const url = new URL(value)
    if (url.username || url.password || url.search || url.hash || url.pathname !== '/') return false
    if (/mock|your[-_]|placeholder/i.test(url.hostname)) return false
    return url.protocol === 'https:' || (development && url.protocol === 'http:' && ['localhost','127.0.0.1','[::1]'].includes(url.hostname))
  } catch { return false }
}

export function publicSiteOrigin(value) {
  try {
    const url = new URL(value)
    if (url.protocol !== 'https:' || url.username || url.password || url.pathname !== '/' || url.search || url.hash) return ''
    if (/localhost|127\.0\.0\.1|\[::1\]|yourdomain|example\.(com|org|net)|\.(test|invalid|example)$/i.test(url.hostname)) return ''
    return url.origin
  } catch { return '' }
}

export function assertSafeFrontendEnv(env) {
  const key = env.VITE_SUPABASE_ANON_KEY
  if (key && !/your[-_]|placeholder|^mock-key$/.test(key) && !isPublicSupabaseKey(key)) {
    throw new Error('VITE_SUPABASE_ANON_KEY deve conter somente uma chave publicável ou anon. Chaves secretas e service_role não podem entrar no frontend.')
  }
}
