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

      // Dev-only proxy for Live Island YouTube search & autocomplete (mirrors functions/api/island.ts)
      server.middlewares.use('/api/island', async (req, res, next) => {
        const reqUrl = new URL(req.url ?? '/', 'http://localhost')
        const type = reqUrl.searchParams.get('type')
        if (type !== 'yt-search' && type !== 'yt-suggest') {
          next()
          return
        }
        const q = (reqUrl.searchParams.get('q') ?? '').trim().slice(0, 80)
        res.setHeader('Content-Type', 'application/json')
        if (type === 'yt-suggest') {
          if (q.length < 2) {
            res.end(JSON.stringify({ suggestions: [] }))
            return
          }
          try {
            const sgRes = await fetch(
              `https://suggestqueries.google.com/complete/search?client=firefox&ds=yt&hl=en&gl=ID&q=${encodeURIComponent(q)}`,
              { headers: { Accept: 'application/json' } },
            )
            if (!sgRes.ok) {
              res.statusCode = 502
              res.end(JSON.stringify({ suggestions: [] }))
              return
            }
            const data = (await sgRes.json()) as [string, string[]]
            const suggestions = (Array.isArray(data?.[1]) ? data[1] : [])
              .filter((s): s is string => typeof s === 'string' && s.trim().length > 0)
              .slice(0, 5)
            res.end(JSON.stringify({ suggestions }))
          } catch {
            res.statusCode = 502
            res.end(JSON.stringify({ suggestions: [] }))
          }
          return
        }
        if (q.length < 2) {
          res.end(JSON.stringify({ results: [] }))
          return
        }
        try {
          const ytRes = await fetch('https://www.youtube.com/youtubei/v1/search?prettyPrint=false', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Accept: 'application/json',
              'Accept-Language': 'en-US,en;q=0.9',
            },
            body: JSON.stringify({
              context: {
                client: {
                  clientName: 'WEB',
                  clientVersion: '2.20250101.00.00',
                  hl: 'en',
                  gl: 'ID',
                },
              },
              query: q,
              params: 'EgIQAQ==',
            }),
          })
          if (!ytRes.ok) {
            res.statusCode = 502
            res.end(JSON.stringify({ results: [] }))
            return
          }
          type YtRun = { text?: string }
          type YtResp = {
            contents?: {
              twoColumnSearchResultsRenderer?: {
                primaryContents?: {
                  sectionListRenderer?: {
                    contents?: Array<{
                      itemSectionRenderer?: {
                        contents?: Array<{
                          videoRenderer?: {
                            videoId?: string
                            title?: { runs?: YtRun[] }
                            ownerText?: { runs?: YtRun[] }
                            lengthText?: { simpleText?: string }
                          }
                        }>
                      }
                    }>
                  }
                }
              }
            }
          }
          const data = (await ytRes.json()) as YtResp
          const sections =
            data.contents?.twoColumnSearchResultsRenderer?.primaryContents?.sectionListRenderer
              ?.contents ?? []
          const results: Array<{
            id: string
            title: string
            artist: string
            duration: string
            coverUrl: string
            url: string
          }> = []
          const seen = new Set<string>()
          for (const sec of sections) {
            for (const item of sec.itemSectionRenderer?.contents ?? []) {
              const v = item.videoRenderer
              if (!v?.videoId || seen.has(v.videoId)) continue
              seen.add(v.videoId)
              const title = (v.title?.runs ?? []).map((r) => r.text ?? '').join('').trim()
              if (!title) continue
              const artist =
                (v.ownerText?.runs ?? []).map((r) => r.text ?? '').join('').trim() || 'YouTube'
              results.push({
                id: v.videoId,
                title,
                artist,
                duration: v.lengthText?.simpleText ?? '',
                coverUrl: `https://i.ytimg.com/vi/${v.videoId}/hqdefault.jpg`,
                url: `https://www.youtube.com/watch?v=${v.videoId}`,
              })
              if (results.length >= 6) break
            }
            if (results.length >= 6) break
          }
          res.end(JSON.stringify({ results }))
        } catch {
          res.statusCode = 502
          res.end(JSON.stringify({ results: [] }))
        }
      })
    },
  }
}

export default defineConfig({
  plugins: [react(), tailwindcss(), adminConfigSyncPlugin()],
})
