import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import fs from 'node:fs'
import path from 'node:path'
import { defineConfig, type Plugin } from 'vite'

/**
 * Local-only dev middleware so the /admin dashboard can persist
 * `public/portfolio-config.json` directly to disk without manual coding.
 * Secrets (API keys, passcodes) are never accepted or written here.
 */
function adminConfigSyncPlugin(): Plugin {
  return {
    name: 'alif-admin-config-sync',
    configureServer(server) {
      server.middlewares.use('/__admin/save-config', (req, res) => {
        if (req.method !== 'POST') {
          res.statusCode = 405
          res.end('Method Not Allowed')
          return
        }

        let body = ''
        req.on('data', (chunk) => {
          body += chunk
          if (body.length > 8 * 1024 * 1024) {
            req.destroy()
          }
        })

        req.on('end', () => {
          try {
            const parsed = JSON.parse(body) as Record<string, unknown>
            // Defensive scrub in case any secret field is ever sent
            delete parsed.secrets
            const outDir = path.resolve(process.cwd(), 'public')
            if (!fs.existsSync(outDir)) fs.mkdirSync(outDir, { recursive: true })
            const outPath = path.join(outDir, 'portfolio-config.json')
            fs.writeFileSync(outPath, JSON.stringify(parsed, null, 2) + '\n', 'utf-8')
            res.setHeader('Content-Type', 'application/json')
            res.end(JSON.stringify({ ok: true, path: 'public/portfolio-config.json' }))
          } catch (err) {
            res.statusCode = 400
            res.setHeader('Content-Type', 'application/json')
            res.end(
              JSON.stringify({
                ok: false,
                error: err instanceof Error ? err.message : 'Invalid JSON payload',
              }),
            )
          }
        })
      })
    },
  }
}

export default defineConfig({
  plugins: [react(), tailwindcss(), adminConfigSyncPlugin()],
})
