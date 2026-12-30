import { useRef, useState } from 'react'
import type { PortfolioConfig } from '../../context/portfolioStore'
import { usePortfolio } from '../../hooks/usePortfolio'
import { ACCENT_PRESETS, INPUT_CLASS, LABEL_CLASS } from './adminShared'

interface AppearanceTabProps {
  savingDisk: boolean
  onSaveToDisk: () => void
  onExportJson: () => void
  onFlash: (ok: boolean, text: string) => void
}

export function AppearanceTab({
  savingDisk,
  onSaveToDisk,
  onExportJson,
  onFlash,
}: AppearanceTabProps) {
  const { config, updateConfig, replaceConfig, updateSecrets, resetConfig } = usePortfolio()
  const [newPinDraft, setNewPinDraft] = useState('')
  const [confirmReset, setConfirmReset] = useState(false)
  const importFileRef = useRef<HTMLInputElement | null>(null)

  const handleImportJson = async (file: File | undefined) => {
    if (!file) return
    try {
      const text = await file.text()
      const parsed = JSON.parse(text) as Partial<PortfolioConfig>
      replaceConfig(parsed)
      onFlash(true, 'Imported configuration and updated live preview.')
    } catch {
      onFlash(false, 'Invalid JSON file. Please select a valid portfolio-config.json.')
    }
  }

  return (
    <div className="space-y-6">
      {/* Accent Color & Feature Toggles */}
      <section className="rounded-[12px] bg-[#141413] p-5 sm:p-6">
        <h2 className="text-lg font-medium tracking-[-0.02em]">
          Lighthouse Theme &amp; Modules
        </h2>

        <div className="mt-5">
          <label className={LABEL_CLASS}>Lighthouse Beam &amp; Accent Color</label>
          <div className="flex flex-wrap items-center gap-2.5">
            {ACCENT_PRESETS.map((preset) => {
              const selected =
                config.appearance.accentHex.toLowerCase() === preset.hex.toLowerCase()
              return (
                <button
                  key={preset.hex}
                  type="button"
                  onClick={() =>
                    updateConfig((p) => ({
                      ...p,
                      appearance: { ...p.appearance, accentHex: preset.hex },
                    }))
                  }
                  className={`flex min-h-[40px] cursor-pointer items-center gap-2 rounded-[8px] border px-3 text-xs transition-colors ${
                    selected
                      ? 'border-white/50 bg-[#1D1D1B] text-[#F2F2F0]'
                      : 'border-white/10 bg-[#0B0B0B] text-[#8C8C88] hover:text-[#F2F2F0]'
                  }`}
                >
                  <span
                    className="h-3.5 w-3.5 rounded-full"
                    style={{ backgroundColor: preset.hex }}
                  />
                  <span>{preset.name}</span>
                </button>
              )
            })}

            <label className="flex min-h-[40px] cursor-pointer items-center gap-2 rounded-[8px] border border-white/10 bg-[#0B0B0B] px-3 text-xs text-[#8C8C88]">
              <input
                type="color"
                value={config.appearance.accentHex}
                onChange={(e) =>
                  updateConfig((p) => ({
                    ...p,
                    appearance: { ...p.appearance, accentHex: e.target.value },
                  }))
                }
                className="h-5 w-5 cursor-pointer border-0 bg-transparent p-0"
              />
              <span className="font-mono-clean uppercase">{config.appearance.accentHex}</span>
            </label>
          </div>
        </div>

        {/* Feature Switches */}
        <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {(
            [
              ['showIntroWordmark', 'Intro Wordmark Screen'],
              ['showWaveField', 'Topographic Wave Field'],
              ['showCornerPeel', 'Top-Right Corner Peel'],
              ['showCatPet', 'Pixel Cat Pet'],
            ] as const
          ).map(([key, label]) => {
            const on = config.appearance[key]
            return (
              <button
                key={key}
                type="button"
                onClick={() =>
                  updateConfig((p) => ({
                    ...p,
                    appearance: { ...p.appearance, [key]: !p.appearance[key] },
                  }))
                }
                className="flex min-h-[48px] cursor-pointer items-center justify-between rounded-[8px] border border-white/10 bg-[#0B0B0B] px-3.5 text-left text-xs transition-colors hover:border-white/25"
              >
                <span className="text-[#D6D6D2]">{label}</span>
                <span
                  className="font-mono-clean uppercase"
                  style={{ color: on ? config.appearance.accentHex : '#5A5A56' }}
                >
                  {on ? 'On' : 'Off'}
                </span>
              </button>
            )
          })}
        </div>

        {/* Cat Pet Coat Selector */}
        {config.appearance.showCatPet && (
          <div className="mt-5">
            <label className={LABEL_CLASS}>Pixel Cat Coat</label>
            <div className="flex flex-wrap items-center gap-2">
              {(
                [
                  { id: 'tux', label: 'Tuxedo', swatch: 'linear-gradient(135deg, #222220 55%, #F2F2F0 55%)' },
                  { id: 'cream', label: 'Cream', swatch: '#F2F2F0' },
                  { id: 'ginger', label: 'Ginger', swatch: '#E8924A' },
                ] as const
              ).map((c) => {
                const selected = config.appearance.catCoat === c.id
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() =>
                      updateConfig((p) => ({
                        ...p,
                        appearance: { ...p.appearance, catCoat: c.id },
                      }))
                    }
                    className={`flex min-h-[40px] cursor-pointer items-center gap-2 rounded-[8px] border px-3 text-xs transition-colors ${
                      selected
                        ? 'border-white/50 bg-[#1D1D1B] text-[#F2F2F0]'
                        : 'border-white/10 bg-[#0B0B0B] text-[#8C8C88] hover:text-[#F2F2F0]'
                    }`}
                  >
                    <span
                      className="h-3.5 w-3.5 rounded-full border border-white/15"
                      style={{ background: c.swatch }}
                    />
                    <span>{c.label}</span>
                  </button>
                )
              })}
            </div>
          </div>
        )}

        {/* Grid Tile Labels */}
        <div className="mt-6 border-t border-white/8 pt-5">
          <label className={LABEL_CLASS}>Homepage Grid Tile Labels</label>
          <div className="mt-2 grid gap-3 sm:grid-cols-3">
            {(
              [
                ['about', 'About Tile'],
                ['work', 'Work Tile'],
                ['studio', 'Studio Tile'],
                ['building', 'Building Tile'],
                ['ask', 'Lighthouse Chat Tile'],
                ['contact', 'Contact Tile'],
              ] as const
            ).map(([key, title]) => (
              <div key={key}>
                <span className="mb-1 block text-[11px] text-[#6B6B65]">{title}</span>
                <input
                  type="text"
                  value={config.appearance.tileLabels[key]}
                  onChange={(e) =>
                    updateConfig((p) => ({
                      ...p,
                      appearance: {
                        ...p.appearance,
                        tileLabels: { ...p.appearance.tileLabels, [key]: e.target.value },
                      },
                    }))
                  }
                  className={INPUT_CLASS}
                />
              </div>
            ))}
          </div>

          <div className="mt-4">
            <label className={LABEL_CLASS}>Studio Tile Opens Project</label>
            <select
              value={config.owner.studioWorkSlug}
              onChange={(e) =>
                updateConfig((p) => ({
                  ...p,
                  owner: { ...p.owner, studioWorkSlug: e.target.value },
                }))
              }
              className={INPUT_CLASS}
            >
              {config.works.map((w) => (
                <option key={w.slug} value={w.slug}>
                  {w.title} ({w.slug})
                </option>
              ))}
            </select>
          </div>
        </div>
      </section>

      {/* Admin Passcode + Import/Export/Reset */}
      <section className="rounded-[12px] bg-[#141413] p-5 sm:p-6">
        <h2 className="text-lg font-medium tracking-[-0.02em]">
          Security, Backup &amp; Publish
        </h2>

        <div className="mt-4 max-w-md">
          <label className={LABEL_CLASS}>Change Admin Passcode (Min 4 chars)</label>
          <div className="flex gap-2">
            <input
              type="password"
              value={newPinDraft}
              placeholder="Enter new passcode"
              onChange={(e) => setNewPinDraft(e.target.value)}
              className={INPUT_CLASS}
            />
            <button
              type="button"
              onClick={() => {
                const clean = newPinDraft.trim()
                if (clean.length < 4) {
                  onFlash(false, 'Passcode must be at least 4 characters.')
                  return
                }
                updateSecrets({ adminPin: clean })
                setNewPinDraft('')
                onFlash(true, 'Admin passcode updated for this browser.')
              }}
              className="font-mono-clean min-h-[44px] shrink-0 cursor-pointer rounded-[8px] border border-white/15 bg-[#161616] px-4 text-xs uppercase text-[#F2F2F0] hover:border-white/30"
            >
              Update
            </button>
          </div>
          <p className="mt-1.5 text-xs text-[#6B6B65]">
            For production builds, set <span className="font-mono-clean">VITE_ADMIN_PASSCODE</span>{' '}
            in <span className="font-mono-clean">.env.local</span> so the passcode applies across
            all devices.
          </p>
        </div>

        <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-white/8 pt-5">
          <button
            type="button"
            disabled={savingDisk}
            onClick={onSaveToDisk}
            style={{ backgroundColor: config.appearance.accentHex }}
            className="font-mono-clean min-h-[44px] cursor-pointer rounded-[8px] px-4 text-xs font-semibold uppercase tracking-[0.05em] text-[#0B0B0B]"
          >
            Save to Project Disk
          </button>

          <button
            type="button"
            onClick={onExportJson}
            className="font-mono-clean min-h-[44px] cursor-pointer rounded-[8px] border border-white/12 bg-[#0B0B0B] px-4 text-xs uppercase tracking-[0.05em] text-[#F2F2F0] hover:border-white/30"
          >
            Export JSON
          </button>

          <input
            ref={importFileRef}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={(e) => handleImportJson(e.target.files?.[0])}
          />
          <button
            type="button"
            onClick={() => importFileRef.current?.click()}
            className="font-mono-clean min-h-[44px] cursor-pointer rounded-[8px] border border-white/12 bg-[#0B0B0B] px-4 text-xs uppercase tracking-[0.05em] text-[#F2F2F0] hover:border-white/30"
          >
            Import JSON
          </button>

          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="font-mono-clean ml-auto min-h-[44px] cursor-pointer px-2 text-xs text-[#FF6B4A] hover:underline"
            >
              Reset to defaults
            </button>
          ) : (
            <div className="ml-auto flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  resetConfig()
                  setConfirmReset(false)
                  onFlash(true, 'Portfolio reset to default configuration.')
                }}
                className="font-mono-clean min-h-[40px] cursor-pointer rounded-[7px] bg-[#FF6B4A] px-3.5 text-xs font-medium text-[#0B0B0B]"
              >
                Confirm reset
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="font-mono-clean min-h-[40px] cursor-pointer px-2 text-xs text-[#8C8C88]"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </section>
    </div>
  )
}
