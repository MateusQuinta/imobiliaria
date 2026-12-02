import { writeFile } from 'node:fs/promises'
import AxeBuilder from '@axe-core/playwright'
import { test,expect } from './fixtures'
import { mockSupabase,essentials } from './mockSupabase'

for (const path of ['/admin/settings','/admin/profile','/admin/properties/new','/admin/leads','/admin/visits','/admin/commissions','/cadastro-em-analise','/admin/dashboard','/admin/approvals','/admin/brokers','/admin/audit','/admin/login','/admin/esqueci-senha','/admin/redefinir-senha','/conta-suspensa']) {
  test('acessibilidade administrativa: ' + path,async ({ page }) => {
    await mockSupabase(page,{ profile:{ role:path === '/cadastro-em-analise' ? 'corretor' : 'admin',status:path === '/cadastro-em-analise' ? 'pending' : path === '/conta-suspensa' ? 'suspended' : 'active' } })
    await page.goto(path)
    await essentials(page)
    await expect(page.getByRole('heading',{ level:1 })).toBeVisible()
    const result = await new AxeBuilder({ page }).withTags(['wcag2a','wcag2aa','wcag21aa']).analyze()
    const reportPath = test.info().outputPath('a11y.json')
    await writeFile(reportPath,JSON.stringify(result.violations,null,2))
    await test.info().attach('a11y',{ path:reportPath,contentType:'application/json' })
    expect(result.violations.map(rule => ({ rule:rule.id,count:rule.nodes.length,targets:rule.nodes.map(node => node.target) }))).toEqual([])
  })
}
