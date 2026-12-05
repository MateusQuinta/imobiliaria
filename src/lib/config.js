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
  for (const [name, input] of Object.entries(env)) {
    if (!name.startsWith('VITE_') || !input) continue
    const value = String(input).trim()
    if (!value) continue
    const serverName = /PASSWORD|PASSWD|SECRET|SERVICE_ROLE|PRIVATE_KEY|DATABASE_URL|DB_URL/i.test(name)
    let privateRole = false, embeddedCredentials = false
    try {
      const parts = value.split('.')
      if (parts.length === 3) {
        const role = JSON.parse(atob(parts[1].replace(/-/g, '+').replace(/_/g, '/'))).role
        privateRole = typeof role === 'string' && role !== 'anon'
      }
    } catch { /* Não é um JWT reconhecível. */ }
    try {
      const url = new URL(value)
      embeddedCredentials = Boolean(url.username || url.password)
    } catch { /* Não é uma URL. */ }
    const secretKey = /^sb_secret_/i.test(value)
    const privateKey = /-----BEGIN (?:RSA |EC |OPENSSH |ENCRYPTED )?PRIVATE KEY-----/.test(value)
    const serverConnection = /^(?:postgres(?:ql)?|mysql|mongodb(?:\+srv)?|smtps?):\/\//i.test(value)
    if (serverName || privateRole || embeddedCredentials || secretKey || privateKey || serverConnection) {
      // Nunca incluir o valor recusado na mensagem ou no log do build.
      throw new Error('Variáveis VITE_* são públicas. Remova credenciais de servidor, sessão, banco ou chaves privadas da configuração do frontend.')
    }
  }
  const key = env.VITE_SUPABASE_ANON_KEY
  if (key && !/your[-_]|placeholder|^mock-key$/.test(key) && !isPublicSupabaseKey(key)) {
    throw new Error('VITE_SUPABASE_ANON_KEY deve conter somente uma chave publicável ou anon. Chaves secretas e service_role não podem entrar no frontend.')
  }
}
