import { useCallback, useEffect, useRef, useState } from 'react'
import { ISLAND_PLAYLIST, type PlaylistTrack } from '../data/islandPlaylist'

interface YTPlayerInstance {
  playVideo: () => void
  pauseVideo: () => void
  loadVideoById: (id: string) => void
  seekTo: (seconds: number, allowSeekAhead?: boolean) => void
  getCurrentTime: () => number
  getDuration: () => number
  destroy: () => void
}

interface YTGlobal {
  Player: new (
    el: HTMLElement | string,
    opts: {
      height?: string | number
      width?: string | number
      videoId: string
      playerVars?: Record<string, string | number>
      events?: {
        onReady?: () => void
        onStateChange?: (e: { data: number }) => void
        onError?: (e: { data: number }) => void
      }
    },
  ) => YTPlayerInstance
}

declare global {
  interface Window {
    YT?: YTGlobal
    onYouTubeIframeAPIReady?: () => void
  }
}

// YT.PlayerState values
const YT_ENDED = 0
const YT_PLAYING = 1
const YT_PAUSED = 2
const YT_BUFFERING = 3

let apiPromise: Promise<YTGlobal> | null = null

function loadYouTubeApi(): Promise<YTGlobal> {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('No window'))
  }
  if (window.YT?.Player) return Promise.resolve(window.YT)
  if (apiPromise) return apiPromise

  apiPromise = new Promise<YTGlobal>((resolve, reject) => {
    const prevReady = window.onYouTubeIframeAPIReady
    window.onYouTubeIframeAPIReady = () => {
      prevReady?.()
      if (window.YT?.Player) resolve(window.YT)
      else reject(new Error('YouTube API unavailable'))
    }
    const existing = document.querySelector<HTMLScriptElement>(
      'script[src="https://www.youtube.com/iframe_api"]',
    )
    if (!existing) {
      const s = document.createElement('script')
      s.src = 'https://www.youtube.com/iframe_api'
      s.async = true
      s.onerror = () => {
        apiPromise = null
        reject(new Error('Failed to load YouTube API'))
      }
      document.head.appendChild(s)
    }
  })

  return apiPromise
}

export function useYoutubePlayer(initialPlaylist: PlaylistTrack[] = ISLAND_PLAYLIST) {
  const safeInitial = initialPlaylist.length > 0 ? initialPlaylist : ISLAND_PLAYLIST
  const [addedTracks, setAddedTracks] = useState<PlaylistTrack[]>([])
  const playlist = [
    ...addedTracks,
    ...safeInitial.filter((t) => !addedTracks.some((a) => a.id === t.id)),
  ].slice(0, 12)
  const [trackIdx, setTrackIdx] = useState(0)
  const [isPlaying, setIsPlaying] = useState(false)
  const [isBuffering, setIsBuffering] = useState(false)
  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState(0)
  const [error, setError] = useState<string | null>(null)

  const mountRef = useRef<HTMLDivElement | null>(null)
  const playerRef = useRef<YTPlayerInstance | null>(null)
  const readyRef = useRef(false)
  const initializingRef = useRef(false)
  const pendingTrackRef = useRef<string | null>(null)
  const pendingPlayRef = useRef(false)
  const trackIdxRef = useRef(0)
  const playlistRef = useRef<PlaylistTrack[]>(playlist)

  useEffect(() => {
    trackIdxRef.current = trackIdx
  }, [trackIdx])

  useEffect(() => {
    playlistRef.current = playlist
  }, [playlist])

  const safeTrackIdx = trackIdx < playlist.length ? trackIdx : 0
  const track = playlist[safeTrackIdx] ?? safeInitial[0] ?? ISLAND_PLAYLIST[0]
  const isLive = isPlaying && duration === 0 && !isBuffering

  const ensurePlayer = useCallback(async (videoId: string, autoPlay: boolean) => {
    if (readyRef.current && playerRef.current) {
      if (autoPlay) {
        playerRef.current.loadVideoById(videoId)
        playerRef.current.playVideo()
      }
      return
    }
    pendingTrackRef.current = videoId
    pendingPlayRef.current = autoPlay
    if (initializingRef.current || !mountRef.current) return
    initializingRef.current = true
    setIsBuffering(true)
    setError(null)

    try {
      const YT = await loadYouTubeApi()
      if (!mountRef.current) return

      const inner = document.createElement('div')
      mountRef.current.innerHTML = ''
      mountRef.current.appendChild(inner)

      playerRef.current = new YT.Player(inner, {
        width: 1,
        height: 1,
        videoId,
        playerVars: {
          autoplay: autoPlay ? 1 : 0,
          controls: 0,
          disablekb: 1,
          fs: 0,
          modestbranding: 1,
          playsinline: 1,
          rel: 0,
          origin: window.location.origin,
        },
        events: {
          onReady: () => {
            readyRef.current = true
            initializingRef.current = false
            const p = playerRef.current
            if (!p) return
            const targetId = pendingTrackRef.current
            if (targetId && targetId !== videoId) {
              p.loadVideoById(targetId)
            }
            if (pendingPlayRef.current) {
              p.playVideo()
            } else {
              setIsBuffering(false)
            }
          },
          onStateChange: (e) => {
            if (e.data === YT_PLAYING) {
              setIsPlaying(true)
              setIsBuffering(false)
              setError(null)
              const p = playerRef.current
              if (p) {
                const dur = p.getDuration()
                setDuration(Number.isFinite(dur) ? dur : 0)
              }
            } else if (e.data === YT_PAUSED) {
              setIsPlaying(false)
              setIsBuffering(false)
            } else if (e.data === YT_BUFFERING) {
              setIsBuffering(true)
            } else if (e.data === YT_ENDED) {
              const list = playlistRef.current
              const nextIdx = (trackIdxRef.current + 1) % list.length
              setTrackIdx(nextIdx)
              setCurrentTime(0)
              playerRef.current?.loadVideoById(list[nextIdx].id)
            }
          },
          onError: (e) => {
            setIsBuffering(false)
            setIsPlaying(false)
            if (e?.data === 101 || e?.data === 150) {
              setError('Embed blocked · try another')
            } else {
              setError('Unavailable · try another')
            }
          },
        },
      })
    } catch {
      initializingRef.current = false
      setIsBuffering(false)
      setError('Player failed to load')
    }
  }, [])

  const togglePlay = useCallback(() => {
    setError(null)
    if (!readyRef.current || !playerRef.current) {
      setIsBuffering(true)
      const list = playlistRef.current
      void ensurePlayer(list[trackIdxRef.current]?.id ?? ISLAND_PLAYLIST[0].id, true)
      return
    }
    if (isPlaying) {
      playerRef.current.pauseVideo()
    } else {
      setIsBuffering(true)
      playerRef.current.playVideo()
    }
  }, [ensurePlayer, isPlaying])

  const selectTrack = useCallback(
    (index: number) => {
      const list = playlistRef.current
      const safe = (index + list.length) % list.length
      setTrackIdx(safe)
      setCurrentTime(0)
      setDuration(0)
      setError(null)
      setIsBuffering(true)
      const id = list[safe].id
      if (readyRef.current && playerRef.current) {
        playerRef.current.loadVideoById(id)
        playerRef.current.playVideo()
      } else {
        void ensurePlayer(id, true)
      }
    },
    [ensurePlayer],
  )

  const playTrack = useCallback(
    (nextTrack: PlaylistTrack) => {
      const current = playlistRef.current
      const existingIdx = current.findIndex((t) => t.id === nextTrack.id)
      let targetIdx = existingIdx
      if (existingIdx === -1) {
        setAddedTracks((prev) => [nextTrack, ...prev.filter((t) => t.id !== nextTrack.id)].slice(0, 8))
        targetIdx = 0
      }
      setTrackIdx(targetIdx)
      trackIdxRef.current = targetIdx
      setCurrentTime(0)
      setDuration(0)
      setError(null)
      setIsBuffering(true)
      if (readyRef.current && playerRef.current) {
        playerRef.current.loadVideoById(nextTrack.id)
        playerRef.current.playVideo()
      } else {
        void ensurePlayer(nextTrack.id, true)
      }
    },
    [ensurePlayer],
  )

  const next = useCallback(() => selectTrack(trackIdxRef.current + 1), [selectTrack])
  const prev = useCallback(() => selectTrack(trackIdxRef.current - 1), [selectTrack])

  const seek = useCallback((seconds: number) => {
    if (!readyRef.current || !playerRef.current) return
    const clamped = Math.max(0, seconds)
    playerRef.current.seekTo(clamped, true)
    setCurrentTime(clamped)
  }, [])

  // Lightweight 160ms progress sync ONLY while playing & tab visible (smooth lyric highlights)
  useEffect(() => {
    if (!isPlaying) return
    const id = window.setInterval(() => {
      if (document.visibilityState !== 'visible') return
      const p = playerRef.current
      if (!p) return
      const cur = p.getCurrentTime()
      const dur = p.getDuration()
      if (Number.isFinite(cur)) setCurrentTime(cur)
      if (Number.isFinite(dur) && dur > 0) setDuration(dur)
    }, 160)
    return () => window.clearInterval(id)
  }, [isPlaying])

  // Destroy player cleanly on unmount
  useEffect(() => {
    return () => {
      try {
        playerRef.current?.destroy()
      } catch {
        // Ignore cleanup errors
      }
      playerRef.current = null
      readyRef.current = false
    }
  }, [])

  return {
    mountRef,
    track,
    trackIdx: safeTrackIdx,
    playlist,
    isPlaying,
    isBuffering,
    isLive,
    error,
    currentTime,
    duration,
    togglePlay,
    next,
    prev,
    seek,
    selectTrack,
    playTrack,
  }
}
