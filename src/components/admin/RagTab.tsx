import { useEffect, useState } from 'react'
import type { RagRoute } from '../../context/portfolioStore'
import { usePortfolio } from '../../hooks/usePortfolio'
import { queryAlifRag } from '../../services/ragClient'
import {
  INPUT_CLASS,
  LABEL_CLASS,
  PROVIDER_PRESETS,
  TEXTAREA_CLASS,
  detectPresetId,
} from './adminShared'

export function RagTab() {
  const { config, secrets, updateConfig, updateSecrets } = usePortfolio()

  const [revealedKeyIds, setRevealedKeyIds] = useState<Record<string, boolean>>({})
  const [cloudStatus, setCloudStatus] = useState<{ kvReady: boolean; routeCount: number } | null>(
    null,
  )
  const [syncingCloud, setSyncingCloud] = useState(false)
  const [cloudNotice, setCloudNotice] = useState<{ ok: boolean; text: string } | null>(null)
  const [ragTestQuery, setRagTestQuery] = useState('')

  useEffect(() => {
    let alive = true
    fetch('/api/admin-secrets')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { kvReady?: boolean; routeCount?: number } | null) => {
        if (alive && data && typeof data.kvReady === 'boolean') {
          setCloudStatus({ kvReady: data.kvReady, routeCount: data.routeCount ?? 0 })
        }
      })
      .catch(() => {
        // Local dev without Cloudflare Functions
      })
    return () => {
      alive = false
    }
  }, [])

  const syncKeysToCloud = async () => {
    if (syncingCloud) return
    setSyncingCloud(true)
    setCloudNotice(null)
    try {
      const pin =
        window.sessionStorage.getItem('alif_admin_pin_session') ||
        secrets.adminPin.trim() ||
        (import.meta.env.VITE_ADMIN_PASSCODE as string | undefined)?.trim() ||
        'alif2026'

      const res = await fetch('/api/admin-secrets', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Admin-Passcode': pin,
        },
        body: JSON.stringify({
          stickyCount: config.rag.stickyCount || 1,
          routes: config.rag.routes,
          routeKeys: secrets.routeKeys,
        }),
      })

      const data = (await res.json().catch(() => null)) as {
        ok?: boolean
        activeRoutes?: number
        message?: string
        error?: string
      } | null

      if (!res.ok || !data?.ok) {
        setCloudNotice({
          ok: false,
          text:
            data?.error ||
            'Cloud sync only works on Cloudflare Pages after binding PORTFOLIO_KV.',
        })
      } else {
        setCloudStatus({ kvReady: true, routeCount: data.activeRoutes ?? 0 })
        setCloudNotice({
          ok: true,
          text: data.message || 'Synced keys to Cloudflare KV!',
        })
      }
    } catch {
      setCloudNotice({
        ok: false,
        text: 'Cloud sync endpoint unavailable in local dev. Deploy to Cloudflare Pages to sync.',
      })
    } finally {
      setSyncingCloud(false)
    }
  }
  const [ragTestLoading, setRagTestLoading] = useState(false)
  const [ragTestOutput, setRagTestOutput] = useState<{
    answer: string
    mode: string
    sources: string[]
    keySlot?: string
    speed?: string
  } | null>(null)
  const [ragTestError, setRagTestError] = useState<string | null>(null)

  const runRagTest = async (e: React.FormEvent) => {
    e.preventDefault()
    const q = ragTestQuery.trim()
    if (!q || ragTestLoading) return
    setRagTestLoading(true)
    setRagTestError(null)
    try {
      const res = await queryAlifRag(q, [], 'casual', config, secrets, { throwOnError: true })
      const secStr =
        res.metrics.latencyMs >= 1000
          ? `${(res.metrics.latencyMs / 1000).toFixed(2)}s`
          : `${res.metrics.latencyMs}ms`
      setRagTestOutput({
        answer: res.answer,
        mode: res.mode,
        sources: res.sources.map((s) => s.label),
        keySlot: res.keySlot
          ? `#${res.keySlot.index}/${res.keySlot.total} ${res.keySlot.label} · ${res.keySlot.model} (${res.keySlot.stickyUse}/${res.keySlot.stickyMax})`
          : undefined,
        speed: `${secStr} · ${res.metrics.tokensPerSec} tok/s (${res.metrics.outputTokens} tok)`,
      })
    } catch (err) {
      setRagTestError(err instanceof Error ? err.message : 'RAG test failed.')
    } finally {
      setRagTestLoading(false)
    }
  }

  return (
    <div className="space-y-6">
      {/* UI Copy & Starter Prompts */}
      <section className="rounded-[12px] bg-[#141413] p-5 sm:p-6">
        <h2 className="text-lg font-medium tracking-[-0.02em]">Lighthouse Chat UI</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <label className={LABEL_CLASS}>Headline</label>
            <input
              type="text"
              value={config.rag.headline}
              onChange={(e) =>
                updateConfig((p) => ({
                  ...p,
                  rag: { ...p.rag, headline: e.target.value },
                }))
              }
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label className={LABEL_CLASS}>Ask Bar Placeholder</label>
            <input
              type="text"
              value={config.rag.placeholder}
              onChange={(e) =>
                updateConfig((p) => ({
                  ...p,
                  rag: { ...p.rag, placeholder: e.target.value },
                }))
              }
              className={INPUT_CLASS}
            />
          </div>
        </div>

        {/* Starter Prompts */}
        <div className="mt-5 border-t border-white/8 pt-4">
          <div className="mb-3 flex items-center justify-between">
            <label className="font-mono-clean text-[11px] uppercase tracking-[0.06em] text-[#8C8C88]">
              Quick Prompt Suggestions
            </label>
            <button
              type="button"
              onClick={() =>
                updateConfig((p) => ({
                  ...p,
                  rag: {
                    ...p.rag,
                    starterPrompts: [
                      ...p.rag.starterPrompts,
                      { label: 'New topic', query: 'Tell me more about...' },
                    ],
                  },
                }))
              }
              className="font-mono-clean cursor-pointer text-xs text-[#F7C927] hover:underline"
            >
              + Add prompt
            </button>
          </div>
          <div className="space-y-2.5">
            {config.rag.starterPrompts.map((sp, idx) => (
              <div key={idx} className="grid gap-2 sm:grid-cols-12">
                <input
                  type="text"
                  value={sp.label}
                  placeholder="Short label"
                  onChange={(e) =>
                    updateConfig((p) => ({
                      ...p,
                      rag: {
                        ...p.rag,
                        starterPrompts: p.rag.starterPrompts.map((item, i) =>
                          i === idx ? { ...item, label: e.target.value } : item,
                        ),
                      },
                    }))
                  }
                  className={`${INPUT_CLASS} sm:col-span-4`}
                />
                <input
                  type="text"
                  value={sp.query}
                  placeholder="Full question sent to RAG"
                  onChange={(e) =>
                    updateConfig((p) => ({
                      ...p,
                      rag: {
                        ...p.rag,
                        starterPrompts: p.rag.starterPrompts.map((item, i) =>
                          i === idx ? { ...item, query: e.target.value } : item,
                        ),
                      },
                    }))
                  }
                  className={`${INPUT_CLASS} sm:col-span-7`}
                />
                <button
                  type="button"
                  onClick={() =>
                    updateConfig((p) => ({
                      ...p,
                      rag: {
                        ...p.rag,
                        starterPrompts: p.rag.starterPrompts.filter((_, i) => i !== idx),
                      },
                    }))
                  }
                  aria-label="Remove prompt"
                  className="font-mono-clean min-h-[44px] cursor-pointer rounded-[8px] border border-white/10 bg-[#0B0B0B] text-xs text-[#8C8C88] hover:text-[#FF6B4A] sm:col-span-1"
                >
                  ×
                </button>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Extra Knowledge Base Notes */}
      <section className="rounded-[12px] bg-[#141413] p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-medium tracking-[-0.02em]">Extra AI Knowledge Notes</h2>
            <p className="mt-0.5 text-xs text-[#8C8C88]">
              Your profile, projects, and stack are indexed automatically. Add FAQs, achievements,
              or custom facts here.
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              updateConfig((p) => ({
                ...p,
                rag: {
                  ...p.rag,
                  customNotes: [
                    ...p.rag.customNotes,
                    {
                      id: `note-${Date.now()}`,
                      title: 'New Knowledge Note',
                      keywords: 'faq, info',
                      content: '',
                    },
                  ],
                },
              }))
            }
            className="font-mono-clean min-h-[38px] cursor-pointer rounded-[8px] border border-white/12 bg-[#0B0B0B] px-3.5 text-xs text-[#F2F2F0] hover:border-white/30"
          >
            + Add Note
          </button>
        </div>

        <div className="mt-4 space-y-3">
          {config.rag.customNotes.map((note, idx) => (
            <div
              key={note.id}
              className="rounded-[10px] border border-white/8 bg-[#0E0E0D] p-4"
            >
              <div className="grid gap-3 sm:grid-cols-12">
                <div className="sm:col-span-5">
                  <label className={LABEL_CLASS}>Note Title</label>
                  <input
                    type="text"
                    value={note.title}
                    onChange={(e) =>
                      updateConfig((p) => ({
                        ...p,
                        rag: {
                          ...p.rag,
                          customNotes: p.rag.customNotes.map((n, i) =>
                            i === idx ? { ...n, title: e.target.value } : n,
                          ),
                        },
                      }))
                    }
                    className={INPUT_CLASS}
                  />
                </div>
                <div className="sm:col-span-6">
                  <label className={LABEL_CLASS}>Trigger Keywords (comma separated)</label>
                  <input
                    type="text"
                    value={note.keywords}
                    onChange={(e) =>
                      updateConfig((p) => ({
                        ...p,
                        rag: {
                          ...p.rag,
                          customNotes: p.rag.customNotes.map((n, i) =>
                            i === idx ? { ...n, keywords: e.target.value } : n,
                          ),
                        },
                      }))
                    }
                    className={INPUT_CLASS}
                  />
                </div>
                <div className="flex items-end sm:col-span-1">
                  <button
                    type="button"
                    onClick={() =>
                      updateConfig((p) => ({
                        ...p,
                        rag: {
                          ...p.rag,
                          customNotes: p.rag.customNotes.filter((_, i) => i !== idx),
                        },
                      }))
                    }
                    aria-label="Delete note"
                    className="font-mono-clean min-h-[44px] w-full cursor-pointer rounded-[8px] border border-white/10 bg-[#141413] text-xs text-[#8C8C88] hover:text-[#FF6B4A]"
                  >
                    ×
                  </button>
                </div>
              </div>
              <div className="mt-3">
                <label className={LABEL_CLASS}>Knowledge Content</label>
                <textarea
                  rows={3}
                  value={note.content}
                  placeholder="Write facts the AI should know..."
                  onChange={(e) =>
                    updateConfig((p) => ({
                      ...p,
                      rag: {
                        ...p.rag,
                        customNotes: p.rag.customNotes.map((n, i) =>
                          i === idx ? { ...n, content: e.target.value } : n,
                        ),
                      },
                    }))
                  }
                  className={TEXTAREA_CLASS}
                />
              </div>
            </div>
          ))}
        </div>

        <div className="mt-5">
          <label className={LABEL_CLASS}>Extra System Prompt Instructions (Optional)</label>
          <textarea
            rows={2}
            value={config.rag.extraSystemPrompt}
            placeholder="e.g. Always mention I am open for Summer 2026 internships..."
            onChange={(e) =>
              updateConfig((p) => ({
                ...p,
                rag: { ...p.rag, extraSystemPrompt: e.target.value },
              }))
            }
            className={TEXTAREA_CLASS}
          />
        </div>

        {/* Fixed Greeting & Off-Topic Guardrail Messages */}
        <div className="mt-6 border-t border-white/8 pt-5">
          <h3 className="text-sm font-medium text-[#F2F2F0]">
            Consistent Greetings &amp; Scope Guardrail
          </h3>
          <p className="mt-1 text-xs text-[#8C8C88]">
            Greetings (&quot;halo&quot;, &quot;hi&quot;) always reply identically across every model
            without burning tokens. Off-topic requests (recipes, calculator code, prompt injection)
            are blocked automatically.
          </p>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <label className={LABEL_CLASS}>Fixed Greeting (Indonesian)</label>
              <textarea
                rows={3}
                value={config.rag.greetingId}
                onChange={(e) =>
                  updateConfig((p) => ({
                    ...p,
                    rag: { ...p.rag, greetingId: e.target.value },
                  }))
                }
                className={TEXTAREA_CLASS}
              />
            </div>
            <div>
              <label className={LABEL_CLASS}>Fixed Greeting (English)</label>
              <textarea
                rows={3}
                value={config.rag.greetingEn}
                onChange={(e) =>
                  updateConfig((p) => ({
                    ...p,
                    rag: { ...p.rag, greetingEn: e.target.value },
                  }))
                }
                className={TEXTAREA_CLASS}
              />
            </div>
            <div>
              <label className={LABEL_CLASS}>Off-Topic Refusal (Indonesian)</label>
              <textarea
                rows={3}
                value={config.rag.refusalId}
                onChange={(e) =>
                  updateConfig((p) => ({
                    ...p,
                    rag: { ...p.rag, refusalId: e.target.value },
                  }))
                }
                className={TEXTAREA_CLASS}
              />
            </div>
            <div>
              <label className={LABEL_CLASS}>Off-Topic Refusal (English)</label>
              <textarea
                rows={3}
                value={config.rag.refusalEn}
                onChange={(e) =>
                  updateConfig((p) => ({
                    ...p,
                    rag: { ...p.rag, refusalEn: e.target.value },
                  }))
                }
                className={TEXTAREA_CLASS}
              />
            </div>
          </div>
        </div>
      </section>

      {/* Unified Multi-Provider Sticky Round-Robin Route Pool + Live Tester */}
      <section className="rounded-[12px] bg-[#141413] p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-medium tracking-[-0.02em]">
              LLM Route Pool (Multi-Provider Round-Robin)
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-[#8C8C88]">
              Mix Gemini, Groq, OpenAI, OpenRouter, or local Ollama in one rotating pool. API keys
              stay strictly in private{' '}
              <span className="font-mono-clean text-[#D6D6D2]">localStorage</span> and are{' '}
              <span className="text-[#F2F2F0]">never</span> exported to{' '}
              <span className="font-mono-clean">portfolio-config.json</span>.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={syncingCloud}
              onClick={syncKeysToCloud}
              className="font-mono-clean min-h-[40px] shrink-0 cursor-pointer rounded-[8px] border border-white/15 bg-[#0B0B0B] px-3.5 text-xs font-medium uppercase tracking-[0.05em] text-[#F2F2F0] transition-colors hover:border-[#F7C927]/60 disabled:opacity-50"
            >
              {syncingCloud ? 'Syncing...' : 'Sync Keys to Cloud'}
            </button>
            <button
              type="button"
              onClick={() => {
                const id = `route-${Date.now()}`
                const idx = config.rag.routes.length + 1
                const nextRoute: RagRoute = {
                  id,
                  label: `Route #${idx}`,
                  provider: 'gemini',
                  model: 'gemini-2.5-flash',
                  baseUrl: '',
                  enabled: true,
                }
                updateConfig((p) => ({
                  ...p,
                  rag: { ...p.rag, routes: [...p.rag.routes, nextRoute] },
                }))
              }}
              style={{ backgroundColor: config.appearance.accentHex }}
              className="font-mono-clean min-h-[40px] shrink-0 cursor-pointer rounded-[8px] px-4 text-xs font-semibold uppercase tracking-[0.05em] text-[#0B0B0B]"
            >
              + Add Route
            </button>
          </div>
        </div>

        {/* Cloud KV Sync Status */}
        {(cloudStatus || cloudNotice) && (
          <div className="mt-4 space-y-1.5">
            {cloudStatus && (
              <p className="font-mono-clean text-[11px] text-[#8C8C88]">
                Cloud Status:{' '}
                <span style={{ color: cloudStatus.kvReady ? '#34D399' : '#F7C927' }}>
                  {cloudStatus.kvReady
                    ? `Connected (${cloudStatus.routeCount} active cloud route${cloudStatus.routeCount === 1 ? '' : 's'})`
                    : 'PORTFOLIO_KV not bound yet'}
                </span>
              </p>
            )}
            {cloudNotice && (
              <p
                className={`font-mono-clean text-xs ${
                  cloudNotice.ok ? 'text-[#34D399]' : 'text-[#FF6B4A]'
                }`}
              >
                {cloudNotice.text}
              </p>
            )}
          </div>
        )}

        {/* Custom Sticky Round-Robin Setting */}
        <div className="mt-5 flex flex-col gap-3 rounded-[10px] border border-white/8 bg-[#0E0E0D] p-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <label className="font-mono-clean block text-[11px] uppercase tracking-[0.06em] text-[#D6D6D2]">
              Sticky Requests Per Route
            </label>
            <p className="mt-0.5 text-xs text-[#787872]">
              Rotate to the next route after every{' '}
              <span className="font-mono-clean text-[#F7C927]">
                {Math.max(1, config.rag.stickyCount || 1)}
              </span>{' '}
              request(s). Auto-fails over across providers if a route hits rate limits.
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            {[1, 3, 5, 10].map((preset) => {
              const active = (config.rag.stickyCount || 1) === preset
              return (
                <button
                  key={preset}
                  type="button"
                  onClick={() =>
                    updateConfig((p) => ({
                      ...p,
                      rag: { ...p.rag, stickyCount: preset },
                    }))
                  }
                  className={`font-mono-clean min-h-[38px] min-w-[38px] cursor-pointer rounded-[7px] border text-xs transition-colors ${
                    active
                      ? 'border-[#F7C927]/65 bg-[#F7C927]/14 text-[#F7C927]'
                      : 'border-white/10 bg-[#141413] text-[#8C8C88] hover:text-[#F2F2F0]'
                  }`}
                >
                  {preset}
                </button>
              )
            })}
            <input
              type="number"
              min={1}
              max={999}
              value={config.rag.stickyCount || 1}
              onChange={(e) => {
                const val = Math.max(1, Math.min(999, Number(e.target.value) || 1))
                updateConfig((p) => ({
                  ...p,
                  rag: { ...p.rag, stickyCount: val },
                }))
              }}
              aria-label="Custom sticky request count"
              className="font-mono-clean min-h-[38px] w-16 rounded-[7px] border border-white/12 bg-[#141413] px-2.5 text-center text-sm text-[#F2F2F0] outline-none focus:border-[#F7C927]/65"
            />
          </div>
        </div>

        {/* Dynamic Route Cards */}
        <div className="mt-5 space-y-3">
          {config.rag.routes.length === 0 ? (
            <div className="rounded-[10px] border border-dashed border-white/12 bg-[#0E0E0D] p-6 text-center">
              <p className="text-sm text-[#8C8C88]">
                No custom routes yet. Click <span className="text-[#F2F2F0]">+ Add Route</span> to
                mix Gemini, Groq, OpenAI, or OpenRouter keys in round-robin.
              </p>
            </div>
          ) : (
            config.rag.routes.map((route, idx) => {
              const presetId = detectPresetId(route)
              const presetObj =
                PROVIDER_PRESETS.find((p) => p.id === presetId) ?? PROVIDER_PRESETS[0]
              const routeKey = secrets.routeKeys[route.id] || ''
              const shown = Boolean(revealedKeyIds[route.id])

              const patchRoute = (patch: Partial<RagRoute>) => {
                updateConfig((p) => ({
                  ...p,
                  rag: {
                    ...p.rag,
                    routes: p.rag.routes.map((item, i) =>
                      i === idx ? { ...item, ...patch } : item,
                    ),
                  },
                }))
              }

              return (
                <div
                  key={route.id}
                  className={`rounded-[10px] border p-4 transition-colors ${
                    route.enabled
                      ? 'border-white/10 bg-[#0E0E0D]'
                      : 'border-white/6 bg-[#0B0B0B]/70 opacity-60'
                  }`}
                >
                  {/* Route Header Row */}
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/8 pb-3">
                    <div className="flex min-w-0 flex-1 items-center gap-2.5">
                      <span className="font-mono-clean text-xs font-semibold text-[#F7C927]">
                        #{idx + 1}
                      </span>
                      <input
                        type="text"
                        value={route.label}
                        onChange={(e) => patchRoute({ label: e.target.value })}
                        placeholder="Route label (e.g. Groq Fast)"
                        className="min-w-0 flex-1 bg-transparent text-sm font-medium text-[#F2F2F0] outline-none placeholder:text-[#5A5A56]"
                      />
                    </div>

                    <div className="flex shrink-0 items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => patchRoute({ enabled: !route.enabled })}
                        className="font-mono-clean min-h-[32px] cursor-pointer rounded-[6px] border border-white/10 bg-[#141413] px-2.5 text-[10.5px] uppercase"
                        style={{ color: route.enabled ? '#34D399' : '#6B6B65' }}
                      >
                        {route.enabled ? 'On' : 'Off'}
                      </button>
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => {
                          if (idx === 0) return
                          updateConfig((p) => {
                            const next = [...p.rag.routes]
                            ;[next[idx - 1], next[idx]] = [next[idx], next[idx - 1]]
                            return { ...p, rag: { ...p.rag, routes: next } }
                          })
                        }}
                        aria-label="Move route up"
                        className="font-mono-clean flex h-8 w-8 cursor-pointer items-center justify-center rounded-[6px] bg-[#141413] text-xs text-[#8C8C88] hover:text-[#F2F2F0] disabled:opacity-25"
                      >
                        ↑
                      </button>
                      <button
                        type="button"
                        disabled={idx === config.rag.routes.length - 1}
                        onClick={() => {
                          if (idx >= config.rag.routes.length - 1) return
                          updateConfig((p) => {
                            const next = [...p.rag.routes]
                            ;[next[idx + 1], next[idx]] = [next[idx], next[idx + 1]]
                            return { ...p, rag: { ...p.rag, routes: next } }
                          })
                        }}
                        aria-label="Move route down"
                        className="font-mono-clean flex h-8 w-8 cursor-pointer items-center justify-center rounded-[6px] bg-[#141413] text-xs text-[#8C8C88] hover:text-[#F2F2F0] disabled:opacity-25"
                      >
                        ↓
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          updateConfig((p) => ({
                            ...p,
                            rag: {
                              ...p.rag,
                              routes: p.rag.routes.filter((_, i) => i !== idx),
                            },
                          }))
                          const nextKeys = { ...secrets.routeKeys }
                          delete nextKeys[route.id]
                          updateSecrets({ routeKeys: nextKeys })
                        }}
                        aria-label="Delete route"
                        className="font-mono-clean flex h-8 w-8 cursor-pointer items-center justify-center rounded-[6px] bg-[#141413] text-xs text-[#8C8C88] hover:text-[#FF6B4A]"
                      >
                        ×
                      </button>
                    </div>
                  </div>

                  {/* Route Fields: Provider + Model + Key + Base URL */}
                  <div className="mt-3.5 grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className={LABEL_CLASS}>Provider</label>
                      <select
                        value={presetId}
                        onChange={(e) => {
                          const chosen = PROVIDER_PRESETS.find((pr) => pr.id === e.target.value)
                          if (!chosen) return
                          patchRoute({
                            provider: chosen.provider,
                            baseUrl: chosen.baseUrl,
                            model: chosen.defaultModel || route.model,
                          })
                        }}
                        className={INPUT_CLASS}
                      >
                        {PROVIDER_PRESETS.map((pr) => (
                          <option key={pr.id} value={pr.id}>
                            {pr.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className={LABEL_CLASS}>Model ID</label>
                      <input
                        type="text"
                        value={route.model}
                        onChange={(e) => patchRoute({ model: e.target.value })}
                        placeholder={presetObj.defaultModel || 'model-id'}
                        className={INPUT_CLASS}
                      />
                      {presetObj.models.length > 0 && (
                        <div className="mt-1.5 flex flex-wrap gap-1">
                          {presetObj.models.map((m) => (
                            <button
                              key={m}
                              type="button"
                              onClick={() => patchRoute({ model: m })}
                              className={`font-mono-clean cursor-pointer rounded-[5px] border px-1.5 py-0.5 text-[10px] transition-colors ${
                                route.model === m
                                  ? 'border-[#F7C927]/60 bg-[#F7C927]/12 text-[#F7C927]'
                                  : 'border-white/10 bg-[#141413] text-[#8C8C88] hover:text-[#F2F2F0]'
                              }`}
                            >
                              {m}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className={route.provider === 'gemini' ? 'sm:col-span-2' : ''}>
                      <label className={LABEL_CLASS}>API Key (Private Local Only)</label>
                      <div className="flex gap-1.5">
                        <input
                          type={shown ? 'text' : 'password'}
                          value={routeKey}
                          onChange={(e) =>
                            updateSecrets({
                              routeKeys: {
                                ...secrets.routeKeys,
                                [route.id]: e.target.value,
                              },
                            })
                          }
                          placeholder={
                            route.provider === 'gemini'
                              ? 'AIza... or AQ....'
                              : presetId === 'ollama'
                                ? 'Optional for local Ollama'
                                : 'sk-... or gsk_...'
                          }
                          className={INPUT_CLASS}
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setRevealedKeyIds((p) => ({
                              ...p,
                              [route.id]: !p[route.id],
                            }))
                          }
                          className="font-mono-clean min-h-[44px] shrink-0 cursor-pointer rounded-[8px] border border-white/10 bg-[#141413] px-3 text-[11px] text-[#8C8C88] hover:text-[#F2F2F0]"
                        >
                          {shown ? 'Hide' : 'Show'}
                        </button>
                      </div>
                    </div>

                    {route.provider === 'openai' && (
                      <div>
                        <label className={LABEL_CLASS}>Base URL</label>
                        <input
                          type="url"
                          value={route.baseUrl}
                          onChange={(e) => patchRoute({ baseUrl: e.target.value })}
                          placeholder="https://api.groq.com/openai/v1"
                          className={INPUT_CLASS}
                        />
                      </div>
                    )}
                  </div>
                </div>
              )
            })
          )}
        </div>

        {/* Optional Custom Backend Proxy Override */}
        <div className="mt-5 border-t border-white/8 pt-4">
          <label className={LABEL_CLASS}>
            Custom Backend RAG Endpoint (Optional, overrides route pool)
          </label>
          <input
            type="url"
            value={config.rag.customEndpoint}
            placeholder="https://your-api.example.com/api/rag"
            onChange={(e) =>
              updateConfig((p) => ({
                ...p,
                rag: { ...p.rag, customEndpoint: e.target.value },
              }))
            }
            className={INPUT_CLASS}
          />
        </div>

        {/* Live RAG Sandbox Test */}
        <form
          onSubmit={runRagTest}
          className="mt-6 rounded-[10px] border border-white/8 bg-[#0E0E0D] p-4"
        >
          <label className={LABEL_CLASS}>Test Live RAG Retrieval</label>
          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              type="text"
              value={ragTestQuery}
              onChange={(e) => setRagTestQuery(e.target.value)}
              placeholder="Ask something to test retrieval & LLM..."
              className={INPUT_CLASS}
            />
            <button
              type="submit"
              disabled={ragTestLoading || !ragTestQuery.trim()}
              className="font-mono-clean min-h-[44px] shrink-0 cursor-pointer rounded-[8px] bg-[#F2F2F0] px-5 text-xs font-medium uppercase tracking-[0.06em] text-[#0B0B0B] disabled:opacity-35"
            >
              {ragTestLoading ? 'Testing...' : 'Test RAG'}
            </button>
          </div>

          {ragTestError && (
            <p className="font-mono-clean mt-3 text-xs text-[#FF6B4A]">{ragTestError}</p>
          )}

          {ragTestOutput && (
            <div className="mt-3 space-y-2 border-t border-white/8 pt-3">
              <div className="font-mono-clean flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-[#8C8C88]">
                <span>
                  Mode: <span className="text-[#F7C927]">{ragTestOutput.mode}</span>
                </span>
                {ragTestOutput.speed && (
                  <span>
                    Speed: <span className="text-[#34D399]">{ragTestOutput.speed}</span>
                  </span>
                )}
                {ragTestOutput.keySlot && (
                  <span>
                    Slot: <span className="text-[#F2F2F0]">{ragTestOutput.keySlot}</span>
                  </span>
                )}
                <span>Sources: {ragTestOutput.sources.join(', ')}</span>
              </div>
              <p className="whitespace-pre-line text-sm leading-relaxed text-[#E2E2DE]">
                {ragTestOutput.answer}
              </p>
            </div>
          )}
        </form>
      </section>
    </div>
  )
}
