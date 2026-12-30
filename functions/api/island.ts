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

async function handleScores(url: URL) {
  const league = url.searchParams.get('league') || 'eng.1'
  if (!ALLOWED_LEAGUES.has(league)) {
    return json({ error: 'Unsupported league' }, 400, 10)
  }
  const espnUrl = `https://site.api.espn.com/apis/site/v2/sports/soccer/${league}/scoreboard`
  const res = await fetch(espnUrl, { headers: { Accept: 'application/json' } })
  if (!res.ok) {
    return json({ events: [] }, 502, 10)
  }
  const data = (await res.json()) as { events?: unknown[] }
  return json({ league, events: data.events ?? [] }, 200, 45)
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

export const onRequestGet: PagesFunction<Env> = async ({ request, env }) => {
  const url = new URL(request.url)
  const type = url.searchParams.get('type') || 'scores'
  try {
    if (type === 'spotify') return await handleSpotify(env)
    return await handleScores(url)
  } catch {
    return json({ error: 'Upstream unavailable' }, 502, 10)
  }
}
