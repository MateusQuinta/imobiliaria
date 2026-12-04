import { defineConfig } from '@playwright/test'
import { existsSync } from 'node:fs'

const chrome = process.env.PLAYWRIGHT_CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe'
export default defineConfig({
  testDir: './tests/e2e',
  workers: 1,
  use: {
    viewport: { width: 1280, height: 800 },
    launchOptions: existsSync(chrome) ? { executablePath: chrome } : {},
    trace: 'retain-on-failure',
  },
  projects: [
    { name: 'demo', testMatch: /demo.spec.js/, use: { baseURL: 'http://127.0.0.1:5190' } },
    { name: 'production', testMatch: /production.spec.js/, use: { baseURL: 'http://127.0.0.1:5191' } },
    { name: 'legacy', testMatch: /legacy.spec.js/, use: { baseURL: 'http://127.0.0.1:5193' } },
    { name: 'integration', testMatch: /(integration|admin-a11y|owner-intake|profile-files).spec.js/, use: { baseURL: 'http://127.0.0.1:5192' } },
  ],
  webServer: [
    { command:'npm run dev -- --host 127.0.0.1 --port 5193 --strictPort',url:'http://127.0.0.1:5193',reuseExistingServer:false,
      env:{VITE_SUPABASE_URL:'https://e2e.supabase.co',VITE_SUPABASE_ANON_KEY:'sb_publishable_e2e_public_fixture_key_12345678',VITE_GA_MEASUREMENT_ID:'',VITE_OWNER_INTAKE_ENABLED:'false',VITE_PUBLIC_CATALOG_VIEW_ENABLED:'false',VITE_PUBLIC_LEAD_RPC_ENABLED:'false'} },
    { command:'npm run dev -- --host 127.0.0.1 --port 5192 --strictPort',url:'http://127.0.0.1:5192',reuseExistingServer:false,
      env:{ VITE_SUPABASE_URL:'https://e2e.supabase.co',VITE_SUPABASE_ANON_KEY:'sb_publishable_e2e_public_fixture_key_12345678',VITE_GA_MEASUREMENT_ID:'G-TEST1234',VITE_OWNER_INTAKE_ENABLED:'true',VITE_PUBLIC_CATALOG_VIEW_ENABLED:'true',VITE_PUBLIC_LEAD_RPC_ENABLED:'true' } },
    { command: 'npm run dev -- --host 127.0.0.1 --port 5190 --strictPort', url: 'http://127.0.0.1:5190', reuseExistingServer: false,
      env: { VITE_SUPABASE_URL: '', VITE_SUPABASE_ANON_KEY: '', VITE_GA_MEASUREMENT_ID: '' } },
    { command: 'npm run build -- --outDir dist-e2e && npm run preview -- --outDir dist-e2e --host 127.0.0.1 --port 5191 --strictPort', url: 'http://127.0.0.1:5191', reuseExistingServer: false,
      env: { VITE_SUPABASE_URL: '', VITE_SUPABASE_ANON_KEY: '', VITE_GA_MEASUREMENT_ID: '' } },
  ],
})
