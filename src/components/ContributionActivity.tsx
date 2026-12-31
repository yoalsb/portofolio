import { useEffect, useMemo, useState } from 'react'
import type { ContributionDay } from '../hooks/useGithubContributions'

interface GithubRepoItem {
  id: number
  name: string
  full_name: string
  html_url: string
  language: string | null
  created_at: string
  fork: boolean
}

interface ContributionActivityProps {
  githubHandle: string
  days: ContributionDay[]
}

const LANG_COLORS: Record<string, string> = {
  TypeScript: '#3178C6',
  JavaScript: '#F1E05A',
  Python: '#3572A5',
  HTML: '#E34C26',
  CSS: '#A855F7',
  PHP: '#4F5D95',
  'C++': '#F34B7D',
  C: '#A8B9CC',
  GDScript: '#4D7EA8',
  Shell: '#89E051',
  Go: '#00ADD8',
  Rust: '#DEA584',
  Java: '#B07219',
  Jupyter: '#DA5B0B',
  'Jupyter Notebook': '#DA5B0B',
}

function getMonthKey(isoDate: string): string {
  return isoDate.slice(0, 7) // YYYY-MM
}

function formatMonthTitle(ym: string): { month: string; year: string } {
  const [y, m] = ym.split('-').map(Number)
  const d = new Date(Date.UTC(y, (m || 1) - 1, 1))
  return {
    month: new Intl.DateTimeFormat('en-US', { month: 'long', timeZone: 'UTC' }).format(d),
    year: String(y),
  }
}

function formatRepoDate(iso: string): string {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
  }).format(d)
}

const CACHE_TTL_MS = 15 * 60 * 1000

const EMPTY_REPOS: GithubRepoItem[] = []

function readRepoCache(handle: string): GithubRepoItem[] | null {
  try {
    const raw = window.sessionStorage.getItem(`alif_gh_repos_${handle}`)
    if (!raw) return null
    const parsed = JSON.parse(raw) as { ts: number; repos: GithubRepoItem[] }
    if (!parsed || !Array.isArray(parsed.repos) || Date.now() - parsed.ts > CACHE_TTL_MS) {
      return null
    }
    return parsed.repos
  } catch {
    return null
  }
}

export function ContributionActivity({ githubHandle, days }: ContributionActivityProps) {
  const cleanHandle = githubHandle.trim()
  const [repoState, setRepoState] = useState<{
    handle: string
    repos: GithubRepoItem[]
    done: boolean
  }>(() => {
    if (!cleanHandle || typeof window === 'undefined') {
      return { handle: cleanHandle, repos: [], done: false }
    }
    const cached = readRepoCache(cleanHandle)
    return cached
      ? { handle: cleanHandle, repos: cached, done: true }
      : { handle: '', repos: [], done: false }
  })
  const [visibleMonths, setVisibleMonths] = useState(3)

  useEffect(() => {
    if (!cleanHandle) return
    const cached = readRepoCache(cleanHandle)
    if (cached) return

    let alive = true
    const run = async () => {
      try {
        const res = await fetch(
          `https://api.github.com/users/${encodeURIComponent(cleanHandle)}/repos?sort=created&direction=desc&per_page=100`,
        )
        if (!res.ok) throw new Error('GitHub repos unavailable')
        const raw = (await res.json()) as GithubRepoItem[]
        const repos = (Array.isArray(raw) ? raw : []).filter((r) => r && !r.fork)
        try {
          window.sessionStorage.setItem(
            `alif_gh_repos_${cleanHandle}`,
            JSON.stringify({ ts: Date.now(), repos }),
          )
        } catch {
          // Ignore storage quota errors
        }
        if (alive) setRepoState({ handle: cleanHandle, repos, done: true })
      } catch {
        if (alive) setRepoState({ handle: cleanHandle, repos: [], done: true })
      }
    }

    void run()
    return () => {
      alive = false
    }
  }, [cleanHandle])

  const repos = repoState.handle === cleanHandle ? repoState.repos : EMPTY_REPOS
  const loadingRepos = Boolean(cleanHandle) && repoState.handle !== cleanHandle

  const months = useMemo(() => {
    const map = new Map<
      string,
      { ym: string; contribCount: number; repos: GithubRepoItem[] }
    >()

    for (const d of days) {
      if (d.count <= 0) continue
      const ym = getMonthKey(d.date)
      const entry = map.get(ym) ?? { ym, contribCount: 0, repos: [] }
      entry.contribCount += d.count
      map.set(ym, entry)
    }

    // Only attach repos created within the last ~13 months window when days are loaded
    const cutoffYm = days.length > 0 ? getMonthKey(days[0].date) : ''
    for (const r of repos) {
      const ym = getMonthKey(r.created_at)
      if (cutoffYm && ym < cutoffYm) continue
      const entry = map.get(ym) ?? { ym, contribCount: 0, repos: [] }
      entry.repos.push(r)
      map.set(ym, entry)
    }

    return Array.from(map.values())
      .filter((m) => m.contribCount > 0 || m.repos.length > 0)
      .sort((a, b) => b.ym.localeCompare(a.ym))
  }, [days, repos])

  if (!cleanHandle || (months.length === 0 && !loadingRepos)) return null

  const shown = months.slice(0, visibleMonths)
  const remaining = months.length - shown.length

  return (
    <section className="mt-10 sm:mt-12" aria-label="Contribution activity">
      <div className="mb-6 flex items-baseline justify-between gap-3">
        <h2 className="text-lg font-medium tracking-[-0.02em] text-[#F2F2F0] sm:text-xl">
          Contribution activity
        </h2>
        {loadingRepos && (
          <span className="font-mono-clean text-[11px] text-[#5A5A56]">Syncing repos...</span>
        )}
      </div>

      <div className="space-y-8">
        {shown.map((m) => {
          const { month, year } = formatMonthTitle(m.ym)
          return (
            <div key={m.ym}>
              {/* Month heading + hairline rule */}
              <div className="mb-4 flex items-center gap-3">
                <p className="shrink-0 text-xs font-medium tracking-[-0.01em] text-[#F2F2F0]">
                  {month}{' '}
                  <span className="font-mono-clean font-normal text-[#6E6E68]">{year}</span>
                </p>
                <span className="h-px flex-1 bg-white/[0.08]" aria-hidden="true" />
              </div>

              {/* Timeline rail */}
              <div className="relative ml-3 space-y-5 border-l border-white/[0.1] pl-6">
                {m.contribCount > 0 && (
                  <div className="relative">
                    <span
                      className="absolute top-0 -left-[37px] flex h-6 w-6 items-center justify-center rounded-full border border-white/[0.1] bg-[#161616] text-[#8C8C88]"
                      aria-hidden="true"
                    >
                      <svg
                        viewBox="0 0 16 16"
                        className="h-3.5 w-3.5"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <circle cx="8" cy="8" r="2.75" />
                        <path d="M1.75 8h3.5M10.75 8h3.5" />
                      </svg>
                    </span>
                    <p className="pt-0.5 text-sm text-[#D6D6D2]">
                      Created{' '}
                      <span className="font-mono-clean text-[#F2F2F0]">
                        {m.contribCount.toLocaleString()}
                      </span>{' '}
                      {m.contribCount === 1 ? 'contribution' : 'contributions'}
                    </p>
                  </div>
                )}

                {m.repos.length > 0 && (
                  <div className="relative">
                    <span
                      className="absolute top-0 -left-[37px] flex h-6 w-6 items-center justify-center rounded-full border border-white/[0.1] bg-[#161616] text-[#8C8C88]"
                      aria-hidden="true"
                    >
                      <svg
                        viewBox="0 0 16 16"
                        className="h-3.5 w-3.5"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.4"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <path d="M3 2.5A1.5 1.5 0 0 1 4.5 1h8v12.5h-8A1.5 1.5 0 0 1 3 12V2.5z" />
                        <path d="M3 11.5A1.5 1.5 0 0 1 4.5 10h8" />
                      </svg>
                    </span>

                    <p className="pt-0.5 text-sm text-[#D6D6D2]">
                      Created{' '}
                      <span className="font-mono-clean text-[#F2F2F0]">{m.repos.length}</span>{' '}
                      {m.repos.length === 1 ? 'repository' : 'repositories'}
                    </p>

                    <ul className="mt-3 space-y-2.5">
                      {m.repos.map((repo) => {
                        const dotColor = repo.language
                          ? LANG_COLORS[repo.language] ?? '#8C8C88'
                          : null
                        return (
                          <li
                            key={repo.id}
                            className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-[13px]"
                          >
                            <a
                              href={repo.html_url}
                              target="_blank"
                              rel="noreferrer"
                              className="group inline-flex min-w-0 items-center gap-2 text-[#F2F2F0] transition-colors hover:text-white"
                            >
                              <svg
                                viewBox="0 0 16 16"
                                className="h-3.5 w-3.5 shrink-0 text-[#6E6E68] transition-colors group-hover:text-[#A8A8A4]"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="1.4"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                aria-hidden="true"
                              >
                                <path d="M3 2.5A1.5 1.5 0 0 1 4.5 1h8v12.5h-8A1.5 1.5 0 0 1 3 12V2.5z" />
                                <path d="M3 11.5A1.5 1.5 0 0 1 4.5 10h8" />
                              </svg>
                              <span className="truncate underline decoration-white/25 underline-offset-4 transition-colors group-hover:decoration-white">
                                {repo.full_name}
                              </span>
                            </a>

                            <div className="flex shrink-0 items-center gap-4 text-[12px]">
                              {repo.language && (
                                <span className="inline-flex items-center gap-1.5 text-[#8C8C88]">
                                  <span
                                    className="h-2 w-2 rounded-full"
                                    style={{ backgroundColor: dotColor ?? '#8C8C88' }}
                                    aria-hidden="true"
                                  />
                                  <span>{repo.language}</span>
                                </span>
                              )}
                              <span className="font-mono-clean w-[46px] text-right text-[11px] text-[#6E6E68]">
                                {formatRepoDate(repo.created_at)}
                              </span>
                            </div>
                          </li>
                        )
                      })}
                    </ul>
                  </div>
                )}
              </div>
            </div>
          )
        })}
      </div>

      {remaining > 0 && (
        <button
          type="button"
          onClick={() => setVisibleMonths((n) => n + 4)}
          className="font-mono-clean mt-7 w-full cursor-pointer rounded-[10px] border border-white/10 bg-[#141413] py-3 text-xs text-[#A8A8A4] transition-colors hover:border-white/20 hover:bg-[#191918] hover:text-[#F2F2F0]"
        >
          Show more activity ({remaining} {remaining === 1 ? 'month' : 'months'})
        </button>
      )}
    </section>
  )
}
