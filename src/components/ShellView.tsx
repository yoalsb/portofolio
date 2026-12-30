import { AnimatePresence, motion } from 'motion/react'
import { memo, useCallback, useEffect, useRef, useState, type RefObject } from 'react'
import { usePortfolio } from '../hooks/usePortfolio'
import {
  queryAlifRag,
  type ChatMessage,
  type ChatTone,
  type RagMetrics,
  type RagResponseMode,
  type RagSource,
} from '../services/ragClient'
import type { ActivePanel } from './BramGridView'
import { hexToRgb, mixRgb, type BeamGeometry } from './lighthouse/colorUtils'
import { LighthouseBeamCanvas } from './lighthouse/LighthouseBeamCanvas'

interface LighthouseComposerProps {
  centered: boolean
  placeholder: string
  disabled: boolean
  tone: ChatTone
  accent: string
  inputRef: RefObject<HTMLInputElement | null>
  onToneChange: (next: ChatTone) => void
  onSend: (text: string) => void
  onFocusChange: (focused: boolean) => void
}

const LighthouseComposer = memo(function LighthouseComposer({
  centered,
  placeholder,
  disabled,
  tone,
  accent,
  inputRef,
  onToneChange,
  onSend,
  onFocusChange,
}: LighthouseComposerProps) {
  const [input, setInput] = useState('')

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const clean = input.trim()
    if (!clean || disabled) return
    setInput('')
    onSend(clean)
  }

  return (
    <motion.form
      layoutId="lighthouse-composer"
      transition={{ type: 'spring', stiffness: 360, damping: 32 }}
      onSubmit={handleSubmit}
      className={
        centered
          ? 'flex w-full items-center gap-2.5 rounded-2xl border border-[#0B0B0B]/20 bg-[#0E0E0D]/95 px-3.5 py-2.5 shadow-[0_20px_50px_rgba(24,16,0,0.28)] transition-colors focus-within:border-[#0B0B0B]/50 sm:gap-3 sm:px-4 sm:py-3'
          : 'flex w-full max-w-2xl items-center gap-2.5 rounded-2xl border border-white/14 bg-[#141413] px-3.5 py-2 transition-colors focus-within:border-[#F7C927]/55 sm:gap-3 sm:px-4 sm:py-2.5'
      }
    >
      <input
        ref={inputRef}
        type="text"
        value={input}
        onChange={(e) => setInput(e.target.value)}
        onFocus={() => onFocusChange(true)}
        onBlur={() => onFocusChange(false)}
        placeholder={placeholder}
        aria-label="Ask a question"
        disabled={disabled}
        className="min-w-0 flex-1 bg-transparent text-[16px] text-[#F2F2F0] placeholder:text-[#6B6B65] outline-none focus:outline-none focus-visible:outline-none disabled:opacity-50 sm:text-[14.5px]"
      />

      {/* Compact icon-only 2-tone toggle: Soccer Ball (Casual) | Briefcase (Professional) */}
      <div
        className="flex shrink-0 items-center gap-1 border-l border-white/10 pl-2"
        role="group"
        aria-label="Chat tone"
      >
        <button
          type="button"
          onClick={() => onToneChange('casual')}
          title="Casual"
          aria-label="Casual tone"
          aria-pressed={tone === 'casual'}
          className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full transition-colors hover:bg-white/6 sm:h-8 sm:w-8"
          style={{ color: tone === 'casual' ? accent : '#6F6F69' }}
        >
          {/* Soccer Ball (Sepak Bola) Lineart SVG */}
          <svg
            viewBox="0 0 24 24"
            className="h-[18px] w-[18px]"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <circle cx="12" cy="12" r="9.2" />
            <polygon points="12,8 15.6,10.6 14.2,14.8 9.8,14.8 8.4,10.6" />
            <path d="M12 8V2.8M15.6 10.6L20.5 9M14.2 14.8L17.2 19.2M9.8 14.8L6.8 19.2M8.4 10.6L3.5 9" />
          </svg>
        </button>

        <button
          type="button"
          onClick={() => onToneChange('professional')}
          title="Professional"
          aria-label="Professional tone"
          aria-pressed={tone === 'professional'}
          className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full transition-colors hover:bg-white/6 sm:h-8 sm:w-8"
          style={{ color: tone === 'professional' ? accent : '#6F6F69' }}
        >
          {/* Briefcase (Koper) Lineart SVG */}
          <svg
            viewBox="0 0 24 24"
            className="h-[18px] w-[18px]"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <rect x="3" y="7.5" width="18" height="12.5" rx="2.2" />
            <path d="M8.5 7.5V5.5C8.5 4.4 9.4 3.5 10.5 3.5H13.5C14.6 3.5 15.5 4.4 15.5 5.5V7.5" />
            <path d="M3 12.8H21" />
            <path d="M10.5 12.8V14.5H13.5V12.8" />
          </svg>
        </button>
      </div>

      <motion.button
        type="submit"
        disabled={!input.trim() || disabled}
        whileHover={{ scale: 1.07 }}
        whileTap={{ scale: 0.9 }}
        aria-label="Send message"
        style={{ backgroundColor: accent }}
        className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full text-[#0B0B0B] transition-opacity disabled:cursor-not-allowed disabled:opacity-25 sm:h-8 sm:w-8"
      >
        <svg
          viewBox="0 0 24 24"
          className="h-4 w-4 fill-none"
          stroke="currentColor"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <line x1="12" y1="19" x2="12" y2="5" />
          <polyline points="6 11 12 5 18 11" />
        </svg>
      </motion.button>
    </motion.form>
  )
})

interface ShellViewProps {
  totalContribs: number | null
  onClose: () => void
  onOpenPanel: (panel: ActivePanel) => void
}

export function ShellView({ onClose, onOpenPanel }: ShellViewProps) {
  const { config, secrets } = usePortfolio()
  const accent = config.appearance.accentHex || '#F7C927'
  const accentRgb = hexToRgb(accent)
  const bloomMid = mixRgb(accentRgb, [255, 255, 255], 0.22, 0.92)
  const bloomEdge = mixRgb(accentRgb, [255, 255, 255], 0.04, 0.64)
  const bloomZero = mixRgb(accentRgb, [255, 255, 255], 0, 0)

  const containerRef = useRef<HTMLDivElement | null>(null)
  const beamGeomRef = useRef<BeamGeometry>({
    ox: 0,
    oy: 0,
    leftAngle: -Math.PI / 2,
    rightAngle: -Math.PI / 2,
  })
  const inputRef = useRef<HTMLInputElement | null>(null)
  const bottomRef = useRef<HTMLDivElement | null>(null)
  const streamTimerRef = useRef<number | null>(null)
  const pointerXRef = useRef<number>(0.5)
  const inputFocusedRef = useRef<boolean>(false)

  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [tone, setTone] = useState<ChatTone>('casual')
  const [status, setStatus] = useState<'idle' | 'retrieving' | 'streaming'>('idle')
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [beamWide, setBeamWide] = useState(true)
  const [hasToggledBeam, setHasToggledBeam] = useState(false)
  const [hoverNarrowBeam, setHoverNarrowBeam] = useState(false)

  const hasMessages = messages.length > 0

  const isInsideIlluminatedBeam = (clientX: number, clientY: number) => {
    const el = containerRef.current
    if (!el) return false
    const rect = el.getBoundingClientRect()
    const mx = clientX - rect.left
    const my = clientY - rect.top
    const { ox, oy, leftAngle, rightAngle } = beamGeomRef.current
    if (my > oy) return false
    if (Math.abs(mx - ox) <= 18 && oy - my <= 26) return true
    const ang = Math.atan2(my - oy, mx - ox)
    return ang >= leftAngle && ang <= rightAngle
  }

  const openBeam = () => {
    setHasToggledBeam(true)
    setHoverNarrowBeam(false)
    setBeamWide(true)
  }

  const toggleBeam = () => {
    const closing = beamWide
    setHasToggledBeam(true)
    setHoverNarrowBeam(false)
    setBeamWide((prev) => !prev)

    // iOS 13+ requires DeviceOrientation permission inside a user gesture (only when entering narrow mode)
    if (closing && typeof window !== 'undefined' && 'DeviceOrientationEvent' in window) {
      const doe = window.DeviceOrientationEvent as typeof DeviceOrientationEvent & {
        requestPermission?: () => Promise<'granted' | 'denied'>
      }
      if (typeof doe.requestPermission === 'function') {
        void doe.requestPermission().catch(() => {
          // Ignore permission denial gracefully
        })
      }
    }
  }

  // Silky-smooth gyroscope beam aiming — strictly active ONLY when Lighthouse is closed (narrow searchlight mode)
  useEffect(() => {
    if (beamWide) {
      // Detach immediately when opened wide and gently re-center beam
      pointerXRef.current = 0.5
      return
    }
    if (typeof window === 'undefined' || !('DeviceOrientationEvent' in window)) return

    let baseAlpha: number | null = null
    let lastRawYaw: number | null = null
    let smoothedYaw = 0

    const onOrientation = (e: DeviceOrientationEvent) => {
      if (typeof e.alpha === 'number') {
        if (baseAlpha === null) baseAlpha = e.alpha
        // Shortest signed yaw delta (-180..+180): rotating phone right decreases alpha, left increases alpha
        let delta = e.alpha - baseAlpha
        if (delta > 180) delta -= 360
        if (delta < -180) delta += 360

        let yawRight = -delta
        // Suppress single-frame magnetometer/gimbal-lock spikes near vertical hold
        if (lastRawYaw !== null) {
          const step = yawRight - lastRawYaw
          if (Math.abs(step) > 18) {
            yawRight = lastRawYaw + Math.sign(step) * 8
          }
        }
        lastRawYaw = yawRight

        // Softly follow if user turns past ±45deg so the beam never feels stuck at the edge
        if (yawRight > 45) {
          baseAlpha = (baseAlpha - (yawRight - 45) + 360) % 360
          yawRight = 45
          lastRawYaw = 45
        } else if (yawRight < -45) {
          baseAlpha = (baseAlpha - (yawRight + 45) + 360) % 360
          yawRight = -45
          lastRawYaw = -45
        }

        // Low-pass filter sensor jitter before handing to 60-120fps canvas interpolation
        smoothedYaw += (yawRight - smoothedYaw) * 0.28
        const clamped = Math.max(-38, Math.min(38, smoothedYaw))
        pointerXRef.current = 0.5 + (clamped / 38) * 0.48
      } else if (typeof e.gamma === 'number') {
        // Fallback for devices without yaw sensor
        smoothedYaw += (e.gamma - smoothedYaw) * 0.25
        const clamped = Math.max(-35, Math.min(35, smoothedYaw))
        pointerXRef.current = 0.5 + (clamped / 35) * 0.46
      }
    }

    window.addEventListener('deviceorientation', onOrientation, { passive: true })
    return () => {
      window.removeEventListener('deviceorientation', onOrientation)
    }
  }, [beamWide])

  useEffect(() => {
    const isDesktopPointer = window.matchMedia('(pointer: fine)').matches
    const t = isDesktopPointer ? window.setTimeout(() => inputRef.current?.focus(), 820) : null
    return () => {
      if (t !== null) window.clearTimeout(t)
      if (streamTimerRef.current !== null) {
        window.clearInterval(streamTimerRef.current)
      }
    }
  }, [])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
  }, [messages, status])

  const streamAnswer = (
    fullText: string,
    sources: RagSource[],
    mode: RagResponseMode,
    metrics?: RagMetrics,
    modelName?: string,
  ) => {
    const msgId = `a-${Date.now()}`
    setStatus('streaming')
    setMessages((prev) => [
      ...prev,
      { id: msgId, role: 'assistant', content: '', sources, mode, metrics, modelName },
    ])

    let cursor = 0
    const stepSize = Math.max(2, Math.ceil(fullText.length / 42))

    streamTimerRef.current = window.setInterval(() => {
      cursor = Math.min(fullText.length, cursor + stepSize)
      const slice = fullText.slice(0, cursor)

      setMessages((prev) =>
        prev.map((m) => (m.id === msgId ? { ...m, content: slice } : m)),
      )

      if (cursor >= fullText.length) {
        if (streamTimerRef.current !== null) {
          window.clearInterval(streamTimerRef.current)
          streamTimerRef.current = null
        }
        setStatus('idle')
      }
    }, 18)
  }

  const sendQuestion = useCallback(
    async (raw: string) => {
      const text = raw.trim()
      if (!text || status !== 'idle') return

      if (!beamWide) setBeamWide(true)
      setErrorMsg(null)

      const userMsg: ChatMessage = {
        id: `u-${Date.now()}`,
        role: 'user',
        content: text,
      }
      const nextHistory = [...messages, userMsg]
      setMessages(nextHistory)
      setStatus('retrieving')

      try {
        const result = await queryAlifRag(text, nextHistory, tone, config, secrets)
        streamAnswer(
          result.answer,
          result.sources,
          result.mode,
          result.metrics,
          result.keySlot?.model,
        )
      } catch (err) {
        setStatus('idle')
        setErrorMsg(err instanceof Error ? err.message : 'Failed to reach RAG endpoint.')
      }
    },
    [status, beamWide, messages, tone, config, secrets],
  )

  const handleFocusChange = useCallback((focused: boolean) => {
    inputFocusedRef.current = focused
  }, [])

  const handleReset = () => {
    if (streamTimerRef.current !== null) {
      window.clearInterval(streamTimerRef.current)
      streamTimerRef.current = null
    }
    setMessages([])
    setStatus('idle')
    setErrorMsg(null)
    if (window.matchMedia('(pointer: fine)').matches) {
      window.setTimeout(() => inputRef.current?.focus(), 60)
    }
  }

  return (
    <motion.div
      ref={containerRef}
      key="lighthouse-rag"
      onPointerMove={(e) => {
        if (e.pointerType === 'touch') return
        const rect = e.currentTarget.getBoundingClientRect()
        pointerXRef.current = (e.clientX - rect.left) / rect.width
        if (!beamWide) {
          const hit = isInsideIlluminatedBeam(e.clientX, e.clientY)
          setHoverNarrowBeam((prev) => (prev === hit ? prev : hit))
        }
      }}
      initial={{ clipPath: 'polygon(100% 0, 100% 0, 100% 0)' }}
      animate={{ clipPath: 'polygon(-100% 0, 100% 0, 100% 200%)' }}
      exit={{ clipPath: 'polygon(100% 0, 100% 0, 100% 0)' }}
      transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
      className="fixed inset-0 z-40 flex h-[100dvh] flex-col overflow-hidden bg-[#0B0B0B] text-[#0B0B0B]"
    >
      {/* Volumetric Golden Lighthouse Searchlight Backdrop */}
      <LighthouseBeamCanvas
        beamWide={beamWide}
        status={status}
        pointerXRef={pointerXRef}
        inputFocusedRef={inputFocusedRef}
        hasMessages={hasMessages}
        hoverNarrowBeam={hoverNarrowBeam}
        accentHex={accent}
        beamGeomRef={beamGeomRef}
      />

      {/* Minimal Top Bar: completely empty on welcome, plain text "New chat" only when chatting */}
      {hasMessages && beamWide && (
        <div className="relative z-20 mx-auto flex w-full max-w-2xl items-center justify-between px-4 pt-3 pr-16 sm:px-8 sm:pt-5 sm:pr-24">
          <button
            type="button"
            onClick={handleReset}
            className="font-mono-clean inline-flex min-h-[44px] cursor-pointer items-center text-xs font-medium text-[#0B0B0B]/80 transition-colors hover:text-[#0B0B0B]"
          >
            ← New chat
          </button>
        </div>
      )}

      {/* Illuminated Chat Arena framed inside the Golden Lighthouse Beam */}
      <div
        onClick={(e) => {
          if (!beamWide && isInsideIlluminatedBeam(e.clientX, e.clientY)) {
            openBeam()
          }
        }}
        className={`relative z-20 flex-1 overflow-y-auto px-4 pt-4 pb-5 sm:px-8 sm:pt-6 sm:pb-6 ${
          !beamWide && hoverNarrowBeam ? 'cursor-pointer' : ''
        }`}
      >
        <AnimatePresence mode="wait">
          {beamWide && (
            <motion.div
              key="wide-chat"
              initial={{ opacity: 0, y: 12 }}
              animate={{
                opacity: 1,
                y: 0,
                transition: {
                  duration: 0.36,
                  delay: hasToggledBeam ? 0.14 : 0.74,
                  ease: [0.22, 1, 0.36, 1],
                },
              }}
              exit={{
                opacity: 0,
                y: 6,
                transition: {
                  duration: 0.14,
                  delay: 0,
                  ease: [0.4, 0, 1, 1],
                },
              }}
              className="mx-auto flex min-h-full max-w-2xl flex-col"
            >
              {!hasMessages ? (
                /* Clean Centered Focus: Headline + Prominent Ask Bar + Lightweight Inline Prompts */
                <div className="my-auto flex w-full flex-col items-center pt-6 pb-6 text-center sm:pt-10 sm:pb-8">
                  <div
                    className="mb-3 rounded-full px-5 py-2 sm:mb-4 sm:px-10 sm:py-2.5"
                    style={{
                      background: `radial-gradient(ellipse at center, ${bloomMid} 0%, ${bloomEdge} 48%, ${bloomZero} 74%)`,
                    }}
                  >
                    <h1 className="text-[28px] font-bold tracking-[-0.035em] text-[#0B0B0B] [text-shadow:0_1px_18px_rgba(255,244,186,0.95)] sm:text-4xl">
                      {config.rag.headline || 'Ask Alif anything.'}
                    </h1>
                  </div>

                  <LighthouseComposer
                    centered
                    placeholder={config.rag.placeholder || 'Ask about Alif, projects, or stack...'}
                    disabled={status !== 'idle'}
                    tone={tone}
                    accent={accent}
                    inputRef={inputRef}
                    onToneChange={setTone}
                    onSend={sendQuestion}
                    onFocusChange={handleFocusChange}
                  />

                  {/* Minimal plain editorial prompt suggestions with comfortable mobile touch padding */}
                  {config.rag.starterPrompts.length > 0 && (
                    <div
                      className="mt-3 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 rounded-3xl px-4 py-2 sm:gap-x-5 sm:gap-y-2 sm:rounded-full sm:px-8"
                      style={{
                        background: `radial-gradient(ellipse at center, ${bloomEdge} 0%, ${mixRgb(accentRgb, [255, 255, 255], 0, 0.38)} 58%, ${bloomZero} 80%)`,
                      }}
                    >
                      {config.rag.starterPrompts.map((item, idx) => (
                        <button
                          key={`${item.label}-${idx}`}
                          type="button"
                          onClick={() => sendQuestion(item.query)}
                          className="group inline-flex min-h-[38px] cursor-pointer items-center gap-1 px-1 py-1 text-[13px] font-semibold text-[#0B0B0B]/88 transition-colors hover:text-[#0B0B0B] sm:min-h-0 sm:px-0 sm:py-0 sm:text-[13.5px]"
                        >
                          <span className="underline decoration-[#0B0B0B]/35 underline-offset-4 transition-colors group-hover:decoration-[#0B0B0B]">
                            {item.label}
                          </span>
                          <span className="font-mono-clean text-[11px] opacity-70 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:opacity-100">
                            →
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                <div className="space-y-4 pt-1 pb-4 sm:pt-2">
                  {messages.map((msg) => (
                    <motion.div
                      key={msg.id}
                      initial={{ opacity: 0, y: 10, scale: 0.98 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      transition={{ type: 'spring', stiffness: 380, damping: 28 }}
                      className="flex flex-col"
                    >
                      {msg.role === 'user' ? (
                        <div className="ml-auto max-w-[88%] rounded-2xl rounded-br-sm border border-[#0B0B0B]/15 bg-[#FFF9DC] px-3.5 py-2.5 text-[14.5px] font-medium leading-relaxed text-[#0B0B0B] shadow-sm sm:max-w-[82%] sm:px-4">
                          {msg.content}
                        </div>
                      ) : (
                        <div className="max-w-[96%] rounded-2xl rounded-bl-sm bg-[#0E0E0D]/95 px-4 py-3.5 text-[#F2F2F0] shadow-xl sm:max-w-[92%] sm:px-5 sm:py-4">
                          <div className="whitespace-pre-line text-[14.5px] leading-relaxed text-[#EAEAE6]">
                            {msg.content}
                            {status === 'streaming' &&
                              msg.id === messages[messages.length - 1]?.id && (
                                <span className="ml-1 inline-block h-4 w-1.5 animate-pulse rounded-xs bg-[#F7C927] align-middle" />
                              )}
                          </div>

                          {((msg.sources && msg.sources.length > 0) ||
                            (msg.metrics &&
                              (msg.mode === 'live-rag' || msg.mode === 'local-preview'))) && (
                            <div className="mt-3.5 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t border-white/10 pt-2.5 font-mono-clean text-[11px]">
                              <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                                {msg.sources && msg.sources.length > 0 && (
                                  <>
                                    <span className="text-[#787872]">Sources</span>
                                    {msg.sources.map((src) =>
                                      src.panel ? (
                                        <button
                                          key={src.id}
                                          type="button"
                                          onClick={() => {
                                            onClose()
                                            onOpenPanel(src.panel!)
                                          }}
                                          className="inline-flex min-h-[32px] cursor-pointer items-center text-[#F7C927] underline decoration-[#F7C927]/35 underline-offset-4 transition-colors hover:decoration-[#F7C927] sm:min-h-0"
                                        >
                                          {src.label} ↗
                                        </button>
                                      ) : (
                                        <span key={src.id} className="text-[#8C8C88]">
                                          {src.label}
                                        </span>
                                      ),
                                    )}
                                  </>
                                )}
                              </div>
                              {msg.metrics &&
                                (msg.mode === 'live-rag' || msg.mode === 'local-preview') && (
                                  <span className="text-[#9A9A94]">
                                    {msg.modelName ? `${msg.modelName} · ` : ''}
                                    {msg.metrics.latencyMs >= 1000
                                      ? `${(msg.metrics.latencyMs / 1000).toFixed(2)}s`
                                      : `${msg.metrics.latencyMs}ms`}{' '}
                                    ·{' '}
                                    <span className="text-[#E2E2DE]">
                                      {msg.metrics.tokensPerSec} tok/s
                                    </span>
                                  </span>
                                )}
                            </div>
                          )}
                        </div>
                      )}
                    </motion.div>
                  ))}

                  {status === 'retrieving' && (
                    <div className="inline-flex w-fit items-center gap-2.5 rounded-2xl bg-[#0E0E0D]/92 px-4 py-3 font-mono-clean text-xs text-[#F7C927] shadow-lg">
                      <span className="flex gap-1">
                        {[0, 1, 2].map((d) => (
                          <motion.span
                            key={d}
                            animate={{ y: [0, -4, 0] }}
                            transition={{ duration: 0.55, repeat: Infinity, delay: d * 0.12 }}
                            className="h-1.5 w-1.5 rounded-full bg-[#F7C927]"
                          />
                        ))}
                      </span>
                      <span>Searching notes...</span>
                    </div>
                  )}

                  {errorMsg && (
                    <div className="rounded-xl bg-[#0E0E0D] px-4 py-3 font-mono-clean text-xs text-[#F7C927]">
                      {errorMsg}
                    </div>
                  )}

                  <div ref={bottomRef} />
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Bottom Dark Horizon Pedestal: Center Lighthouse Crest (+ docked Ask Bar only when chatting!) */}
      <div
        className={`relative z-30 flex flex-col items-center px-4 sm:px-8 ${
          hasMessages
            ? 'pt-1 pb-[max(1.25rem,env(safe-area-inset-bottom))]'
            : 'pt-1 pb-[max(1.5rem,env(safe-area-inset-bottom))]'
        }`}
      >
        <motion.button
          type="button"
          onClick={toggleBeam}
          whileHover={{ scale: 1.12 }}
          whileTap={{ scale: 0.92 }}
          title={beamWide ? 'Focus lighthouse beam narrow' : 'Open lighthouse beam wide'}
          aria-label="Toggle lighthouse searchlight beam width"
          style={{
            color: accent,
            borderColor: mixRgb(accentRgb, [0, 0, 0], 0, 0.38),
            boxShadow: `0 0 24px ${mixRgb(accentRgb, [0, 0, 0], 0, 0.28)}`,
          }}
          className={`flex h-12 w-12 cursor-pointer items-center justify-center rounded-full border bg-[#0B0B0B] transition-colors ${
            hasMessages ? 'mb-3' : ''
          }`}
        >
          {/* Architectural Fine-Lineart Lighthouse SVG Crest */}
          <svg
            viewBox="0 0 28 28"
            className="h-6 w-6"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.35"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M14 2.5V5" />
            <path d="M10.5 8.5C11 6.2 12.4 5 14 5C15.6 5 17 6.2 17.5 8.5H10.5Z" />
            <rect x="11.2" y="8.5" width="5.6" height="4.2" />
            <circle cx="14" cy="10.6" r="1" fill="#FFF7C2" stroke="none" />
            <path d="M8.5 9.6L4.5 8.4M8.5 11.4L4.5 12.6M19.5 9.6L23.5 8.4M19.5 11.4L23.5 12.6" />
            <path d="M9.5 12.7H18.5" />
            <path d="M11 12.7L9.4 23.5H18.6L17 12.7" />
            <path d="M10.4 16.6H17.6M10 19.6H18" strokeOpacity="0.6" />
            <path d="M12.8 23.5V21.3C12.8 20.6 13.3 20.2 14 20.2C14.7 20.2 15.2 20.6 15.2 21.3V23.5" />
          </svg>
        </motion.button>

        {/* Docked Ask Bar appears here once conversation starts */}
        {hasMessages && (
          <LighthouseComposer
            centered={false}
            placeholder={config.rag.placeholder || 'Ask about Alif, projects, or stack...'}
            disabled={status !== 'idle'}
            tone={tone}
            accent={accent}
            inputRef={inputRef}
            onToneChange={setTone}
            onSend={sendQuestion}
            onFocusChange={handleFocusChange}
          />
        )}
      </div>
    </motion.div>
  )
}

