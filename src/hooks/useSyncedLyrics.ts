import { useEffect, useMemo, useState } from 'react'

export interface LyricWord {
  text: string
  time?: number
}

export interface LyricLine {
  time: number
  text: string
  words: LyricWord[]
}

interface LrcLibItem {
  trackName?: string
  artistName?: string
  duration?: number
  syncedLyrics?: string | null
}

const LRC_CACHE = new Map<string, LyricLine[] | null>()

function cleanTrackQuery(title: string, artist: string): string {
  const base = title
    .split(/\s*\|\s*/)[0]
    .replace(
      /\s*[[(][^\])]*(official|music\s*video|lyric|lyrics|audio|mv|hd|4k|remaster|visualizer|live|cover|lirik|terjemahan|video|karaoke|slowed|reverb)[^\])]*[\])]/gi,
      '',
    )
    .replace(/\s*\b(feat|ft)\.?\s+.+$/i, '')
    .replace(/\s+/g, ' ')
    .trim()

  const cleanArtist = artist
    .replace(/\s*-\s*Topic$/i, '')
    .replace(/VEVO$/i, '')
    .trim()

  if (!cleanArtist || base.toLowerCase().includes(cleanArtist.toLowerCase())) {
    return base || title.trim()
  }
  return `${cleanArtist} ${base}`.trim()
}

function parseTimestamp(m: string, s: string, frac?: string): number {
  const mins = Number(m)
  const secs = Number(s)
  const ms = frac ? Number(`0.${frac}`) : 0
  return mins * 60 + secs + ms
}

function parseLrc(raw: string): LyricLine[] {
  const lines: LyricLine[] = []
  const rowRe = /^\[(\d{1,2}):(\d{2})(?:\.(\d{1,3}))?\](.*)$/
  const wordRe = /<(\d{1,2}):(\d{2})(?:\.(\d{1,3}))?>\s*([^<]+)/g

  for (const row of raw.split(/\r?\n/)) {
    const match = row.match(rowRe)
    if (!match) continue
    const lineTime = parseTimestamp(match[1], match[2], match[3])
    const body = match[4].trim()
    if (!body) continue

    const timedWords: LyricWord[] = []
    let wm: RegExpExecArray | null
    wordRe.lastIndex = 0
    while ((wm = wordRe.exec(body)) !== null) {
      const txt = wm[4].trim()
      if (!txt) continue
      timedWords.push({ text: txt, time: parseTimestamp(wm[1], wm[2], wm[3]) })
    }

    if (timedWords.length > 0) {
      lines.push({
        time: lineTime,
        text: timedWords.map((w) => w.text).join(' '),
        words: timedWords,
      })
    } else {
      const plainWords = body
        .split(/\s+/)
        .filter(Boolean)
        .map((text) => ({ text }))
      if (plainWords.length === 0) continue
      lines.push({ time: lineTime, text: body, words: plainWords })
    }
  }

  return lines.sort((a, b) => a.time - b.time)
}

function pickBestMatch(items: LrcLibItem[], targetDuration: number): LrcLibItem | null {
  const synced = items.filter((it) => typeof it.syncedLyrics === 'string' && it.syncedLyrics.trim())
  if (synced.length === 0) return null
  if (!targetDuration || targetDuration <= 0) return synced[0]

  const sorted = [...synced].sort((a, b) => {
    const da = Math.abs((a.duration ?? targetDuration) - targetDuration)
    const db = Math.abs((b.duration ?? targetDuration) - targetDuration)
    return da - db
  })
  const best = sorted[0]
  const diff = Math.abs((best.duration ?? targetDuration) - targetDuration)
  // Reject wildly different versions (> 20s drift) so lyrics stay honest & synced
  return diff <= 20 ? best : null
}

export function useSyncedLyrics(
  trackId: string,
  title: string,
  artist: string,
  currentTime: number,
  duration: number,
  enabled: boolean,
) {
  const cacheKey = `${trackId}|${title}|${artist}`
  const [entry, setEntry] = useState<{ key: string; lines: LyricLine[] | null }>({
    key: '',
    lines: null,
  })

  useEffect(() => {
    if (!enabled || !title.trim()) return
    if (LRC_CACHE.has(cacheKey)) return

    let active = true
    const ctrl = new AbortController()
    const query = cleanTrackQuery(title, artist)

    const run = async () => {
      try {
        const res = await fetch(
          `https://lrclib.net/api/search?q=${encodeURIComponent(query)}`,
          { signal: ctrl.signal },
        )
        if (!res.ok || !active) return
        const items = (await res.json()) as LrcLibItem[]
        const best = pickBestMatch(Array.isArray(items) ? items : [], duration)
        const parsed = best?.syncedLyrics ? parseLrc(best.syncedLyrics) : null
        const finalLines = parsed && parsed.length > 0 ? parsed : null
        LRC_CACHE.set(cacheKey, finalLines)
        if (active) setEntry({ key: cacheKey, lines: finalLines })
      } catch {
        // Ignore network/abort errors and gracefully fall back to title + cover
      }
    }

    void run()
    return () => {
      active = false
      ctrl.abort()
    }
  }, [cacheKey, title, artist, duration, enabled])

  const lines = LRC_CACHE.has(cacheKey)
    ? LRC_CACHE.get(cacheKey) ?? null
    : entry.key === cacheKey
      ? entry.lines
      : null

  return useMemo(() => {
    if (!lines || lines.length === 0) {
      return {
        hasLyrics: false,
        activeLine: null as LyricLine | null,
        activeLineIdx: -1,
        activeWordIdx: -1,
      }
    }

    // Binary-like reverse scan for latest line starting <= currentTime + tiny lookahead
    const t = currentTime + 0.12
    let idx = -1
    for (let i = lines.length - 1; i >= 0; i--) {
      if (lines[i].time <= t) {
        idx = i
        break
      }
    }

    if (idx === -1) {
      return {
        hasLyrics: true,
        activeLine: null as LyricLine | null,
        activeLineIdx: -1,
        activeWordIdx: -1,
      }
    }

    const line = lines[idx]
    const nextTime = lines[idx + 1]?.time ?? (duration > line.time ? duration : line.time + 4.5)
    const span = Math.max(0.8, Math.min(8, nextTime - line.time))

    let wordIdx = 0
    if (line.words.some((w) => typeof w.time === 'number')) {
      for (let i = line.words.length - 1; i >= 0; i--) {
        const wt = line.words[i].time
        if (typeof wt === 'number' && wt <= t) {
          wordIdx = i
          break
        }
      }
    } else {
      const progress = Math.min(1, Math.max(0, (t - line.time) / span))
      wordIdx = Math.min(line.words.length - 1, Math.floor(progress * line.words.length))
    }

    return {
      hasLyrics: true,
      activeLine: line,
      activeLineIdx: idx,
      activeWordIdx: wordIdx,
    }
  }, [lines, currentTime, duration])
}
