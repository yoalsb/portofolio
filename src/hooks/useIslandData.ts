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

export interface MatchEvent {
  kind: 'goal' | 'penalty' | 'own-goal' | 'yellow' | 'red'
  clock: string
  player: string
  teamAbbr: string
  text: string
}

export interface SoccerMatch {
  id: string
  league: LeagueCode
  home: SoccerTeam
  away: SoccerTeam
  state: 'pre' | 'in' | 'post'
  kickoffMs: number
  statusLabel: string
  shortDate: string
  lastEvent: string | null
  events: MatchEvent[]
  matchUrl: string
}

export interface NewsItem {
  id: number
  title: string
  url: string
  score: number
  host: string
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
  type?: { text?: string }
  scoringPlay?: boolean
  yellowCard?: boolean
  redCard?: boolean
  penaltyKick?: boolean
  ownGoal?: boolean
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

  const rawDetails = comp?.details ?? []
  const events: MatchEvent[] = []
  for (const d of rawDetails) {
    const typeText = (d.type?.text ?? '').toLowerCase()
    let kind: MatchEvent['kind'] | null = null
    if (d.redCard || typeText.includes('red card')) kind = 'red'
    else if (d.yellowCard || typeText.includes('yellow card')) kind = 'yellow'
    else if (d.ownGoal || typeText.includes('own goal')) kind = 'own-goal'
    else if (d.penaltyKick || typeText.includes('penalty')) {
      kind = d.scoringPlay ? 'penalty' : null
    } else if (d.scoringPlay) {
      kind = 'goal'
    }
    if (!kind) continue
    const teamAbbr =
      d.team?.id === home.id ? home.abbr : d.team?.id === away.id ? away.abbr : ''
    const player = d.athletesInvolved?.[0]?.shortName ?? ''
    const clock = d.clock?.displayValue ?? ''
    const text =
      kind === 'red'
        ? 'Red card'
        : kind === 'yellow'
          ? 'Yellow card'
          : kind === 'own-goal'
            ? 'Own goal'
            : kind === 'penalty'
              ? 'Penalty'
              : 'Goal'
    events.push({ kind, clock, player, teamAbbr, text })
  }
  // Show newest event first (Google Live Score style)
  events.reverse()

  const latest = events[0]
  let lastEvent: string | null = null
  if (latest) {
    lastEvent = [latest.clock, latest.text, latest.player, latest.teamAbbr]
      .filter(Boolean)
      .join(' · ')
  } else if (state === 'pre') {
    lastEvent = `${home.name} vs ${away.name} · ${formatKickoff(ev.date)}`
  }

  const kickoffMs = ev.date ? Date.parse(ev.date) : 0

  return {
    id: ev.id ?? `${home.abbr}-${away.abbr}`,
    league,
    home,
    away,
    state,
    kickoffMs: Number.isFinite(kickoffMs) ? kickoffMs : 0,
    statusLabel,
    shortDate: formatKickoff(ev.date),
    lastEvent,
    events: events.slice(0, 8),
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

function yyyymmdd(offsetDays: number): string {
  const d = new Date(Date.now() + offsetDays * 86_400_000)
  return d.toISOString().slice(0, 10).replace(/-/g, '')
}

async function fetchEspnEvents(url: string): Promise<EspnEvent[]> {
  const res = await fetch(url).catch(() => null)
  if (!res || !res.ok) return []
  const data = (await res.json()) as { events?: EspnEvent[] }
  return Array.isArray(data.events) ? data.events : []
}

const isVisible = () => typeof document === 'undefined' || document.visibilityState === 'visible'

export function useIslandData(mode: IslandMode, league: LeagueCode) {
  const [scoreCache, setScoreCache] = useState<Partial<Record<LeagueCode, SoccerMatch[]>>>({})
  const [news, setNews] = useState<NewsItem[] | null>(null)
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
        const base = `https://site.api.espn.com/apis/site/v2/sports/soccer/${targetLeague}/scoreboard`
        const settled = await Promise.allSettled([
          fetchEspnEvents(base),
          fetchEspnEvents(`${base}?dates=${yyyymmdd(-1)}`),
          fetchEspnEvents(`${base}?dates=${yyyymmdd(-2)}`),
        ])
        const seen = new Set<string>()
        for (const r of settled) {
          if (r.status !== 'fulfilled') continue
          for (const ev of r.value) {
            if (ev.id && seen.has(ev.id)) continue
            if (ev.id) seen.add(ev.id)
            events.push(ev)
          }
        }
      }

      return events
        .map((e) => normalizeMatch(e, targetLeague))
        .filter((m): m is SoccerMatch => Boolean(m))
        .sort((a, b) => {
          const rank = (s: SoccerMatch['state']) => (s === 'in' ? 0 : s === 'post' ? 1 : 2)
          const dr = rank(a.state) - rank(b.state)
          if (dr !== 0) return dr
          // Finished matches: most recent first. Upcoming: soonest first.
          return a.state === 'post' ? b.kickoffMs - a.kickoffMs : a.kickoffMs - b.kickoffMs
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

  // Fetch active soccer league lazily (20s polling during live matches, 60s otherwise)
  const hasLiveMatch = matches.some((m) => m.state === 'in')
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
    }, hasLiveMatch ? 20_000 : 60_000)
    return () => {
      active = false
      window.clearInterval(id)
    }
  }, [mode, league, loadScores, hasLiveMatch])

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

  return { matches, loadingScores, news: news ?? [], loadingNews: mode === 'news' && news === null }
}
