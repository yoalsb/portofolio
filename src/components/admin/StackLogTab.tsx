import { useState } from 'react'
import { usePortfolio } from '../../hooks/usePortfolio'
import { TechRow } from '../TechIcon'
import {
  INPUT_CLASS,
  KNOWN_TECH_SUGGESTIONS,
  LABEL_CLASS,
  TEXTAREA_CLASS,
} from './adminShared'

export function StackLogTab() {
  const { config, updateConfig } = usePortfolio()
  const [newTechByCol, setNewTechByCol] = useState<Record<number, string>>({})

  return (
    <div className="space-y-6">
      {/* Capabilities Pillars */}
      <section className="rounded-[12px] bg-[#141413] p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-medium tracking-[-0.02em]">Tech Stack Columns</h2>
            <p className="mt-0.5 text-xs text-[#8C8C88]">
              Official SVG logos appear automatically for recognized tool names.
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              updateConfig((p) => ({
                ...p,
                capabilities: [...p.capabilities, { area: 'New Pillar', items: [] }],
              }))
            }
            className="font-mono-clean min-h-[38px] cursor-pointer rounded-[8px] border border-white/12 bg-[#0B0B0B] px-3.5 text-xs text-[#F2F2F0] hover:border-white/30"
          >
            + Add Column
          </button>
        </div>

        <div className="mt-5 grid gap-4 md:grid-cols-3">
          {config.capabilities.map((cap, colIdx) => (
            <div
              key={colIdx}
              className="flex flex-col rounded-[10px] border border-white/8 bg-[#0E0E0D] p-4"
            >
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={cap.area}
                  onChange={(e) =>
                    updateConfig((p) => ({
                      ...p,
                      capabilities: p.capabilities.map((c, i) =>
                        i === colIdx ? { ...c, area: e.target.value } : c,
                      ),
                    }))
                  }
                  className="min-h-[38px] w-full rounded-[6px] border border-white/10 bg-[#141413] px-2.5 text-xs font-medium uppercase tracking-[0.06em] text-[#F2F2F0] outline-none focus:border-[#F7C927]/60"
                />
                {config.capabilities.length > 1 && (
                  <button
                    type="button"
                    onClick={() =>
                      updateConfig((p) => ({
                        ...p,
                        capabilities: p.capabilities.filter((_, i) => i !== colIdx),
                      }))
                    }
                    aria-label="Delete column"
                    className="font-mono-clean flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-[6px] text-xs text-[#8C8C88] hover:bg-[#1A1A18] hover:text-[#FF6B4A]"
                  >
                    ×
                  </button>
                )}
              </div>

              <ul className="mt-4 flex-1 space-y-2">
                {cap.items.map((item, itemIdx) => (
                  <li
                    key={`${item}-${itemIdx}`}
                    className="flex items-center justify-between gap-2 rounded-[6px] px-1.5 py-1 hover:bg-white/4"
                  >
                    <ul className="m-0 list-none p-0">
                      <TechRow name={item} />
                    </ul>
                    <button
                      type="button"
                      onClick={() =>
                        updateConfig((p) => ({
                          ...p,
                          capabilities: p.capabilities.map((c, i) =>
                            i === colIdx
                              ? { ...c, items: c.items.filter((_, j) => j !== itemIdx) }
                              : c,
                          ),
                        }))
                      }
                      aria-label={`Remove ${item}`}
                      className="font-mono-clean flex h-7 w-7 cursor-pointer items-center justify-center rounded text-xs text-[#6B6B65] hover:text-[#FF6B4A]"
                    >
                      ×
                    </button>
                  </li>
                ))}
              </ul>

              <form
                onSubmit={(e) => {
                  e.preventDefault()
                  const val = (newTechByCol[colIdx] || '').trim()
                  if (!val) return
                  updateConfig((p) => ({
                    ...p,
                    capabilities: p.capabilities.map((c, i) =>
                      i === colIdx ? { ...c, items: [...c.items, val] } : c,
                    ),
                  }))
                  setNewTechByCol((prev) => ({ ...prev, [colIdx]: '' }))
                }}
                className="mt-4 flex gap-1.5 border-t border-white/8 pt-3"
              >
                <input
                  type="text"
                  list="known-tech-list"
                  value={newTechByCol[colIdx] || ''}
                  onChange={(e) =>
                    setNewTechByCol((prev) => ({ ...prev, [colIdx]: e.target.value }))
                  }
                  placeholder="Add tool (e.g. Docker)"
                  className="min-h-[38px] min-w-0 flex-1 rounded-[6px] border border-white/10 bg-[#141413] px-2.5 text-base text-[#F2F2F0] placeholder:text-[#5A5A56] outline-none focus:border-[#F7C927]/60 sm:text-xs"
                />
                <button
                  type="submit"
                  className="font-mono-clean min-h-[38px] shrink-0 cursor-pointer rounded-[6px] bg-[#1F1F1D] px-3 text-xs text-[#F2F2F0] hover:bg-[#2A2A27]"
                >
                  +
                </button>
              </form>
            </div>
          ))}
        </div>

        <datalist id="known-tech-list">
          {KNOWN_TECH_SUGGESTIONS.map((tech) => (
            <option key={tech} value={tech} />
          ))}
        </datalist>
      </section>

      {/* Experience Timeline */}
      <section className="rounded-[12px] bg-[#141413] p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-medium tracking-[-0.02em]">Experience Timeline</h2>
          <button
            type="button"
            onClick={() =>
              updateConfig((p) => ({
                ...p,
                recentLog: [
                  {
                    period: String(new Date().getFullYear()),
                    title: 'New Role or Milestone',
                    detail: 'Short summary of what you built or led.',
                  },
                  ...p.recentLog,
                ],
              }))
            }
            className="font-mono-clean min-h-[38px] cursor-pointer rounded-[8px] border border-white/12 bg-[#0B0B0B] px-3.5 text-xs text-[#F2F2F0] hover:border-white/30"
          >
            + Add Entry
          </button>
        </div>

        <div className="mt-5 space-y-3">
          {config.recentLog.map((entry, idx) => (
            <div
              key={idx}
              className="rounded-[10px] border border-white/8 bg-[#0E0E0D] p-4"
            >
              <div className="grid gap-3 sm:grid-cols-12">
                <div className="sm:col-span-3">
                  <label className={LABEL_CLASS}>Period</label>
                  <input
                    type="text"
                    value={entry.period}
                    onChange={(e) =>
                      updateConfig((p) => ({
                        ...p,
                        recentLog: p.recentLog.map((r, i) =>
                          i === idx ? { ...r, period: e.target.value } : r,
                        ),
                      }))
                    }
                    className={INPUT_CLASS}
                  />
                </div>
                <div className="sm:col-span-8">
                  <label className={LABEL_CLASS}>Title</label>
                  <input
                    type="text"
                    value={entry.title}
                    onChange={(e) =>
                      updateConfig((p) => ({
                        ...p,
                        recentLog: p.recentLog.map((r, i) =>
                          i === idx ? { ...r, title: e.target.value } : r,
                        ),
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
                        recentLog: p.recentLog.filter((_, i) => i !== idx),
                      }))
                    }
                    aria-label="Delete timeline entry"
                    className="font-mono-clean min-h-[44px] w-full cursor-pointer rounded-[8px] border border-white/10 bg-[#141413] text-xs text-[#8C8C88] hover:text-[#FF6B4A]"
                  >
                    ×
                  </button>
                </div>
              </div>
              <div className="mt-3">
                <label className={LABEL_CLASS}>Detail</label>
                <textarea
                  rows={2}
                  value={entry.detail}
                  onChange={(e) =>
                    updateConfig((p) => ({
                      ...p,
                      recentLog: p.recentLog.map((r, i) =>
                        i === idx ? { ...r, detail: e.target.value } : r,
                      ),
                    }))
                  }
                  className={TEXTAREA_CLASS}
                />
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}
