import { AnimatePresence } from 'motion/react'
import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react'
import { BramGridView, type ActivePanel } from './components/BramGridView'
import { CatPet } from './components/CatPet'
import { CornerPeel } from './components/CornerPeel'
import { IntroWordmark } from './components/IntroWordmark'
import { LiveIsland } from './components/LiveIsland'
import { useGithubContributions } from './hooks/useGithubContributions'
import { usePortfolio } from './hooks/usePortfolio'

const loadDetailOverlay = () =>
  import('./components/DetailOverlay').then((m) => ({ default: m.DetailOverlay }))
const loadShellView = () =>
  import('./components/ShellView').then((m) => ({ default: m.ShellView }))
const loadAdminDashboard = () =>
  import('./components/AdminDashboard').then((m) => ({ default: m.AdminDashboard }))

const DetailOverlay = lazy(loadDetailOverlay)
const ShellView = lazy(loadShellView)
const AdminDashboard = lazy(loadAdminDashboard)

type RouteView =
  | { kind: 'home' }
  | { kind: 'admin' }
  | { kind: 'ask' }
  | { kind: 'panel'; panel: NonNullable<ActivePanel> }

function parseLocationToView(): RouteView {
  const path = window.location.pathname.replace(/\/+$/, '') || '/'
  if (path === '/admin' || window.location.hash === '#/admin') return { kind: 'admin' }
  if (path === '/ask') return { kind: 'ask' }
  if (path === '/about') return { kind: 'panel', panel: { kind: 'about' } }
  if (path === '/building') return { kind: 'panel', panel: { kind: 'building' } }
  if (path === '/labs') return { kind: 'panel', panel: { kind: 'labs' } }
  if (path === '/contact') return { kind: 'panel', panel: { kind: 'contact' } }
  if (path === '/work') return { kind: 'panel', panel: { kind: 'work' } }
  if (path.startsWith('/work/')) {
    const slug = decodeURIComponent(path.slice('/work/'.length))
    return { kind: 'panel', panel: slug ? { kind: 'work', slug } : { kind: 'work' } }
  }
  return { kind: 'home' }
}

function viewToUrl(view: RouteView): string {
  if (view.kind === 'home') return '/'
  if (view.kind === 'admin') return '/admin'
  if (view.kind === 'ask') return '/ask'
  if (view.panel.kind === 'work' && view.panel.slug) {
    return `/work/${encodeURIComponent(view.panel.slug)}`
  }
  return `/${view.panel.kind}`
}

function viewsEqual(a: RouteView, b: RouteView): boolean {
  if (a.kind !== b.kind) return false
  if (a.kind === 'panel' && b.kind === 'panel') {
    if (a.panel.kind !== b.panel.kind) return false
    if (a.panel.kind === 'work' && b.panel.kind === 'work') {
      return (a.panel.slug ?? '') === (b.panel.slug ?? '')
    }
  }
  return true
}

function getHistoryDepth(): number {
  const st = window.history.state as { __alifDepth?: unknown } | null
  return typeof st?.__alifDepth === 'number' ? st.__alifDepth : 0
}

function setMetaContent(name: string, content: string) {
  let tag = document.querySelector<HTMLMetaElement>(`meta[name="${name}"]`)
  if (!tag) {
    tag = document.createElement('meta')
    tag.name = name
    document.head.appendChild(tag)
  }
  tag.content = content
}

export function App() {
  const { config } = usePortfolio()
  const [view, setView] = useState<RouteView>(parseLocationToView)
  const viewRef = useRef<RouteView>(view)
  const [timeWib, setTimeWib] = useState('')

  useEffect(() => {
    viewRef.current = view
  }, [view])

  const adminOpen = view.kind === 'admin'
  const shellOpen = view.kind === 'ask'
  const panel: ActivePanel = view.kind === 'panel' ? view.panel : null

  const { days, total, loading, error } = useGithubContributions(config.owner.githubHandle)

  // Stamp initial history entry depth so M4/M5 Back & Forward work cleanly
  useEffect(() => {
    const st = window.history.state as { __alifDepth?: unknown } | null
    if (typeof st?.__alifDepth !== 'number') {
      window.history.replaceState({ ...(st ?? {}), __alifDepth: 0 }, '', window.location.href)
    }
  }, [])

  // Sync browser Back (M4) / Forward (M5) navigation
  useEffect(() => {
    const onPop = () => {
      const next = parseLocationToView()
      viewRef.current = next
      setView(next)
    }
    window.addEventListener('popstate', onPop)
    return () => {
      window.removeEventListener('popstate', onPop)
    }
  }, [])

  const navigateTo = useCallback((next: RouteView) => {
    if (viewsEqual(viewRef.current, next)) return
    const nextDepth = getHistoryDepth() + 1
    window.history.pushState({ __alifDepth: nextDepth }, '', viewToUrl(next))
    viewRef.current = next
    setView(next)
  }, [])

  const closeToHome = useCallback(() => {
    const depth = getHistoryDepth()
    if (depth === 1) {
      window.history.back()
    } else {
      navigateTo({ kind: 'home' })
    }
  }, [navigateTo])

  const openPanel = useCallback(
    (next: ActivePanel) => {
      if (!next) {
        closeToHome()
        return
      }
      navigateTo({ kind: 'panel', panel: next })
    },
    [navigateTo, closeToHome],
  )

  const openShell = useCallback(() => {
    navigateTo({ kind: 'ask' })
  }, [navigateTo])

  const toggleShell = useCallback(() => {
    if (shellOpen) closeToHome()
    else openShell()
  }, [shellOpen, closeToHome, openShell])

  // Warm lazy overlay chunks during browser idle time so clicks feel instant
  useEffect(() => {
    if (adminOpen) return
    const warm = () => {
      void loadDetailOverlay()
      void loadShellView()
    }
    const ric = window.requestIdleCallback
    const cic = window.cancelIdleCallback
    if (typeof ric === 'function' && typeof cic === 'function') {
      const id = ric(warm, { timeout: 2500 })
      return () => cic(id)
    }
    const timer = globalThis.setTimeout(warm, 1400)
    return () => globalThis.clearTimeout(timer)
  }, [adminOpen])

  useEffect(() => {
    const update = () => {
      try {
        const t = new Intl.DateTimeFormat('en-GB', {
          timeZone: 'Asia/Jakarta',
          hour: '2-digit',
          minute: '2-digit',
          hour12: false,
        }).format(new Date())
        setTimeWib(`${t} WIB`)
      } catch {
        setTimeWib('')
      }
    }
    update()
    const id = window.setInterval(update, 15000)
    return () => window.clearInterval(id)
  }, [])

  // Keep page title clean and fixed to owner name (only /admin differs)
  useEffect(() => {
    if (adminOpen) {
      document.title = `Admin · ${config.owner.fullName}`
      setMetaContent('robots', 'noindex, nofollow')
      setMetaContent('description', `Admin Studio for ${config.owner.fullName}.`)
    } else {
      document.title = config.owner.fullName
      setMetaContent('robots', 'index, follow')
      setMetaContent('description', config.owner.bioPrimary)
    }
  }, [adminOpen, config.owner.fullName, config.owner.bioPrimary])

  // Lock background scroll when a DetailOverlay or Shell is open
  useEffect(() => {
    const locked = !adminOpen && (Boolean(panel) || shellOpen)
    document.documentElement.style.overflow = locked ? 'hidden' : ''
    return () => {
      document.documentElement.style.overflow = ''
    }
  }, [panel, shellOpen, adminOpen])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      // Hidden Admin Studio shortcut: Ctrl+Shift+A / Cmd+Shift+A
      if ((e.metaKey || e.ctrlKey) && e.shiftKey && e.key.toLowerCase() === 'a') {
        e.preventDefault()
        if (adminOpen) closeToHome()
        else navigateTo({ kind: 'admin' })
        return
      }

      if (adminOpen) return

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        toggleShell()
        return
      }
      if (e.key === 'Escape') {
        if (shellOpen || panel) {
          closeToHome()
        }
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [shellOpen, panel, adminOpen, closeToHome, navigateTo, toggleShell])

  if (adminOpen) {
    return (
      <Suspense fallback={<div className="min-h-[100dvh] bg-[#0B0B0B]" />}>
        <AdminDashboard onExit={closeToHome} />
      </Suspense>
    )
  }

  const scrollToGrid = () => {
    document.getElementById('workspace-grid')?.scrollIntoView({ behavior: 'smooth' })
  }

  return (
    <div className="relative bg-[#0B0B0B] text-[#F2F2F0]">
      <main>
        {/* Screen 1 (100dvh): Monumental Wordmark */}
        {config.appearance.showIntroWordmark && <IntroWordmark onScrollToGrid={scrollToGrid} />}

        {/* Screen 2 (100dvh): Full-Viewport Dark Matte Modular Grid */}
        <BramGridView
          days={days}
          totalContribs={total}
          timeWib={timeWib}
          onOpenPanel={openPanel}
          onOpenShell={openShell}
        />
      </main>

      {/* Clean Detail Overlay (About, Building, Work / Case Study, Contact) */}
      <Suspense fallback={null}>
        <AnimatePresence>
          {panel && (
            <DetailOverlay
              panel={panel}
              days={days}
              totalContribs={total}
              loadingContribs={loading}
              errorContribs={error}
              timeWib={timeWib}
              onClose={closeToHome}
              onSelectWork={(slug) => openPanel({ kind: 'work', slug })}
              onOpenShell={openShell}
            />
          )}
        </AnimatePresence>
      </Suspense>

      {/* Full-Screen Golden Lighthouse RAG Chat */}
      <Suspense fallback={null}>
        <AnimatePresence>
          {shellOpen && (
            <ShellView
              totalContribs={total}
              onClose={closeToHome}
              onOpenPanel={openPanel}
            />
          )}
        </AnimatePresence>
      </Suspense>

      {/* Top-Center Multi-Mode Live Island (hidden inside overlays/chat so chrome stays clean) */}
      {!panel && !shellOpen && <LiveIsland />}

      {/* Top-Right Physical Page-Peel Corner */}
      {config.appearance.showCornerPeel && (
        <CornerPeel active={shellOpen} onToggle={toggleShell} />
      )}

      {/* Lightweight Pixel Cat Mascot (hidden inside Lighthouse chat so typing stays unobstructed) */}
      {config.appearance.showCatPet && !shellOpen && (
        <CatPet
          coat={config.appearance.catCoat}
          accentHex={config.appearance.accentHex}
        />
      )}
    </div>
  )
}

export default App
