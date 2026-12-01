import { test as base, expect } from '@playwright/test'

export const test = base.extend({
  page: async ({ page }, run) => {
    const errors = []
    page.on('pageerror', error => errors.push(error.message))
    await run(page)
    expect(errors, 'O fluxo não deve lançar exceções de JavaScript').toEqual([])
  },
})
export { expect }
