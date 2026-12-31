import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import {
  LEAGUE_TABS,
  useIslandData,
  type IslandMode,
  type LeagueCode,
  type SoccerMatch,
} from '../hooks/useIslandData'

// Official Spotify & Y Combinator brand paths (inlined to keep entry bundle lean on mobile)
const SPOTIFY_PATH =
  'M12 0C5.4 0 0 5.4 0 12s5.4 12 12 12 12-5.4 12-12S18.66 0 12 0zm5.521 17.34c-.24.359-.66.48-1.021.24-2.82-1.74-6.36-2.101-10.561-1.141-.418.122-.779-.179-.899-.539-.12-.421.18-.78.54-.9 4.56-1.021 8.52-.6 11.64 1.32.42.18.479.659.301 1.02zm1.44-3.3c-.301.42-.841.6-1.262.3-3.239-1.98-8.159-2.58-11.939-1.38-.479.12-1.02-.12-1.14-.6-.12-.48.12-1.021.6-1.141C9.6 9.9 15 10.561 18.72 12.84c.361.181.54.78.241 1.2zm.12-3.36C15.24 8.4 8.82 8.16 5.16 9.301c-.6.179-1.2-.181-1.38-.721-.18-.601.18-1.2.72-1.381 4.26-1.26 11.28-1.02 15.721 1.621.539.3.719 1.02.419 1.56-.299.421-1.02.599-1.559.3z'
const YC_PATH =
  'M0 24V0h24v24H0zM6.951 5.896l4.112 7.708v5.064h1.583v-4.972l4.148-7.799h-1.749l-2.457 4.875c-.372.745-.688 1.434-.688 1.434s-.297-.708-.651-1.434L8.831 5.896h-1.88z'

const ISLAND_SPRING = {
  type: 'spring' as const,
  stiffness: 360,
  damping: 29,
  mass: 0.78,
}

const IOS_EASE = [0.32, 0.72, 0, 1] as const
const NOTCH_W = 84
const NOTCH_H = 18
const PILL_H = 48
const IDLE_COLLAPSE_MS = 4500

type IslandView = 'dot' | 'pill' | 'expanded'

function formatMs(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000))
  const m = Math.floor(total / 60)
  const s = total % 60
  return `${m}:${String(s).padStart(2, '0')}`
}

function SpotifyLogo({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={`${className} shrink-0 fill-current`} aria-hidden="true">
      <path d={SPOTIFY_PATH} />
    </svg>
  )
}

function YcLogo({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={`${className} shrink-0 fill-current`} aria-hidden="true">
      <path d={YC_PATH} />
    </svg>
  )
}

function Crest({ src, abbr, size = 22 }: { src: string; abbr: string; size?: number }) {
  const [broken, setBroken] = useState(false)
  if (!src || broken) {
    return (
      <span
        style={{ width: size, height: size }}
        className="font-mono-clean inline-flex shrink-0 items-center justify-center rounded-full bg-white/10 text-[9px] font-semibold text-[#F2F2F0]"
      >
        {abbr.slice(0, 2)}
      </span>
    )
  }
  return (
    <img
      src={src}
      alt={abbr}
      width={size}
      height={size}
      decoding="async"
      onError={() => setBroken(true)}
      className="shrink-0 object-contain"
      style={{ width: size, height: size }}
    />
  )
}

function ScoreReadout({ match }: { match: SoccerMatch }) {
  const isLive = match.state === 'in'
  const isPre = match.state === 'pre'
  return (
    <div className="flex flex-col items-center leading-none">
      {isPre ? (
        <span className="font-mono-clean text-[11.5px] font-medium uppercase tracking-[0.06em] text-[#A8A8A4]">
          vs
        </span>
      ) : (
        <div className="flex items-center gap-1.5 text-[16px] font-semibold tabular-nums tracking-[-0.03em] text-[#F2F2F0]">
          <span>{match.home.score}</span>
          <span className="text-[#5A5A56]">–</span>
          <span>{match.away.score}</span>
        </div>
      )}
      <div
        className={`font-mono-clean mt-1 flex items-center gap-1 text-[10px] whitespace-nowrap ${
          isLive ? 'text-[#4ADE80]' : 'text-[#8C8C88]'
        }`}
      >
        <span>{isLive ? `LIVE · ${match.statusLabel}` : match.statusLabel}</span>
      </div>
    </div>
  )
}

function useViewportWidth(): number {
  const [vw, setVw] = useState(() => (typeof window === 'undefined' ? 1280 : window.innerWidth))
  useEffect(() => {
    const onResize = () => setVw(window.innerWidth)
    window.addEventListener('resize', onResize, { passive: true })
    return () => window.removeEventListener('resize', onResize)
  }, [])
  return vw
}

const MODE_TABS: Array<{ id: IslandMode; label: string }> = [
  { id: 'scores', label: 'Scores' },
  { id: 'music', label: 'Spotify' },
  { id: 'news', label: 'News' },
]

export function LiveIsland() {
  const [mode, setMode] = useState<IslandMode>('scores')
  const [league, setLeague] = useState<LeagueCode>('eng.1')
  const [view, setView] = useState<IslandView>('pill')
  const [hovered, setHovered] = useState(false)
  const [selectedMatchId, setSelectedMatchId] = useState<string | null>(null)
  const [newsIdx, setNewsIdx] = useState(0)
  const [bodyHeight, setBodyHeight] = useState(0)

  const rootRef = useRef<HTMLDivElement | null>(null)
  const bodyRef = useRef<HTMLDivElement | null>(null)
  const vw = useViewportWidth()

  const { matches, loadingScores, news, loadingNews, spotify } = useIslandData(mode, league)

  const activeMatch = matches.find((m) => m.id === selectedMatchId) ?? matches[0] ?? null
  const activeNews = news[newsIdx % Math.max(1, news.length)] ?? null
  const isDot = view === 'dot'
  const expanded = view === 'expanded'

  const pillW = Math.min(284, Math.max(216, vw - 116))
  const expandedW = Math.min(392, vw - 24)
  const targetW = isDot ? NOTCH_W : expanded ? expandedW : pillW
  const targetH = isDot ? NOTCH_H : expanded ? PILL_H + bodyHeight : PILL_H
  const overlapsCorner =
    expanded && vw / 2 + expandedW / 2 > vw - (vw < 640 ? 56 : 114)
  const targetY = isDot ? 0 : overlapsCorner ? (vw < 640 ? 56 : 12) : 12

  // Auto-collapse pill -> idle dot after 4.5s when untouched
  useEffect(() => {
    if (view !== 'pill' || hovered) return
    const id = window.setTimeout(() => setView('dot'), IDLE_COLLAPSE_MS)
    return () => window.clearTimeout(id)
  }, [view, hovered, mode, selectedMatchId])

  useLayoutEffect(() => {
    const el = bodyRef.current
    if (!el) return
    const measure = () => {
      const next = Math.ceil(el.offsetHeight)
      setBodyHeight((prev) => (prev === next ? prev : next))
    }
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [mode, league, matches.length, news.length, loadingNews, spotify.track?.title, activeMatch?.id])

  useEffect(() => {
    if (mode !== 'news' || expanded || news.length < 2) return
    const id = window.setInterval(() => setNewsIdx((i) => (i + 1) % news.length), 8000)
    return () => window.clearInterval(id)
  }, [mode, expanded, news.length])

  useEffect(() => {
    if (!expanded) return
    const onDown = (e: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setView('pill')
      }
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setView('pill')
    }
    window.addEventListener('pointerdown', onDown)
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('pointerdown', onDown)
      window.removeEventListener('keydown', onKey)
    }
  }, [expanded])

  const progressPct =
    spotify.track && spotify.track.durationMs > 0
      ? Math.min(100, (spotify.track.progressMs / spotify.track.durationMs) * 100)
      : 0

  return (
    <div
      ref={rootRef}
      onPointerEnter={(e) => {
        if (e.pointerType !== 'mouse') return
        setHovered(true)
        if (view === 'dot') setView('pill')
      }}
      onPointerLeave={(e) => {
        if (e.pointerType !== 'mouse') return
        setHovered(false)
      }}
      className="fixed top-0 left-1/2 z-40 -translate-x-1/2"
      aria-label="Live activity island"
    >
      <motion.div
        initial={false}
        animate={{
          width: targetW,
          height: targetH,
          y: targetY,
          borderTopLeftRadius: isDot ? 0 : 24,
          borderTopRightRadius: isDot ? 0 : 24,
          borderBottomLeftRadius: isDot ? 13 : 24,
          borderBottomRightRadius: isDot ? 13 : 24,
        }}
        transition={ISLAND_SPRING}
        style={{
          borderTopWidth: isDot ? 0 : 1,
        }}
        className="relative overflow-hidden border border-white/[0.1] bg-[#070707] text-[#F2F2F0] shadow-[0_12px_30px_rgba(0,0,0,0.58),inset_0_1px_0_rgba(255,255,255,0.08)]"
      >
        {/* ================= CALM FLUSH TOP NOTCH (84x18) ================= */}
        <motion.button
          type="button"
          onClick={() => setView('expanded')}
          aria-label="Open live island"
          initial={false}
          animate={{
            opacity: isDot ? 1 : 0,
            scaleX: isDot ? 1 : 0.7,
          }}
          transition={{ duration: isDot ? 0.2 : 0.1, delay: isDot ? 0.08 : 0, ease: IOS_EASE }}
          style={{
            width: NOTCH_W,
            height: NOTCH_H,
            pointerEvents: isDot ? 'auto' : 'none',
          }}
          className="group absolute top-0 left-1/2 flex -translate-x-1/2 cursor-pointer items-center justify-center focus-visible:outline-none"
        >
          <span
            className="h-[2.5px] w-6 rounded-full bg-white/25 transition-colors group-hover:bg-white/50"
            aria-hidden="true"
          />
        </motion.button>

        {/* ================= HEADER (PILL / EXPANDED, FIXED 48px) ================= */}
        <motion.button
          type="button"
          onClick={() => setView((v) => (v === 'expanded' ? 'pill' : 'expanded'))}
          aria-expanded={expanded}
          initial={false}
          animate={{
            opacity: isDot ? 0 : 1,
            scale: isDot ? 0.92 : 1,
          }}
          transition={{ duration: isDot ? 0.1 : 0.22, delay: isDot ? 0 : 0.05, ease: IOS_EASE }}
          style={{
            height: PILL_H,
            pointerEvents: isDot ? 'none' : 'auto',
          }}
          className="flex w-full cursor-pointer items-center justify-between gap-2.5 px-3.5 pr-2.5 text-left select-none focus-visible:outline-none"
        >
          <div className="min-w-0 flex-1 overflow-hidden">
            <AnimatePresence mode="wait" initial={false}>
              {mode === 'scores' && (
                <motion.div
                  key="hdr-scores"
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.16, ease: IOS_EASE }}
                  className="flex items-center justify-between gap-2"
                >
                  {activeMatch ? (
                    <>
                      <motion.div
                        animate={{ scale: expanded ? 1.08 : 1 }}
                        transition={ISLAND_SPRING}
                        className="flex min-w-0 origin-left items-center gap-2"
                      >
                        <Crest src={activeMatch.home.logo} abbr={activeMatch.home.abbr} size={22} />
                        <span className="truncate text-[13px] font-semibold tracking-tight text-[#F2F2F0]">
                          {activeMatch.home.abbr}
                        </span>
                      </motion.div>

                      <motion.div
                        animate={{ scale: expanded ? 1.08 : 1 }}
                        transition={ISLAND_SPRING}
                      >
                        <ScoreReadout match={activeMatch} />
                      </motion.div>

                      <motion.div
                        animate={{ scale: expanded ? 1.08 : 1 }}
                        transition={ISLAND_SPRING}
                        className="flex min-w-0 origin-right items-center gap-2"
                      >
                        <span className="truncate text-[13px] font-semibold tracking-tight text-[#F2F2F0]">
                          {activeMatch.away.abbr}
                        </span>
                        <Crest src={activeMatch.away.logo} abbr={activeMatch.away.abbr} size={22} />
                      </motion.div>
                    </>
                  ) : (
                    <div className="flex items-center gap-2 px-0.5 text-[#A8A8A4]">
                      <span className="font-mono-clean text-[11.5px]">
                        {loadingScores ? 'Loading scores...' : 'No matches'}
                      </span>
                    </div>
                  )}
                </motion.div>
              )}

              {mode === 'music' && (
                <motion.div
                  key="hdr-music"
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.16, ease: IOS_EASE }}
                  className="flex min-w-0 items-center gap-2.5"
                >
                  {spotify.track?.coverUrl ? (
                    <img
                      src={spotify.track.coverUrl}
                      alt={spotify.track.title}
                      className="h-6 w-6 shrink-0 rounded-[6px] object-cover"
                    />
                  ) : (
                    <span className="text-[#1DB954]">
                      <SpotifyLogo className="h-5 w-5" />
                    </span>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[12.5px] font-medium leading-tight text-[#F2F2F0]">
                      {spotify.track ? spotify.track.title : 'Spotify'}
                    </p>
                    <p className="font-mono-clean truncate text-[10px] leading-tight text-[#8C8C88]">
                      {spotify.track
                        ? spotify.track.artist
                        : spotify.isPlaying
                          ? 'Playing'
                          : 'Offline'}
                    </p>
                  </div>
                  {spotify.isPlaying && (
                    <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#1DB954]" />
                  )}
                </motion.div>
              )}

              {mode === 'news' && (
                <motion.div
                  key={`hdr-news-${expanded ? 'exp' : activeNews?.id ?? 'load'}`}
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.16, ease: IOS_EASE }}
                  className="flex min-w-0 items-center gap-2.5"
                >
                  <span className="text-[#FF6600]">
                    <YcLogo className="h-4 w-4 rounded-[3px]" />
                  </span>
                  <span className="min-w-0 flex-1 truncate text-[12.5px] font-medium text-[#F2F2F0]">
                    {activeNews ? activeNews.title : 'Hacker News'}
                  </span>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <motion.span
            animate={{ rotate: expanded ? 180 : 0 }}
            transition={ISLAND_SPRING}
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white/[0.06] text-[#A8A8A4] transition-colors hover:bg-white/[0.12] hover:text-[#F2F2F0]"
            aria-hidden="true"
          >
            <svg
              viewBox="0 0 16 16"
              className="h-3.5 w-3.5"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M4 6l4 4 4-4" />
            </svg>
          </motion.span>
        </motion.button>

        {/* ================= EXPANDABLE DRAWER (FIXED WIDTH, GPU FADE) ================= */}
        <motion.div
          ref={bodyRef}
          aria-hidden={!expanded}
          initial={false}
          animate={{
            opacity: expanded ? 1 : 0,
            y: expanded ? 0 : -6,
          }}
          transition={{
            duration: expanded ? 0.24 : 0.14,
            delay: expanded ? 0.05 : 0,
            ease: IOS_EASE,
          }}
          style={{
            width: expandedW,
            pointerEvents: expanded ? 'auto' : 'none',
          }}
          className="px-3 pb-3"
        >
          {/* Mode Switcher cleanly at TOP of drawer for instant thumb access */}
          <div className="mb-3 grid grid-cols-3 gap-1 rounded-[12px] bg-white/[0.04] p-1">
            {MODE_TABS.map((tab) => {
              const active = mode === tab.id
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setMode(tab.id)}
                  className={`relative flex h-8 cursor-pointer items-center justify-center gap-1.5 rounded-[9px] text-[11.5px] font-medium transition-colors ${
                    active ? 'text-[#F2F2F0]' : 'text-[#787872] hover:text-[#D6D6D2]'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="island-mode-pill"
                      transition={ISLAND_SPRING}
                      className="absolute inset-0 rounded-[9px] bg-white/[0.12]"
                    />
                  )}
                  <span className="relative z-10 flex items-center gap-1.5">
                    {tab.id === 'music' && (
                      <SpotifyLogo
                        className={`h-3.5 w-3.5 ${active ? 'text-[#1DB954]' : ''}`}
                      />
                    )}
                    {tab.id === 'news' && (
                      <YcLogo
                        className={`h-3.5 w-3.5 rounded-[2px] ${active ? 'text-[#FF6600]' : ''}`}
                      />
                    )}
                    <span>{tab.label}</span>
                  </span>
                </button>
              )
            })}
          </div>

          <AnimatePresence mode="wait" initial={false}>
            {/* SCORES */}
            {mode === 'scores' && (
              <motion.div
                key="body-scores"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.14 }}
                className="space-y-2.5"
              >
                {activeMatch?.lastEvent && (
                  <div className="flex items-center justify-between gap-2 rounded-[10px] bg-white/[0.04] px-3 py-2 text-[12px] text-[#D6D6D2]">
                    <span className="truncate">{activeMatch.lastEvent}</span>
                    <a
                      href={activeMatch.matchUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="font-mono-clean shrink-0 text-[10.5px] text-[#8C8C88] transition-colors hover:text-[#F2F2F0]"
                    >
                      Detail ↗
                    </a>
                  </div>
                )}

                {matches.length > 0 && (
                  <div className="flex snap-x gap-2 overflow-x-auto pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                    {matches.slice(0, 10).map((m) => {
                      const isSel = activeMatch?.id === m.id
                      return (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => setSelectedMatchId(m.id)}
                          className={`flex min-w-[82px] shrink-0 snap-start cursor-pointer flex-col items-center gap-1 rounded-[12px] px-2.5 py-2 transition-colors active:scale-95 ${
                            isSel
                              ? 'bg-white/[0.12] ring-1 ring-white/15'
                              : 'bg-white/[0.03] hover:bg-white/[0.07]'
                          }`}
                        >
                          <div className="flex items-center gap-1.5">
                            <Crest src={m.home.logo} abbr={m.home.abbr} size={18} />
                            <Crest src={m.away.logo} abbr={m.away.abbr} size={18} />
                          </div>
                          <span className="font-mono-clean text-[10px] text-[#A8A8A4]">
                            {m.home.abbr} {m.away.abbr}
                          </span>
                          <span
                            className={`font-mono-clean text-[11px] font-semibold tabular-nums ${
                              m.state === 'in' ? 'text-[#4ADE80]' : 'text-[#E4E4E0]'
                            }`}
                          >
                            {m.state === 'pre' ? m.shortDate : `${m.home.score}–${m.away.score}`}
                          </span>
                        </button>
                      )
                    })}
                  </div>
                )}

                {/* Official dark-mode league logo bar */}
                <div className="grid grid-cols-5 gap-1">
                  {LEAGUE_TABS.map((lt) => {
                    const active = lt.code === league
                    return (
                      <button
                        key={lt.code}
                        type="button"
                        title={lt.label}
                        aria-label={lt.label}
                        onClick={() => {
                          setLeague(lt.code)
                          setSelectedMatchId(null)
                        }}
                        className={`relative flex h-10 cursor-pointer items-center justify-center rounded-[10px] transition-opacity ${
                          active ? 'opacity-100' : 'opacity-50 hover:bg-white/[0.05] hover:opacity-90'
                        }`}
                      >
                        {active && (
                          <motion.span
                            layoutId="island-league-pill"
                            transition={ISLAND_SPRING}
                            className="absolute inset-0 rounded-[10px] bg-white/[0.12] ring-1 ring-white/10"
                          />
                        )}
                        <img
                          src={lt.logo}
                          alt={lt.label}
                          width={22}
                          height={22}
                          loading="lazy"
                          className="relative z-10 h-6 w-6 object-contain"
                        />
                      </button>
                    )
                  })}
                </div>
              </motion.div>
            )}

            {/* SPOTIFY */}
            {mode === 'music' && (
              <motion.div
                key="body-music"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.14 }}
              >
                {spotify.track ? (
                  <div className="space-y-3 rounded-[12px] bg-white/[0.03] p-3">
                    <div className="flex items-center gap-3">
                      {spotify.track.coverUrl ? (
                        <img
                          src={spotify.track.coverUrl}
                          alt={spotify.track.title}
                          className="h-12 w-12 shrink-0 rounded-[8px] object-cover"
                        />
                      ) : (
                        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[8px] bg-white/[0.06] text-[#1DB954]">
                          <SpotifyLogo className="h-6 w-6" />
                        </span>
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[13.5px] font-medium text-[#F2F2F0]">
                          {spotify.track.title}
                        </p>
                        <p className="truncate text-[12px] text-[#8C8C88]">
                          {spotify.track.artist}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2.5">
                      <span className="font-mono-clean text-[10.5px] tabular-nums text-[#8C8C88]">
                        {formatMs(spotify.track.progressMs)}
                      </span>
                      <div className="h-1 flex-1 overflow-hidden rounded-full bg-white/[0.1]">
                        <div
                          className="h-full rounded-full bg-[#1DB954] transition-[width] duration-700 ease-out"
                          style={{ width: `${progressPct.toFixed(1)}%` }}
                        />
                      </div>
                      <span className="font-mono-clean text-[10.5px] tabular-nums text-[#8C8C88]">
                        {formatMs(spotify.track.durationMs)}
                      </span>
                    </div>

                    <div className="flex items-center justify-between text-[11.5px]">
                      <span className="truncate text-[#8C8C88]">{spotify.track.album}</span>
                      <a
                        href={spotify.track.songUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex shrink-0 items-center gap-1.5 font-medium text-[#F2F2F0] hover:underline"
                      >
                        <SpotifyLogo className="h-3.5 w-3.5 text-[#1DB954]" />
                        <span>Open ↗</span>
                      </a>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center justify-between gap-3 rounded-[12px] bg-white/[0.03] px-3.5 py-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="text-[#1DB954]">
                        <SpotifyLogo className="h-6 w-6" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-[13px] font-medium text-[#F2F2F0]">Not playing</p>
                        <p className="truncate text-[11.5px] text-[#8C8C88]">
                          Spotify status idle
                        </p>
                      </div>
                    </div>
                    <a
                      href="https://open.spotify.com"
                      target="_blank"
                      rel="noreferrer"
                      className="font-mono-clean shrink-0 rounded-full bg-white/[0.08] px-3 py-1.5 text-[11px] text-[#F2F2F0] transition-colors hover:bg-white/[0.14]"
                    >
                      Open ↗
                    </a>
                  </div>
                )}
              </motion.div>
            )}

            {/* NEWS */}
            {mode === 'news' && (
              <motion.div
                key="body-news"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.14 }}
                className="divide-y divide-white/[0.06] overflow-hidden rounded-[12px] bg-white/[0.03]"
              >
                {loadingNews ? (
                  <p className="px-3.5 py-3 text-[12px] text-[#8C8C88]">Loading headlines...</p>
                ) : news.length === 0 ? (
                  <p className="px-3.5 py-3 text-[12px] text-[#8C8C88]">No headlines available.</p>
                ) : (
                  news.map((item) => (
                    <a
                      key={item.id}
                      href={item.url}
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-start justify-between gap-3 px-3.5 py-2.5 text-left transition-colors hover:bg-white/[0.06]"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="line-clamp-1 text-[12.5px] text-[#F2F2F0]">{item.title}</p>
                        <p className="font-mono-clean mt-0.5 text-[10px] text-[#787872]">
                          {item.host}
                        </p>
                      </div>
                      <span className="font-mono-clean shrink-0 text-[10.5px] tabular-nums text-[#8C8C88]">
                        ▲ {item.score}
                      </span>
                    </a>
                  ))
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      </motion.div>
    </div>
  )
}
