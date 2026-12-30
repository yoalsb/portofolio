import { AnimatePresence, motion } from 'motion/react'
import { memo, useEffect, useRef, useState } from 'react'
import type { CatCoat } from '../context/portfolioStore'

interface CatPetProps {
  coat: CatCoat
  accentHex: string
}

interface CoatPalette {
  body: string
  shade: string
  outline: string
  belly: string
  earIn: string
  eye: string
  collar: string
  stripe: string
}

const COATS: Record<CatCoat, CoatPalette> = {
  tux: {
    body: '#222220',
    shade: '#141413',
    outline: '#565650',
    belly: '#F2F2F0',
    earIn: '#E8A4A4',
    eye: '#F7C927',
    collar: '#F7C927',
    stripe: '#32322E',
  },
  cream: {
    body: '#F2F2F0',
    shade: '#CFCFC8',
    outline: '#8C8C84',
    belly: '#FFFFFF',
    earIn: '#EFA9A9',
    eye: '#181816',
    collar: '#F7C927',
    stripe: '#D8D6CE',
  },
  ginger: {
    body: '#E8924A',
    shade: '#C6702B',
    outline: '#8A4816',
    belly: '#FFF2DC',
    earIn: '#F3B4A4',
    eye: '#1E1A14',
    collar: '#F7C927',
    stripe: '#B85D1F',
  },
}

// Compact chubby 22x16 side-profile 4-legged pixel cat sprites (facing RIGHT)
const SPRITE_WALK_1 = [
  '......................',
  '.............oo...oo..',
  '..oo........obpo.opbo.',
  '.obbo.......obbboobbo.',
  '..oboo.....obbbbbbbbo.',
  '...obo.....obbebbbbeo.',
  '...obo.....obbbbpbbbo.',
  '...oboooooo.owwwwwwo..',
  '...obbbdbbbooccccccoo.',
  '...obbbbdbbdbbbbbbbbo.',
  '...obbbbbbbbbbbbbbbbo.',
  '...obbbbbbbbbbbbbbbbo.',
  '...obbo.swo.obbo.swo..',
  '..owwo..owo.owwo.owo..',
  '..ooo....o..ooo...o...',
  '......................',
]

const SPRITE_WALK_2 = [
  '......................',
  '.............oo...oo..',
  '............obpo.opbo.',
  '..oo........obbboobbo.',
  '.obbo......obbbbbbbbo.',
  '..oboo.....obbebbbbeo.',
  '...obo.....obbbbpbbbo.',
  '...oboooooo.owwwwwwo..',
  '...obbbdbbbooccccccoo.',
  '...obbbbdbbdbbbbbbbbo.',
  '...obbbbbbbbbbbbbbbbo.',
  '...obbbbbbbbbbbbbbbbo.',
  '...swo.obbo.swo.obbo..',
  '...owo.owwo.owo.owwo..',
  '....o..ooo...o..ooo...',
  '......................',
]

const SPRITE_SIT = [
  '......................',
  '............oo...oo...',
  '...........obpo.opbo..',
  '...........obbboobbo..',
  '..........obbbbbbbbo..',
  '..........obbebbbbeo..',
  '..........obbbbpbbbo..',
  '...........owwwwwwo...',
  '..........occcccccoo..',
  '.oo......obbbbbbbbbbo.',
  'obbo....obbbbdbbbwbbo.',
  '.oboo..obbbbbbbbbwbbo.',
  '..obo.obbbbbdbbbbwbbo.',
  '..oboobbbbbbbbbbbwbbo.',
  '..obbbbwwbbbbbbwwbbo..',
  '...ooowwo...oowwooo...',
]

const SPRITE_BLINK = SPRITE_SIT.map((r, i) => (i === 5 ? '..........obbobbbbbo..' : r))

const SPRITE_HAPPY_1 = [
  '......................',
  '............oo...oo...',
  '...........obpo.opbo..',
  '...........obbboobbo.o',
  '..........obbbbbbbbowo',
  '..........obeebbbeeo.o',
  '..........obbbbpbbbobo',
  '.oo........owwwwwwoobo',
  'obbo......occcccccobbo',
  '.oboo....obbbbbbbbbbo.',
  '..oboo..obbbbdbbbwbbo.',
  '...obo.obbbbbbbbbwbbo.',
  '...oboobbbbbdbbbbwbbo.',
  '...obbbbbbbbbbbbbwbbo.',
  '...obbbbwwbbbbbbwwbo..',
  '....ooowwo...oowwoo...',
]

const SPRITE_HAPPY_2 = [
  '......................',
  '............oo...oo...',
  '...........obpo.opbo..',
  '...........obbboobbo.o',
  '..........obbbbbbbbobo',
  '..........obeebbbeeo.o',
  '..........obbbbpbbbobo',
  '...........owwwwwwoobo',
  '.oo.......occcccccobbo',
  'obbo.....obbbbbbbbbbo.',
  '.oboo...obbbbdbbbwbbo.',
  '..obo..obbbbbbbbbwbbo.',
  '..oboobbbbbbdbbbbwbbo.',
  '...obbbbbbbbbbbbbwbbo.',
  '...obbbbwwbbbbbbwwbo..',
  '....ooowwo...oowwoo...',
]

const SPRITE_JUMP = [
  '......................',
  '.............oo...oo..',
  '............obpo.opbo.',
  '..oo........obbboobbo.',
  '.obbo......obbbbbbbbo.',
  '..oboo.....obbebbbbeo.',
  '...obooooo.obbbbpbbbo.',
  '...obbdbooo.owwwwwwo..',
  '...obbbdbbbooccccccoo.',
  '...obbbbbbbbbbbbbbbbo.',
  '..owwoobbbbbbbbbowwo..',
  '.owwo.swo...swo..owwo.',
  '..oo...o.....o....oo..',
  '......................',
  '......................',
  '......................',
]

const SPRITE_SLEEP_1 = [
  '......................',
  '......................',
  '......................',
  '......................',
  '......................',
  '......................',
  '......................',
  '.............oo...oo..',
  '...oooooooo.obpo.opbo.',
  '.oobbbdbbboobbboobbo..',
  'obbbbbdbbbdbbbbbbbbo..',
  'obbbbdbbbbdobbbbbobo..',
  'obbbbbbbbbbobbbpbbbo..',
  '.obbbwbbbbbwwbbbbwo...',
  '..oooooooooooooooo....',
  '......................',
]

const SPRITE_SLEEP_2 = [
  '......................',
  '......................',
  '......................',
  '......................',
  '......................',
  '......................',
  '......................',
  '......................',
  '...oooooooo..oo...oo..',
  '.oobbbdbbbo.obpo.opbo.',
  'obbbbbdbbbboobbboobbo.',
  'obbbbdbbbbdobbbbbobo..',
  'obbbbbbbbbbobbbpbbbo..',
  '.obbbwbbbbbwwbbbbwo...',
  '..oooooooooooooooo....',
  '......................',
]

const SPRITE_CARRIED_1 = [
  '........oo...oo.......',
  '.......obpo.opbo......',
  '.......obbboobbo......',
  '......obbbbbbbbbo.....',
  '......obbebbbbebo.....',
  '......obbbbpbbbbo.....',
  '.......owwwwwwo.......',
  '......occcccccoo......',
  '.....obbbwwwwbbbo.....',
  '....oobbbwwwwbbboo....',
  '...owwobbbdbbbbowwo...',
  '....oobbbbbbbbbboo....',
  '.....obbbbdbbbbbo.....',
  '.....obwo.ob.owbo.....',
  '....owo...oo...owo....',
  '.....o..........o.....',
]

const SPRITE_CARRIED_2 = [
  '........oo...oo.......',
  '.......obpo.opbo......',
  '.......obbboobbo......',
  '......obbbbbbbbbo.....',
  '......obeebbbbeeo.....',
  '......obbbbpbbbbo.....',
  '.......owwwwwwo.......',
  '......occcccccoo......',
  '.....obbbwwwwbbbo.....',
  '....oobbbwwwwbbboo....',
  '...owwobbbdbbbbowwo...',
  '....oobbbbbbbbbboo....',
  '.....obbbbdbbbbbo.....',
  '......obwo..owbo......',
  '......owo.oo.owo......',
  '.......o..oo..o.......',
]

type PetState = 'walk' | 'sit' | 'sleep' | 'jump' | 'pet' | 'carried' | 'falling'

interface Particle {
  x: number
  y: number
  vx: number
  vy: number
  life: number
  maxLife: number
  kind: 'zzz' | 'heart' | 'star' | 'dust'
  char?: string
}

const BOX_W = 104
const BOX_H = 100
const PX = 3 // Crisp integer pixel scale (22*3 = 66px wide, 16*3 = 48px tall)
const GROUND_Y = BOX_H - 6
const GRAVITY = 1280

function PixelCatBox({
  open,
  highlighted,
  accentHex,
}: {
  open: boolean
  highlighted: boolean
  accentHex: string
}) {
  return (
    <svg
      viewBox="0 0 24 18"
      className="h-[52px] w-[70px] transition-transform duration-200"
      style={{
        transform: highlighted ? 'scale(1.08)' : 'scale(1)',
        filter: highlighted ? `drop-shadow(0 0 10px ${accentHex}66)` : 'drop-shadow(0 8px 18px rgba(0,0,0,0.65))',
      }}
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      {open ? (
        <>
          {/* Left open cardboard flap */}
          <rect x="0" y="3" width="5" height="2" fill="#3E2918" />
          <rect x="1" y="4" width="4" height="3" fill="#E2B684" />
          <rect x="0" y="5" width="1" height="2" fill="#3E2918" />
          {/* Right open cardboard flap */}
          <rect x="19" y="3" width="5" height="2" fill="#3E2918" />
          <rect x="19" y="4" width="4" height="3" fill="#D4A26E" />
          <rect x="23" y="5" width="1" height="2" fill="#3E2918" />
          {/* Back inner lip */}
          <rect x="3" y="4" width="18" height="1" fill="#3E2918" />
          <rect x="4" y="5" width="16" height="2" fill="#2A1C12" />
          {/* Subtle yellow rim cue when cat is hovering over box */}
          {highlighted && <rect x="4" y="6" width="16" height="1" fill={accentHex} opacity="0.85" />}
        </>
      ) : (
        <>
          {/* Closed flat top lid with packing tape */}
          <rect x="3" y="5" width="18" height="1" fill="#3E2918" />
          <rect x="4" y="6" width="16" height="2" fill="#E2B684" />
          <rect x="10" y="6" width="4" height="2" fill="#F2DEC4" />
        </>
      )}

      {/* Main box body outline */}
      <rect x="3" y="7" width="18" height="10" fill="#3E2918" />
      {/* Front face */}
      <rect x="4" y="8" width="12" height="8" fill="#C28C54" />
      {/* Right shaded side */}
      <rect x="16" y="8" width="4" height="8" fill="#9A6838" />
      {/* Packing tape stripe down the front */}
      <rect x="9" y="8" width="2" height="3" fill="#F2DEC4" opacity="0.85" />
      {/* Subtle cute pixel heart/paw mark on front corner */}
      <rect x="5" y="13" width="2" height="1" fill="#8C5B2E" />
      <rect x="6" y="12" width="1" height="1" fill="#8C5B2E" />
      {/* Bottom highlight rim */}
      <rect x="4" y="15" width="12" height="1" fill="#A97440" />
    </svg>
  )
}

export const CatPet = memo(function CatPet({ coat, accentHex }: CatPetProps) {
  const wrapRef = useRef<HTMLDivElement | null>(null)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const hitRef = useRef<HTMLButtonElement | null>(null)
  const boxRef = useRef<HTMLDivElement | null>(null)
  const configRef = useRef({ coat, accentHex })
  const [dragging, setDragging] = useState(false)
  const [overBox, setOverBox] = useState(false)
  const [boxPhase, setBoxPhase] = useState<'idle' | 'closing' | 'hidden'>('idle')
  const hiddenRef = useRef(false)
  const overBoxRef = useRef(false)

  const dragRef = useRef<{
    pointerId: number | null
    pointerType: string
    downX: number
    downY: number
    lastX: number
    lastY: number
    lastTime: number
    holdTimer: number | null
    carrying: boolean
  }>({
    pointerId: null,
    pointerType: 'mouse',
    downX: 0,
    downY: 0,
    lastX: 0,
    lastY: 0,
    lastTime: 0,
    holdTimer: null,
    carrying: false,
  })

  const stateRef = useRef<{
    x: number
    y: number // Height upward above floor (0 = on floor)
    vx: number
    vy: number
    dir: 1 | -1
    mode: PetState
    modeTimer: number
    idleTime: number
    jumpT: number
    squashTimer: number
    zzzTimer: number
    swayAngle: number
    particles: Particle[]
  }>({
    x: 40,
    y: 0,
    vx: 0,
    vy: 0,
    dir: 1,
    mode: 'walk',
    modeTimer: 5.5,
    idleTime: 0,
    jumpT: 0,
    squashTimer: 0,
    zzzTimer: 0,
    swayAngle: 0,
    particles: [],
  })

  useEffect(() => {
    configRef.current = { coat, accentHex }
  }, [coat, accentHex])

  useEffect(() => {
    if (boxPhase !== 'idle') return
    const wrap = wrapRef.current
    const canvas = canvasRef.current
    if (!wrap || !canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    canvas.width = Math.floor(BOX_W * dpr)
    canvas.height = Math.floor(BOX_H * dpr)
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.imageSmoothingEnabled = false

    const dragState = dragRef.current
    const getMaxX = () =>
      Math.max(0, (document.documentElement.clientWidth || window.innerWidth) - BOX_W)
    const getMaxY = () => Math.max(0, window.innerHeight - BOX_H)
    const edgePad = () => (window.innerWidth < 640 ? 4 : 12)
    stateRef.current.x = Math.min(getMaxX(), Math.max(edgePad(), window.innerWidth * 0.14))
    if (reduced) {
      stateRef.current.mode = 'sit'
      stateRef.current.modeTimer = 9999
    }

    const wakeUp = () => {
      const s = stateRef.current
      s.idleTime = 0
      if (s.mode === 'sleep') {
        s.mode = 'sit'
        s.modeTimer = 2.4
      }
    }

    window.addEventListener('pointerdown', wakeUp, { passive: true })
    window.addEventListener('scroll', wakeUp, { passive: true })

    const spawnParticles = (kind: Particle['kind'], count = 1) => {
      const s = stateRef.current
      for (let i = 0; i < count; i++) {
        if (kind === 'zzz') {
          s.particles.push({
            x: BOX_W * 0.5 + s.dir * 12 + (Math.random() - 0.5) * 6,
            y: GROUND_Y - 30,
            vx: 6 + Math.random() * 6,
            vy: -18 - Math.random() * 8,
            life: 0,
            maxLife: 1.4,
            kind: 'zzz',
            char: Math.random() > 0.45 ? 'z' : 'Z',
          })
        } else if (kind === 'heart' || kind === 'star') {
          const ang = -Math.PI * 0.2 - Math.random() * Math.PI * 0.6
          const spd = 22 + Math.random() * 24
          s.particles.push({
            x: BOX_W * 0.5 + (Math.random() - 0.5) * 20,
            y: GROUND_Y - 36,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd,
            life: 0,
            maxLife: 0.85,
            kind,
          })
        } else {
          s.particles.push({
            x: BOX_W * 0.5 + (Math.random() - 0.5) * 20,
            y: GROUND_Y - 1,
            vx: (Math.random() - 0.5) * 42,
            vy: -8 - Math.random() * 18,
            life: 0,
            maxLife: 0.42,
            kind: 'dust',
          })
        }
      }
    }

    const drawSprite = (
      grid: string[],
      cx: number,
      bottomY: number,
      dir: 1 | -1,
      palette: CoatPalette,
      sx = 1,
      sy = 1,
      angle = 0,
      pivotOffsetFromBottom = 0,
    ) => {
      const cols = grid[0].length
      const rows = grid.length
      const drawW = cols * PX
      const drawH = rows * PX
      const colorMap: Record<string, string> = {
        o: palette.outline,
        b: palette.body,
        d: palette.stripe,
        s: palette.shade,
        w: palette.belly,
        p: palette.earIn,
        e: palette.eye,
        c: palette.collar,
      }
      ctx.save()
      ctx.translate(Math.round(cx), Math.round(bottomY - pivotOffsetFromBottom))
      if (angle !== 0) ctx.rotate(angle)
      ctx.scale(dir * sx, sy)
      ctx.translate(-Math.round(drawW / 2), -drawH + pivotOffsetFromBottom)
      for (let r = 0; r < rows; r++) {
        const line = grid[r]
        for (let c = 0; c < cols; c++) {
          const ch = line[c]
          if (ch === '.') continue
          ctx.fillStyle = colorMap[ch] || palette.body
          ctx.fillRect(c * PX, r * PX, PX, PX)
        }
      }
      ctx.restore()
    }

    let rafId = 0
    let lastNow = performance.now()
    let lastDraw = 0

    const tick = (now: number) => {
      if (hiddenRef.current) {
        ctx.clearRect(0, 0, BOX_W, BOX_H)
        return
      }
      rafId = window.requestAnimationFrame(tick)
      const dt = Math.min(0.05, Math.max(0.001, (now - lastNow) / 1000))
      lastNow = now

      const s = stateRef.current
      const maxX = getMaxX()
      const maxY = getMaxY()
      s.idleTime += dt
      s.modeTimer -= dt

      if (s.squashTimer > 0) {
        s.squashTimer = Math.max(0, s.squashTimer - dt)
      }

      // Autonomous state transitions only when grounded & not being held
      if (
        !reduced &&
        s.mode !== 'pet' &&
        s.mode !== 'jump' &&
        s.mode !== 'carried' &&
        s.mode !== 'falling'
      ) {
        if (s.idleTime > 26 && s.mode !== 'sleep') {
          s.mode = 'sleep'
          s.modeTimer = 999
          s.zzzTimer = 0.2
        } else if (s.modeTimer <= 0 && s.mode !== 'sleep') {
          const roll = Math.random()
          if (s.mode === 'walk') {
            if (roll < 0.16) {
              s.mode = 'jump'
              s.jumpT = 0
              s.modeTimer = 0.85
            } else {
              s.mode = 'sit'
              s.modeTimer = 2.8 + Math.random() * 3.2
            }
          } else {
            // Turn around naturally when near screen edges; otherwise mostly alternate direction
            const minX = edgePad()
            const usableW = Math.max(1, maxX - minX)
            const ratio = (s.x - minX) / usableW
            if (ratio > 0.78) {
              s.dir = -1
            } else if (ratio < 0.22) {
              s.dir = 1
            } else {
              s.dir = Math.random() < 0.7 ? (s.dir === 1 ? -1 : 1) : s.dir
            }
            s.mode = 'walk'
            s.modeTimer = 3.5 + Math.random() * 3.8
          }
        }
      } else if (s.mode === 'pet' && s.modeTimer <= 0) {
        s.mode = 'sit'
        s.modeTimer = 2.2
      }

      let jumpOffsetY = 0
      let sx = 1
      let sy = 1
      let angle = 0

      if (s.mode === 'carried') {
        // Gentle pendulum sway reacting to horizontal drag speed
        const targetAngle = Math.max(-0.42, Math.min(0.42, -s.vx * 0.00085))
        s.swayAngle += (targetAngle - s.swayAngle) * (1 - Math.exp(-14 * dt))
        s.vx *= Math.exp(-8 * dt)
        angle = s.swayAngle
        s.x = Math.max(0, Math.min(maxX, s.x))
        s.y = Math.max(0, Math.min(maxY, s.y))
        wrap.style.transform = `translate3d(${s.x.toFixed(1)}px, ${(-s.y).toFixed(1)}px, 0)`
      } else if (s.mode === 'falling') {
        s.vy -= GRAVITY * dt
        s.y += s.vy * dt
        s.x += s.vx * dt

        // Bounce playfully off left/right screen edges
        const minX = edgePad()
        if (s.x < minX) {
          s.x = minX
          s.vx = Math.abs(s.vx) * 0.52
          s.dir = 1
        } else if (s.x > maxX - minX) {
          s.x = maxX - minX
          s.vx = -Math.abs(s.vx) * 0.52
          s.dir = -1
        }

        // Slight stretch while dropping fast
        const fallRatio = Math.min(1, Math.abs(s.vy) / 900)
        sx = 1 - fallRatio * 0.1
        sy = 1 + fallRatio * 0.12
        s.swayAngle *= Math.exp(-9 * dt)
        angle = s.swayAngle

        if (s.y <= 0) {
          s.y = 0
          s.vy = 0
          s.vx = 0
          s.swayAngle = 0
          s.squashTimer = 0.24
          s.mode = 'sit'
          s.modeTimer = 1.9
          spawnParticles('dust', 5)
        }
        wrap.style.transform = `translate3d(${s.x.toFixed(1)}px, ${(-s.y).toFixed(1)}px, 0)`
      } else if (s.mode === 'walk') {
        const minX = edgePad()
        const rightBound = Math.max(minX, maxX - minX)
        const speed = window.innerWidth < 640 ? 36 : 46
        s.x += s.dir * speed * dt
        if (s.x >= rightBound) {
          s.x = rightBound
          s.dir = -1
        } else if (s.x <= minX) {
          s.x = minX
          s.dir = 1
        }
        s.y = 0
        wrap.style.transform = `translate3d(${s.x.toFixed(1)}px, 0, 0)`
      } else if (s.mode === 'jump') {
        const prev = s.jumpT
        s.jumpT = Math.min(1, s.jumpT + dt * 1.35)
        if (s.jumpT < 0.14) {
          const u = s.jumpT / 0.14
          sx = 1 + 0.14 * u
          sy = 1 - 0.14 * u
        } else if (s.jumpT < 0.78) {
          const u = (s.jumpT - 0.14) / 0.64
          jumpOffsetY = -Math.sin(u * Math.PI) * 28
          const st = Math.cos(u * Math.PI)
          sx = 1 - Math.abs(st) * 0.1
          sy = 1 + Math.abs(st) * 0.12
        } else {
          if (prev < 0.78) spawnParticles('dust', 4)
          const u = (s.jumpT - 0.78) / 0.22
          sx = 1 + 0.12 * (1 - u)
          sy = 1 - 0.12 * (1 - u)
        }
        if (s.jumpT >= 1) {
          s.mode = 'sit'
          s.modeTimer = 2.5 + Math.random() * 2
        }
      } else if (s.mode === 'sleep') {
        s.zzzTimer += dt
        if (s.zzzTimer >= 1.1) {
          s.zzzTimer = 0
          spawnParticles('zzz', 1)
        }
      }

      // Soft landing squash after falling
      if (s.squashTimer > 0 && s.mode === 'sit') {
        const u = s.squashTimer / 0.24
        sx = 1 + 0.18 * u
        sy = 1 - 0.18 * u
      }

      // Clamp on window resize
      if (s.x > maxX) {
        s.x = maxX
        wrap.style.transform = `translate3d(${s.x.toFixed(1)}px, ${(-s.y).toFixed(1)}px, 0)`
      }

      // Keep canvas redraw light (~24fps when calm, full rate during motion/drag/fall/particles)
      const busy =
        s.mode === 'jump' ||
        s.mode === 'pet' ||
        s.mode === 'carried' ||
        s.mode === 'falling' ||
        s.squashTimer > 0 ||
        s.particles.length > 0
      if (!busy && now - lastDraw < 42) return
      lastDraw = now

      const t = now / 1000
      const baseCoat = COATS[configRef.current.coat] || COATS.tux
      const palette: CoatPalette = {
        ...baseCoat,
        collar: configRef.current.accentHex || baseCoat.collar,
        eye:
          configRef.current.coat === 'tux'
            ? configRef.current.accentHex || baseCoat.eye
            : baseCoat.eye,
      }

      let sprite = SPRITE_SIT
      let drawDir: 1 | -1 = s.dir
      let pivotFromBottom = 0

      if (s.mode === 'carried' || s.mode === 'falling') {
        sprite = Math.floor(t * 7.5) % 2 === 0 ? SPRITE_CARRIED_1 : SPRITE_CARRIED_2
        drawDir = 1
        pivotFromBottom = 38 // Hang naturally from upper chest/scruff!
      } else if (s.mode === 'walk') {
        sprite = Math.floor(t * 7) % 2 === 0 ? SPRITE_WALK_1 : SPRITE_WALK_2
      } else if (s.mode === 'sleep') {
        sprite = Math.floor(t * 1.3) % 2 === 0 ? SPRITE_SLEEP_1 : SPRITE_SLEEP_2
      } else if (s.mode === 'pet') {
        sprite = Math.floor(t * 6) % 2 === 0 ? SPRITE_HAPPY_1 : SPRITE_HAPPY_2
      } else if (s.mode === 'jump') {
        sprite = SPRITE_JUMP
      } else {
        sprite = t % 4.1 > 3.92 ? SPRITE_BLINK : SPRITE_SIT
      }

      ctx.clearRect(0, 0, BOX_W, BOX_H)

      // Subtle floor contact shadow (fades away while lifted in the air)
      if (s.y < 14) {
        const liftFade = Math.max(0, 1 - s.y / 14)
        const sh = Math.max(0.45, 1 + jumpOffsetY / 70)
        ctx.fillStyle = `rgba(0, 0, 0, ${(0.42 * liftFade).toFixed(3)})`
        ctx.beginPath()
        ctx.ellipse(BOX_W * 0.5, GROUND_Y + 1, 20 * sh, 3 * sh, 0, 0, Math.PI * 2)
        ctx.fill()
      }

      drawSprite(
        sprite,
        BOX_W * 0.5,
        GROUND_Y + jumpOffsetY + 2,
        drawDir,
        palette,
        sx,
        sy,
        angle,
        pivotFromBottom,
      )

      // Particles (zzz, hearts, stars, landing dust)
      s.particles = s.particles.filter((p) => {
        p.life += dt
        if (p.life >= p.maxLife) return false
        p.x += p.vx * dt
        p.y += p.vy * dt
        const alpha = 1 - p.life / p.maxLife
        ctx.save()
        ctx.globalAlpha = alpha
        if (p.kind === 'zzz') {
          ctx.fillStyle = '#F2F2F0'
          ctx.font = 'bold 11px monospace'
          ctx.fillText(p.char || 'z', p.x, p.y)
        } else if (p.kind === 'heart' || p.kind === 'star') {
          ctx.fillStyle = configRef.current.accentHex || '#F7C927'
          ctx.font = '11px sans-serif'
          ctx.fillText(p.kind === 'heart' ? '♥' : '✦', p.x, p.y)
        } else {
          ctx.fillStyle = 'rgba(242,242,240,0.45)'
          ctx.beginPath()
          ctx.arc(p.x, p.y, 2, 0, Math.PI * 2)
          ctx.fill()
        }
        ctx.restore()
        return true
      })
    }

    wrap.style.transform = `translate3d(${stateRef.current.x.toFixed(1)}px, 0, 0)`
    rafId = window.requestAnimationFrame(tick)

    return () => {
      window.cancelAnimationFrame(rafId)
      window.removeEventListener('pointerdown', wakeUp)
      window.removeEventListener('scroll', wakeUp)
      if (dragState.holdTimer !== null) {
        window.clearTimeout(dragState.holdTimer)
      }
    }
  }, [boxPhase])

  const isOverDropBox = (clientX: number, clientY: number): boolean => {
    const boxEl = boxRef.current
    if (boxEl) {
      const r = boxEl.getBoundingClientRect()
      return (
        clientX >= r.left - 24 &&
        clientX <= r.right + 16 &&
        clientY >= r.top - 28 &&
        clientY <= r.bottom + 16
      )
    }
    // Fallback zone matching bottom-right corner box position
    return clientX >= window.innerWidth - 116 && clientY >= window.innerHeight - 108
  }

  const startCarry = () => {
    const d = dragRef.current
    const s = stateRef.current
    if (d.carrying || hiddenRef.current) return
    d.carrying = true
    setDragging(true)
    s.idleTime = 0
    s.mode = 'carried'
    s.vx = 0
    s.vy = 0
    if (hitRef.current) hitRef.current.style.cursor = 'grabbing'
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(14)
    }
  }

  const handlePointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return
    const d = dragRef.current
    d.pointerId = e.pointerId
    d.pointerType = e.pointerType
    d.downX = e.clientX
    d.downY = e.clientY
    d.lastX = e.clientX
    d.lastY = e.clientY
    d.lastTime = performance.now()
    d.carrying = false

    try {
      e.currentTarget.setPointerCapture(e.pointerId)
    } catch {
      // Ignore capture errors on older browsers
    }

    if (d.holdTimer !== null) window.clearTimeout(d.holdTimer)
    const holdDelay = e.pointerType === 'touch' ? 180 : 120
    d.holdTimer = window.setTimeout(() => {
      d.holdTimer = null
      startCarry()
    }, holdDelay)
  }

  const handlePointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    const d = dragRef.current
    if (d.pointerId !== e.pointerId) return

    const moved = Math.hypot(e.clientX - d.downX, e.clientY - d.downY)
    if (!d.carrying && moved > 6) {
      if (d.holdTimer !== null) {
        window.clearTimeout(d.holdTimer)
        d.holdTimer = null
      }
      startCarry()
    }

    if (!d.carrying) return

    const now = performance.now()
    const dt = Math.max(0.008, (now - d.lastTime) / 1000)
    const dx = e.clientX - d.lastX
    const instVx = dx / dt

    const s = stateRef.current
    // Smooth horizontal velocity for natural dangling sway & gentle toss momentum
    s.vx = s.vx * 0.6 + instVx * 0.4
    if (Math.abs(instVx) > 25) {
      s.dir = instVx < 0 ? -1 : 1
    }
    s.x = e.clientX - BOX_W * 0.5
    // Keep cat's upper chest/scruff right under the user's pointer/finger
    s.y = Math.max(0, window.innerHeight - e.clientY - 40)

    d.lastX = e.clientX
    d.lastY = e.clientY
    d.lastTime = now

    const hitBox = isOverDropBox(e.clientX, e.clientY)
    if (hitBox !== overBoxRef.current) {
      overBoxRef.current = hitBox
      setOverBox(hitBox)
    }
  }

  const finishPointer = (e: React.PointerEvent<HTMLButtonElement>) => {
    const d = dragRef.current
    if (d.pointerId !== e.pointerId) return

    if (d.holdTimer !== null) {
      window.clearTimeout(d.holdTimer)
      d.holdTimer = null
    }
    try {
      e.currentTarget.releasePointerCapture(e.pointerId)
    } catch {
      // Ignore release errors
    }

    if (hitRef.current) hitRef.current.style.cursor = 'grab'

    const s = stateRef.current
    const wasCarrying = d.carrying
    const droppedInBox = wasCarrying && isOverDropBox(e.clientX, e.clientY)
    d.carrying = false
    d.pointerId = null
    overBoxRef.current = false
    setOverBox(false)
    setDragging(false)

    if (droppedInBox) {
      hiddenRef.current = true
      // Hide wrapper & clear canvas synchronously so zero ghost frame lingers before React unmounts
      if (wrapRef.current) wrapRef.current.style.display = 'none'
      const ctx = canvasRef.current?.getContext('2d')
      if (ctx) ctx.clearRect(0, 0, BOX_W, BOX_H)
      setBoxPhase('closing')
      window.setTimeout(() => setBoxPhase('hidden'), 1150)
      return
    }

    if (wasCarrying) {
      if (s.y > 4) {
        s.mode = 'falling'
        s.vy = 0
        s.vx = Math.max(-340, Math.min(340, s.vx * 0.42))
      } else {
        s.y = 0
        s.vx = 0
        s.swayAngle = 0
        s.mode = 'sit'
        s.modeTimer = 1.8
      }
      return
    }

    // Short click / tap -> pet happy wave + golden sparkles!
    s.idleTime = 0
    s.mode = 'pet'
    s.modeTimer = 1.6
    for (let i = 0; i < 4; i++) {
      const ang = -Math.PI * 0.2 - Math.random() * Math.PI * 0.6
      const spd = 22 + Math.random() * 24
      s.particles.push({
        x: BOX_W * 0.5 + (Math.random() - 0.5) * 18,
        y: GROUND_Y - 36,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        life: 0,
        maxLife: 0.85,
        kind: i % 2 === 0 ? 'heart' : 'star',
      })
    }
  }

  const triggerJump = () => {
    const s = stateRef.current
    if (s.mode === 'carried' || s.mode === 'falling') return
    s.idleTime = 0
    s.mode = 'jump'
    s.jumpT = 0
    s.modeTimer = 0.85
  }

  if (boxPhase === 'hidden') return null

  return (
    <>
      {/* Pixel Cardboard Box (appears ONLY while dragging the cat, bottom-right corner) */}
      <AnimatePresence>
        {(dragging || boxPhase === 'closing') && (
          <motion.div
            ref={boxRef}
            key="cat-box"
            initial={{ opacity: 0, y: 20, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.85 }}
            transition={{ type: 'spring', stiffness: 420, damping: 28 }}
            style={{ bottom: 'max(0.75rem, env(safe-area-inset-bottom, 0px))' }}
            className="pointer-events-none fixed right-4 z-30 flex flex-col items-center"
            aria-hidden="true"
          >
            {boxPhase === 'closing' && (
              <motion.span
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: [0, 1, 0], y: -20 }}
                transition={{ duration: 0.9, ease: 'easeOut' }}
                className="font-mono-clean mb-0.5 text-xs font-bold text-[#F2F2F0]"
              >
                z
              </motion.span>
            )}
            <PixelCatBox
              open={boxPhase !== 'closing'}
              highlighted={overBox && boxPhase === 'idle'}
              accentHex={accentHex}
            />
          </motion.div>
        )}
      </AnimatePresence>

      {boxPhase === 'idle' && (
        <div
          ref={wrapRef}
          style={{
            width: BOX_W,
            height: BOX_H,
            bottom: 'env(safe-area-inset-bottom, 0px)',
          }}
          className="pointer-events-none fixed left-0 z-30 will-change-transform"
        >
          <canvas
            ref={canvasRef}
            aria-hidden="true"
            className="pointer-events-none block h-full w-full"
            style={{ imageRendering: 'pixelated' }}
          />
          {/* Tight hit box only over the cat body: tap to pet, hold/drag to lift, double-click to jump */}
          <button
            ref={hitRef}
            type="button"
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={finishPointer}
            onPointerCancel={finishPointer}
            onDoubleClick={triggerJump}
            onContextMenu={(e) => e.preventDefault()}
            aria-label="Pet or pick up the cat"
            title="Tap to pet · Hold to lift · Drag to box to hide"
            style={{ touchAction: 'none', cursor: 'grab' }}
            className="pointer-events-auto absolute bottom-0 left-1/2 h-[56px] w-[72px] -translate-x-1/2 select-none rounded-full bg-transparent focus:outline-none"
          />
        </div>
      )}
    </>
  )
})

export default CatPet
