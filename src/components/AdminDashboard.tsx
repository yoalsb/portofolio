import { useState } from 'react'
import { usePortfolio } from '../hooks/usePortfolio'
import { AppearanceTab } from './admin/AppearanceTab'
import { IdentityTab } from './admin/IdentityTab'
import { PlaylistTab } from './admin/PlaylistTab'
import { RagTab } from './admin/RagTab'
import { StackLogTab } from './admin/StackLogTab'
import { WorkTab } from './admin/WorkTab'
import { ADMIN_TABS, type AdminTab } from './admin/adminShared'

interface AdminDashboardProps {
  onExit: () => void
}

export function AdminDashboard({ onExit }: AdminDashboardProps) {
  const { config, secrets, saveToProjectDisk } = usePortfolio()

  const envPin = (import.meta.env.VITE_ADMIN_PASSCODE as string | undefined)?.trim() || ''
  const activePin = secrets.adminPin.trim() || envPin || 'alif2026'

  const [unlocked, setUnlocked] = useState<boolean>(
    () => window.sessionStorage.getItem('alif_admin_unlocked') === '1',
  )
  const [pinInput, setPinInput] = useState('')
  const [pinError, setPinError] = useState('')
  const [failedAttempts, setFailedAttempts] = useState(0)
  const [lockUntil, setLockUntil] = useState(0)

  const [tab, setTab] = useState<AdminTab>('identity')
  const [statusBanner, setStatusBanner] = useState<{ ok: boolean; text: string } | null>(null)
  const [savingDisk, setSavingDisk] = useState(false)

  const flashBanner = (ok: boolean, text: string) => {
    setStatusBanner({ ok, text })
    window.setTimeout(() => {
      setStatusBanner((curr) => (curr?.text === text ? null : curr))
    }, 4200)
  }

  const handleUnlock = (e: React.FormEvent) => {
    e.preventDefault()
    const now = Date.now()
    if (now < lockUntil) {
      const secs = Math.ceil((lockUntil - now) / 1000)
      setPinError(`Too many attempts. Try again in ${secs}s.`)
      return
    }

    if (pinInput.trim() === activePin) {
      window.sessionStorage.setItem('alif_admin_unlocked', '1')
      window.sessionStorage.setItem('alif_admin_pin_session', pinInput.trim())
      setUnlocked(true)
      setPinInput('')
      setPinError('')
      setFailedAttempts(0)
    } else {
      const nextFails = failedAttempts + 1
      setFailedAttempts(nextFails)
      setPinInput('')
      if (nextFails >= 5) {
        setLockUntil(Date.now() + 30_000)
        setFailedAttempts(0)
        setPinError('Too many failed attempts. Locked for 30 seconds.')
      } else {
        setPinError(`Invalid passcode (${5 - nextFails} attempts left).`)
      }
    }
  }

  const handleLock = () => {
    window.sessionStorage.removeItem('alif_admin_unlocked')
    setUnlocked(false)
    setPinInput('')
    setPinError('')
  }

  const handleSaveToDisk = async () => {
    setSavingDisk(true)
    const res = await saveToProjectDisk()
    setSavingDisk(false)
    flashBanner(res.ok, res.message)
  }

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(config, null, 2) + '\n'], {
      type: 'application/json;charset=utf-8',
    })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'portfolio-config.json'
    a.click()
    URL.revokeObjectURL(url)
    flashBanner(true, 'Exported portfolio-config.json (API keys & PIN excluded).')
  }

  // Minimal Passcode Gate (zero filler subtext, zero unnecessary chrome)
  if (!unlocked) {
    return (
      <div className="flex min-h-[100dvh] items-center justify-center bg-[#0B0B0B] px-6 text-[#F2F2F0]">
        <form onSubmit={handleUnlock} className="w-full max-w-[320px]">
          <div className="flex items-center gap-2 rounded-[10px] border border-white/12 bg-[#141413] px-3.5 py-1.5 transition-colors focus-within:border-white/30">
            <label htmlFor="admin-pin-input" className="sr-only">
              Passcode
            </label>
            <input
              id="admin-pin-input"
              type="password"
              autoFocus
              value={pinInput}
              onChange={(e) => setPinInput(e.target.value)}
              placeholder="Passcode"
              className="min-h-[40px] w-full bg-transparent text-base text-[#F2F2F0] placeholder:text-[#5A5A56] outline-none sm:text-sm"
            />
            <button
              type="submit"
              aria-label="Unlock"
              className="font-mono-clean flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-[7px] bg-[#F2F2F0] text-sm text-[#0B0B0B] transition-opacity hover:opacity-85"
            >
              →
            </button>
          </div>

          {pinError && (
            <p className="font-mono-clean mt-2.5 text-center text-xs text-[#FF6B4A]">{pinError}</p>
          )}

          <div className="mt-4 flex justify-center">
            <button
              type="button"
              onClick={onExit}
              className="font-mono-clean min-h-[44px] cursor-pointer text-xs text-[#5A5A56] transition-colors hover:text-[#F2F2F0]"
            >
              ← Back
            </button>
          </div>
        </form>
      </div>
    )
  }

  return (
    <div className="min-h-[100dvh] bg-[#0B0B0B] pb-[max(2rem,env(safe-area-inset-bottom))] text-[#F2F2F0]">
      {/* Sticky Minimal Top Header */}
      <header className="sticky top-0 z-30 border-b border-white/10 bg-[#0B0B0B]/92 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={onExit}
              className="font-mono-clean inline-flex min-h-[44px] cursor-pointer items-center text-xs uppercase tracking-[0.06em] text-[#8C8C88] transition-colors hover:text-[#F2F2F0]"
            >
              ← Live Site
            </button>
            <span className="h-4 w-px bg-white/12" aria-hidden="true" />
            <div className="flex items-center gap-2">
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: config.appearance.accentHex }}
              />
              <span className="text-sm font-medium tracking-[-0.01em]">Admin Studio</span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleLock}
              className="font-mono-clean min-h-[40px] cursor-pointer rounded-[8px] border border-white/10 bg-[#121211] px-3 text-[11px] uppercase tracking-[0.05em] text-[#8C8C88] transition-colors hover:border-white/25 hover:text-[#F2F2F0]"
            >
              Lock
            </button>
            <button
              type="button"
              onClick={handleExportJson}
              className="font-mono-clean min-h-[40px] cursor-pointer rounded-[8px] border border-white/12 bg-[#161616] px-3.5 text-[11px] uppercase tracking-[0.05em] text-[#D6D6D2] transition-colors hover:border-white/25 hover:text-[#F2F2F0]"
            >
              Export JSON
            </button>
            <button
              type="button"
              disabled={savingDisk}
              onClick={handleSaveToDisk}
              style={{ backgroundColor: config.appearance.accentHex }}
              className="font-mono-clean min-h-[40px] cursor-pointer rounded-[8px] px-4 text-[11px] font-semibold uppercase tracking-[0.05em] text-[#0B0B0B] transition-opacity hover:opacity-90 disabled:opacity-50"
            >
              {savingDisk ? 'Saving...' : 'Save to Project'}
            </button>
          </div>
        </div>

        {/* Mobile / Tablet Scrollable Tab Bar */}
        <nav
          aria-label="Admin sections"
          className="flex gap-1 overflow-x-auto border-t border-white/8 px-4 py-2 sm:px-6 lg:hidden"
        >
          {ADMIN_TABS.map((t) => {
            const active = tab === t.id
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`font-mono-clean min-h-[38px] shrink-0 cursor-pointer rounded-[7px] px-3.5 text-xs transition-colors ${
                  active
                    ? 'bg-[#1F1F1D] text-[#F2F2F0]'
                    : 'text-[#8C8C88] hover:text-[#D6D6D2]'
                }`}
              >
                {t.label}
              </button>
            )
          })}
        </nav>
      </header>

      {/* Status Toast Banner */}
      {statusBanner && (
        <div className="mx-auto max-w-6xl px-4 pt-4 sm:px-6">
          <div
            className={`font-mono-clean rounded-[8px] border px-4 py-3 text-xs ${
              statusBanner.ok
                ? 'border-[#F7C927]/35 bg-[#F7C927]/10 text-[#F7C927]'
                : 'border-[#FF6B4A]/35 bg-[#FF6B4A]/10 text-[#FF6B4A]'
            }`}
          >
            {statusBanner.text}
          </div>
        </div>
      )}

      {/* Main Content Layout: Left Sidebar (Desktop) + Editor Panel */}
      <div className="mx-auto grid max-w-6xl grid-cols-1 gap-6 px-4 py-6 sm:px-6 lg:grid-cols-12 lg:gap-8 lg:py-8">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:col-span-3 lg:block">
          <div className="sticky top-24 space-y-1">
            {ADMIN_TABS.map((t) => {
              const active = tab === t.id
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTab(t.id)}
                  className={`flex min-h-[44px] w-full cursor-pointer items-center justify-between rounded-[8px] px-3.5 text-left text-sm transition-colors ${
                    active
                      ? 'bg-[#161616] font-medium text-[#F2F2F0]'
                      : 'text-[#8C8C88] hover:bg-[#121211] hover:text-[#D6D6D2]'
                  }`}
                >
                  <span>{t.label}</span>
                  {active && (
                    <span
                      className="h-1.5 w-1.5 rounded-full"
                      style={{ backgroundColor: config.appearance.accentHex }}
                    />
                  )}
                </button>
              )
            })}

            <div className="mt-6 rounded-[10px] border border-white/8 bg-[#121211] p-4">
              <p className="font-mono-clean text-[10.5px] uppercase tracking-[0.06em] text-[#8C8C88]">
                Auto-Save Active
              </p>
              <p className="mt-1.5 text-xs leading-relaxed text-[#787872]">
                Every edit updates the live site instantly in this browser. Click{' '}
                <span className="text-[#D6D6D2]">Save to Project</span> to write{' '}
                <span className="font-mono-clean">public/portfolio-config.json</span> for
                deployment.
              </p>
            </div>
          </div>
        </aside>

        {/* Right Editor Stage */}
        <main className="lg:col-span-9">
          {tab === 'identity' && <IdentityTab onFlash={flashBanner} />}
          {tab === 'work' && <WorkTab />}
          {tab === 'stack' && <StackLogTab />}
          {tab === 'rag' && <RagTab />}
          {tab === 'playlist' && <PlaylistTab onFlash={flashBanner} />}
          {tab === 'appearance' && (
            <AppearanceTab
              savingDisk={savingDisk}
              onSaveToDisk={handleSaveToDisk}
              onExportJson={handleExportJson}
              onFlash={flashBanner}
            />
          )}
        </main>
      </div>
    </div>
  )
}

export default AdminDashboard
