import { useCallback, useEffect, useRef, useState } from 'react'
import {
  extractYoutubeId,
  ISLAND_PLAYLIST,
  type PlaylistTrack,
} from '../../data/islandPlaylist'
import { usePortfolio } from '../../hooks/usePortfolio'
import { INPUT_CLASS, LABEL_CLASS } from './adminShared'

interface PlaylistTabProps {
  onFlash: (ok: boolean, text: string) => void
}

export function PlaylistTab({ onFlash }: PlaylistTabProps) {
  const { config, secrets, updateConfig } = usePortfolio()
  const playlist = config.islandPlaylist

  const [query, setQuery] = useState('')
  const [suggestions, setSuggestions] = useState<string[]>([])
  const [showSug, setShowSug] = useState(false)
  const [results, setResults] = useState<PlaylistTrack[]>([])
  const [searching, setSearching] = useState(false)
  const [searchError, setSearchError] = useState<string | null>(null)
  const [syncingCloud, setSyncingCloud] = useState(false)
  const [cloudReady, setCloudReady] = useState<boolean | null>(null)
  const searchAbortRef = useRef<AbortController | null>(null)

  useEffect(() => {
    let alive = true
    fetch('/api/playlist')
      .then((res) => (res.ok && (res.headers.get('content-type') ?? '').includes('json') ? res.json() : null))
      .then((data: { kvReady?: boolean } | null) => {
        if (alive && data && typeof data.kvReady === 'boolean') {
          setCloudReady(data.kvReady)
        }
      })
      .catch(() => {
        if (alive) setCloudReady(false)
      })
    return () => {
      alive = false
    }
  }, [])

  const syncToCloud = async () => {
    setSyncingCloud(true)
    try {
      const pin =
        window.sessionStorage.getItem('alif_admin_pin_session') ||
        secrets.adminPin.trim() ||
        (import.meta.env.VITE_ADMIN_PASSCODE as string | undefined)?.trim() ||
        'alif2026'

      const res = await fetch('/api/playlist', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Admin-Passcode': pin,
        },
        body: JSON.stringify({ playlist }),
      })
      const data = (await res.json().catch(() => null)) as {
        ok?: boolean
        message?: string
        error?: string
      } | null
      if (!res.ok || !data?.ok) {
        onFlash(false, data?.error || 'Cloud sync requires deployed Cloudflare Pages + PORTFOLIO_KV.')
      } else {
        setCloudReady(true)
        onFlash(true, data.message || 'Playlist synced live for all visitors!')
      }
    } catch {
      onFlash(false, 'Cloud sync unavailable here. Use "Save to Project" in local dev.')
    } finally {
      setSyncingCloud(false)
    }
  }

  const runSearch = useCallback(async (raw: string) => {
    const trimmed = raw.trim()
    searchAbortRef.current?.abort()
    setShowSug(false)
    if (trimmed.length < 2) {
      setResults([])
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
          setResults([])
          setSearchError('Video not found.')
          return
        }
        const data = (await res.json()) as { title?: string; author_name?: string }
        setResults([
          {
            id: directId,
            title: data.title ?? 'YouTube track',
            artist: data.author_name ?? 'YouTube',
            coverUrl: `https://i.ytimg.com/vi/${directId}/hqdefault.jpg`,
            url: `https://www.youtube.com/watch?v=${directId}`,
          },
        ])
        return
      }

      const res = await fetch(`/api/island?type=yt-search&q=${encodeURIComponent(trimmed)}`, {
        signal: ctrl.signal,
      })
      if (ctrl.signal.aborted) return
      if (!res.ok) {
        setResults([])
        setSearchError('Search unavailable.')
        return
      }
      const data = (await res.json()) as { results?: PlaylistTrack[] }
      const list = data.results ?? []
      setResults(list)
      if (list.length === 0) setSearchError('No results.')
    } catch (err) {
      if ((err as { name?: string })?.name === 'AbortError') return
      setResults([])
      setSearchError('Search failed.')
    } finally {
      if (!ctrl.signal.aborted) setSearching(false)
    }
  }, [])

  useEffect(() => {
    if (!showSug) return
    const trimmed = query.trim()
    if (trimmed.length < 2 || extractYoutubeId(trimmed)) return
    const ctrl = new AbortController()
    const id = window.setTimeout(async () => {
      try {
        const res = await fetch(`/api/island?type=yt-suggest&q=${encodeURIComponent(trimmed)}`, {
          signal: ctrl.signal,
        })
        if (!res.ok || ctrl.signal.aborted) return
        const data = (await res.json()) as { suggestions?: string[] }
        if (!ctrl.signal.aborted) setSuggestions(data.suggestions ?? [])
      } catch {
        // Ignore transient suggestion errors
      }
    }, 180)
    return () => {
      window.clearTimeout(id)
      ctrl.abort()
    }
  }, [query, showSug])

  useEffect(() => () => searchAbortRef.current?.abort(), [])

  const addTrack = (track: PlaylistTrack) => {
    if (playlist.some((t) => t.id === track.id)) {
      onFlash(false, `"${track.title}" is already in the playlist.`)
      return
    }
    updateConfig((p) => ({ ...p, islandPlaylist: [...p.islandPlaylist, track] }))
    onFlash(true, `Added "${track.title}" to default playlist.`)
  }

  const removeTrack = (idx: number) => {
    if (playlist.length <= 1) {
      onFlash(false, 'Keep at least 1 track in the default playlist.')
      return
    }
    updateConfig((p) => ({
      ...p,
      islandPlaylist: p.islandPlaylist.filter((_, i) => i !== idx),
    }))
  }

  const moveTrack = (idx: number, dir: -1 | 1) => {
    const target = idx + dir
    if (target < 0 || target >= playlist.length) return
    updateConfig((p) => {
      const next = [...p.islandPlaylist]
      const [item] = next.splice(idx, 1)
      next.splice(target, 0, item)
      return { ...p, islandPlaylist: next }
    })
  }

  const updateTrackField = (idx: number, patch: Partial<PlaylistTrack>) => {
    updateConfig((p) => ({
      ...p,
      islandPlaylist: p.islandPlaylist.map((item, i) => (i === idx ? { ...item, ...patch } : item)),
    }))
  }

  const resetDefaults = () => {
    updateConfig((p) => ({ ...p, islandPlaylist: ISLAND_PLAYLIST }))
    onFlash(true, 'Playlist reset to defaults.')
  }

  return (
    <div className="space-y-6">
      {/* Add Track via Search or YouTube URL */}
      <section className="rounded-[12px] bg-[#141413] p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <h2 className="text-lg font-medium tracking-[-0.02em]">Add Track</h2>
            {cloudReady !== null && (
              <span
                className={`font-mono-clean rounded-full px-2 py-0.5 text-[10px] ${
                  cloudReady
                    ? 'bg-[#1DB954]/15 text-[#4ADE80]'
                    : 'bg-white/[0.06] text-[#8C8C88]'
                }`}
              >
                {cloudReady ? 'Cloud KV ready' : 'Local only'}
              </span>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={syncingCloud}
              onClick={() => void syncToCloud()}
              style={{ backgroundColor: config.appearance.accentHex }}
              className="font-mono-clean min-h-[34px] cursor-pointer rounded-[7px] px-3 text-[11px] font-semibold text-[#0B0B0B] transition-opacity hover:opacity-90 disabled:opacity-50"
            >
              {syncingCloud ? 'Syncing...' : 'Sync Live (All Users)'}
            </button>
            <button
              type="button"
              onClick={resetDefaults}
              className="font-mono-clean min-h-[34px] cursor-pointer rounded-[7px] border border-white/10 bg-[#0B0B0B] px-3 text-[11px] text-[#8C8C88] transition-colors hover:border-white/25 hover:text-[#F2F2F0]"
            >
              Reset Defaults
            </button>
          </div>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault()
            void runSearch(query)
          }}
          className="mt-4 flex gap-2"
        >
          <input
            type="search"
            value={query}
            onChange={(e) => {
              const v = e.target.value
              setQuery(v)
              if (v.trim().length < 2) {
                setSuggestions([])
                setShowSug(false)
                setResults([])
                setSearchError(null)
              } else if (!extractYoutubeId(v)) {
                setShowSug(true)
              }
            }}
            placeholder="Search song"
            className={INPUT_CLASS}
          />
          <button
            type="submit"
            disabled={searching}
            style={{ backgroundColor: config.appearance.accentHex }}
            className="font-mono-clean min-h-[44px] shrink-0 cursor-pointer rounded-[8px] px-4 text-xs font-semibold uppercase tracking-[0.05em] text-[#0B0B0B] transition-opacity hover:opacity-90 disabled:opacity-50"
          >
            {searching ? '...' : 'Search'}
          </button>
        </form>

        {showSug && suggestions.length > 0 && (
          <div className="mt-2 overflow-hidden rounded-[8px] border border-white/10 bg-[#0B0B0B]">
            {suggestions.map((sug) => (
              <button
                key={sug}
                type="button"
                onClick={() => {
                  setQuery(sug)
                  void runSearch(sug)
                }}
                className="flex w-full cursor-pointer items-center justify-between px-3.5 py-2 text-left text-xs text-[#C8C8C2] transition-colors hover:bg-white/[0.06] hover:text-[#F2F2F0]"
              >
                <span className="truncate">{sug}</span>
                <span className="font-mono-clean text-[10px] text-[#5A5A56]">↵</span>
              </button>
            ))}
          </div>
        )}

        {searchError && (
          <p className="font-mono-clean mt-3 text-xs text-[#8C8C88]">{searchError}</p>
        )}

        {results.length > 0 && (
          <div className="mt-4 divide-y divide-white/8 overflow-hidden rounded-[10px] border border-white/10 bg-[#0B0B0B]">
            {results.map((item) => {
              const exists = playlist.some((t) => t.id === item.id)
              return (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-3 px-3.5 py-2.5"
                >
                  <div className="flex min-w-0 flex-1 items-center gap-3">
                    <img
                      src={item.coverUrl}
                      alt={item.title}
                      className="h-10 w-10 shrink-0 rounded-[6px] object-cover"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm text-[#F2F2F0]">{item.title}</p>
                      <p className="truncate text-xs text-[#8C8C88]">
                        {item.artist}
                        {item.duration ? ` · ${item.duration}` : ''}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={exists}
                    onClick={() => addTrack(item)}
                    className="font-mono-clean min-h-[34px] shrink-0 cursor-pointer rounded-[7px] border border-white/15 bg-[#161616] px-3 text-[11px] uppercase tracking-[0.04em] text-[#F2F2F0] transition-colors hover:border-white/35 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    {exists ? 'Added' : '+ Add'}
                  </button>
                </div>
              )
            })}
          </div>
        )}
      </section>

      {/* Editable Default Playlist */}
      <section className="rounded-[12px] bg-[#141413] p-5 sm:p-6">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-lg font-medium tracking-[-0.02em]">
            Default Playlist ({playlist.length})
          </h2>
          <span className="font-mono-clean text-[11px] text-[#8C8C88]">#1 plays first</span>
        </div>

        <div className="mt-4 space-y-3">
          {playlist.map((track, idx) => (
            <div
              key={track.id}
              className="rounded-[10px] border border-white/10 bg-[#0B0B0B] p-3.5"
            >
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
                <div className="flex items-center gap-3 sm:pt-5">
                  <span className="font-mono-clean w-5 text-center text-xs text-[#6E6E68]">
                    {idx + 1}
                  </span>
                  <img
                    src={track.coverUrl}
                    alt={track.title}
                    className="h-12 w-12 shrink-0 rounded-[7px] object-cover"
                  />
                </div>

                <div className="grid flex-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className={LABEL_CLASS}>Title</label>
                    <input
                      type="text"
                      value={track.title}
                      onChange={(e) => updateTrackField(idx, { title: e.target.value })}
                      className={INPUT_CLASS}
                    />
                  </div>
                  <div>
                    <label className={LABEL_CLASS}>Artist</label>
                    <input
                      type="text"
                      value={track.artist}
                      onChange={(e) => updateTrackField(idx, { artist: e.target.value })}
                      className={INPUT_CLASS}
                    />
                  </div>
                </div>

                <div className="flex items-center gap-1.5 sm:pt-6">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => moveTrack(idx, -1)}
                    aria-label="Move up"
                    className="font-mono-clean flex h-9 w-9 cursor-pointer items-center justify-center rounded-[7px] border border-white/10 bg-[#141413] text-xs text-[#A8A8A4] transition-colors hover:border-white/25 hover:text-[#F2F2F0] disabled:opacity-30"
                  >
                    ↑
                  </button>
                  <button
                    type="button"
                    disabled={idx === playlist.length - 1}
                    onClick={() => moveTrack(idx, 1)}
                    aria-label="Move down"
                    className="font-mono-clean flex h-9 w-9 cursor-pointer items-center justify-center rounded-[7px] border border-white/10 bg-[#141413] text-xs text-[#A8A8A4] transition-colors hover:border-white/25 hover:text-[#F2F2F0] disabled:opacity-30"
                  >
                    ↓
                  </button>
                  <button
                    type="button"
                    onClick={() => removeTrack(idx)}
                    aria-label="Remove track"
                    className="font-mono-clean flex h-9 w-9 cursor-pointer items-center justify-center rounded-[7px] border border-white/10 bg-[#141413] text-xs text-[#FF6B4A] transition-colors hover:border-[#FF6B4A]/40"
                  >
                    ×
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}
