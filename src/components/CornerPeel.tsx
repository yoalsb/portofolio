import { motion } from 'motion/react'
import { useEffect, useState } from 'react'
import { usePortfolio } from '../hooks/usePortfolio'

interface CornerPeelProps {
  active: boolean
  onToggle: () => void
}

export function CornerPeel({ active, onToggle }: CornerPeelProps) {
  const { config } = usePortfolio()
  const accent = config.appearance.accentHex || '#F7C927'
  const [hovered, setHovered] = useState(false)
  const [isMobile, setIsMobile] = useState(false)

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 639px)')
    const sync = () => setIsMobile(mq.matches)
    sync()
    mq.addEventListener('change', sync)
    return () => mq.removeEventListener('change', sync)
  }, [])

  const baseSize = isMobile ? 56 : 78
  const hoverSize = isMobile ? 64 : 114
  const size = hovered ? hoverSize : baseSize
  const hitBox = isMobile ? 68 : 124

  return (
    <button
      type="button"
      onClick={onToggle}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      aria-label={active ? 'Close lighthouse chat' : 'Peel corner to open lighthouse chat'}
      title={active ? 'Return to portfolio (ESC)' : 'Ask Me (⌘K)'}
      className="fixed top-0 right-0 z-50 cursor-pointer overflow-hidden focus:outline-none"
      style={{ width: hitBox, height: hitBox }}
    >
      {/* Revealed Layer Underneath the Peeled Corner (inspired by ryo.lu) */}
      <motion.div
        animate={{ width: size, height: size }}
        transition={{ type: 'spring', stiffness: 360, damping: 28 }}
        className="absolute top-0 right-0 overflow-hidden"
        style={{
          clipPath: 'polygon(0 0, 100% 0, 100% 100%)',
          background: active
            ? '#0B0B0B'
            : `linear-gradient(135deg, ${accent} 0%, color-mix(in srgb, ${accent} 82%, #000) 68%, color-mix(in srgb, ${accent} 58%, #000) 100%)`,
        }}
      >
        <div
          className={`absolute flex items-center justify-center ${
            isMobile ? 'top-1.5 right-1.5' : 'top-2.5 right-2.5'
          }`}
          style={{ color: active ? accent : '#0B0B0B' }}
        >
          {active ? (
            <svg
              viewBox="0 0 18 18"
              className={isMobile ? 'h-3.5 w-3.5' : 'h-4 w-4'}
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <path d="M4.5 4.5L13.5 13.5M13.5 4.5L4.5 13.5" />
            </svg>
          ) : (
            <svg
              viewBox="0 0 28 28"
              className={isMobile ? 'h-4 w-4' : 'h-5 w-5'}
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M14 2.5V5" />
              <path d="M10.5 8.5C11 6.2 12.4 5 14 5C15.6 5 17 6.2 17.5 8.5H10.5Z" />
              <rect x="11.2" y="8.5" width="5.6" height="4.2" />
              <circle cx="14" cy="10.6" r="1.1" fill="currentColor" stroke="none" />
              <path d="M8.5 9.6L4.5 8.4M8.5 11.4L4.5 12.6M19.5 9.6L23.5 8.4M19.5 11.4L23.5 12.6" />
              <path d="M9.5 12.7H18.5" />
              <path d="M11 12.7L9.4 23.5H18.6L17 12.7" />
              <path d="M10.4 16.6H17.6M10 19.6H18" strokeOpacity="0.55" />
            </svg>
          )}
        </div>
      </motion.div>

      {/* Physical Folded Dark Page Flap Casting Shadow */}
      <motion.div
        animate={{ width: size, height: size }}
        transition={{ type: 'spring', stiffness: 360, damping: 28 }}
        className="pointer-events-none absolute top-0 right-0"
        style={{
          clipPath: 'polygon(0 0, 0 100%, 100% 100%)',
          background: active
            ? 'linear-gradient(45deg, #232322 0%, #151514 55%, #0D0D0D 100%)'
            : 'linear-gradient(45deg, #2E2E2C 0%, #191918 48%, #0E0E0E 100%)',
          boxShadow: '-6px 6px 18px rgba(0, 0, 0, 0.65)',
        }}
      />
    </button>
  )
}
