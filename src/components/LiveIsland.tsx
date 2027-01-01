import { AnimatePresence, motion } from 'motion/react'
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { extractYoutubeId, type PlaylistTrack } from '../data/islandPlaylist'
import {
  LEAGUE_TABS,
  useIslandData,
  type IslandMode,
  type LeagueCode,
  type MatchEvent,
  type SoccerMatch,
} from '../hooks/useIslandData'
import { usePortfolio } from '../hooks/usePortfolio'
import { useSyncedLyrics } from '../hooks/useSyncedLyrics'
import { useYoutubePlayer } from '../hooks/useYoutubePlayer'

// Official Y Combinator brand path (inlined to keep entry bundle lean on mobile)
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
const PILL_EVENT_H = 26
const IDLE_COLLAPSE_MS = 4500

type IslandView = 'dot' | 'pill' | 'expanded'

function formatSec(sec: number): string {
  const total = Math.max(0, Math.floor(sec))
  const m = Math.floor(total / 60)
  const s = total % 60
  return `${m}:${String(s).padStart(2, '0')}`
}

function getVisibleLyricChunk(
  words: Array<{ text: string }>,
  activeWordIdx: number,
  maxChars: number,
): { chunkIdx: number; slice: Array<{ text: string; origIdx: number }> } {
  const fullLen = words.reduce((acc, w) => acc + w.text.length + 1, 0)
  if (fullLen <= maxChars || words.length <= 3) {
    return { chunkIdx: 0, slice: words.map((w, i) => ({ text: w.text, origIdx: i })) }
  }
  const chunks: Array<Array<{ text: string; origIdx: number }>> = []
  let current: Array<{ text: string; origIdx: number }> = []
  let len = 0
  for (let i = 0; i < words.length; i++) {
    const wLen = words[i].text.length + (current.length > 0 ? 1 : 0)
    if (current.length > 0 && len + wLen > maxChars) {
      chunks.push(current)
      current = []
      len = 0
    }
    current.push({ text: words[i].text, origIdx: i })
    len += words[i].text.length + (current.length > 1 ? 1 : 0)
  }
  if (current.length > 0) chunks.push(current)
  const chunkIdx = Math.max(
    0,
    chunks.findIndex((c) => c.some((w) => w.origIdx === activeWordIdx)),
  )
  return { chunkIdx, slice: chunks[chunkIdx] }
}

function MusicBars({ active, className = 'h-3.5 w-3.5' }: { active: boolean; className?: string }) {
  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center gap-[2px] ${className}`}
      aria-hidden="true"
    >
      <span
        className={`synth-bar h-full w-[2px] rounded-full bg-current ${active ? 'synth-bar-active-1' : 'scale-y-[0.38]'}`}
      />
      <span
        className={`synth-bar h-full w-[2px] rounded-full bg-current ${active ? 'synth-bar-active-2' : 'scale-y-[0.72]'}`}
      />
      <span
        className={`synth-bar h-full w-[2px] rounded-full bg-current ${active ? 'synth-bar-active-3' : 'scale-y-[0.52]'}`}
      />
      <span
        className={`synth-bar h-full w-[2px] rounded-full bg-current ${active ? 'synth-bar-active-4' : 'scale-y-[0.34]'}`}
      />
    </span>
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

function EventIcon({ kind }: { kind: MatchEvent['kind'] }) {
  if (kind === 'yellow') {
    return (
      <span
        className="inline-block h-[10px] w-[7px] shrink-0 rounded-[1.5px] bg-[#FACC15]"
        aria-hidden="true"
      />
    )
  }
  if (kind === 'red') {
    return (
      <span
        className="inline-block h-[10px] w-[7px] shrink-0 rounded-[1.5px] bg-[#EF4444]"
        aria-hidden="true"
      />
    )
  }
  return (
    <span
      className={`inline-block h-2 w-2 shrink-0 rounded-full ${
        kind === 'own-goal' ? 'bg-[#F87171]' : 'bg-[#4ADE80]'
      }`}
      aria-hidden="true"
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
        <span>
          {isLive
            ? `LIVE · ${match.statusLabel}`
            : match.state === 'post' && match.shortDate
              ? `${match.statusLabel} · ${match.shortDate}`
              : match.statusLabel}
        </span>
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
  { id: 'music', label: 'Music' },
  { id: 'news', label: 'News' },
]

export function LiveIsland() {
  const [mode, setMode] = useState<IslandMode>('scores')
  const [league, setLeague] = useState<LeagueCode>('eng.1')
  const [view, setView] = useState<IslandView>('pill')
  const [hovered, setHovered] = useState(false)
  const [selectedMatchId, setSelectedMatchId] = useState<string | null>(null)
  const [showAllEvents, setShowAllEvents] = useState(false)
  const [pillEventIdx, setPillEventIdx] = useState(0)
  const [newsIdx, setNewsIdx] = useState(0)
  const [bodyHeight, setBodyHeight] = useState(0)
  const [query, setQuery] = useState('')
  const [suggestions, setSuggestions] = useState<string[]>([])
  const [showSuggestions, setShowSuggestions] = useState(false)
  const [activeSugIdx, setActiveSugIdx] = useState(-1)
  const [searchResults, setSearchResults] = useState<PlaylistTrack[]>([])
  const [searching, setSearching] = useState(false)
  const [searchError, setSearchError] = useState<string | null>(null)

  const rootRef = useRef<HTMLDivElement | null>(null)
  const bodyRef = useRef<HTMLDivElement | null>(null)
  const matchStripRef = useRef<HTMLDivElement | null>(null)
  const textMeasureRef = useRef<HTMLSpanElement | null>(null)
  const searchAbortRef = useRef<AbortController | null>(null)
  const suggestAbortRef = useRef<AbortController | null>(null)
  const [stripEdge, setStripEdge] = useState({ left: false, right: false })
  const [measuredTextW, setMeasuredTextW] = useState(0)
  const vw = useViewportWidth()

  const syncStripEdge = useCallback(() => {
    const el = matchStripRef.current
    if (!el) return
    const left = el.scrollLeft > 4
    const right = el.scrollLeft + el.clientWidth < el.scrollWidth - 4
    setStripEdge((prev) => (prev.left === left && prev.right === right ? prev : { left, right }))
  }, [])

  const { config } = usePortfolio()
  const { matches, loadingScores, news, loadingNews } = useIslandData(mode, league)
  const yt = useYoutubePlayer(config.islandPlaylist)
  const isNarrow = vw < 640
  const lyricsEnabled = mode === 'music' && yt.isPlaying && !yt.isLive && yt.duration > 0
  const lyrics = useSyncedLyrics(
    yt.track.id,
    yt.track.title,
    yt.track.artist,
    yt.currentTime,
    yt.duration,
    lyricsEnabled,
  )
  const showLyricPill = mode === 'music' && yt.isPlaying && !yt.isLive && Boolean(lyrics.activeLine)

  const runMusicSearch = useCallback(async (raw: string) => {
    const trimmed = raw.trim()
    searchAbortRef.current?.abort()
    suggestAbortRef.current?.abort()
    setShowSuggestions(false)
    setActiveSugIdx(-1)
    if (trimmed.length < 2) {
      setSearchResults([])
      setSearching(false)
      setSearchError(null)
      return
    }
    const ctrl = new AbortController()
    searchAbortRef.current = ctrl
    setSearching(true)
    setSearchError(null)

    try {
      const directId = extractYoutubeId(trimmed)
      if (directId) {
        const res = await fetch(
          `https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=${directId}&format=json`,
          { signal: ctrl.signal },
        )
        if (ctrl.signal.aborted) return
        if (!res.ok) {
          setSearchResults([])
          setSearchError('Video not found')
        } else {
          const data = (await res.json()) as { title?: string; author_name?: string }
          setSearchResults([
            {
              id: directId,
              title: data.title ?? 'YouTube track',
              artist: data.author_name ?? 'YouTube',
              coverUrl: `https://i.ytimg.com/vi/${directId}/hqdefault.jpg`,
              url: `https://www.youtube.com/watch?v=${directId}`,
            },
          ])
        }
        return
      }

      const res = await fetch(
        `/api/island?type=yt-search&q=${encodeURIComponent(trimmed)}`,
        { signal: ctrl.signal },
      )
      if (ctrl.signal.aborted) return
      if (!res.ok) {
        setSearchResults([])
        setSearchError('Search unavailable')
        return
      }
      const data = (await res.json()) as { results?: PlaylistTrack[] }
      const list = data.results ?? []
      setSearchResults(list)
      if (list.length === 0) setSearchError('No results')
    } catch (err) {
      if ((err as { name?: string })?.name === 'AbortError') return
      setSearchResults([])
      setSearchError('Search failed')
    } finally {
      if (!ctrl.signal.aborted) setSearching(false)
    }
  }, [])

  // Snappy YouTube autocomplete while typing (skips direct URLs)
  useEffect(() => {
    if (mode !== 'music' || !showSuggestions) return
    const trimmed = query.trim()
    if (trimmed.length < 2 || extractYoutubeId(trimmed)) return

    const ctrl = new AbortController()
    suggestAbortRef.current?.abort()
    suggestAbortRef.current = ctrl

    const id = window.setTimeout(async () => {
      try {
        const res = await fetch(
          `/api/island?type=yt-suggest&q=${encodeURIComponent(trimmed)}`,
          { signal: ctrl.signal },
        )
        if (!res.ok || ctrl.signal.aborted) return
        const data = (await res.json()) as { suggestions?: string[] }
        if (ctrl.signal.aborted) return
        setSuggestions(data.suggestions ?? [])
        setActiveSugIdx(-1)
      } catch {
        // Ignore aborted or transient suggest errors
      }
    }, 180)

    return () => {
      window.clearTimeout(id)
      ctrl.abort()
    }
  }, [mode, query, showSuggestions])

  useEffect(
    () => () => {
      searchAbortRef.current?.abort()
      suggestAbortRef.current?.abort()
    },
    [],
  )

  const activeMatch = matches.find((m) => m.id === selectedMatchId) ?? matches[0] ?? null
  const activeNews = news[newsIdx % Math.max(1, news.length)] ?? null
  const isDot = view === 'dot'
  const expanded = view === 'expanded'
  const pillEvents = activeMatch?.events ?? []
  const showPillEvent =
    view === 'pill' && mode === 'scores' && pillEvents.length > 0
  const activePillEvent = showPillEvent
    ? pillEvents[pillEventIdx % pillEvents.length]
    : null

  const maxDesktopPillW = Math.max(300, Math.min(720, vw - 240))
  const measureText = showLyricPill && lyrics.activeLine
    ? lyrics.activeLine.text
    : mode === 'news' && activeNews
      ? activeNews.title
      : ''

  // Measure exact rendered pixel width in the active webfont (zero guessing, zero clipping)
  useLayoutEffect(() => {
    const el = textMeasureRef.current
    if (!el || !measureText) return
    const next = Math.ceil(el.getBoundingClientRect().width)
    setMeasuredTextW((prev) => (prev === next ? prev : next))
  }, [measureText, vw])

  // Horizontal chrome inside pill: left padding (14) + cover/logo (24) + gap (10) + gap (10) + synth (14) + gap (10) + chevron (28) + right padding (10) = ~120px
  const LYRIC_CHROME_W = 128
  const NEWS_CHROME_W = 98

  const pillW = (() => {
    if (showLyricPill) {
      if (isNarrow) return Math.min(316, Math.max(216, vw - 116))
      const needed = measuredTextW + LYRIC_CHROME_W
      return Math.min(maxDesktopPillW, Math.max(256, needed))
    }
    if (mode === 'news' && !isNarrow && measureText) {
      const needed = measuredTextW + NEWS_CHROME_W
      return Math.min(Math.min(540, maxDesktopPillW), Math.max(284, needed))
    }
    return Math.min(284, Math.max(216, vw - 116))
  })()
  const expandedW = Math.min(392, vw - 24)
  const targetW = isDot ? NOTCH_W : expanded ? expandedW : pillW
  const availableTextW = (expanded ? expandedW : pillW) - LYRIC_CHROME_W
  // Only split into chunks when real measured pixel width actually overflows available space
  const needsChunking =
    showLyricPill &&
    Boolean(lyrics.activeLine) &&
    (isNarrow || measuredTextW > availableTextW)
  const avgCharW =
    measureText.length > 0 && measuredTextW > 0
      ? Math.max(5.5, measuredTextW / measureText.length)
      : isNarrow
        ? 6.2
        : 6.8
  const lyricMaxChars = needsChunking
    ? Math.max(16, Math.floor((availableTextW * 0.94) / avgCharW))
    : 9999
  const targetH = isDot
    ? NOTCH_H
    : expanded
      ? PILL_H + bodyHeight
      : PILL_H + (showPillEvent ? PILL_EVENT_H : 0)
  const overlapsCorner =
    expanded && vw / 2 + expandedW / 2 > vw - (vw < 640 ? 56 : 114)
  const targetY = isDot ? 0 : overlapsCorner ? (vw < 640 ? 56 : 12) : 12

  // Auto-collapse pill -> idle dot after 4.5s when untouched (keep visible while music is playing)
  useEffect(() => {
    if (view !== 'pill' || hovered || yt.isPlaying) return
    const id = window.setTimeout(() => setView('dot'), IDLE_COLLAPSE_MS)
    return () => window.clearTimeout(id)
  }, [view, hovered, mode, selectedMatchId, yt.isPlaying])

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
  }, [
    mode,
    league,
    matches.length,
    news.length,
    loadingNews,
    yt.track.id,
    yt.error,
    yt.playlist.length,
    query,
    suggestions.length,
    showSuggestions,
    searchResults.length,
    searching,
    searchError,
    activeMatch?.id,
    showAllEvents,
    activeMatch?.events.length,
  ])

  useEffect(() => {
    if (mode !== 'scores' || !expanded) return
    const id = window.requestAnimationFrame(syncStripEdge)
    return () => window.cancelAnimationFrame(id)
  }, [mode, league, expanded, matches.length, syncStripEdge])

  useEffect(() => {
    if (!showPillEvent || pillEvents.length < 2) return
    const id = window.setInterval(() => setPillEventIdx((i) => i + 1), 2800)
    return () => window.clearInterval(id)
  }, [showPillEvent, pillEvents.length, activeMatch?.id])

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
      if (e.key !== 'Escape') return
      const activeEl = document.activeElement
      if (activeEl instanceof HTMLInputElement && rootRef.current?.contains(activeEl)) {
        activeEl.blur()
        return
      }
      setView('pill')
    }
    window.addEventListener('pointerdown', onDown)
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('pointerdown', onDown)
      window.removeEventListener('keydown', onKey)
    }
  }, [expanded])

  const progressPct =
    !yt.isLive && yt.duration > 0 ? Math.min(100, (yt.currentTime / yt.duration) * 100) : 0

  return (
    <>
      {/* Hidden exact-font width measurer for pill auto-sizing */}
      <span
        ref={textMeasureRef}
        aria-hidden="true"
        className="pointer-events-none invisible fixed -top-[9999px] left-0 whitespace-nowrap text-[11.5px] font-medium sm:text-[12.5px]"
      >
        {measureText}
      </span>

      {/* Hidden 1x1 YouTube IFrame audio engine (persists across tabs & notch collapse) */}
      <div
        ref={yt.mountRef}
        aria-hidden="true"
        className="pointer-events-none fixed -bottom-10 -left-10 h-px w-px overflow-hidden opacity-0"
      />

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
                  ) : loadingScores ? (
                    <div className="flex items-center justify-between gap-2 px-0.5" aria-hidden="true">
                      <span className="flex items-center gap-2">
                        <span className="h-[22px] w-[22px] rounded-full bg-white/[0.08]" />
                        <span className="h-2.5 w-7 rounded-full bg-white/[0.08]" />
                      </span>
                      <span className="h-2.5 w-9 rounded-full bg-white/[0.08]" />
                      <span className="flex items-center gap-2">
                        <span className="h-2.5 w-7 rounded-full bg-white/[0.08]" />
                        <span className="h-[22px] w-[22px] rounded-full bg-white/[0.08]" />
                      </span>
                    </div>
                  ) : (
                    <div className="flex items-center justify-center px-0.5 text-[#8C8C88]">
                      <span className="font-mono-clean text-[11px]">No matches</span>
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
                  <img
                    src={yt.track.coverUrl}
                    alt={yt.track.title}
                    className="h-6 w-6 shrink-0 rounded-[6px] object-cover"
                  />
                  {showLyricPill && lyrics.activeLine ? (
                    (() => {
                      const visible = getVisibleLyricChunk(
                        lyrics.activeLine.words,
                        Math.max(0, lyrics.activeWordIdx),
                        lyricMaxChars,
                      )
                      return (
                        <div className="min-w-0 flex-1 overflow-hidden">
                          <AnimatePresence mode="wait" initial={false}>
                            <motion.p
                              key={`lyr-${yt.track.id}-${lyrics.activeLineIdx}-${visible.chunkIdx}`}
                              initial={{ opacity: 0, y: 6 }}
                              animate={{ opacity: 1, y: 0 }}
                              exit={{ opacity: 0, y: -6 }}
                              transition={{ duration: 0.16, ease: IOS_EASE }}
                              className="truncate text-center text-[11.5px] font-medium leading-tight sm:text-[12.5px]"
                            >
                              {visible.slice.map((w, wi) => {
                                const lit = w.origIdx <= lyrics.activeWordIdx
                                return (
                                  <span
                                    key={`${w.origIdx}-${w.text}`}
                                    className={`transition-colors duration-150 ${
                                      lit ? 'text-[#F2F2F0]' : 'text-[#6A6A64]'
                                    }`}
                                  >
                                    {w.text}
                                    {wi < visible.slice.length - 1 ? ' ' : ''}
                                  </span>
                                )
                              })}
                            </motion.p>
                          </AnimatePresence>
                        </div>
                      )
                    })()
                  ) : (
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[12.5px] font-medium leading-tight text-[#F2F2F0]">
                        {yt.track.title}
                      </p>
                      <p className="font-mono-clean truncate text-[10px] leading-tight text-[#8C8C88]">
                        {yt.isBuffering ? 'Loading...' : yt.track.artist}
                      </p>
                    </div>
                  )}
                  <MusicBars
                    active={yt.isPlaying}
                    className={`h-3.5 w-3.5 ${yt.isPlaying ? 'text-[#1DB954]' : 'text-[#5A5A56]'}`}
                  />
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

        {/* ================= PILL EVENT TICKER (SCORES SHOW-OFF) ================= */}
        {showPillEvent && activePillEvent && (
          <button
            type="button"
            onClick={() => setView('expanded')}
            style={{ height: PILL_EVENT_H }}
            className="flex w-full cursor-pointer items-center justify-between gap-2 border-t border-white/[0.06] bg-white/[0.025] px-3.5 text-left"
          >
            <AnimatePresence mode="wait" initial={false}>
              <motion.span
                key={`${activeMatch?.id}-${activePillEvent.clock}-${activePillEvent.kind}-${pillEventIdx % pillEvents.length}`}
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.16, ease: IOS_EASE }}
                className="flex min-w-0 flex-1 items-center gap-1.5 text-[10.5px] text-[#D6D6D2]"
              >
                <span className="font-mono-clean shrink-0 text-[9.5px] tabular-nums text-[#787872]">
                  {activePillEvent.clock}
                </span>
                <EventIcon kind={activePillEvent.kind} />
                <span className="truncate">
                  {activePillEvent.player || activePillEvent.text}
                  {activePillEvent.kind === 'penalty' ? ' (P)' : ''}
                  {activePillEvent.kind === 'own-goal' ? ' (OG)' : ''}
                </span>
                {activePillEvent.teamAbbr && (
                  <span className="font-mono-clean ml-auto shrink-0 text-[9px] text-[#6E6E68]">
                    {activePillEvent.teamAbbr}
                  </span>
                )}
              </motion.span>
            </AnimatePresence>
            {pillEvents.length > 1 && (
              <span className="font-mono-clean shrink-0 text-[9px] text-[#5A5A56]">
                {(pillEventIdx % pillEvents.length) + 1}/{pillEvents.length}
              </span>
            )}
          </button>
        )}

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
                      <MusicBars
                        active={yt.isPlaying}
                        className={`h-3 w-3.5 ${active || yt.isPlaying ? 'text-[#1DB954]' : ''}`}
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
                {activeMatch && (activeMatch.events.length > 0 || activeMatch.lastEvent) && (
                  <div className="overflow-hidden rounded-[10px] bg-white/[0.04]">
                    {activeMatch.events.length > 0 ? (
                      <>
                        <div className="flex items-center justify-between gap-2 px-3 py-2 text-[12px] text-[#D6D6D2]">
                          <button
                            type="button"
                            onClick={() => setShowAllEvents((v) => !v)}
                            className="flex min-w-0 flex-1 cursor-pointer items-center gap-2 text-left"
                          >
                            <span className="font-mono-clean shrink-0 text-[10.5px] tabular-nums text-[#8C8C88]">
                              {activeMatch.events[0].clock}
                            </span>
                            <EventIcon kind={activeMatch.events[0].kind} />
                            <span className="truncate">
                              {activeMatch.events[0].player || activeMatch.events[0].text}
                              {activeMatch.events[0].kind === 'penalty' ? ' (P)' : ''}
                              {activeMatch.events[0].kind === 'own-goal' ? ' (OG)' : ''}
                              {activeMatch.events[0].teamAbbr ? (
                                <span className="font-mono-clean ml-1.5 text-[10px] text-[#787872]">
                                  {activeMatch.events[0].teamAbbr}
                                </span>
                              ) : null}
                            </span>
                          </button>
                          <div className="flex shrink-0 items-center gap-2">
                            {activeMatch.events.length > 1 && (
                              <button
                                type="button"
                                onClick={() => setShowAllEvents((v) => !v)}
                                className="font-mono-clean cursor-pointer text-[10px] text-[#8C8C88] transition-colors hover:text-[#F2F2F0]"
                              >
                                {showAllEvents ? '−' : `+${activeMatch.events.length - 1}`}
                              </button>
                            )}
                            <a
                              href={activeMatch.matchUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="font-mono-clean text-[10.5px] text-[#8C8C88] transition-colors hover:text-[#F2F2F0]"
                            >
                              Detail ↗
                            </a>
                          </div>
                        </div>

                        {showAllEvents && activeMatch.events.length > 1 && (
                          <div className="island-scroll max-h-[124px] space-y-1.5 overflow-y-auto border-t border-white/[0.06] px-3 py-2">
                            {activeMatch.events.slice(1).map((ev, i) => (
                              <div
                                key={`${ev.clock}-${ev.player}-${i}`}
                                className="flex items-center gap-2 text-[11.5px] text-[#C8C8C2]"
                              >
                                <span className="font-mono-clean w-8 shrink-0 text-[10px] tabular-nums text-[#787872]">
                                  {ev.clock}
                                </span>
                                <EventIcon kind={ev.kind} />
                                <span className="min-w-0 flex-1 truncate">
                                  {ev.player || ev.text}
                                  {ev.kind === 'penalty' ? ' (P)' : ''}
                                  {ev.kind === 'own-goal' ? ' (OG)' : ''}
                                </span>
                                {ev.teamAbbr && (
                                  <span className="font-mono-clean shrink-0 text-[10px] text-[#6E6E68]">
                                    {ev.teamAbbr}
                                  </span>
                                )}
                              </div>
                            ))}
                          </div>
                        )}
                      </>
                    ) : (
                      <div className="flex items-center justify-between gap-2 px-3 py-2 text-[12px] text-[#D6D6D2]">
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
                  </div>
                )}

                {matches.length > 0 && (
                  <div className="relative">
                    <div
                      ref={matchStripRef}
                      onScroll={syncStripEdge}
                      className="island-scroll flex snap-x gap-2 overflow-x-auto pb-1.5"
                    >
                      {matches.map((m) => {
                        const isSel = activeMatch?.id === m.id
                        return (
                          <button
                            key={m.id}
                            type="button"
                            onClick={() => {
                              setSelectedMatchId(m.id)
                              setShowAllEvents(false)
                            }}
                            className={`flex min-w-[82px] shrink-0 snap-start cursor-pointer flex-col items-center gap-0.5 rounded-[12px] px-2.5 py-2 transition-colors active:scale-95 ${
                              isSel
                                ? 'bg-white/[0.12] ring-1 ring-white/15'
                                : 'bg-white/[0.03] hover:bg-white/[0.07]'
                            }`}
                          >
                            <div className="mb-0.5 flex items-center gap-1.5">
                              <Crest src={m.home.logo} abbr={m.home.abbr} size={18} />
                              <Crest src={m.away.logo} abbr={m.away.abbr} size={18} />
                            </div>
                            <span className="font-mono-clean text-[10px] text-[#A8A8A4]">
                              {m.home.abbr} {m.away.abbr}
                            </span>
                            <span
                              className={`font-mono-clean text-[11px] font-semibold tabular-nums leading-tight ${
                                m.state === 'in' ? 'text-[#4ADE80]' : 'text-[#E4E4E0]'
                              }`}
                            >
                              {m.state === 'pre' ? m.shortDate : `${m.home.score}–${m.away.score}`}
                            </span>
                            {m.state === 'post' && m.shortDate && (
                              <span className="font-mono-clean text-[9px] leading-none text-[#6E6E68]">
                                {m.shortDate}
                              </span>
                            )}
                          </button>
                        )
                      })}
                    </div>

                    {stripEdge.left && (
                      <div className="pointer-events-none absolute inset-y-0 left-0 flex w-7 items-center bg-gradient-to-r from-[#070707] to-transparent pb-1.5">
                        <button
                          type="button"
                          aria-label="Scroll matches left"
                          onClick={() =>
                            matchStripRef.current?.scrollBy({ left: -180, behavior: 'smooth' })
                          }
                          className="pointer-events-auto flex h-6 w-6 cursor-pointer items-center justify-center rounded-full bg-[#161616]/90 text-[#D6D6D2] ring-1 ring-white/10 transition-colors hover:bg-[#222220] hover:text-white"
                        >
                          <svg viewBox="0 0 16 16" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                            <path d="M10 3.5L5.5 8l4.5 4.5" />
                          </svg>
                        </button>
                      </div>
                    )}

                    {stripEdge.right && (
                      <div className="pointer-events-none absolute inset-y-0 right-0 flex w-7 items-center justify-end bg-gradient-to-l from-[#070707] to-transparent pb-1.5">
                        <button
                          type="button"
                          aria-label="Scroll matches right"
                          onClick={() =>
                            matchStripRef.current?.scrollBy({ left: 180, behavior: 'smooth' })
                          }
                          className="pointer-events-auto flex h-6 w-6 cursor-pointer items-center justify-center rounded-full bg-[#161616]/90 text-[#D6D6D2] ring-1 ring-white/10 transition-colors hover:bg-[#222220] hover:text-white"
                        >
                          <svg viewBox="0 0 16 16" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                            <path d="M6 3.5L10.5 8 6 12.5" />
                          </svg>
                        </button>
                      </div>
                    )}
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
                          setShowAllEvents(false)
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

            {/* MUSIC (YouTube-powered Spotify-style player) */}
            {mode === 'music' && (
              <motion.div
                key="body-music"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.14 }}
                className="space-y-2.5"
              >
                {/* Search bar */}
                <div className="space-y-1.5">
                  <form
                    onSubmit={(e) => {
                      e.preventDefault()
                      const picked =
                        showSuggestions && activeSugIdx >= 0 ? suggestions[activeSugIdx] : query
                      if (picked !== query) setQuery(picked)
                      void runMusicSearch(picked)
                    }}
                    className="relative flex items-center"
                  >
                    <svg
                      viewBox="0 0 16 16"
                      className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-[#787872]"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.6"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <circle cx="7" cy="7" r="4.5" />
                      <path d="M10.5 10.5L13.5 13.5" />
                    </svg>
                    <input
                      type="search"
                      value={query}
                      autoComplete="off"
                      onFocus={() => {
                        if (query.trim().length >= 2 && searchResults.length === 0) {
                          setShowSuggestions(true)
                        }
                      }}
                      onKeyDown={(e) => {
                        if (!showSuggestions || suggestions.length === 0) return
                        if (e.key === 'ArrowDown') {
                          e.preventDefault()
                          setActiveSugIdx((i) => (i + 1) % suggestions.length)
                        } else if (e.key === 'ArrowUp') {
                          e.preventDefault()
                          setActiveSugIdx((i) => (i <= 0 ? suggestions.length - 1 : i - 1))
                        } else if (e.key === 'Escape') {
                          setShowSuggestions(false)
                          setActiveSugIdx(-1)
                        }
                      }}
                      onChange={(e) => {
                        const val = e.target.value
                        setQuery(val)
                        setActiveSugIdx(-1)
                        if (val.trim().length < 2) {
                          searchAbortRef.current?.abort()
                          suggestAbortRef.current?.abort()
                          setSuggestions([])
                          setShowSuggestions(false)
                          setSearchResults([])
                          setSearching(false)
                          setSearchError(null)
                        } else if (extractYoutubeId(val)) {
                          setSuggestions([])
                          setShowSuggestions(false)
                        } else {
                          setSearchResults([])
                          setSearchError(null)
                          setShowSuggestions(true)
                        }
                      }}
                      placeholder="Search song"
                      aria-label="Search music"
                      className="h-8 w-full rounded-[10px] bg-white/[0.05] pr-8 pl-8 text-[12px] text-[#F2F2F0] placeholder-[#6E6E68] transition-colors focus:bg-white/[0.08] focus:ring-1 focus:ring-white/15 focus:outline-none [&::-webkit-search-cancel-button]:hidden"
                    />
                    {searching ? (
                      <span
                        className="absolute right-2.5 h-3 w-3 animate-spin rounded-full border-[1.5px] border-white/20 border-t-[#1DB954]"
                        aria-hidden="true"
                      />
                    ) : query ? (
                      <button
                        type="button"
                        aria-label="Clear search"
                        onClick={() => {
                          searchAbortRef.current?.abort()
                          suggestAbortRef.current?.abort()
                          setQuery('')
                          setSuggestions([])
                          setShowSuggestions(false)
                          setActiveSugIdx(-1)
                          setSearchResults([])
                          setSearching(false)
                          setSearchError(null)
                        }}
                        className="absolute right-1.5 flex h-5 w-5 cursor-pointer items-center justify-center rounded-full text-[#8C8C88] transition-colors hover:bg-white/10 hover:text-[#F2F2F0]"
                      >
                        <svg
                          viewBox="0 0 16 16"
                          className="h-3 w-3"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.8"
                          strokeLinecap="round"
                          aria-hidden="true"
                        >
                          <path d="M4.5 4.5l7 7M11.5 4.5l-7 7" />
                        </svg>
                      </button>
                    ) : null}
                  </form>

                  {/* Live autocomplete suggestions */}
                  {showSuggestions && suggestions.length > 0 && (
                    <div
                      role="listbox"
                      aria-label="Search suggestions"
                      className="overflow-hidden rounded-[10px] bg-white/[0.04] ring-1 ring-white/[0.06]"
                    >
                      {suggestions.map((sug, i) => {
                        const active = i === activeSugIdx
                        return (
                          <button
                            key={sug}
                            type="button"
                            role="option"
                            aria-selected={active}
                            onMouseEnter={() => setActiveSugIdx(i)}
                            onClick={() => {
                              setQuery(sug)
                              void runMusicSearch(sug)
                            }}
                            className={`flex w-full cursor-pointer items-center gap-2 px-2.5 py-1.5 text-left text-[12px] transition-colors ${
                              active
                                ? 'bg-white/[0.1] text-[#F2F2F0]'
                                : 'text-[#C8C8C2] hover:bg-white/[0.07] hover:text-[#F2F2F0]'
                            }`}
                          >
                            <svg
                              viewBox="0 0 16 16"
                              className="h-3 w-3 shrink-0 text-[#6E6E68]"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="1.5"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              aria-hidden="true"
                            >
                              <circle cx="7" cy="7" r="4" />
                              <path d="M10.2 10.2L13 13" />
                            </svg>
                            <span className="min-w-0 flex-1 truncate">{sug}</span>
                            <svg
                              viewBox="0 0 16 16"
                              className="h-3 w-3 shrink-0 text-[#5A5A56]"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="1.5"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              aria-hidden="true"
                            >
                              <path d="M11.5 11.5L5 5M5 5h4.5M5 5v4.5" />
                            </svg>
                          </button>
                        )
                      })}
                    </div>
                  )}
                </div>

                {/* Now playing card */}
                <div className="space-y-3 rounded-[12px] bg-white/[0.03] p-3">
                  <div className="flex items-center gap-3">
                    <img
                      src={yt.track.coverUrl}
                      alt={yt.track.title}
                      className="h-12 w-12 shrink-0 rounded-[8px] object-cover"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[13.5px] font-medium text-[#F2F2F0]">
                        {yt.track.title}
                      </p>
                      <p className="truncate text-[12px] text-[#8C8C88]">{yt.track.artist}</p>
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        onClick={yt.prev}
                        aria-label="Previous track"
                        className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full text-[#A8A8A4] transition-colors hover:bg-white/[0.08] hover:text-[#F2F2F0]"
                      >
                        <svg viewBox="0 0 16 16" className="h-3.5 w-3.5 fill-current" aria-hidden="true">
                          <path d="M3 3h1.8v10H3V3zm2.6 5L13 3v10L5.6 8z" />
                        </svg>
                      </button>
                      <button
                        type="button"
                        onClick={yt.togglePlay}
                        aria-label={yt.isPlaying ? 'Pause' : 'Play'}
                        className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-[#1DB954] text-[#070707] transition-transform hover:scale-105 active:scale-95"
                      >
                        {yt.isBuffering ? (
                          <span className="h-3.5 w-3.5 rounded-full border-2 border-[#070707]/30 border-t-[#070707] animate-spin" />
                        ) : yt.isPlaying ? (
                          <svg viewBox="0 0 16 16" className="h-3.5 w-3.5 fill-current" aria-hidden="true">
                            <path d="M4 3h3v10H4V3zm5 0h3v10H9V3z" />
                          </svg>
                        ) : (
                          <svg viewBox="0 0 16 16" className="ml-0.5 h-3.5 w-3.5 fill-current" aria-hidden="true">
                            <path d="M4 2.8v10.4L13 8 4 2.8z" />
                          </svg>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={yt.next}
                        aria-label="Next track"
                        className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full text-[#A8A8A4] transition-colors hover:bg-white/[0.08] hover:text-[#F2F2F0]"
                      >
                        <svg viewBox="0 0 16 16" className="h-3.5 w-3.5 fill-current" aria-hidden="true">
                          <path d="M11.2 3H13v10h-1.8V3zM3 3l7.4 5L3 13V3z" />
                        </svg>
                      </button>
                    </div>
                  </div>

                  {/* Seekable progress bar (or error/live bar) */}
                  {yt.error ? (
                    <div className="flex items-center justify-between text-[10.5px]">
                      <span className="font-mono-clean text-[#F87171]">{yt.error}</span>
                      <a
                        href={yt.track.url}
                        target="_blank"
                        rel="noreferrer"
                        className="font-mono-clean text-[#D6D6D2] hover:text-[#F2F2F0] hover:underline"
                      >
                        YouTube ↗
                      </a>
                    </div>
                  ) : !yt.isLive && yt.duration > 0 ? (
                    <div className="flex items-center gap-2.5">
                      <span className="font-mono-clean text-[10.5px] tabular-nums text-[#8C8C88]">
                        {formatSec(yt.currentTime)}
                      </span>
                      <button
                        type="button"
                        aria-label="Seek track"
                        onClick={(e) => {
                          const r = e.currentTarget.getBoundingClientRect()
                          const frac = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width))
                          yt.seek(frac * yt.duration)
                        }}
                        className="flex h-4 flex-1 cursor-pointer items-center"
                      >
                        <span className="h-1 w-full overflow-hidden rounded-full bg-white/[0.12]">
                          <span
                            className="block h-full rounded-full bg-[#1DB954] transition-[width] duration-300 ease-out"
                            style={{ width: `${progressPct.toFixed(1)}%` }}
                          />
                        </span>
                      </button>
                      <span className="font-mono-clean text-[10.5px] tabular-nums text-[#8C8C88]">
                        {formatSec(yt.duration)}
                      </span>
                    </div>
                  ) : (
                    <div className="flex items-center justify-between text-[10.5px]">
                      <span className="font-mono-clean text-[#8C8C88]">
                        {yt.isLive ? 'YouTube · Live stream' : 'Tap play to stream'}
                      </span>
                      <a
                        href={yt.track.url}
                        target="_blank"
                        rel="noreferrer"
                        className="font-mono-clean text-[#D6D6D2] hover:text-[#F2F2F0] hover:underline"
                      >
                        YouTube ↗
                      </a>
                    </div>
                  )}
                </div>

                {/* Search results OR compact queue strip */}
                {query.trim().length >= 2 && (searching || searchResults.length > 0 || searchError) ? (
                  <div className="max-h-[188px] divide-y divide-white/[0.06] overflow-y-auto rounded-[12px] bg-white/[0.03] [scrollbar-width:thin] [scrollbar-color:rgba(255,255,255,0.14)_transparent]">
                    {searching && searchResults.length === 0 ? (
                      <p className="px-3 py-2.5 text-[11.5px] text-[#8C8C88]">Searching...</p>
                    ) : searchError && searchResults.length === 0 ? (
                      <p className="px-3 py-2.5 text-[11.5px] text-[#8C8C88]">{searchError}</p>
                    ) : (
                      searchResults.map((item) => {
                        const active = item.id === yt.track.id
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => yt.playTrack(item)}
                            className={`flex w-full cursor-pointer items-center gap-2.5 px-2.5 py-2 text-left transition-colors ${
                              active ? 'bg-white/[0.1]' : 'hover:bg-white/[0.06]'
                            }`}
                          >
                            <img
                              src={item.coverUrl}
                              alt={item.title}
                              loading="lazy"
                              className="h-8 w-8 shrink-0 rounded-[5px] object-cover"
                            />
                            <div className="min-w-0 flex-1">
                              <p
                                className={`truncate text-[12px] font-medium ${
                                  active ? 'text-[#1DB954]' : 'text-[#F2F2F0]'
                                }`}
                              >
                                {item.title}
                              </p>
                              <p className="truncate text-[10.5px] text-[#787872]">{item.artist}</p>
                            </div>
                            {item.duration && (
                              <span className="font-mono-clean shrink-0 text-[10px] tabular-nums text-[#787872]">
                                {item.duration}
                              </span>
                            )}
                          </button>
                        )
                      })
                    )}
                  </div>
                ) : (
                  <div className="flex gap-1.5 overflow-x-auto pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                    {yt.playlist.map((item, i) => {
                      const active = i === yt.trackIdx
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => yt.selectTrack(i)}
                          className={`flex shrink-0 cursor-pointer items-center gap-2 rounded-[9px] px-2 py-1.5 text-left transition-colors ${
                            active
                              ? 'bg-white/[0.12] text-[#F2F2F0]'
                              : 'bg-white/[0.03] text-[#8C8C88] hover:bg-white/[0.07] hover:text-[#D6D6D2]'
                          }`}
                        >
                          <img
                            src={item.coverUrl}
                            alt={item.title}
                            className="h-5 w-5 shrink-0 rounded-[4px] object-cover"
                          />
                          <span className="max-w-[92px] truncate text-[11px] font-medium">
                            {item.title}
                          </span>
                        </button>
                      )
                    })}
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
    </>
  )
}
