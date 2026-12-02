import { publicSiteOrigin } from '../src/lib/config.js'

const pages = ['/', '/imoveis', '/sobre', '/contato', '/vender', '/seja-um-corretor', '/privacidade', '/termos']
function sitemap(origin,paths) {
  return '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + paths.map(path => '  <url><loc>' + origin + path + '</loc></url>').join('\n') + '\n</urlset>\n'
}
export function seoAssets(env) {
  const origin = publicSiteOrigin(env.VITE_SITE_URL)
  return {
    name:'vivabelle-seo-assets',
    configureServer(server) {
      server.middlewares.use((request,response,next) => {
        if (request.url === '/robots.txt') { response.setHeader('Content-Type','text/plain'); response.end('User-agent: *\nDisallow: /\n'); return }
        if (request.url === '/sitemap.xml') { response.setHeader('Content-Type','application/xml'); response.end(sitemap('',[])); return }
        next()
      })
    },
    async generateBundle() {
      const paths = [...pages]
      if (origin && env.VITE_SUPABASE_URL && env.VITE_SUPABASE_ANON_KEY) {
        for (const [table,prefix,filter] of [['properties','/imoveis/','&status=eq.ativo'],['public_brokers','/corretor/','']]) {
          try {
            const result = await fetch(env.VITE_SUPABASE_URL + '/rest/v1/' + table + '?select=id' + filter,{ headers:{ apikey:env.VITE_SUPABASE_ANON_KEY },signal:AbortSignal.timeout(8000) })
            if (!result.ok) throw new Error('Catálogo indisponível')
            for (const row of await result.json()) paths.push(prefix + encodeURIComponent(row.id))
          } catch { this.warn('Sitemap: não foi possível incluir os registros de ' + table + '. Valide a conexão antes da publicação.') }
        }
      }
      this.emitFile({ type:'asset',fileName:'robots.txt',source:origin ? 'User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /cadastro-\nDisallow: /conta-\nSitemap: ' + origin + '/sitemap.xml\n' : 'User-agent: *\nDisallow: /\n' })
      this.emitFile({ type:'asset',fileName:'sitemap.xml',source:sitemap(origin,origin ? paths : []) })
    },
  }
}
