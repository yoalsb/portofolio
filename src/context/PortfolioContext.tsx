import { useCallback, useEffect, useState, type ReactNode } from 'react'
import {
  CONFIG_STORAGE_KEY,
  DEFAULT_CONFIG,
  PortfolioContext,
  SECRETS_STORAGE_KEY,
  loadInitialPortfolioState,
  mergeConfig,
  type LocalAdminSecrets,
  type PortfolioConfig,
} from './portfolioStore'

export function PortfolioProvider({ children }: { children: ReactNode }) {
  const [initial] = useState(loadInitialPortfolioState)
  const [config, setConfig] = useState<PortfolioConfig>(initial.config)
  const [secrets, setSecrets] = useState<LocalAdminSecrets>(initial.secrets)

  // If no local draft exists in localStorage, hydrate from published `public/portfolio-config.json`
  useEffect(() => {
    const hasLocal = Boolean(window.localStorage.getItem(CONFIG_STORAGE_KEY))
    if (hasLocal) return

    let alive = true
    fetch('/portfolio-config.json', { cache: 'no-cache' })
      .then((res) => {
        if (!res.ok) return null
        return res.json() as Promise<Partial<PortfolioConfig>>
      })
      .then((data) => {
        if (alive && data) {
          setConfig(mergeConfig(data))
        }
      })
      .catch(() => {
        // Optional file; default config stays active
      })

    return () => {
      alive = false
    }
  }, [])

  // Always hydrate Live Island default playlist from Cloudflare KV (skip inside /admin editor)
  useEffect(() => {
    const isAdmin =
      window.location.pathname.replace(/\/+$/, '') === '/admin' ||
      window.location.hash === '#/admin'
    if (isAdmin) return

    let alive = true
    fetch('/api/playlist')
      .then((res) =>
        res.ok && (res.headers.get('content-type') ?? '').includes('json') ? res.json() : null,
      )
      .then((data: { playlist?: PortfolioConfig['islandPlaylist'] | null } | null) => {
        if (alive && data && Array.isArray(data.playlist) && data.playlist.length > 0) {
          setConfig((prev) => ({ ...prev, islandPlaylist: data.playlist! }))
        }
      })
      .catch(() => {
        // Optional cloud KV; falls back cleanly to portfolio-config.json / defaults
      })

    return () => {
      alive = false
    }
  }, [])

  const persistConfig = useCallback((next: PortfolioConfig) => {
    try {
      window.localStorage.setItem(CONFIG_STORAGE_KEY, JSON.stringify(next))
    } catch {
      // Ignore quota exceeded gracefully
    }
  }, [])

  const updateConfig = useCallback(
    (updater: (prev: PortfolioConfig) => PortfolioConfig) => {
      setConfig((prev) => {
        const next = updater(prev)
        persistConfig(next)
        return next
      })
    },
    [persistConfig],
  )

  const replaceConfig = useCallback(
    (next: Partial<PortfolioConfig>) => {
      const merged = mergeConfig(next)
      setConfig(merged)
      persistConfig(merged)
    },
    [persistConfig],
  )

  const updateSecrets = useCallback((patch: Partial<LocalAdminSecrets>) => {
    setSecrets((prev) => {
      const next = { ...prev, ...patch }
      try {
        window.localStorage.setItem(SECRETS_STORAGE_KEY, JSON.stringify(next))
      } catch {
        // Ignore storage errors
      }
      return next
    })
  }, [])

  const resetConfig = useCallback(() => {
    setConfig(DEFAULT_CONFIG)
    try {
      window.localStorage.removeItem(CONFIG_STORAGE_KEY)
    } catch {
      // Ignore
    }
  }, [])

  const saveToProjectDisk = useCallback(async () => {
    try {
      const res = await fetch('/__admin/save-config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(config),
      })
      if (!res.ok) {
        return {
          ok: false,
          message:
            'Disk sync is only active in local Vite dev. Use "Export JSON" to download portfolio-config.json for deployment.',
        }
      }
      return {
        ok: true,
        message: 'Saved directly to public/portfolio-config.json (API keys excluded). Ready to git push!',
      }
    } catch {
      return {
        ok: false,
        message:
          'Disk sync unavailable on static host. Use "Export JSON" and place it in public/portfolio-config.json.',
      }
    }
  }, [config])

  return (
    <PortfolioContext.Provider
      value={{
        config,
        secrets,
        updateConfig,
        replaceConfig,
        updateSecrets,
        resetConfig,
        saveToProjectDisk,
      }}
    >
      {children}
    </PortfolioContext.Provider>
  )
}
