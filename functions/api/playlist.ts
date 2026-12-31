interface KVNamespaceLike {
  get(key: string, type?: 'text' | 'json'): Promise<unknown>
  put(key: string, value: string): Promise<void>
}

interface Env {
  PORTFOLIO_KV?: KVNamespaceLike
  ADMIN_PASSCODE?: string
  VITE_ADMIN_PASSCODE?: string
}

interface PlaylistTrack {
  id: string
  title: string
  artist: string
  coverUrl: string
  url: string
  duration?: string
}

interface StoredPlaylist {
  playlist: PlaylistTrack[]
  updatedAt: string
}

const PLAYLIST_KEY = 'island_playlist_v1'

function jsonResponse(body: unknown, status = 200, maxAge = 0): Response {
  const cacheHeader =
    maxAge > 0 ? `public, max-age=${maxAge}, s-maxage=${maxAge * 2}` : 'no-store'
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': cacheHeader,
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

function sanitizePlaylist(raw: unknown): PlaylistTrack[] {
  if (!Array.isArray(raw)) return []
  const seen = new Set<string>()
  const out: PlaylistTrack[] = []
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue
    const t = item as Partial<PlaylistTrack>
    const id = typeof t.id === 'string' ? t.id.trim() : ''
    if (!/^[a-zA-Z0-9_-]{11}$/.test(id) || seen.has(id)) continue
    seen.add(id)
    const title = typeof t.title === 'string' && t.title.trim() ? t.title.trim().slice(0, 120) : id
    const artist =
      typeof t.artist === 'string' && t.artist.trim() ? t.artist.trim().slice(0, 80) : 'YouTube'
    out.push({
      id,
      title,
      artist,
      coverUrl: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
      url: `https://www.youtube.com/watch?v=${id}`,
      ...(typeof t.duration === 'string' && t.duration.trim()
        ? { duration: t.duration.trim().slice(0, 16) }
        : {}),
    })
    if (out.length >= 20) break
  }
  return out
}

export const onRequestGet = async (context: { env: Env }): Promise<Response> => {
  const { env } = context
  if (!env.PORTFOLIO_KV) {
    return jsonResponse({ kvReady: false, playlist: null, updatedAt: null }, 200, 30)
  }
  try {
    const raw = (await env.PORTFOLIO_KV.get(PLAYLIST_KEY, 'json')) as StoredPlaylist | null
    const playlist = sanitizePlaylist(raw?.playlist)
    return jsonResponse(
      {
        kvReady: true,
        playlist: playlist.length > 0 ? playlist : null,
        updatedAt: raw?.updatedAt ?? null,
      },
      200,
      15,
    )
  } catch {
    return jsonResponse({ kvReady: false, playlist: null, updatedAt: null }, 200, 10)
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
          'Cloudflare KV (PORTFOLIO_KV) is not bound yet. Bind PORTFOLIO_KV in Cloudflare Pages Settings -> Bindings.',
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
    const body = (await request.json()) as { playlist?: unknown }
    const playlist = sanitizePlaylist(body?.playlist)
    if (playlist.length === 0) {
      return jsonResponse({ ok: false, error: 'Keep at least 1 valid YouTube track.' }, 400)
    }

    const record: StoredPlaylist = {
      playlist,
      updatedAt: new Date().toISOString(),
    }
    await env.PORTFOLIO_KV.put(PLAYLIST_KEY, JSON.stringify(record))

    return jsonResponse({
      ok: true,
      count: playlist.length,
      updatedAt: record.updatedAt,
      message: `Saved ${playlist.length} track(s) to Cloudflare KV. Live for all visitors!`,
    })
  } catch {
    return jsonResponse({ ok: false, error: 'Invalid JSON payload.' }, 400)
  }
}
