import { useCallback, useEffect, useRef, useState } from 'react'

export type IslandMode = 'scores' | 'music' | 'news'
export type LeagueCode = 'eng.1' | 'esp.1' | 'ita.1' | 'ger.1' | 'uefa.champions'

export const LEAGUE_TABS: Array<{ code: LeagueCode; label: string; logo: string }> = [
  {
    code: 'eng.1',
    label: 'Premier League',
    logo: 'https://a.espncdn.com/i/leaguelogos/soccer/500-dark/23.png',
  },
  {
    code: 'esp.1',
    label: 'La Liga',
    logo: 'https://a.espncdn.com/i/leaguelogos/soccer/500-dark/15.png',
  },
  {
    code: 'ita.1',
    label: 'Serie A',
    logo: 'https://a.espncdn.com/i/leaguelogos/soccer/500-dark/12.png',
  },
  {
    code: 'ger.1',
    label: 'Bundesliga',
    logo: 'https://a.espncdn.com/i/leaguelogos/soccer/500-dark/10.png',
  },
  {
    code: 'uefa.champions',
    label: 'UEFA Champions League',
    logo: 'https://a.espncdn.com/i/leaguelogos/soccer/500-dark/2.png',
  },
]

export interface SoccerTeam {
  id: string
  abbr: string
  name: string
  logo: string
  score: string
}

export interface SoccerMatch {
  id: string
  league: LeagueCode
  home: SoccerTeam
  away: SoccerTeam
  state: 'pre' | 'in' | 'post'
  statusLabel: string
  shortDate: string
  lastEvent: string | null
  matchUrl: string
}

export interface NewsItem {
  id: number
  title: string
  url: string
  score: number
  host: string
}

export interface SpotifyState {
  connected: boolean
  isPlaying: boolean
  track: {
    title: string
    artist: string
    album: string
    coverUrl: string
    songUrl: string
    progressMs: number
    durationMs: number
  } | null
}

interface EspnCompetitor {
  homeAway?: string
  score?: string
  team?: {
    id?: string
    abbreviation?: string
    shortDisplayName?: string
    logo?: string
  }
}

interface EspnDetail {
  clock?: { displayValue?: string }
  team?: { id?: string }
  scoringPlay?: boolean
  athletesInvolved?: Array<{ shortName?: string }>
}

interface EspnEvent {
  id?: string
  date?: string
  links?: Array<{ href?: string }>
  status?: {
    displayClock?: string
    type?: {
      state?: 'pre' | 'in' | 'post'
      shortDetail?: string
    }
  }
  competitions?: Array<{
    competitors?: EspnCompetitor[]
    details?: EspnDetail[]
  }>
}

function formatKickoff(iso?: string): string {
  if (!iso) return 'TBD'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return 'TBD'
  return new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'short',
  }).format(d)
}

function normalizeMatch(ev: EspnEvent, league: LeagueCode): SoccerMatch | null {
  const comp = ev.competitions?.[0]
  const comps = comp?.competitors ?? []
  const homeRaw = comps.find((c) => c.homeAway === 'home') ?? comps[0]
  const awayRaw = comps.find((c) => c.homeAway === 'away') ?? comps[1]
  if (!homeRaw?.team || !awayRaw?.team) return null

  const state = ev.status?.type?.state ?? 'pre'
  const shortDetail = ev.status?.type?.shortDetail ?? ''
  let statusLabel = formatKickoff(ev.date)
  if (state === 'in') {
    statusLabel = ev.status?.displayClock || shortDetail || 'LIVE'
  } else if (state === 'post') {
    statusLabel = shortDetail === 'FT' ? 'FT' : shortDetail || 'Full time'
  }

  const home: SoccerTeam = {
    id: homeRaw.team.id ?? 'home',
    abbr: (homeRaw.team.abbreviation ?? 'HOM').slice(0, 3).toUpperCase(),
    name: homeRaw.team.shortDisplayName ?? 'Home',
    logo: homeRaw.team.logo ?? '',
    score: state === 'pre' ? '' : homeRaw.score ?? '0',
  }
  const away: SoccerTeam = {
    id: awayRaw.team.id ?? 'away',
    abbr: (awayRaw.team.abbreviation ?? 'AWY').slice(0, 3).toUpperCase(),
    name: awayRaw.team.shortDisplayName ?? 'Away',
    logo: awayRaw.team.logo ?? '',
    score: state === 'pre' ? '' : awayRaw.score ?? '0',
  }

  const scoring = (comp?.details ?? []).filter((d) => d.scoringPlay)
  const latest = scoring[scoring.length - 1]
  let lastEvent: string | null = null
  if (latest) {
    const teamAbbr =
      latest.team?.id === home.id ? home.abbr : latest.team?.id === away.id ? away.abbr : ''
    const scorer = latest.athletesInvolved?.[0]?.shortName
    const clock = latest.clock?.displayValue ?? ''
    lastEvent = ['Goal', teamAbbr, scorer, clock].filter(Boolean).join(' · ')
  } else if (state === 'pre') {
    lastEvent = `${home.name} vs ${away.name} · ${formatKickoff(ev.date)}`
  }

  return {
    id: ev.id ?? `${home.abbr}-${away.abbr}`,
    league,
    home,
    away,
    state,
    statusLabel,
    shortDate: formatKickoff(ev.date),
    lastEvent,
    matchUrl: ev.links?.[0]?.href ?? 'https://www.espn.com/soccer/',
  }
}

function getHostname(rawUrl: string): string {
  try {
    return new URL(rawUrl).hostname.replace(/^www\./, '')
  } catch {
    return 'news.ycombinator.com'
  }
}

const isVisible = () => typeof document === 'undefined' || document.visibilityState === 'visible'

export function useIslandData(mode: IslandMode, league: LeagueCode) {
  const [scoreCache, setScoreCache] = useState<Partial<Record<LeagueCode, SoccerMatch[]>>>({})
  const [news, setNews] = useState<NewsItem[] | null>(null)
  const [spotify, setSpotify] = useState<SpotifyState>({
    connected: false,
    isPlaying: false,
    track: null,
  })
  const newsLoadedRef = useRef(false)

  const matches = scoreCache[league] ?? []
  const loadingScores = scoreCache[league] === undefined

  const loadScores = useCallback(async (targetLeague: LeagueCode): Promise<SoccerMatch[]> => {
    try {
      let events: EspnEvent[] = []
      const proxyRes = await fetch(`/api/island?type=scores&league=${targetLeague}`).catch(() => null)
      if (proxyRes && proxyRes.ok && (proxyRes.headers.get('content-type') ?? '').includes('json')) {
        const data = (await proxyRes.json()) as { events?: EspnEvent[] }
        events = data.events ?? []
      } else {
        const directRes = await fetch(
          `https://site.api.espn.com/apis/site/v2/sports/soccer/${targetLeague}/scoreboard`,
        )
        if (directRes.ok) {
          const data = (await directRes.json()) as { events?: EspnEvent[] }
          events = data.events ?? []
        }
      }

      return events
        .map((e) => normalizeMatch(e, targetLeague))
        .filter((m): m is SoccerMatch => Boolean(m))
        .sort((a, b) => {
          const rank = (s: SoccerMatch['state']) => (s === 'in' ? 0 : s === 'post' ? 1 : 2)
          return rank(a.state) - rank(b.state)
        })
    } catch {
      return []
    }
  }, [])

  const loadNews = useCallback(async (): Promise<NewsItem[] | null> => {
    try {
      const idsRes = await fetch('https://hacker-news.firebaseio.com/v0/topstories.json')
      if (!idsRes.ok) return null
      const ids = ((await idsRes.json()) as number[]).slice(0, 5)
      const items = await Promise.all(
        ids.map(async (id) => {
          const r = await fetch(`https://hacker-news.firebaseio.com/v0/item/${id}.json`)
          if (!r.ok) return null
          return (await r.json()) as {
            id?: number
            title?: string
            url?: string
            score?: number
          }
        }),
      )
      return items
        .filter((it): it is { id: number; title: string; url?: string; score?: number } =>
          Boolean(it?.id && it?.title),
        )
        .slice(0, 4)
        .map((it) => {
          const link = it.url || `https://news.ycombinator.com/item?id=${it.id}`
          return {
            id: it.id,
            title: it.title,
            url: link,
            score: it.score ?? 0,
            host: getHostname(link),
          }
        })
    } catch {
      return null
    }
  }, [])

  const loadSpotify = useCallback(async (): Promise<SpotifyState | null> => {
    try {
      const res = await fetch('/api/island?type=spotify')
      if (!res.ok || !(res.headers.get('content-type') ?? '').includes('json')) return null
      return (await res.json()) as SpotifyState
    } catch {
      return null
    }
  }, [])

  // Fetch active soccer league lazily (only when Scores mode is active + tab visible)
  useEffect(() => {
    if (mode !== 'scores') return
    let active = true
    const run = async () => {
      const result = await loadScores(league)
      if (active) {
        setScoreCache((prev) => ({ ...prev, [league]: result }))
      }
    }
    void run()
    const id = window.setInterval(() => {
      if (isVisible()) void run()
    }, 60000)
    return () => {
      active = false
      window.clearInterval(id)
    }
  }, [mode, league, loadScores])

  // Fetch HN news lazily on first visit to News tab
  useEffect(() => {
    if (mode !== 'news') return
    let active = true
    const run = async () => {
      const items = await loadNews()
      if (active && items) {
        newsLoadedRef.current = true
        setNews(items)
      }
    }
    if (!newsLoadedRef.current) void run()
    const id = window.setInterval(() => {
      if (isVisible()) void run()
    }, 180000)
    return () => {
      active = false
      window.clearInterval(id)
    }
  }, [mode, loadNews])

  // Fetch Spotify lazily only when Music tab is active
  useEffect(() => {
    if (mode !== 'music') return
    let active = true
    const run = async () => {
      const next = await loadSpotify()
      if (active && next) setSpotify(next)
    }
    void run()
    const id = window.setInterval(() => {
      if (isVisible()) void run()
    }, 25000)
    return () => {
      active = false
      window.clearInterval(id)
    }
  }, [mode, loadSpotify])

  return { matches, loadingScores, news: news ?? [], loadingNews: mode === 'news' && news === null, spotify }
}
