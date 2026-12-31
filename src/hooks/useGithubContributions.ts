import { useEffect, useState } from 'react'

export interface ContributionDay {
  date: string
  count: number
  level: 0 | 1 | 2 | 3 | 4
}

export const CONTRIB_LEVELS: Record<0 | 1 | 2 | 3 | 4, string> = {
  0: '#242423',
  1: '#4A4A48',
  2: '#7A7A76',
  3: '#B8B8B2',
  4: '#F2F2F0',
}

export function buildCalendarWeeks(
  days: ContributionDay[],
  weekCount: number,
): Array<Array<ContributionDay | null>> {
  if (days.length === 0) return []
  const cols: Array<Array<ContributionDay | null>> = []
  let col: Array<ContributionDay | null> = []
  const startDow = new Date(`${days[0].date}T00:00:00Z`).getUTCDay()
  for (let i = 0; i < startDow; i++) col.push(null)
  for (const day of days) {
    col.push(day)
    if (col.length === 7) {
      cols.push(col)
      col = []
    }
  }
  if (col.length > 0) {
    while (col.length < 7) col.push(null)
    cols.push(col)
  }
  return cols.slice(-weekCount)
}

interface ApiResponse {
  total?: { lastYear?: number }
  contributions?: ContributionDay[]
}

interface GithubFeedState {
  handle: string
  days: ContributionDay[]
  total: number | null
  error: boolean
}

export function useGithubContributions(githubHandle: string) {
  const cleanHandle = githubHandle.trim()
  const [feed, setFeed] = useState<GithubFeedState>({
    handle: '',
    days: [],
    total: null,
    error: false,
  })

  useEffect(() => {
    if (!cleanHandle) return

    let alive = true

    fetch(`https://github-contributions-api.jogruber.de/v4/${encodeURIComponent(cleanHandle)}?y=last`)
      .then((res) => {
        if (!res.ok) throw new Error('GitHub feed unavailable')
        return res.json() as Promise<ApiResponse>
      })
      .then((data) => {
        if (!alive) return
        const list = data.contributions ?? []
        setFeed({
          handle: cleanHandle,
          days: list,
          total: data.total?.lastYear ?? list.reduce((sum, d) => sum + d.count, 0),
          error: false,
        })
      })
      .catch(() => {
        if (!alive) return
        setFeed({
          handle: cleanHandle,
          days: [],
          total: null,
          error: true,
        })
      })

    return () => {
      alive = false
    }
  }, [cleanHandle])

  if (!cleanHandle) {
    return { days: [] as ContributionDay[], total: null, loading: false, error: false }
  }

  const isCurrent = feed.handle === cleanHandle
  return {
    days: isCurrent ? feed.days : [],
    total: isCurrent ? feed.total : null,
    loading: !isCurrent,
    error: isCurrent ? feed.error : false,
  }
}
