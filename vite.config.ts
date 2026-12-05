import { cpSync, existsSync } from 'node:fs'
import path from 'node:path'
import { defineConfig } from 'vite'
import type { Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// NIC-1158: sign-in files for nuance.xyz (.well-known/ii-alternative-origins,
// ic-domains) ship in the prod build only. They live in public-prod/ and are
// copied into the output in writeBundle, i.e. after Vite copied public/, so
// same-named files in public-prod/ overwrite those from public/.
function publicProd(): Plugin {
  let target: unknown
  let src = ''
  let out = ''
  return {
    name: 'public-prod',
    apply: 'build',
    configResolved(config) {
      target = config.env.VITE_DEPLOY_TARGET
      src = path.resolve(config.root, 'public-prod')
      out = path.resolve(config.root, config.build.outDir)
    },
    writeBundle() {
      if (target !== 'prod') return
      if (!existsSync(src)) {
        this.error(
          'VITE_DEPLOY_TARGET=prod but public-prod/ is missing: refusing to build production without the .well-known sign-in files (NIC-1158).',
        )
      }
      cpSync(src, out, { recursive: true, force: true })
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss(), publicProd()],
})
