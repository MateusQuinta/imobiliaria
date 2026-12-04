import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'
import { assertSafeFrontendEnv } from './src/lib/config.js'
import { seoAssets } from './scripts/seo-assets.mjs'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode,process.cwd(),'VITE_')
  assertSafeFrontendEnv(env)
  return {
  plugins: [react(),seoAssets(env)],
  // O preview dos testes é independente; seu build não deve recarregar
  // formulários abertos no servidor de desenvolvimento/homologação.
  server: { watch: { ignored: ['**/dist-e2e/**'] } },
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name: 'three', test: /node_modules[\\/]three[\\/]/, maxSize: 400_000, priority: 10 },
            { name: 'vendor', test: /node_modules/, maxSize: 400_000 },
          ],
        },
      },
    },
  },
  }
})
