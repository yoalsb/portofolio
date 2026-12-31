export interface PlaylistTrack {
  id: string
  title: string
  artist: string
  coverUrl: string
  url: string
  duration?: string
}

export function extractYoutubeId(raw: string): string | null {
  const s = raw.trim()
  if (/^[a-zA-Z0-9_-]{11}$/.test(s)) return s
  try {
    const u = new URL(s.startsWith('http') ? s : `https://${s}`)
    const host = u.hostname.replace(/^(www|m|music)\./, '')
    if (host === 'youtu.be') {
      const id = u.pathname.slice(1).split('/')[0]
      return /^[a-zA-Z0-9_-]{11}$/.test(id) ? id : null
    }
    if (host === 'youtube.com') {
      const v = u.searchParams.get('v')
      if (v && /^[a-zA-Z0-9_-]{11}$/.test(v)) return v
      const m = u.pathname.match(/^\/(embed|shorts|live)\/([a-zA-Z0-9_-]{11})/)
      if (m) return m[2]
    }
  } catch {
    return null
  }
  return null
}

// Default YouTube-backed tracks for Live Island (editable via /admin -> Playlist).
export const ISLAND_PLAYLIST: PlaylistTrack[] = [
  {
    id: 'lTRiuFIWV54',
    title: '1 A.M Study Session',
    artist: 'Lofi Girl',
    coverUrl: 'https://i.ytimg.com/vi/lTRiuFIWV54/hqdefault.jpg',
    url: 'https://www.youtube.com/watch?v=lTRiuFIWV54',
  },
  {
    id: '4xDzrJKXOOY',
    title: 'Synthwave Radio',
    artist: 'Lofi Girl',
    coverUrl: 'https://i.ytimg.com/vi/4xDzrJKXOOY/hqdefault.jpg',
    url: 'https://www.youtube.com/watch?v=4xDzrJKXOOY',
  },
  {
    id: '6uddGul0oAc',
    title: 'Tokyo Cafe Jazz',
    artist: 'Cafe Music BGM',
    coverUrl: 'https://i.ytimg.com/vi/6uddGul0oAc/hqdefault.jpg',
    url: 'https://www.youtube.com/watch?v=6uddGul0oAc',
  },
  {
    id: 'DWcJFNfaw9c',
    title: 'Chill Beats Radio',
    artist: 'Lofi Girl',
    coverUrl: 'https://i.ytimg.com/vi/DWcJFNfaw9c/hqdefault.jpg',
    url: 'https://www.youtube.com/watch?v=DWcJFNfaw9c',
  },
]
