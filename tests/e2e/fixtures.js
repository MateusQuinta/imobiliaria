import { test as base, expect } from '@playwright/test'

export const test = base.extend({
  page: async ({ page }, run) => {
    const errors = []
    const unexpectedBackend = []
    await page.route('**/*',async route => {
      const url = new URL(route.request().url())
      if (url.hostname.endsWith('.supabase.co') || (!['GET','HEAD'].includes(route.request().method()) && !['127.0.0.1','localhost'].includes(url.hostname))) {
        unexpectedBackend.push(route.request().method() + ' ' + url.origin + url.pathname)
        await route.abort('blockedbyclient')
        return
      }
      await route.fallback()
    })
    page.on('pageerror', error => errors.push(error.message))
    await run(page)
    expect(errors, 'O fluxo não deve lançar exceções de JavaScript').toEqual([])
    expect(unexpectedBackend,'Testes não podem acessar um backend Supabase real').toEqual([])
  },
})
export { expect }
