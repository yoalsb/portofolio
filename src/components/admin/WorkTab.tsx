import { useState } from 'react'
import type { WorkItem } from '../../data/portfolio'
import { usePortfolio } from '../../hooks/usePortfolio'
import {
  INPUT_CLASS,
  LABEL_CLASS,
  TEXTAREA_CLASS,
  WORK_CATEGORIES,
  slugify,
} from './adminShared'

export function WorkTab() {
  const { config, updateConfig } = usePortfolio()
  const [selectedWorkIdx, setSelectedWorkIdx] = useState(0)

  const safeIdx = Math.min(selectedWorkIdx, Math.max(0, config.works.length - 1))
  const currentWork = config.works[safeIdx] ?? null

  const patchWork = (patch: Partial<WorkItem>) => {
    updateConfig((p) => ({
      ...p,
      works: p.works.map((item, i) => (i === safeIdx ? { ...item, ...patch } : item)),
    }))
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-medium tracking-[-0.02em]">
            Selected Work ({config.works.length})
          </h2>
          <p className="mt-0.5 text-xs text-[#8C8C88]">
            Add, reorder, or edit case studies. Changes sync to Lighthouse RAG automatically.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            const newWork: WorkItem = {
              slug: `new-project-${Date.now()}`,
              title: 'Untitled Project',
              tagline: 'Short one-line description of what this project does.',
              year: String(new Date().getFullYear()),
              category: 'Full-Stack',
              role: 'Developer',
              stack: ['TypeScript', 'React'],
              summary: 'Summary of the project.',
              problem: 'What problem did you solve?',
              solution: 'How did you build the solution?',
              specs: [{ label: 'Stack', value: 'TypeScript, React' }],
              previewKind: 'db',
            }
            updateConfig((p) => ({ ...p, works: [...p.works, newWork] }))
            setSelectedWorkIdx(config.works.length)
          }}
          style={{ backgroundColor: config.appearance.accentHex }}
          className="font-mono-clean min-h-[40px] cursor-pointer rounded-[8px] px-4 text-xs font-semibold uppercase tracking-[0.05em] text-[#0B0B0B]"
        >
          + Add Project
        </button>
      </div>

      {/* Project Selector Strip */}
      <div className="grid gap-2 sm:grid-cols-2">
        {config.works.map((w, idx) => {
          const active = idx === safeIdx
          return (
            <div
              key={`${w.slug}-${idx}`}
              className={`flex items-center justify-between gap-2 rounded-[10px] border p-3 transition-colors ${
                active
                  ? 'border-[#F7C927]/55 bg-[#191918]'
                  : 'border-white/8 bg-[#141413] hover:border-white/18'
              }`}
            >
              <button
                type="button"
                onClick={() => setSelectedWorkIdx(idx)}
                className="min-w-0 flex-1 cursor-pointer text-left"
              >
                <p className="truncate text-sm font-medium text-[#F2F2F0]">{w.title}</p>
                <p className="font-mono-clean mt-0.5 text-[11px] text-[#8C8C88]">
                  {w.category} · {w.year}
                </p>
              </button>

              <div className="flex shrink-0 items-center gap-1">
                <button
                  type="button"
                  disabled={idx === 0}
                  onClick={() => {
                    if (idx === 0) return
                    updateConfig((p) => {
                      const next = [...p.works]
                      ;[next[idx - 1], next[idx]] = [next[idx], next[idx - 1]]
                      return { ...p, works: next }
                    })
                    setSelectedWorkIdx(idx - 1)
                  }}
                  aria-label="Move project up"
                  className="font-mono-clean flex h-8 w-8 cursor-pointer items-center justify-center rounded bg-[#0B0B0B] text-xs text-[#8C8C88] hover:text-[#F2F2F0] disabled:opacity-25"
                >
                  ↑
                </button>
                <button
                  type="button"
                  disabled={idx === config.works.length - 1}
                  onClick={() => {
                    if (idx >= config.works.length - 1) return
                    updateConfig((p) => {
                      const next = [...p.works]
                      ;[next[idx + 1], next[idx]] = [next[idx], next[idx + 1]]
                      return { ...p, works: next }
                    })
                    setSelectedWorkIdx(idx + 1)
                  }}
                  aria-label="Move project down"
                  className="font-mono-clean flex h-8 w-8 cursor-pointer items-center justify-center rounded bg-[#0B0B0B] text-xs text-[#8C8C88] hover:text-[#F2F2F0] disabled:opacity-25"
                >
                  ↓
                </button>
              </div>
            </div>
          )
        })}
      </div>

      {/* Active Project Editor */}
      {currentWork && (
        <section className="rounded-[12px] bg-[#141413] p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/8 pb-4">
            <h3 className="text-base font-medium">{currentWork.title}</h3>
            {config.works.length > 1 && (
              <button
                type="button"
                onClick={() => {
                  updateConfig((p) => ({
                    ...p,
                    works: p.works.filter((_, i) => i !== safeIdx),
                  }))
                  setSelectedWorkIdx(Math.max(0, safeIdx - 1))
                }}
                className="font-mono-clean min-h-[36px] cursor-pointer text-xs text-[#FF6B4A] hover:underline"
              >
                Delete project
              </button>
            )}
          </div>

          <div className="mt-5 space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className={LABEL_CLASS}>Project Title</label>
                <input
                  type="text"
                  value={currentWork.title}
                  onChange={(e) => patchWork({ title: e.target.value })}
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className={LABEL_CLASS}>URL Slug</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={currentWork.slug}
                    onChange={(e) => patchWork({ slug: e.target.value })}
                    className={INPUT_CLASS}
                  />
                  <button
                    type="button"
                    onClick={() => patchWork({ slug: slugify(currentWork.title) })}
                    className="font-mono-clean shrink-0 cursor-pointer rounded-[8px] border border-white/10 bg-[#0B0B0B] px-3 text-[11px] text-[#8C8C88] hover:text-[#F2F2F0]"
                  >
                    Auto
                  </button>
                </div>
              </div>
              <div>
                <label className={LABEL_CLASS}>Category</label>
                <select
                  value={currentWork.category}
                  onChange={(e) =>
                    patchWork({ category: e.target.value as WorkItem['category'] })
                  }
                  className={INPUT_CLASS}
                >
                  {WORK_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className={LABEL_CLASS}>Year</label>
                <input
                  type="text"
                  value={currentWork.year}
                  onChange={(e) => patchWork({ year: e.target.value })}
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className={LABEL_CLASS}>Your Role</label>
                <input
                  type="text"
                  value={currentWork.role}
                  onChange={(e) => patchWork({ role: e.target.value })}
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className={LABEL_CLASS}>Stack Tags (comma separated)</label>
                <input
                  type="text"
                  value={currentWork.stack.join(', ')}
                  onChange={(e) =>
                    patchWork({
                      stack: e.target.value
                        .split(',')
                        .map((s) => s.trim())
                        .filter(Boolean),
                    })
                  }
                  className={INPUT_CLASS}
                />
              </div>
            </div>

            <div>
              <label className={LABEL_CLASS}>One-Line Tagline</label>
              <input
                type="text"
                value={currentWork.tagline}
                onChange={(e) => patchWork({ tagline: e.target.value })}
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label className={LABEL_CLASS}>Summary</label>
              <textarea
                rows={3}
                value={currentWork.summary}
                onChange={(e) => patchWork({ summary: e.target.value })}
                className={TEXTAREA_CLASS}
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className={LABEL_CLASS}>Problem</label>
                <textarea
                  rows={3}
                  value={currentWork.problem}
                  onChange={(e) => patchWork({ problem: e.target.value })}
                  className={TEXTAREA_CLASS}
                />
              </div>
              <div>
                <label className={LABEL_CLASS}>Approach / Solution</label>
                <textarea
                  rows={3}
                  value={currentWork.solution}
                  onChange={(e) => patchWork({ solution: e.target.value })}
                  className={TEXTAREA_CLASS}
                />
              </div>
            </div>

            {/* Project Specs CRUD */}
            <div className="border-t border-white/8 pt-4">
              <div className="mb-3 flex items-center justify-between">
                <label className="font-mono-clean text-[11px] uppercase tracking-[0.06em] text-[#8C8C88]">
                  Technical Specs
                </label>
                <button
                  type="button"
                  onClick={() =>
                    patchWork({
                      specs: [...currentWork.specs, { label: 'Metric', value: '' }],
                    })
                  }
                  className="font-mono-clean cursor-pointer text-xs text-[#F7C927] hover:underline"
                >
                  + Add spec
                </button>
              </div>

              <div className="space-y-2.5">
                {currentWork.specs.map((spec, sIdx) => (
                  <div key={sIdx} className="grid gap-2 sm:grid-cols-12">
                    <input
                      type="text"
                      value={spec.label}
                      placeholder="Label"
                      onChange={(e) =>
                        patchWork({
                          specs: currentWork.specs.map((sp, i) =>
                            i === sIdx ? { ...sp, label: e.target.value } : sp,
                          ),
                        })
                      }
                      className={`${INPUT_CLASS} sm:col-span-4`}
                    />
                    <input
                      type="text"
                      value={spec.value}
                      placeholder="Value"
                      onChange={(e) =>
                        patchWork({
                          specs: currentWork.specs.map((sp, i) =>
                            i === sIdx ? { ...sp, value: e.target.value } : sp,
                          ),
                        })
                      }
                      className={`${INPUT_CLASS} sm:col-span-7`}
                    />
                    <button
                      type="button"
                      onClick={() =>
                        patchWork({
                          specs: currentWork.specs.filter((_, i) => i !== sIdx),
                        })
                      }
                      aria-label="Remove spec"
                      className="font-mono-clean min-h-[44px] cursor-pointer rounded-[8px] border border-white/10 bg-[#0B0B0B] text-xs text-[#8C8C88] hover:text-[#FF6B4A] sm:col-span-1"
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
      )}
    </div>
  )
}
