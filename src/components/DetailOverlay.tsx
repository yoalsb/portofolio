import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useMemo, useState } from 'react'
import { usePortfolio } from '../hooks/usePortfolio'
import {
  buildCalendarWeeks,
  CONTRIB_LEVELS,
  type ContributionDay,
} from '../hooks/useGithubContributions'
import type { ActivePanel } from './BramGridView'
import { ContributionActivity } from './ContributionActivity'
import { TechLogoStrip, TechRow } from './TechIcon'
import { WorkBentoPreview } from './WorkBentoPreview'

interface DetailOverlayProps {
  panel: ActivePanel
  days: ContributionDay[]
  totalContribs: number | null
  loadingContribs: boolean
  errorContribs: boolean
  timeWib: string
  onClose: () => void
  onSelectWork: (slug: string) => void
  onOpenShell: () => void
}

function formatShortDate(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number)
  if (!y || !m || !d) return iso
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(Date.UTC(y, m - 1, d)))
}

const DEMO_EVENTS = [
  { clock: "68'", kind: 'goal' as const, label: 'M. Ferdinan', team: 'IDN' },
  { clock: "61'", kind: 'yellow' as const, label: 'Yellow card', team: 'THA' },
  { clock: "54'", kind: 'penalty' as const, label: 'R. Ridho (P)', team: 'IDN' },
  { clock: "47'", kind: 'red' as const, label: 'Red card', team: 'THA' },
]

function LiveIslandDemoPreview() {
  const [idx, setIdx] = useState(0)

  useEffect(() => {
    const id = window.setInterval(() => setIdx((i) => (i + 1) % DEMO_EVENTS.length), 2800)
    return () => window.clearInterval(id)
  }, [])

  const ev = DEMO_EVENTS[idx]
  return (
    <div className="flex h-36 flex-col items-center justify-center gap-2 overflow-hidden rounded-[10px] bg-[#0D0D0C] px-3">
      <div className="w-full max-w-[264px] overflow-hidden rounded-[18px] border border-white/10 bg-[#070707] shadow-[0_10px_28px_rgba(0,0,0,0.55),inset_0_1px_0_rgba(255,255,255,0.08)] transition-transform duration-300 group-hover:scale-[1.03]">
        <div className="flex h-11 items-center justify-between gap-2 px-3">
          <div className="flex items-center gap-1.5">
            <img
              src="https://a.espncdn.com/i/teamlogos/countries/500/idn.png"
              alt="Indonesia"
              width={20}
              height={20}
              loading="lazy"
              className="h-5 w-5 shrink-0 object-contain"
            />
            <span className="text-[12px] font-semibold tracking-tight text-[#F2F2F0]">IDN</span>
          </div>
          <div className="flex flex-col items-center leading-none">
            <span className="flex items-center gap-1 text-[14.5px] font-semibold tabular-nums tracking-[-0.03em] text-[#F2F2F0]">
              <span>4</span>
              <span className="text-[#5A5A56]">–</span>
              <span>2</span>
            </span>
            <span className="font-mono-clean mt-0.5 text-[9px] text-[#4ADE80]">
              LIVE · 68&apos;
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="text-[12px] font-semibold tracking-tight text-[#F2F2F0]">THA</span>
            <img
              src="https://a.espncdn.com/i/teamlogos/countries/500/tha.png"
              alt="Thailand"
              width={20}
              height={20}
              loading="lazy"
              className="h-5 w-5 shrink-0 object-contain"
            />
          </div>
        </div>
        <div
          onClick={(e) => {
            e.stopPropagation()
            setIdx((i) => (i + 1) % DEMO_EVENTS.length)
          }}
          className="flex items-center justify-between gap-2 border-t border-white/[0.06] bg-white/[0.03] px-3 py-1.5"
        >
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={`${ev.clock}-${ev.kind}`}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.16 }}
              className="flex min-w-0 flex-1 items-center gap-1.5 text-[10.5px] text-[#D6D6D2]"
            >
              <span className="font-mono-clean shrink-0 text-[9.5px] tabular-nums text-[#787872]">
                {ev.clock}
              </span>
              {ev.kind === 'yellow' ? (
                <span className="inline-block h-[9px] w-[6px] shrink-0 rounded-[1.5px] bg-[#FACC15]" />
              ) : ev.kind === 'red' ? (
                <span className="inline-block h-[9px] w-[6px] shrink-0 rounded-[1.5px] bg-[#EF4444]" />
              ) : (
                <span className="inline-block h-1.5 w-1.5 shrink-0 rounded-full bg-[#4ADE80]" />
              )}
              <span className="truncate">{ev.label}</span>
              <span className="font-mono-clean ml-auto shrink-0 text-[9px] text-[#6E6E68]">
                {ev.team}
              </span>
            </motion.div>
          </AnimatePresence>
          <span className="font-mono-clean shrink-0 text-[9px] text-[#5A5A56]">
            {idx + 1}/{DEMO_EVENTS.length}
          </span>
        </div>
      </div>
      <div className="h-[2.5px] w-14 rounded-full bg-white/20" />
    </div>
  )
}

export function DetailOverlay({
  panel,
  days,
  totalContribs,
  loadingContribs,
  errorContribs,
  timeWib,
  onClose,
  onSelectWork,
  onOpenShell,
}: DetailOverlayProps) {
  const { config } = usePortfolio()
  const { owner, works, capabilities, recentLog } = config
  const [hoveredDay, setHoveredDay] = useState<{
    day: ContributionDay
    wIdx: number
    dIdx: number
  } | null>(null)
  const [downloaded, setDownloaded] = useState(false)
  const [copiedEmail, setCopiedEmail] = useState(false)
  const [formState, setFormState] = useState({ name: '', email: '', message: '' })
  const [formNotice, setFormNotice] = useState<string | null>(null)
  const [weekCount, setWeekCount] = useState(34)

  // Responsive contribution column window: 20 wks phone -> 26 wks tablet -> 34 wks desktop
  useEffect(() => {
    const syncWeeks = () => {
      const w = window.innerWidth
      setWeekCount(w < 640 ? 20 : w < 1024 ? 26 : 34)
    }
    syncWeeks()
    window.addEventListener('resize', syncWeeks)
    return () => window.removeEventListener('resize', syncWeeks)
  }, [])

  const weeks = useMemo(() => buildCalendarWeeks(days, weekCount), [days, weekCount])

  if (!panel) return null

  const activeWork =
    panel.kind === 'work' && panel.slug
      ? works.find((w) => w.slug === panel.slug) ?? null
      : null

  const nextWork = activeWork
    ? works[(works.findIndex((w) => w.slug === activeWork.slug) + 1) % Math.max(1, works.length)]
    : works[0]

  const linkedinDisplay = owner.linkedinUrl.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '')

  const downloadResume = () => {
    const content = `${owner.fullName.toUpperCase()} (${owner.shortHandle})
${owner.location} · ${owner.email} · ${owner.githubUrl}

PROFILE
${owner.bioPrimary}
${owner.bioSecondary}

CORE STACK
${capabilities.map((c) => `- ${c.area}: ${c.items.join(', ')}`).join('\n')}
`
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${owner.fullName.toLowerCase().replace(/\s+/g, '-')}-resume.txt`
    a.click()
    URL.revokeObjectURL(url)
    setDownloaded(true)
    window.setTimeout(() => setDownloaded(false), 2000)
  }

  return (
    <motion.div
      key={`${panel.kind}-${panel.kind === 'work' ? panel.slug ?? 'all' : ''}`}
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 10 }}
      transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
      className="fixed inset-0 z-30 overflow-y-auto bg-[#0B0B0B] px-5 pt-6 pb-[max(4rem,env(safe-area-inset-bottom))] text-[#F2F2F0] sm:px-10 sm:py-12 md:px-12 md:py-16"
    >
      <div className="mx-auto max-w-[820px] sm:pr-8">
        {/* Minimal Back Control (44px+ comfortable tap target; safe right space from CornerPeel) */}
        <div className="font-mono-clean mb-8 flex items-center justify-between pr-12 text-xs uppercase tracking-[0.06em] text-[#8C8C88] sm:mb-14 sm:pr-14">
          <button
            type="button"
            onClick={onClose}
            className="ryo-link inline-flex min-h-[44px] cursor-pointer items-center py-2 pr-3 text-[#F2F2F0] uppercase"
          >
            ← Back
          </button>
          <span className="hidden sm:inline">ESC</span>
        </div>

        {/* ================= ABOUT ME ================= */}
        {panel.kind === 'about' && (
          <div>
            <div className="grid gap-8 sm:grid-cols-12 sm:items-start sm:gap-10">
              <div className="sm:col-span-4">
                <div className="aspect-[4/5] w-full max-w-[180px] overflow-hidden rounded-[8px] bg-[#161616] sm:max-w-[240px]">
                  <img
                    src={owner.portraitUrl}
                    alt={owner.fullName}
                    className="h-full w-full object-cover object-top"
                  />
                </div>
              </div>

              <div className="sm:col-span-8">
                <h1 className="text-3xl font-medium tracking-[-0.03em] sm:text-4xl md:text-5xl">
                  {owner.fullName}
                </h1>
                <div className="mt-5 space-y-4 text-[15px] leading-relaxed text-[#A8A8A4] sm:mt-6 sm:text-[16px]">
                  <p>{owner.bioPrimary}</p>
                  {owner.bioSecondary && <p>{owner.bioSecondary}</p>}
                </div>

                <div className="font-mono-clean mt-6 flex flex-wrap gap-x-6 gap-y-2 text-xs uppercase tracking-[0.06em] sm:mt-8">
                  <button
                    type="button"
                    onClick={downloadResume}
                    className="ryo-link inline-flex min-h-[44px] cursor-pointer items-center uppercase text-[#F2F2F0]"
                  >
                    {downloaded ? 'Resume downloaded' : 'Download resume (.txt)'}
                  </button>
                  <a
                    href={owner.githubUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="ryo-link inline-flex min-h-[44px] items-center uppercase text-[#F2F2F0]"
                  >
                    GitHub ↗
                  </a>
                  {owner.linkedinUrl && (
                    <a
                      href={owner.linkedinUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="ryo-link inline-flex min-h-[44px] items-center uppercase text-[#F2F2F0]"
                    >
                      LinkedIn ↗
                    </a>
                  )}
                </div>
              </div>
            </div>

            {/* 3 IT Pillars: Phone (1 col) -> Small Tablet (2 col) -> Tablet/Desktop (3 col) */}
            <div className="mt-12 grid grid-cols-1 gap-8 border-t border-white/10 pt-8 sm:mt-16 sm:grid-cols-2 sm:pt-10 md:grid-cols-3">
              {capabilities.map((cap) => (
                <div key={cap.area}>
                  <h2 className="font-mono-clean text-xs uppercase tracking-[0.06em] text-[#8C8C88]">
                    {cap.area}
                  </h2>
                  <ul className="mt-4 space-y-2.5">
                    {cap.items.map((item) => (
                      <TechRow key={item} name={item} />
                    ))}
                  </ul>
                </div>
              ))}
            </div>

            {/* Timeline */}
            <div className="mt-12 divide-y divide-white/10 border-y border-white/10 sm:mt-14">
              {recentLog.map((entry, idx) => (
                <div key={`${entry.title}-${idx}`} className="grid gap-1 py-4 sm:grid-cols-12 sm:py-5">
                  <span className="font-mono-clean text-xs text-[#8C8C88] sm:col-span-3 md:col-span-2">
                    {entry.period}
                  </span>
                  <div className="sm:col-span-9 md:col-span-10">
                    <p className="text-[15px] font-medium text-[#F2F2F0]">{entry.title}</p>
                    <p className="mt-1 text-sm text-[#8C8C88]">{entry.detail}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ================= BUILDING (LIVE GITHUB) ================= */}
        {panel.kind === 'building' && (
          <div>
            <div className="flex flex-wrap items-baseline justify-between gap-3">
              <h1 className="text-3xl font-medium tracking-[-0.03em] sm:text-4xl md:text-5xl">
                Building
              </h1>
              <a
                href={owner.githubUrl}
                target="_blank"
                rel="noreferrer"
                className="font-mono-clean ryo-link inline-flex min-h-[44px] items-center gap-2 text-xs text-[#F2F2F0]"
              >
                <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 fill-current" aria-hidden="true">
                  <path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12" />
                </svg>
                <span>github.com/{owner.githubHandle} ↗</span>
              </a>
            </div>

            <div className="mt-8 rounded-[10px] bg-[#161616] p-4 sm:mt-10 sm:p-6 md:p-8">
              {loadingContribs ? (
                <p className="font-mono-clean text-xs text-[#8C8C88]">Loading contributions...</p>
              ) : errorContribs ? (
                <p className="font-mono-clean text-xs text-[#8C8C88]">
                  Could not load live contribution data.
                </p>
              ) : (
                <div
                  className="grid w-full gap-[3px] sm:gap-[4px] md:gap-[5px]"
                  style={{ gridTemplateColumns: `repeat(${weeks.length}, minmax(0, 1fr))` }}
                >
                  {weeks.map((week, wIdx) => (
                    <div
                      key={wIdx}
                      className="grid grid-rows-7 gap-[3px] sm:gap-[4px] md:gap-[5px]"
                    >
                      {week.map((day, dIdx) => {
                        if (!day) return <div key={`e-${dIdx}`} className="aspect-square" />
                        const isHov = hoveredDay?.wIdx === wIdx && hoveredDay?.dIdx === dIdx
                        const align =
                          wIdx <= 3
                            ? 'left-0'
                            : wIdx >= weeks.length - 4
                              ? 'right-0'
                              : 'left-1/2 -translate-x-1/2'

                        return (
                          <div key={day.date} className="relative aspect-square">
                            <button
                              type="button"
                              onClick={() =>
                                setHoveredDay((prev) =>
                                  prev?.day.date === day.date ? null : { day, wIdx, dIdx },
                                )
                              }
                              onMouseEnter={() => setHoveredDay({ day, wIdx, dIdx })}
                              onMouseLeave={() => setHoveredDay(null)}
                              onFocus={() => setHoveredDay({ day, wIdx, dIdx })}
                              onBlur={() => setHoveredDay(null)}
                              aria-label={`${formatShortDate(day.date)}: ${day.count} contributions`}
                              className="block h-full w-full cursor-pointer rounded-[2.5px] transition-transform duration-150 hover:scale-120 sm:rounded-[3px]"
                              style={{
                                backgroundColor: CONTRIB_LEVELS[day.level],
                                boxShadow: isHov ? '0 0 0 1.5px #0B0B0B, 0 0 0 3px #F2F2F0' : 'none',
                              }}
                            />

                            <AnimatePresence>
                              {isHov && (
                                <motion.div
                                  initial={{ opacity: 0, y: 5, scale: 0.94 }}
                                  animate={{ opacity: 1, y: 0, scale: 1 }}
                                  exit={{ opacity: 0, y: 4, scale: 0.94 }}
                                  transition={{ duration: 0.14 }}
                                  className={`pointer-events-none absolute bottom-full z-30 mb-2.5 hidden whitespace-nowrap rounded-lg bg-[#F2F2F0] px-3 py-2 text-[#0B0B0B] shadow-xl sm:block ${align}`}
                                >
                                  <p className="text-[12px] font-semibold">
                                    {formatShortDate(day.date)}
                                  </p>
                                  <p className="font-mono-clean text-[10.5px] text-[#5A5A56]">
                                    {day.count === 1
                                      ? '1 contribution'
                                      : `${day.count} contributions`}
                                  </p>
                                </motion.div>
                              )}
                            </AnimatePresence>
                          </div>
                        )
                      })}
                    </div>
                  ))}
                </div>
              )}

              <div className="mt-5 flex flex-wrap items-center justify-between gap-2 sm:mt-6">
                <p className="text-sm text-[#8C8C88]">
                  <span className="font-mono-clean text-[#F2F2F0]">
                    {totalContribs !== null ? totalContribs.toLocaleString() : '-'}
                  </span>{' '}
                  contributions in the last year
                </p>
                {/* Clean inline readout on mobile touch tap */}
                {hoveredDay && (
                  <p className="font-mono-clean text-xs text-[#F2F2F0] sm:hidden">
                    {formatShortDate(hoveredDay.day.date)} ·{' '}
                    {hoveredDay.day.count === 1
                      ? '1 commit'
                      : `${hoveredDay.day.count} commits`}
                  </p>
                )}
              </div>
            </div>

            <ContributionActivity githubHandle={owner.githubHandle} days={days} />
          </div>
        )}

        {/* ================= WORK BENTO GRID OR SINGLE CASE STUDY ================= */}
        {panel.kind === 'work' && !activeWork && (
          <div>
            <h1 className="text-3xl font-medium tracking-[-0.03em] sm:text-4xl md:text-5xl">
              Selected Work
            </h1>

            {/* Asymmetric modular bento matching homepage aesthetic: 1 col phone -> 2 col tablet -> 12-col rhythm desktop */}
            <div className="mt-8 grid grid-cols-1 gap-3.5 sm:mt-10 sm:grid-cols-2 md:grid-cols-12 md:gap-4">
              {works.map((work, idx) => {
                // Alternating asymmetric rhythm: 7+5, 5+7, 6+6; span full width on lone trailing card
                const isLoneLast = works.length % 2 === 1 && idx === works.length - 1
                const desktopSpan = isLoneLast
                  ? 'sm:col-span-2 md:col-span-12'
                  : idx % 6 === 0 || idx % 6 === 3
                    ? 'md:col-span-7'
                    : idx % 6 === 1 || idx % 6 === 2
                      ? 'md:col-span-5'
                      : 'md:col-span-6'

                return (
                  <button
                    key={work.slug}
                    type="button"
                    onClick={() => onSelectWork(work.slug)}
                    className={`group flex cursor-pointer flex-col rounded-[14px] bg-[#141413] p-3 text-left transition-colors duration-200 hover:bg-[#191918] active:scale-[0.99] sm:p-3.5 ${desktopSpan}`}
                  >
                    <WorkBentoPreview kind={work.previewKind} title={work.title} compact />

                    <div className="mt-3.5 flex flex-1 flex-col justify-between px-1 pb-1 sm:mt-4">
                      <div className="flex items-baseline justify-between gap-3">
                        <h2 className="text-lg font-medium tracking-[-0.02em] text-[#F2F2F0] sm:text-[20px]">
                          {work.title}
                        </h2>
                        <span className="font-mono-clean shrink-0 text-[11px] text-[#6B6B65] transition-colors group-hover:text-[#F2F2F0]">
                          {work.year} →
                        </span>
                      </div>

                      <div className="mt-3 flex items-center justify-between gap-3">
                        <TechLogoStrip items={work.stack} />
                      </div>
                    </div>
                  </button>
                )
              })}
            </div>
          </div>
        )}

        {panel.kind === 'work' && activeWork && (
          <div>
            <div className="font-mono-clean text-xs uppercase tracking-[0.06em] text-[#8C8C88]">
              {activeWork.category} · {activeWork.year}
            </div>
            <h1 className="mt-3 text-3xl font-medium tracking-[-0.03em] sm:text-4xl md:text-5xl">
              {activeWork.title}
            </h1>
            <p className="mt-4 text-[15.5px] leading-relaxed text-[#A8A8A4] sm:mt-5 sm:text-[17px]">
              {activeWork.summary}
            </p>

            {/* Tech Stack Logos + Live Demo & GitHub Actions */}
            <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
              <TechLogoStrip items={activeWork.stack} size="md" />

              {(activeWork.liveUrl || activeWork.repoUrl) && (
                <div className="font-mono-clean flex flex-wrap gap-x-6 gap-y-2 text-xs uppercase tracking-[0.06em]">
                  {activeWork.liveUrl && (
                    <a
                      href={activeWork.liveUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="ryo-link inline-flex min-h-[44px] items-center gap-2 uppercase text-[#F2F2F0]"
                    >
                      <svg
                        viewBox="0 0 24 24"
                        className="h-3.5 w-3.5 shrink-0"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <circle cx="12" cy="12" r="9.5" />
                        <path d="M2.5 12h19" />
                        <path d="M12 2.5a14.5 14.5 0 0 1 0 19 14.5 14.5 0 0 1 0-19Z" />
                      </svg>
                      <span>Live ↗</span>
                    </a>
                  )}
                  {activeWork.repoUrl && (
                    <a
                      href={activeWork.repoUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="ryo-link inline-flex min-h-[44px] items-center gap-2 uppercase text-[#A8A8A4] hover:text-[#F2F2F0]"
                    >
                      <svg
                        viewBox="0 0 24 24"
                        className="h-3.5 w-3.5 shrink-0 fill-current"
                        aria-hidden="true"
                      >
                        <path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12" />
                      </svg>
                      <span>GitHub ↗</span>
                    </a>
                  )}
                </div>
              )}
            </div>

            {/* Case Study Visual Stage */}
            <div className="mt-7 rounded-[14px] bg-[#141413] p-3 sm:mt-9 sm:p-4">
              <WorkBentoPreview kind={activeWork.previewKind} title={activeWork.title} />
            </div>

            <div className="mt-9 grid gap-8 border-y border-white/10 py-8 sm:mt-12 sm:grid-cols-2 sm:gap-10 sm:py-10">
              <div>
                <h2 className="font-mono-clean text-xs uppercase tracking-[0.06em] text-[#8C8C88]">
                  Problem
                </h2>
                <p className="mt-3 text-[15px] leading-relaxed text-[#D6D6D2]">
                  {activeWork.problem}
                </p>
              </div>
              <div>
                <h2 className="font-mono-clean text-xs uppercase tracking-[0.06em] text-[#8C8C88]">
                  Approach
                </h2>
                <p className="mt-3 text-[15px] leading-relaxed text-[#D6D6D2]">
                  {activeWork.solution}
                </p>
              </div>
            </div>

            <div className="mt-8 grid grid-cols-1 gap-5 sm:mt-10 sm:grid-cols-2 sm:gap-6 md:grid-cols-3">
              {activeWork.specs.map((spec) => (
                <div key={spec.label}>
                  <p className="font-mono-clean text-[11px] uppercase text-[#8C8C88]">
                    {spec.label}
                  </p>
                  <p className="mt-1.5 text-sm text-[#F2F2F0]">{spec.value}</p>
                </div>
              ))}
            </div>

            {nextWork && (
              <div className="mt-12 border-t border-white/10 pt-7 sm:mt-14 sm:pt-8">
                <button
                  type="button"
                  onClick={() => onSelectWork(nextWork.slug)}
                  className="group flex min-h-[56px] w-full cursor-pointer items-baseline justify-between gap-4 text-left active:opacity-75"
                >
                  <div>
                    <span className="font-mono-clean text-[11px] uppercase text-[#8C8C88]">Next</span>
                    <p className="mt-1 text-xl font-medium text-[#F2F2F0] group-hover:underline sm:text-2xl">
                      {nextWork.title}
                    </p>
                  </div>
                  <span className="font-mono-clean shrink-0 text-xs text-[#8C8C88] group-hover:text-[#F2F2F0]">
                    →
                  </span>
                </button>
              </div>
            )}
          </div>
        )}

        {/* ================= CONTACT PAGE ================= */}
        {panel.kind === 'contact' && (
          <div>
            <div className="flex flex-wrap items-baseline justify-between gap-3">
              <h1 className="text-3xl font-medium tracking-[-0.03em] sm:text-4xl md:text-5xl">
                Contact
              </h1>
              <span className="font-mono-clean text-xs text-[#8C8C88]">
                {owner.location}
                {timeWib ? ` · ${timeWib}` : ''}
              </span>
            </div>

            <p className="mt-4 max-w-xl text-[15px] leading-relaxed text-[#A8A8A4] sm:mt-5 sm:text-[16px]">
              {owner.contactIntro}
            </p>

            {/* Direct Links Ledger */}
            <div className="mt-9 divide-y divide-white/10 border-y border-white/10 sm:mt-12">
              {/* Email row with Copy + Mailto */}
              <div className="flex flex-col gap-2 py-4 sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:py-5">
                <div className="flex min-w-0 items-center gap-3.5">
                  <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0 fill-current text-[#8C8C88]" aria-hidden="true">
                    <path d="M4 5.5A2.5 2.5 0 0 0 1.5 8v8A2.5 2.5 0 0 0 4 18.5h16a2.5 2.5 0 0 0 2.5-2.5V8A2.5 2.5 0 0 0 20 5.5H4Zm.5 2.3 7.5 4.8 7.5-4.8a.5.5 0 0 1 .5.85l-7.73 4.95a.5.5 0 0 1-.54 0L4 8.65a.5.5 0 0 1 .5-.85Z" />
                  </svg>
                  <span className="truncate text-[15px] font-medium text-[#F2F2F0] sm:text-[16px]">
                    {owner.email}
                  </span>
                </div>
                <div className="font-mono-clean flex items-center gap-6 pl-7 text-xs uppercase tracking-[0.06em] sm:pl-0">
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        await navigator.clipboard.writeText(owner.email)
                        setCopiedEmail(true)
                        window.setTimeout(() => setCopiedEmail(false), 1800)
                      } catch {
                        window.location.href = `mailto:${owner.email}`
                      }
                    }}
                    className="ryo-link inline-flex min-h-[44px] cursor-pointer items-center uppercase text-[#F2F2F0]"
                  >
                    {copiedEmail ? 'Copied' : 'Copy'}
                  </button>
                  <a
                    href={`mailto:${owner.email}`}
                    className="ryo-link inline-flex min-h-[44px] items-center uppercase text-[#8C8C88] hover:text-[#F2F2F0]"
                  >
                    Mail ↗
                  </a>
                </div>
              </div>

              {/* LinkedIn row */}
              <a
                href={owner.linkedinUrl}
                target="_blank"
                rel="noreferrer"
                className="group flex min-h-[56px] flex-col justify-center gap-1 py-4 transition-colors active:opacity-75 sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:py-5"
              >
                <div className="flex items-center gap-3.5">
                  <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0 fill-current text-[#8C8C88] transition-colors group-hover:text-[#0A66C2]" aria-hidden="true">
                    <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 0 1-2.063-2.065 2.064 2.064 0 1 1 2.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
                  </svg>
                  <span className="text-[15px] font-medium text-[#F2F2F0] sm:text-[16px]">
                    LinkedIn
                  </span>
                </div>
                <span className="font-mono-clean truncate pl-7 text-xs text-[#8C8C88] transition-colors group-hover:text-[#F2F2F0] sm:pl-0">
                  {linkedinDisplay} ↗
                </span>
              </a>

              {/* GitHub row */}
              <a
                href={owner.githubUrl}
                target="_blank"
                rel="noreferrer"
                className="group flex min-h-[56px] flex-col justify-center gap-1 py-4 transition-colors active:opacity-75 sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:py-5"
              >
                <div className="flex items-center gap-3.5">
                  <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0 fill-current text-[#8C8C88] transition-colors group-hover:text-[#F2F2F0]" aria-hidden="true">
                    <path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12" />
                  </svg>
                  <span className="text-[15px] font-medium text-[#F2F2F0] sm:text-[16px]">
                    GitHub
                  </span>
                </div>
                <span className="font-mono-clean truncate pl-7 text-xs text-[#8C8C88] transition-colors group-hover:text-[#F2F2F0] sm:pl-0">
                  github.com/{owner.githubHandle} ↗
                </span>
              </a>
            </div>

            {/* Clean Quick Note Composer (16px inputs on mobile prevent iOS auto-zoom) */}
            <form
              onSubmit={(e) => {
                e.preventDefault()
                if (!formState.name.trim() || !formState.message.trim()) {
                  setFormNotice('Please fill in your name and message first.')
                  return
                }
                const subject = encodeURIComponent(
                  `Hello ${owner.fullName} - from ${formState.name.trim()}`,
                )
                const body = encodeURIComponent(
                  `${formState.message.trim()}\n\n- ${formState.name.trim()}${formState.email ? ` (${formState.email.trim()})` : ''}`,
                )
                window.location.href = `mailto:${owner.email}?subject=${subject}&body=${body}`
                setFormNotice('Opening your mail client with the draft ready.')
              }}
              className="mt-9 rounded-[10px] bg-[#161616] p-5 sm:mt-12 sm:p-6 md:p-8"
            >
              <h2 className="font-mono-clean text-xs uppercase tracking-[0.06em] text-[#8C8C88]">
                Send a note
              </h2>

              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="contact-name" className="sr-only">
                    Your name
                  </label>
                  <input
                    id="contact-name"
                    type="text"
                    value={formState.name}
                    onChange={(e) => setFormState((s) => ({ ...s, name: e.target.value }))}
                    placeholder="Your Name"
                    className="min-h-[44px] w-full rounded-[6px] border border-white/10 bg-[#0B0B0B] px-3.5 py-2.5 text-base text-[#F2F2F0] placeholder:text-[#5A5A56] outline-none focus:border-white/35 sm:text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="contact-email" className="sr-only">
                    Your email
                  </label>
                  <input
                    id="contact-email"
                    type="email"
                    value={formState.email}
                    onChange={(e) => setFormState((s) => ({ ...s, email: e.target.value }))}
                    placeholder="email@example.com"
                    className="min-h-[44px] w-full rounded-[6px] border border-white/10 bg-[#0B0B0B] px-3.5 py-2.5 text-base text-[#F2F2F0] placeholder:text-[#5A5A56] outline-none focus:border-white/35 sm:text-sm"
                  />
                </div>
              </div>

              <div className="mt-4">
                <label htmlFor="contact-msg" className="sr-only">
                  Message
                </label>
                <textarea
                  id="contact-msg"
                  rows={4}
                  value={formState.message}
                  onChange={(e) => setFormState((s) => ({ ...s, message: e.target.value }))}
                  placeholder="Drop your message here..."
                  className="w-full resize-none rounded-[6px] border border-white/10 bg-[#0B0B0B] px-3.5 py-2.5 text-base text-[#F2F2F0] placeholder:text-[#5A5A56] outline-none focus:border-white/35 sm:text-sm"
                />
              </div>

              <div className="mt-5 flex flex-wrap items-center justify-between gap-4">
                <button
                  type="submit"
                  className="font-mono-clean min-h-[44px] w-full cursor-pointer rounded-[6px] bg-[#F2F2F0] px-5 py-2.5 text-xs font-medium uppercase tracking-[0.06em] text-[#0B0B0B] transition-opacity hover:opacity-85 sm:w-auto"
                >
                  Open in mail →
                </button>
                {formNotice && (
                  <span className="font-mono-clean text-xs text-[#8C8C88]">{formNotice}</span>
                )}
              </div>
            </form>
          </div>
        )}

        {/* ================= LABS (INTERACTIVE EXPERIMENTS) ================= */}
        {panel.kind === 'labs' && (
          <div>
            <h1 className="text-3xl font-medium tracking-[-0.03em] sm:text-4xl md:text-5xl">
              Labs
            </h1>

            <div className="mt-8 grid grid-cols-1 gap-3.5 sm:mt-10 sm:grid-cols-2 sm:gap-4">
              {/* Lab 1: pixpet playground */}
              <a
                href="https://yoalsb.github.io/pixpet/"
                target="_blank"
                rel="noreferrer"
                className="group flex flex-col justify-between rounded-[14px] bg-[#141413] p-4 transition-colors hover:bg-[#191918] active:scale-[0.99]"
              >
                <div className="flex h-36 items-center justify-center overflow-hidden rounded-[10px] bg-[#0D0D0C]">
                  <WorkBentoPreview kind="pixpet" title="pixpet" compact />
                </div>
                <div className="mt-4 flex items-baseline justify-between gap-3 px-0.5">
                  <h2 className="text-lg font-medium tracking-[-0.02em] text-[#F2F2F0]">
                    pixpet
                  </h2>
                  <span className="font-mono-clean text-[11px] text-[#8C8C88] group-hover:text-[#F2F2F0]">
                    Playground ↗
                  </span>
                </div>
                <p className="mt-1 px-0.5 text-xs text-[#787872]">
                  31 pixel pets, 11 locomotion styles, 8 tap interactions.
                </p>
              </a>

              {/* Lab 2: Lighthouse Chat */}
              <button
                type="button"
                onClick={onOpenShell}
                className="group flex cursor-pointer flex-col justify-between rounded-[14px] bg-[#141413] p-4 text-left transition-colors hover:bg-[#191918] active:scale-[0.99]"
              >
                <div className="relative flex h-36 items-center justify-center overflow-hidden rounded-[10px] bg-[#0D0D0C]">
                  <div
                    className="h-24 w-48 rounded-full opacity-55 transition-transform duration-300 group-hover:scale-110"
                    style={{
                      background: `conic-gradient(from 230deg at 50% 50%, transparent 0deg, ${config.appearance.accentHex}88 38deg, transparent 78deg)`,
                      filter: 'blur(18px)',
                    }}
                  />
                  <span
                    className="font-mono-clean absolute text-xs uppercase tracking-[0.08em]"
                    style={{ color: config.appearance.accentHex }}
                  >
                    Ask AI · ⌘K
                  </span>
                </div>
                <div className="mt-4 flex items-baseline justify-between gap-3 px-0.5">
                  <h2 className="text-lg font-medium tracking-[-0.02em] text-[#F2F2F0]">
                    Lighthouse
                  </h2>
                  <span className="font-mono-clean text-[11px] text-[#8C8C88] group-hover:text-[#F2F2F0]">
                    Open →
                  </span>
                </div>
                <p className="mt-1 px-0.5 text-xs text-[#787872]">
                  Beam-lit personal RAG chat with gyro aiming on mobile.
                </p>
              </button>

              {/* Lab 3: Live Island Notch */}
              <div
                role="button"
                tabIndex={0}
                onClick={onClose}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault()
                    onClose()
                  }
                }}
                className="group flex cursor-pointer flex-col justify-between rounded-[14px] bg-[#141413] p-4 text-left transition-colors hover:bg-[#191918] active:scale-[0.99]"
              >
                <LiveIslandDemoPreview />
                <div className="mt-4 flex items-baseline justify-between gap-3 px-0.5">
                  <h2 className="text-lg font-medium tracking-[-0.02em] text-[#F2F2F0]">
                    Live Island
                  </h2>
                  <span className="font-mono-clean text-[11px] text-[#8C8C88] group-hover:text-[#F2F2F0]">
                    Top notch ↑
                  </span>
                </div>
                <p className="mt-1 px-0.5 text-xs text-[#787872]">
                  Top-edge notch for live football scores, music with synced lyrics, and tech news.
                </p>
              </div>

              {/* Lab 4: Pixel Cat Drop Box */}
              <button
                type="button"
                onClick={onClose}
                className="group flex cursor-pointer flex-col justify-between rounded-[14px] bg-[#141413] p-4 text-left transition-colors hover:bg-[#191918] active:scale-[0.99]"
              >
                <div className="flex h-36 items-center justify-center overflow-hidden rounded-[10px] bg-[#0D0D0C]">
                  <svg
                    viewBox="0 0 24 18"
                    className="h-14 w-auto transition-transform duration-300 group-hover:-translate-y-1"
                    shapeRendering="crispEdges"
                    aria-hidden="true"
                  >
                    <rect x="0" y="3" width="5" height="2" fill="#3E2918" />
                    <rect x="1" y="4" width="4" height="3" fill="#E2B684" />
                    <rect x="19" y="3" width="5" height="2" fill="#3E2918" />
                    <rect x="19" y="4" width="4" height="3" fill="#D4A26E" />
                    <rect x="3" y="4" width="18" height="1" fill="#3E2918" />
                    <rect x="4" y="5" width="16" height="2" fill="#2A1C12" />
                    <rect x="3" y="7" width="18" height="10" fill="#3E2918" />
                    <rect x="4" y="8" width="12" height="8" fill="#C28C54" />
                    <rect x="16" y="8" width="4" height="8" fill="#9A6838" />
                    <rect x="9" y="8" width="2" height="3" fill="#F2DEC4" opacity="0.85" />
                  </svg>
                </div>
                <div className="mt-4 flex items-baseline justify-between gap-3 px-0.5">
                  <h2 className="text-lg font-medium tracking-[-0.02em] text-[#F2F2F0]">
                    Cat Drop Box
                  </h2>
                  <span className="font-mono-clean text-[11px] text-[#8C8C88] group-hover:text-[#F2F2F0]">
                    Bottom edge ↓
                  </span>
                </div>
                <p className="mt-1 px-0.5 text-xs text-[#787872]">
                  Lift the pixel cat and tuck it into the bottom-right cardboard box.
                </p>
              </button>
            </div>
          </div>
        )}
      </div>
    </motion.div>
  )
}
