import { motion, useScroll, useTransform } from 'motion/react'
import { useEffect, useRef } from 'react'
import { usePortfolio } from '../hooks/usePortfolio'

interface IntroWordmarkProps {
  onScrollToGrid: () => void
}

export function IntroWordmark({ onScrollToGrid }: IntroWordmarkProps) {
  const { config } = usePortfolio()
  const line1 = (config.owner.wordmarkLine1 || 'alif').split('')
  const line2 = (config.owner.wordmarkLine2 || 'baha').split('')
  const showWaveField = config.appearance.showWaveField

  const sectionRef = useRef<HTMLElement | null>(null)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const pointerRef = useRef({ x: 0.5, y: 0.5, tx: 0.5, ty: 0.5, active: false })

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start start', 'end start'],
  })

  const scale = useTransform(scrollYProgress, [0, 1], [1, 0.9])
  const opacity = useTransform(scrollYProgress, [0, 0.85], [1, 0.12])
  const y = useTransform(scrollYProgress, [0, 1], [0, -44])

  useEffect(() => {
    if (!showWaveField) return
    const canvas = canvasRef.current
    const section = sectionRef.current
    if (!canvas || !section) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      const rect = section.getBoundingClientRect()
      canvas.width = Math.floor(rect.width * dpr)
      canvas.height = Math.floor(rect.height * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }

    resize()
    window.addEventListener('resize', resize)

    // Pause animation automatically when scrolled out of Screen 1 to keep CPU/GPU ice-cold
    let isVisible = true
    const observer = new IntersectionObserver(
      ([entry]) => {
        isVisible = entry.isIntersecting
      },
      { threshold: 0.02 },
    )
    observer.observe(section)

    let rafId = 0
    const render = (now: number) => {
      rafId = window.requestAnimationFrame(render)
      if (!isVisible) return

      const rect = section.getBoundingClientRect()
      const W = rect.width
      const H = rect.height
      const t = reducedMotion ? 0 : now * 0.00055

      // Smooth pointer interpolation
      const p = pointerRef.current
      p.x += (p.tx - p.x) * 0.06
      p.y += (p.ty - p.y) * 0.06

      ctx.clearRect(0, 0, W, H)

      // Architectural monochrome topographic wave ribbons (lighter line count on phone for crisp 60fps spacing)
      const lines = W < 640 ? 22 : 30
      const cols = Math.min(110, Math.max(48, Math.floor(W / 14)))
      const topPad = H * 0.14
      const spanH = H * 0.72
      const mx = p.x * W
      const my = p.y * H
      const rippleRadius = Math.min(240, W * 0.48)

      for (let i = 0; i < lines; i++) {
        const rowFrac = i / (lines - 1)
        const baseY = topPad + rowFrac * spanH

        // Stronger relief near the middle, fading gently toward top/bottom edges
        const verticalBell = Math.sin(rowFrac * Math.PI)
        const alpha = 0.035 + verticalBell * verticalBell * 0.17

        ctx.beginPath()
        for (let c = 0; c <= cols; c++) {
          const xFrac = c / cols
          const x = xFrac * W

          // Smooth horizontal envelope so waves dissolve cleanly at left/right edges
          const horizBell = Math.pow(Math.sin(xFrac * Math.PI), 1.35)

          // Layered trigonometric interference field (organic, hypnotic idle drift)
          const w1 = Math.sin(xFrac * 5.2 + t * 1.4 + rowFrac * 3.8)
          const w2 = Math.cos(xFrac * 9.6 - t * 1.05 + rowFrac * 5.2) * 0.45
          const w3 = Math.sin((xFrac - rowFrac) * 7.4 + t * 0.85) * 0.35
          const ridge = Math.sin(t * 0.9 + rowFrac * Math.PI * 2) * 0.5 + 0.5

          let dispY = (w1 + w2 + w3) * (16 + ridge * 14) * verticalBell * horizBell

          // Subtle gravitational ripple when user moves cursor or drags touch over Screen 1
          if (p.active && !reducedMotion) {
            const dx = x - mx
            const dy = baseY - my
            const dist = Math.hypot(dx, dy)
            if (dist < rippleRadius) {
              const influence = Math.pow(1 - dist / rippleRadius, 2)
              dispY += Math.sin(dist * 0.045 - t * 6) * 20 * influence - influence * 14
            }
          }

          const yPos = baseY + dispY
          if (c === 0) ctx.moveTo(x, yPos)
          else ctx.lineTo(x, yPos)
        }

        ctx.strokeStyle = `rgba(242, 242, 240, ${alpha.toFixed(3)})`
        ctx.lineWidth = i % 5 === 0 ? 1.15 : 0.75
        ctx.stroke()
      }

      // Soft radial obsidian vignette so center wordmark stays razor-legible & edges melt into #0B0B0B
      const rad = ctx.createRadialGradient(W * 0.5, H * 0.5, Math.min(W, H) * 0.14, W * 0.5, H * 0.5, Math.max(W, H) * 0.62)
      rad.addColorStop(0, 'rgba(11, 11, 11, 0.38)')
      rad.addColorStop(0.65, 'rgba(11, 11, 11, 0.15)')
      rad.addColorStop(1, 'rgba(11, 11, 11, 0.92)')
      ctx.fillStyle = rad
      ctx.fillRect(0, 0, W, H)
    }

    rafId = window.requestAnimationFrame(render)
    return () => {
      window.cancelAnimationFrame(rafId)
      window.removeEventListener('resize', resize)
      observer.disconnect()
    }
  }, [showWaveField])

  return (
    <section
      ref={sectionRef}
      onClick={onScrollToGrid}
      onPointerDown={(e) => {
        const rect = e.currentTarget.getBoundingClientRect()
        pointerRef.current.tx = (e.clientX - rect.left) / rect.width
        pointerRef.current.ty = (e.clientY - rect.top) / rect.height
        pointerRef.current.active = true
      }}
      onPointerMove={(e) => {
        const rect = e.currentTarget.getBoundingClientRect()
        pointerRef.current.tx = (e.clientX - rect.left) / rect.width
        pointerRef.current.ty = (e.clientY - rect.top) / rect.height
        pointerRef.current.active = true
      }}
      onPointerUp={() => {
        pointerRef.current.active = false
      }}
      onPointerCancel={() => {
        pointerRef.current.active = false
      }}
      onPointerLeave={() => {
        pointerRef.current.active = false
      }}
      className="relative flex h-[100dvh] min-h-[520px] w-full cursor-pointer snap-start items-center justify-center overflow-hidden bg-[#0B0B0B] px-6 select-none"
      aria-label={`${config.owner.fullName} - scroll down or tap to enter`}
    >
      {/* 60fps Monochrome Topographic Wave Field Canvas */}
      {showWaveField && (
        <canvas
          ref={canvasRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full"
        />
      )}

      {/* Monumental Stacked Wordmark with Crisp Staggered Masked Reveal */}
      <motion.div
        style={{ scale, opacity, y }}
        className="relative z-10 flex flex-col text-left text-[clamp(62px,16vw,184px)] font-medium leading-[0.86] tracking-[-0.05em] text-[#F2F2F0] will-change-transform"
      >
        <div className="-mr-[0.1em] flex overflow-hidden pt-[0.04em] pr-[0.1em] pb-[0.1em]">
          {line1.map((char, idx) => (
            <motion.span
              key={`l1-${idx}-${char}`}
              initial={{ y: '108%', opacity: 0 }}
              animate={{ y: '0%', opacity: 1 }}
              transition={{
                duration: 0.72,
                delay: idx * 0.055,
                ease: [0.22, 1, 0.36, 1],
              }}
              className="inline-block"
            >
              {char === ' ' ? '\u00A0' : char}
            </motion.span>
          ))}
        </div>
        <div className="-mt-[0.08em] -mr-[0.1em] flex overflow-hidden pt-[0.04em] pr-[0.1em] pb-[0.12em]">
          {line2.map((char, idx) => (
            <motion.span
              key={`l2-${idx}-${char}`}
              initial={{ y: '108%', opacity: 0 }}
              animate={{ y: '0%', opacity: 1 }}
              transition={{
                duration: 0.72,
                delay: 0.16 + idx * 0.055,
                ease: [0.22, 1, 0.36, 1],
              }}
              className="inline-block"
            >
              {char === ' ' ? '\u00A0' : char}
            </motion.span>
          ))}
        </div>
      </motion.div>

      {/* Whisper-quiet hairline vertical scroll pulse (zero text needed) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-7 left-1/2 z-10 h-9 w-[1px] -translate-x-1/2 overflow-hidden bg-white/15"
      >
        <motion.div
          animate={{ y: ['-100%', '220%'] }}
          transition={{ duration: 2.2, repeat: Infinity, ease: [0.45, 0, 0.55, 1] }}
          className="h-4 w-full bg-[#F2F2F0]"
        />
      </div>
    </section>
  )
}
