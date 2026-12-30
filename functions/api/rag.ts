interface KVNamespaceLike {
  get(key: string, type?: 'text' | 'json'): Promise<unknown>
  put(key: string, value: string): Promise<void>
}

interface Env {
  PORTFOLIO_KV?: KVNamespaceLike
  GEMINI_API_KEYS?: string
  GEMINI_API_KEY?: string
  GEMINI_MODEL?: string
  OPENAI_API_KEYS?: string
  OPENAI_API_KEY?: string
  OPENAI_MODEL?: string
  OPENAI_BASE_URL?: string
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
}

interface RrState {
  index: number
  uses: number
}

const POOL_KEY = 'rag_pool_v1'
const RR_KEY = 'rag_rr_v1'

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  })
}

function parseKeys(multi?: string, single?: string): string[] {
  const out: string[] = []
  if (multi) {
    for (const part of multi.split(/[\n,;]+/)) {
      const k = part.trim()
      if (k && !out.includes(k)) out.push(k)
    }
  }
  if (single) {
    const k = single.trim()
    if (k && !out.includes(k)) out.push(k)
  }
  return out
}

async function resolvePool(env: Env): Promise<StoredPool> {
  if (env.PORTFOLIO_KV) {
    try {
      const stored = (await env.PORTFOLIO_KV.get(POOL_KEY, 'json')) as StoredPool | null
      if (stored && Array.isArray(stored.routes) && stored.routes.length > 0) {
        return {
          stickyCount: Math.max(1, Math.floor(stored.stickyCount || 1)),
          routes: stored.routes.filter((r) => r.enabled !== false && Boolean(r.apiKey)),
        }
      }
    } catch {
      // Fall through to env vars if KV read fails
    }
  }

  const routes: StoredRoute[] = []
  const gemKeys = parseKeys(env.GEMINI_API_KEYS, env.GEMINI_API_KEY)
  const gemModel = (env.GEMINI_MODEL || 'gemini-2.5-flash').trim()
  gemKeys.forEach((apiKey, idx) => {
    routes.push({
      id: `cf-gem-${idx + 1}`,
      label: `Gemini #${idx + 1}`,
      provider: 'gemini',
      model: gemModel,
      baseUrl: '',
      enabled: true,
      apiKey,
    })
  })

  const oaiKeys = parseKeys(env.OPENAI_API_KEYS, env.OPENAI_API_KEY)
  const oaiModel = (env.OPENAI_MODEL || 'gpt-4o-mini').trim()
  const oaiBase = (env.OPENAI_BASE_URL || 'https://api.openai.com/v1').trim()
  oaiKeys.forEach((apiKey, idx) => {
    routes.push({
      id: `cf-oai-${idx + 1}`,
      label: `OpenAI #${idx + 1}`,
      provider: 'openai',
      model: oaiModel,
      baseUrl: oaiBase,
      enabled: true,
      apiKey,
    })
  })

  return { stickyCount: 1, routes }
}

async function callGemini(
  route: StoredRoute,
  systemPrompt: string,
  history: Array<{ role: 'user' | 'assistant'; content: string }>,
  question: string,
  temperature: number,
): Promise<{ answer: string; outputTokens?: number }> {
  const model = (route.model || 'gemini-2.5-flash').trim().replace(/^models\//i, '')
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`

  const contents = [
    ...history.slice(-6).map((m) => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: m.content }],
    })),
    { role: 'user', parts: [{ text: question }] },
  ]

  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-goog-api-key': route.apiKey,
    },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: systemPrompt }] },
      contents,
      generationConfig: { temperature, maxOutputTokens: 512 },
    }),
  })

  if (!res.ok) {
    const errText = await res.text().catch(() => '')
    throw new Error(`[${route.label}] Gemini (${res.status}): ${errText.slice(0, 120)}`)
  }

  const data = (await res.json()) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>
    usageMetadata?: { candidatesTokenCount?: number }
  }
  const text = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim()
  if (!text) throw new Error(`[${route.label}] Empty Gemini response`)
  return { answer: text, outputTokens: data.usageMetadata?.candidatesTokenCount }
}

async function callOpenAi(
  route: StoredRoute,
  systemPrompt: string,
  history: Array<{ role: 'user' | 'assistant'; content: string }>,
  question: string,
  temperature: number,
): Promise<{ answer: string; outputTokens?: number }> {
  const baseUrl = (route.baseUrl || 'https://api.openai.com/v1').trim().replace(/\/+$/, '')
  const model = (route.model || 'gpt-4o-mini').trim()

  const messages = [
    { role: 'system', content: systemPrompt },
    ...history.slice(-6).map((m) => ({ role: m.role, content: m.content })),
    { role: 'user', content: question },
  ]

  const res = await fetch(`${baseUrl}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${route.apiKey}`,
    },
    body: JSON.stringify({ model, messages, temperature, max_tokens: 512 }),
  })

  if (!res.ok) {
    const errText = await res.text().catch(() => '')
    throw new Error(`[${route.label}] API (${res.status}): ${errText.slice(0, 120)}`)
  }

  const data = (await res.json()) as {
    choices?: Array<{ message?: { content?: string } }>
    usage?: { completion_tokens?: number }
  }
  const text = data.choices?.[0]?.message?.content?.trim()
  if (!text) throw new Error(`[${route.label}] Empty model response`)
  return { answer: text, outputTokens: data.usage?.completion_tokens }
}

export const onRequestPost = async (context: {
  request: Request
  env: Env
}): Promise<Response> => {
  const { request, env } = context

  const pool = await resolvePool(env)
  if (pool.routes.length === 0) {
    return jsonResponse({ error: 'No cloud LLM routes configured.' }, 503)
  }

  let body: {
    question?: string
    systemPrompt?: string
    history?: Array<{ role: 'user' | 'assistant'; content: string }>
    tone?: 'casual' | 'professional'
  }
  try {
    body = (await request.json()) as typeof body
  } catch {
    return jsonResponse({ error: 'Invalid JSON request.' }, 400)
  }

  const question = (body.question || '').trim()
  const systemPrompt = (body.systemPrompt || '').trim()
  const history = Array.isArray(body.history) ? body.history : []
  const temperature = body.tone === 'professional' ? 0.38 : 0.55

  if (!question || !systemPrompt) {
    return jsonResponse({ error: 'Missing question or systemPrompt.' }, 400)
  }

  const total = pool.routes.length
  const stickyMax = Math.max(1, pool.stickyCount)

  let rr: RrState = { index: 0, uses: 0 }
  if (env.PORTFOLIO_KV) {
    try {
      const saved = (await env.PORTFOLIO_KV.get(RR_KEY, 'json')) as RrState | null
      if (saved && typeof saved.index === 'number' && typeof saved.uses === 'number') {
        rr = saved
      }
    } catch {
      // Ignore RR read error
    }
  }

  let startIdx = rr.index % total
  let currentUses = rr.uses
  if (currentUses >= stickyMax) {
    startIdx = (startIdx + 1) % total
    currentUses = 0
  }

  let lastError = 'All cloud routes failed.'
  for (let attempt = 0; attempt < total; attempt++) {
    const idx = (startIdx + attempt) % total
    const usesBefore = attempt === 0 ? currentUses : 0
    const route = pool.routes[idx]

    try {
      const result =
        route.provider === 'gemini'
          ? await callGemini(route, systemPrompt, history, question, temperature)
          : await callOpenAi(route, systemPrompt, history, question, temperature)

      const usedCount = usesBefore + 1
      const nextRr: RrState =
        usedCount >= stickyMax ? { index: (idx + 1) % total, uses: 0 } : { index: idx, uses: usedCount }
      if (env.PORTFOLIO_KV) {
        await env.PORTFOLIO_KV.put(RR_KEY, JSON.stringify(nextRr)).catch(() => {})
      }

      return jsonResponse({
        answer: result.answer,
        outputTokens: result.outputTokens,
        keySlot: {
          index: idx + 1,
          total,
          label: route.label,
          provider: route.provider,
          model: route.model,
          stickyUse: usedCount,
          stickyMax,
        },
      })
    } catch (err) {
      lastError = err instanceof Error ? err.message : 'Route failed'
    }
  }

  return jsonResponse({ error: lastError }, 502)
}
