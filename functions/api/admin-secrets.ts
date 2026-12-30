interface KVNamespaceLike {
  get(key: string, type?: 'text' | 'json'): Promise<unknown>
  put(key: string, value: string): Promise<void>
}

interface Env {
  PORTFOLIO_KV?: KVNamespaceLike
  ADMIN_PASSCODE?: string
  VITE_ADMIN_PASSCODE?: string
}

interface StoredRoute {
  id: string
  label: string
  provider: 'gemini' | 'openai'
  model: string
  baseUrl: string
  enabled: boolean
  apiKey: string
}

interface StoredPool {
  stickyCount: number
  routes: StoredRoute[]
  updatedAt: string
}

const POOL_KEY = 'rag_pool_v1'

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  })
}

function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false
  let diff = 0
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i)
  }
  return diff === 0
}

export const onRequestGet = async (context: { env: Env }): Promise<Response> => {
  const { env } = context
  if (!env.PORTFOLIO_KV) {
    return jsonResponse({ kvReady: false, routeCount: 0 })
  }
  try {
    const raw = (await env.PORTFOLIO_KV.get(POOL_KEY, 'json')) as StoredPool | null
    const routeCount = Array.isArray(raw?.routes) ? raw.routes.length : 0
    return jsonResponse({
      kvReady: true,
      routeCount,
      updatedAt: raw?.updatedAt ?? null,
    })
  } catch {
    return jsonResponse({ kvReady: false, routeCount: 0 })
  }
}

export const onRequestPost = async (context: {
  request: Request
  env: Env
}): Promise<Response> => {
  const { request, env } = context

  if (!env.PORTFOLIO_KV) {
    return jsonResponse(
      {
        ok: false,
        error:
          'Cloudflare KV (PORTFOLIO_KV) is not bound yet. Bind a KV namespace named PORTFOLIO_KV in Cloudflare Pages Settings -> Bindings.',
      },
      503,
    )
  }

  const expectedPin = (env.ADMIN_PASSCODE || env.VITE_ADMIN_PASSCODE || 'alif2026').trim()
  const providedPin = (request.headers.get('X-Admin-Passcode') || '').trim()

  if (!providedPin || !constantTimeEqual(providedPin, expectedPin)) {
    return jsonResponse({ ok: false, error: 'Unauthorized: invalid admin passcode.' }, 401)
  }

  try {
    const payload = (await request.json()) as {
      stickyCount?: number
      routes?: Array<{
        id: string
        label?: string
        provider: 'gemini' | 'openai'
        model?: string
        baseUrl?: string
        enabled?: boolean
      }>
      routeKeys?: Record<string, string>
    }

    const incomingRoutes = Array.isArray(payload.routes) ? payload.routes : []
    const incomingKeys = payload.routeKeys && typeof payload.routeKeys === 'object' ? payload.routeKeys : {}

    const activeRoutes: StoredRoute[] = []
    for (const r of incomingRoutes) {
      if (!r || !r.id || r.enabled === false) continue
      const apiKey = (incomingKeys[r.id] || '').trim()
      if (!apiKey) continue
      activeRoutes.push({
        id: String(r.id),
        label: String(r.label || `${r.provider} route`),
        provider: r.provider === 'openai' ? 'openai' : 'gemini',
        model: String(r.model || (r.provider === 'openai' ? 'gpt-4o-mini' : 'gemini-2.5-flash')).trim(),
        baseUrl: String(r.baseUrl || '').trim(),
        enabled: true,
        apiKey,
      })
    }

    const pool: StoredPool = {
      stickyCount: Math.max(1, Math.min(999, Math.floor(Number(payload.stickyCount) || 1))),
      routes: activeRoutes,
      updatedAt: new Date().toISOString(),
    }

    await env.PORTFOLIO_KV.put(POOL_KEY, JSON.stringify(pool))

    return jsonResponse({
      ok: true,
      activeRoutes: activeRoutes.length,
      message:
        activeRoutes.length > 0
          ? `Synced ${activeRoutes.length} active route(s) to Cloudflare KV. Live for all visitors!`
          : 'Cleared cloud routes (0 enabled routes with API keys).',
    })
  } catch {
    return jsonResponse({ ok: false, error: 'Invalid JSON payload.' }, 400)
  }
}
