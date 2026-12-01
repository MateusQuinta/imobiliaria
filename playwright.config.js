import { defineConfig } from '@playwright/test'
import { existsSync } from 'node:fs'

const chrome = process.env.PLAYWRIGHT_CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe'
export default defineConfig({
  testDir: './tests/e2e',
  workers: 2,
  use: {
    viewport: { width: 1280, height: 800 },
    launchOptions: existsSync(chrome) ? { executablePath: chrome } : {},
    trace: 'retain-on-failure',
  },
  projects: [
    { name: 'demo', testMatch: /demo.spec.js/, use: { baseURL: 'http://127.0.0.1:5190' } },
    { name: 'production', testMatch: /production.spec.js/, use: { baseURL: 'http://127.0.0.1:5191' } },
  ],
  webServer: [
    { command: 'npm run dev -- --host 127.0.0.1 --port 5190 --strictPort', url: 'http://127.0.0.1:5190', reuseExistingServer: false,
      env: { VITE_SUPABASE_URL: '', VITE_SUPABASE_ANON_KEY: '', VITE_GA_MEASUREMENT_ID: '' } },
    { command: 'npm run build && npm run preview -- --host 127.0.0.1 --port 5191 --strictPort', url: 'http://127.0.0.1:5191', reuseExistingServer: false,
      env: { VITE_SUPABASE_URL: '', VITE_SUPABASE_ANON_KEY: '', VITE_GA_MEASUREMENT_ID: '' } },
  ],
})
