interface Env {
  SPOTIFY_CLIENT_ID?: string
  SPOTIFY_CLIENT_SECRET?: string
  SPOTIFY_REFRESH_TOKEN?: string
}

const ALLOWED_LEAGUES = new Set([
  'eng.1',
  'esp.1',
  'ita.1',
  'ger.1',
  'fra.1',
  'uefa.champions',
])

const json = (data: unknown, status = 200, maxAge = 30) =>
  new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': `public, max-age=${maxAge}, s-maxage=${maxAge}`,
    },
  })

function yyyymmdd(offsetDays: number): string {
  const d = new Date(Date.now() + offsetDays * 86_400_000)
  return d.toISOString().slice(0, 10).replace(/-/g, '')
}

async function fetchEspnScoreboard(url: string): Promise<Array<{ id?: string }>> {
  const res = await fetch(url, { headers: { Accept: 'application/json' } })
  if (!res.ok) return []
  const data = (await res.json()) as { events?: Array<{ id?: string }> }
  return Array.isArray(data.events) ? data.events : []
}

async function handleScores(url: URL) {
  const league = url.searchParams.get('league') || 'eng.1'
  if (!ALLOWED_LEAGUES.has(league)) {
    return json({ error: 'Unsupported league' }, 400, 10)
  }
  const base = `https://site.api.espn.com/apis/site/v2/sports/soccer/${league}/scoreboard`
  const settled = await Promise.allSettled([
    fetchEspnScoreboard(base),
    fetchEspnScoreboard(`${base}?dates=${yyyymmdd(-1)}`),
    fetchEspnScoreboard(`${base}?dates=${yyyymmdd(-2)}`),
  ])

  const seen = new Set<string>()
  const events: Array<{ id?: string }> = []
  for (const r of settled) {
    if (r.status !== 'fulfilled') continue
    for (const ev of r.value) {
      const key = ev?.id
      if (key && seen.has(key)) continue
      if (key) seen.add(key)
      events.push(ev)
    }
  }

  return json({ league, events }, 200, 45)
}

async function handleSpotify(env: Env) {
  const { SPOTIFY_CLIENT_ID, SPOTIFY_CLIENT_SECRET, SPOTIFY_REFRESH_TOKEN } = env
  if (!SPOTIFY_CLIENT_ID || !SPOTIFY_CLIENT_SECRET || !SPOTIFY_REFRESH_TOKEN) {
    return json({ connected: false, isPlaying: false, track: null }, 200, 60)
  }

  const basic = btoa(`${SPOTIFY_CLIENT_ID}:${SPOTIFY_CLIENT_SECRET}`)
  const tokenRes = await fetch('https://accounts.spotify.com/api/token', {
    method: 'POST',
    headers: {
      Authorization: `Basic ${basic}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: new URLSearchParams({
      grant_type: 'refresh_token',
      refresh_token: SPOTIFY_REFRESH_TOKEN,
    }),
  })

  if (!tokenRes.ok) {
    return json({ connected: false, isPlaying: false, track: null }, 200, 30)
  }

  const { access_token: accessToken } = (await tokenRes.json()) as { access_token?: string }
  if (!accessToken) {
    return json({ connected: false, isPlaying: false, track: null }, 200, 30)
  }

  const headers = { Authorization: `Bearer ${accessToken}` }

  // 1. Try currently playing
  const nowRes = await fetch('https://api.spotify.com/v1/me/player/currently-playing', { headers })
  if (nowRes.status === 200) {
    const data = (await nowRes.json()) as {
      is_playing?: boolean
      progress_ms?: number
      item?: {
        name?: string
        duration_ms?: number
        external_urls?: { spotify?: string }
        artists?: Array<{ name?: string }>
        album?: { name?: string; images?: Array<{ url?: string }> }
      }
    }
    if (data.item) {
      return json(
        {
          connected: true,
          isPlaying: Boolean(data.is_playing),
          track: {
            title: data.item.name ?? 'Unknown',
            artist: (data.item.artists ?? []).map((a) => a.name).filter(Boolean).join(', '),
            album: data.item.album?.name ?? '',
            coverUrl: data.item.album?.images?.[0]?.url ?? '',
            songUrl: data.item.external_urls?.spotify ?? 'https://open.spotify.com',
            progressMs: data.progress_ms ?? 0,
            durationMs: data.item.duration_ms ?? 0,
          },
        },
        200,
        15,
      )
    }
  }

  // 2. Fallback to recently played
  const recentRes = await fetch('https://api.spotify.com/v1/me/player/recently-played?limit=1', {
    headers,
  })
  if (recentRes.ok) {
    const recent = (await recentRes.json()) as {
      items?: Array<{
        track?: {
          name?: string
          duration_ms?: number
          external_urls?: { spotify?: string }
          artists?: Array<{ name?: string }>
          album?: { name?: string; images?: Array<{ url?: string }> }
        }
      }>
    }
    const item = recent.items?.[0]?.track
    if (item) {
      return json(
        {
          connected: true,
          isPlaying: false,
          track: {
            title: item.name ?? 'Unknown',
            artist: (item.artists ?? []).map((a) => a.name).filter(Boolean).join(', '),
            album: item.album?.name ?? '',
            coverUrl: item.album?.images?.[0]?.url ?? '',
            songUrl: item.external_urls?.spotify ?? 'https://open.spotify.com',
            progressMs: 0,
            durationMs: item.duration_ms ?? 0,
          },
        },
        200,
        30,
      )
    }
  }

  return json({ connected: true, isPlaying: false, track: null }, 200, 30)
}

interface YtSearchResult {
  id: string
  title: string
  artist: string
  duration: string
  coverUrl: string
  url: string
}

interface YtRun {
  text?: string
}

interface YtVideoRenderer {
  videoId?: string
  title?: { runs?: YtRun[] }
  ownerText?: { runs?: YtRun[] }
  lengthText?: { simpleText?: string }
  thumbnail?: { thumbnails?: Array<{ url?: string }> }
}

interface YtSearchResponse {
  contents?: {
    twoColumnSearchResultsRenderer?: {
      primaryContents?: {
        sectionListRenderer?: {
          contents?: Array<{
            itemSectionRenderer?: {
              contents?: Array<{ videoRenderer?: YtVideoRenderer }>
            }
          }>
        }
      }
    }
  }
}

async function handleYtSearch(url: URL) {
  const q = (url.searchParams.get('q') || '').trim().slice(0, 80)
  if (q.length < 2) {
    return json({ results: [] }, 200, 60)
  }

  const res = await fetch('https://www.youtube.com/youtubei/v1/search?prettyPrint=false', {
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

  if (!res.ok) {
    return json({ results: [] }, 502, 10)
  }

  const data = (await res.json()) as YtSearchResponse
  const sections =
    data.contents?.twoColumnSearchResultsRenderer?.primaryContents?.sectionListRenderer?.contents ??
    []

  const results: YtSearchResult[] = []
  const seen = new Set<string>()
  for (const sec of sections) {
    const items = sec.itemSectionRenderer?.contents ?? []
    for (const item of items) {
      const v = item.videoRenderer
      if (!v?.videoId || seen.has(v.videoId)) continue
      seen.add(v.videoId)
      const title = (v.title?.runs ?? []).map((r) => r.text ?? '').join('').trim()
      if (!title) continue
      const artist = (v.ownerText?.runs ?? []).map((r) => r.text ?? '').join('').trim() || 'YouTube'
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

  return json({ results }, 200, 600)
}

async function handleYtSuggest(url: URL) {
  const q = (url.searchParams.get('q') || '').trim().slice(0, 80)
  if (q.length < 2) {
    return json({ suggestions: [] }, 200, 60)
  }
  const suggestUrl = `https://suggestqueries.google.com/complete/search?client=firefox&ds=yt&hl=en&gl=ID&q=${encodeURIComponent(q)}`
  const res = await fetch(suggestUrl, {
    headers: { Accept: 'application/json' },
  })
  if (!res.ok) {
    return json({ suggestions: [] }, 502, 10)
  }
  const data = (await res.json()) as [string, string[]]
  const raw = Array.isArray(data?.[1]) ? data[1] : []
  const suggestions = raw
    .filter((s): s is string => typeof s === 'string' && s.trim().length > 0)
    .slice(0, 5)
  return json({ suggestions }, 200, 300)
}

export const onRequestGet: PagesFunction<Env> = async ({ request, env }) => {
  const url = new URL(request.url)
  const type = url.searchParams.get('type') || 'scores'
  try {
    if (type === 'spotify') return await handleSpotify(env)
    if (type === 'yt-suggest') return await handleYtSuggest(url)
    if (type === 'yt-search') return await handleYtSearch(url)
    return await handleScores(url)
  } catch {
    return json({ error: 'Upstream unavailable' }, 502, 10)
  }
}
