import { memo, useEffect, useRef, type RefObject } from 'react'
import { hexToRgb, mixRgb, type BeamGeometry } from './colorUtils'

const RAY_DEFS = [
  { a: -1.35, w: 0.19, op: 0.22, dark: true },
  { a: -0.98, w: 0.15, op: 0.16, dark: false },
  { a: -0.68, w: 0.17, op: 0.24, dark: true },
  { a: -0.34, w: 0.14, op: 0.14, dark: false },
  { a: -0.08, w: 0.16, op: 0.12, dark: false },
  { a: 0.18, w: 0.18, op: 0.22, dark: true },
  { a: 0.54, w: 0.15, op: 0.17, dark: false },
  { a: 0.88, w: 0.21, op: 0.25, dark: true },
  { a: 1.24, w: 0.18, op: 0.18, dark: false },
] as const

// Hand-crafted architectural pen-and-ink Lineart Lighthouse (Mercusuar) drawn inside the golden beam
function drawLighthouseLineart(
  ctx: CanvasRenderingContext2D,
  ox: number,
  baseY: number,
  W: number,
  H: number,
  now: number,
  alphaScale: number,
  isRetrieving: boolean,
) {
  const th = Math.min(H * 0.64, W * 1.15, 470) // Proportionally framed across portrait phones, tablets & desktops
  const s = th / 420 // Normalized scale factor (design space: 420px tall)

  const ink = (op: number) => `rgba(26, 17, 0, ${(op * alphaScale).toFixed(3)})`
  const hi = (op: number) => `rgba(255, 250, 214, ${(op * alphaScale).toFixed(3)})`

  ctx.save()
  ctx.translate(ox, baseY)
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'

  // --- 1. Subtle Architectural Blueprint Compass Arc around the Lantern ---
  const lanternY = -318 * s
  ctx.strokeStyle = ink(0.16)
  ctx.lineWidth = 1
  ctx.setLineDash([4, 6])
  ctx.beginPath()
  ctx.arc(0, lanternY, 92 * s, -Math.PI * 0.92, -Math.PI * 0.08)
  ctx.stroke()
  ctx.setLineDash([])

  // Degree tick marks on compass arc
  ctx.strokeStyle = ink(0.2)
  for (let deg = -160; deg <= -20; deg += 14) {
    const rad = (deg * Math.PI) / 180
    const r0 = 88 * s
    const r1 = (deg % 28 === 0 ? 98 : 94) * s
    ctx.beginPath()
    ctx.moveTo(Math.cos(rad) * r0, lanternY + Math.sin(rad) * r0)
    ctx.lineTo(Math.cos(rad) * r1, lanternY + Math.sin(rad) * r1)
    ctx.stroke()
  }

  // --- 2. Coastal Cliffs, Horizon Waves & Keeper's Gable Cottage ---
  const cliffSpan = Math.max(W * 0.52, 520 * s)

  // Distant ocean swell lineart
  ctx.strokeStyle = ink(0.2)
  ctx.lineWidth = 1.1
  for (let row = 0; row < 3; row++) {
    const wy = (-28 + row * 12) * s
    const drift = Math.sin(now * 0.001 + row * 1.3) * 8 * s
    ctx.beginPath()
    ctx.moveTo(-cliffSpan, wy)
    for (let x = -cliffSpan; x <= cliffSpan; x += 64 * s) {
      const wave = Math.sin(x * 0.02 + row * 1.9 + now * 0.0008) * 3.5 * s
      ctx.lineTo(x + drift, wy + wave)
    }
    ctx.stroke()
  }

  // Layered rocky coastal crags flanking the lighthouse base
  ctx.strokeStyle = ink(0.42)
  ctx.lineWidth = 1.4
  ctx.beginPath()
  ctx.moveTo(-cliffSpan * 0.72, 16 * s)
  ctx.lineTo(-240 * s, -12 * s)
  ctx.lineTo(-175 * s, -36 * s)
  ctx.lineTo(-112 * s, -28 * s)
  ctx.lineTo(-76 * s, -48 * s)
  ctx.lineTo(-42 * s, -42 * s)
  ctx.moveTo(42 * s, -42 * s)
  ctx.lineTo(84 * s, -52 * s)
  ctx.lineTo(148 * s, -30 * s)
  ctx.lineTo(222 * s, -40 * s)
  ctx.lineTo(cliffSpan * 0.72, 16 * s)
  ctx.stroke()

  // Cliff facet contour hatch lines
  ctx.strokeStyle = ink(0.22)
  ctx.lineWidth = 1
  const rockFacets: Array<[number, number, number, number]> = [
    [-175, -36, -192, -6],
    [-175, -36, -148, -8],
    [-76, -48, -96, -10],
    [-76, -48, -58, -14],
    [84, -52, 66, -10],
    [84, -52, 114, -12],
    [148, -30, 132, 0],
    [222, -40, 200, -4],
  ]
  for (const [x1, y1, x2, y2] of rockFacets) {
    ctx.beginPath()
    ctx.moveTo(x1 * s, y1 * s)
    ctx.lineTo(x2 * s, y2 * s)
    ctx.stroke()
  }

  // Keeper's Gable Cottage tucked on the left rocky ledge
  ctx.strokeStyle = ink(0.45)
  ctx.lineWidth = 1.35
  // Cottage walls
  ctx.beginPath()
  ctx.moveTo(-132 * s, -30 * s)
  ctx.lineTo(-132 * s, -72 * s)
  ctx.lineTo(-96 * s, -98 * s) // Gable peak
  ctx.lineTo(-56 * s, -72 * s)
  ctx.lineTo(-56 * s, -44 * s)
  // Roof overhang & ridge extending toward tower
  ctx.moveTo(-138 * s, -68 * s)
  ctx.lineTo(-96 * s, -102 * s)
  ctx.lineTo(-50 * s, -70 * s)
  // Chimney
  ctx.moveTo(-118 * s, -86 * s)
  ctx.lineTo(-118 * s, -108 * s)
  ctx.lineTo(-108 * s, -108 * s)
  ctx.lineTo(-108 * s, -93 * s)
  ctx.stroke()
  // Cottage paned windows
  ctx.lineWidth = 1
  ctx.strokeStyle = ink(0.36)
  ctx.strokeRect(-114 * s, -66 * s, 14 * s, 16 * s)
  ctx.strokeRect(-86 * s, -66 * s, 14 * s, 16 * s)
  ctx.beginPath()
  ctx.moveTo(-107 * s, -66 * s)
  ctx.lineTo(-107 * s, -50 * s)
  ctx.moveTo(-114 * s, -58 * s)
  ctx.lineTo(-100 * s, -58 * s)
  ctx.moveTo(-79 * s, -66 * s)
  ctx.lineTo(-79 * s, -50 * s)
  ctx.moveTo(-86 * s, -58 * s)
  ctx.lineTo(-72 * s, -58 * s)
  ctx.stroke()

  // --- 3. Tapered Masonry Lighthouse Tower ---
  const baseW = 48 * s // Half-width at tower base
  const topW = 28 * s // Half-width under gallery deck
  const towerBottomY = -36 * s
  const towerTopY = -270 * s

  // Helper: tower half-width at a given y
  const halfWAt = (y: number) => {
    const t = (y - towerBottomY) / (towerTopY - towerBottomY)
    return baseW + (topW - baseW) * t
  }

  // Soft warm highlight stroke along sunlit edge
  ctx.strokeStyle = hi(0.38)
  ctx.lineWidth = 2.4
  ctx.beginPath()
  ctx.moveTo(-baseW - 1.5, towerBottomY)
  ctx.lineTo(-topW - 1.5, towerTopY)
  ctx.stroke()

  // Primary outer tower silhouette (crisp architectural ink)
  ctx.strokeStyle = ink(0.58)
  ctx.lineWidth = 1.75
  ctx.beginPath()
  ctx.moveTo(-baseW - 4 * s, towerBottomY)
  ctx.lineTo(-baseW, towerBottomY - 12 * s)
  ctx.lineTo(-topW, towerTopY)
  ctx.lineTo(topW, towerTopY)
  ctx.lineTo(baseW, towerBottomY - 12 * s)
  ctx.lineTo(baseW + 4 * s, towerBottomY)
  ctx.closePath()
  ctx.stroke()

  // Plinth / foundation stone line
  ctx.strokeStyle = ink(0.4)
  ctx.lineWidth = 1.2
  ctx.beginPath()
  ctx.moveTo(-baseW, towerBottomY - 12 * s)
  ctx.lineTo(baseW, towerBottomY - 12 * s)
  ctx.stroke()

  // Classic Horizontal Lighthouse Stripe Bands with fine architectural diagonal pen-hatching!
  const bands: Array<[number, number]> = [
    [-112 * s, -150 * s],
    [-196 * s, -230 * s],
  ]
  for (const [yBot, yTop] of bands) {
    const wBot = halfWAt(yBot)
    const wTop = halfWAt(yTop)

    ctx.save()
    ctx.beginPath()
    ctx.moveTo(-wBot, yBot)
    ctx.lineTo(-wTop, yTop)
    ctx.lineTo(wTop, yTop)
    ctx.lineTo(wBot, yBot)
    ctx.closePath()
    ctx.strokeStyle = ink(0.45)
    ctx.lineWidth = 1.25
    ctx.stroke()
    ctx.clip()

    // Diagonal ink hatch lines inside stripe band
    ctx.strokeStyle = ink(0.24)
    ctx.lineWidth = 1
    for (let hx = -baseW * 2; hx <= baseW * 2; hx += 6.5 * s) {
      ctx.beginPath()
      ctx.moveTo(hx, yBot + 4)
      ctx.lineTo(hx + 28 * s, yTop - 4)
      ctx.stroke()
    }
    ctx.restore()
  }

  // Subtle horizontal stone masonry courses & vertical shadow contour lines
  ctx.strokeStyle = ink(0.18)
  ctx.lineWidth = 0.9
  for (let my = -64 * s; my > -265 * s; my -= 22 * s) {
    const mw = halfWAt(my)
    ctx.beginPath()
    ctx.moveTo(-mw, my)
    ctx.lineTo(-mw + 10 * s, my)
    ctx.moveTo(mw - 14 * s, my)
    ctx.lineTo(mw, my)
    ctx.stroke()
  }
  // Cylindrical shading contour lines down right flank
  ctx.strokeStyle = ink(0.2)
  ctx.beginPath()
  ctx.moveTo(baseW * 0.62, towerBottomY - 12 * s)
  ctx.lineTo(topW * 0.62, towerTopY)
  ctx.moveTo(baseW * 0.82, towerBottomY - 12 * s)
  ctx.lineTo(topW * 0.82, towerTopY)
  ctx.stroke()

  // 3 Spiral-Staircase Vertical Slit Windows climbing the tower
  const windows = [
    { x: -11 * s, y: -130 * s },
    { x: 10 * s, y: -176 * s },
    { x: 0, y: -248 * s },
  ]
  ctx.strokeStyle = ink(0.55)
  ctx.lineWidth = 1.25
  for (const w of windows) {
    ctx.strokeRect(w.x - 4.5 * s, w.y - 10 * s, 9 * s, 18 * s)
    // Sill & lintel
    ctx.beginPath()
    ctx.moveTo(w.x - 6.5 * s, w.y + 8 * s)
    ctx.lineTo(w.x + 6.5 * s, w.y + 8 * s)
    ctx.moveTo(w.x - 6 * s, w.y - 10 * s)
    ctx.lineTo(w.x + 6 * s, w.y - 10 * s)
    ctx.stroke()
  }

  // Arched Entrance Doorway at base
  ctx.strokeStyle = ink(0.52)
  ctx.lineWidth = 1.35
  ctx.beginPath()
  ctx.moveTo(-11 * s, towerBottomY - 12 * s)
  ctx.lineTo(-11 * s, towerBottomY - 34 * s)
  ctx.arc(0, towerBottomY - 34 * s, 11 * s, Math.PI, 0, false)
  ctx.lineTo(11 * s, towerBottomY - 12 * s)
  ctx.stroke()
  // Door pediment / keystone arch
  ctx.lineWidth = 1
  ctx.beginPath()
  ctx.moveTo(-15 * s, towerBottomY - 34 * s)
  ctx.arc(0, towerBottomY - 34 * s, 15 * s, Math.PI, 0, false)
  ctx.stroke()

  // --- 4. Cantilevered Gallery Deck, Corbels & Iron Balustrade ---
  const deckY = towerTopY - 12 * s
  const deckW = 42 * s

  // Curved under-corbel brackets supporting gallery deck
  ctx.strokeStyle = ink(0.52)
  ctx.lineWidth = 1.3
  for (const dir of [-1, 1]) {
    ctx.beginPath()
    ctx.moveTo(dir * topW, towerTopY + 12 * s)
    ctx.quadraticCurveTo(dir * (topW + 9 * s), towerTopY + 2 * s, dir * deckW, deckY + 6 * s)
    ctx.stroke()
  }
  // Intermediate corbel ticks
  for (let cx = -24 * s; cx <= 24 * s; cx += 8 * s) {
    ctx.beginPath()
    ctx.moveTo(cx, towerTopY)
    ctx.lineTo(cx * 1.15, deckY + 6 * s)
    ctx.stroke()
  }

  // Gallery deck slab
  ctx.strokeStyle = ink(0.62)
  ctx.lineWidth = 1.6
  ctx.strokeRect(-deckW, deckY, deckW * 2, 6 * s)

  // Iron balustrade handrail + fine vertical stanchions
  const railTopY = deckY - 14 * s
  ctx.lineWidth = 1.35
  ctx.beginPath()
  ctx.moveTo(-deckW, railTopY)
  ctx.lineTo(deckW, railTopY)
  ctx.moveTo(-deckW, railTopY + 5 * s)
  ctx.lineTo(deckW, railTopY + 5 * s)
  ctx.stroke()
  ctx.lineWidth = 1
  for (let rx = -deckW; rx <= deckW + 0.5; rx += 7 * s) {
    ctx.beginPath()
    ctx.moveTo(rx, railTopY)
    ctx.lineTo(rx, deckY)
    ctx.stroke()
  }

  // --- 5. Glass Lantern Room & Geometric Fresnel Lens ---
  const lanW = 24 * s
  const lanBotY = deckY - 8 * s // Watch-room collar above deck
  const lanTopY = deckY - 56 * s

  // Service/watch collar
  ctx.strokeStyle = ink(0.55)
  ctx.lineWidth = 1.4
  ctx.strokeRect(-lanW, lanBotY, lanW * 2, 8 * s)

  // Glass lantern cylinder outer rails
  ctx.lineWidth = 1.7
  ctx.strokeRect(-lanW, lanTopY, lanW * 2, lanBotY - lanTopY)

  // Diagonal astragal glazing bars (classic maritime lighthouse lattice!)
  ctx.strokeStyle = ink(0.32)
  ctx.lineWidth = 0.95
  ctx.beginPath()
  ctx.moveTo(-lanW, lanBotY)
  ctx.lineTo(0, lanTopY)
  ctx.lineTo(lanW, lanBotY)
  ctx.moveTo(-lanW, lanTopY)
  ctx.lineTo(0, lanBotY)
  ctx.lineTo(lanW, lanTopY)
  // Vertical mullions
  ctx.moveTo(-lanW * 0.5, lanTopY)
  ctx.lineTo(-lanW * 0.5, lanBotY)
  ctx.moveTo(lanW * 0.5, lanTopY)
  ctx.lineTo(lanW * 0.5, lanBotY)
  ctx.stroke()

  // Geometric Fresnel Lens inside the Lantern Room (gently pulses / spins!)
  const lensY = (lanTopY + lanBotY) * 0.5
  const lensPulse = isRetrieving ? 0.65 + 0.35 * Math.sin(now * 0.015) : 0.72
  const lensGlow = ctx.createRadialGradient(0, lensY, 2, 0, lensY, 36 * s)
  lensGlow.addColorStop(0, `rgba(255, 254, 236, ${lensPulse * alphaScale})`)
  lensGlow.addColorStop(0.5, `rgba(255, 234, 128, ${0.42 * alphaScale})`)
  lensGlow.addColorStop(1, 'rgba(255, 220, 80, 0)')
  ctx.fillStyle = lensGlow
  ctx.beginPath()
  ctx.arc(0, lensY, 36 * s, 0, Math.PI * 2)
  ctx.fill()

  ctx.strokeStyle = ink(0.6)
  ctx.lineWidth = 1.25
  ctx.beginPath()
  ctx.ellipse(0, lensY, 12 * s, 15 * s, 0, 0, Math.PI * 2)
  ctx.stroke()
  ctx.lineWidth = 1
  ctx.beginPath()
  ctx.ellipse(0, lensY, 6 * s, 9 * s, 0, 0, Math.PI * 2)
  ctx.stroke()
  // Bullseye center
  ctx.fillStyle = hi(0.95)
  ctx.beginPath()
  ctx.arc(0, lensY, 3.2 * s, 0, Math.PI * 2)
  ctx.fill()
  ctx.stroke()

  // --- 6. Ribbed Cupola Dome, Finial Orb & Lightning Rod ---
  const corniceY = lanTopY
  ctx.strokeStyle = ink(0.62)
  ctx.lineWidth = 1.6
  // Eaves cornice
  ctx.beginPath()
  ctx.moveTo(-lanW - 5 * s, corniceY)
  ctx.lineTo(lanW + 5 * s, corniceY)
  ctx.stroke()

  // Ogee / bell cupola dome silhouette
  const domeTopY = corniceY - 28 * s
  ctx.beginPath()
  ctx.moveTo(-lanW - 2 * s, corniceY)
  ctx.bezierCurveTo(-lanW * 0.9, corniceY - 18 * s, -9 * s, domeTopY + 2 * s, 0, domeTopY)
  ctx.bezierCurveTo(9 * s, domeTopY + 2 * s, lanW * 0.9, corniceY - 18 * s, lanW + 2 * s, corniceY)
  ctx.stroke()

  // Dome meridian ribs
  ctx.strokeStyle = ink(0.32)
  ctx.lineWidth = 1
  ctx.beginPath()
  ctx.moveTo(0, corniceY)
  ctx.lineTo(0, domeTopY)
  ctx.moveTo(-lanW * 0.48, corniceY)
  ctx.quadraticCurveTo(-lanW * 0.4, corniceY - 16 * s, 0, domeTopY)
  ctx.moveTo(lanW * 0.48, corniceY)
  ctx.quadraticCurveTo(lanW * 0.4, corniceY - 16 * s, 0, domeTopY)
  ctx.stroke()

  // Finial sphere + spire lightning rod
  ctx.strokeStyle = ink(0.65)
  ctx.lineWidth = 1.5
  ctx.beginPath()
  ctx.arc(0, domeTopY - 5 * s, 4.5 * s, 0, Math.PI * 2)
  ctx.stroke()
  ctx.beginPath()
  ctx.moveTo(0, domeTopY - 9.5 * s)
  ctx.lineTo(0, domeTopY - 30 * s)
  // Tiny anemometer / weathervane cross-tick
  ctx.moveTo(-7 * s, domeTopY - 18 * s)
  ctx.lineTo(7 * s, domeTopY - 18 * s)
  ctx.stroke()

  // --- 7. Minimalist Lineart Seabirds gliding in the golden sky ---
  ctx.strokeStyle = ink(0.34)
  ctx.lineWidth = 1.2
  const birds = [
    { x: -165 * s, y: -335 * s, sz: 9 * s, p: 0.2 },
    { x: -135 * s, y: -315 * s, sz: 6.5 * s, p: 1.8 },
    { x: 175 * s, y: -350 * s, sz: 8 * s, p: 3.1 },
  ]
  for (const b of birds) {
    const flap = Math.sin(now * 0.0022 + b.p) * 2.2 * s
    ctx.beginPath()
    ctx.moveTo(b.x - b.sz, b.y + flap)
    ctx.quadraticCurveTo(b.x - b.sz * 0.45, b.y - b.sz * 0.45, b.x, b.y)
    ctx.quadraticCurveTo(b.x + b.sz * 0.45, b.y - b.sz * 0.45, b.x + b.sz, b.y + flap)
    ctx.stroke()
  }

  ctx.restore()
}

// Hand-crafted Architectural Pen-and-Ink Lineart Clouds (Moebius / engraving cumulus style matching the Lighthouse)
function drawLineartCloud(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  sc: number,
  variant: 0 | 1 | 2,
  alphaScale: number,
) {
  const ink = (op: number) => `rgba(26, 17, 0, ${(op * alphaScale).toFixed(3)})`
  const hi = (op: number) => `rgba(255, 250, 214, ${(op * alphaScale).toFixed(3)})`

  ctx.save()
  ctx.translate(cx, cy)
  ctx.scale(sc, sc)
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'

  if (variant === 0) {
    // --- Variant 0: Wide Billowing Coastal Cumulus Bank (flat wind-sheared base + multi-tiered cauliflower billows) ---
    const outline = () => {
      ctx.beginPath()
      ctx.moveTo(-132, 24)
      // Far left wispy step
      ctx.bezierCurveTo(-136, 14, -124, 6, -110, 8)
      // Left shoulder puff
      ctx.bezierCurveTo(-108, -8, -86, -18, -68, -10)
      // Lower-left rising turret
      ctx.bezierCurveTo(-62, -32, -34, -44, -12, -34)
      // Tall sculpted main cumulus crown
      ctx.bezierCurveTo(-4, -64, 42, -68, 56, -38)
      // Secondary right billow
      ctx.bezierCurveTo(74, -46, 98, -32, 94, -12)
      // Lower right shelf puff
      ctx.bezierCurveTo(114, -14, 130, 0, 126, 14)
      // Tapering wind-tail right
      ctx.bezierCurveTo(138, 14, 144, 21, 134, 24)
      // Flat, subtly undulating coastal condensation base
      ctx.bezierCurveTo(76, 26, -54, 26, -132, 24)
      ctx.closePath()
    }

    // Subtle tonal wash so cloud reads crisply across volumetric rays
    outline()
    const fillGrad = ctx.createLinearGradient(0, -64, 0, 26)
    fillGrad.addColorStop(0, `rgba(255, 248, 204, ${(0.2 * alphaScale).toFixed(3)})`)
    fillGrad.addColorStop(0.62, `rgba(247, 201, 39, ${(0.06 * alphaScale).toFixed(3)})`)
    fillGrad.addColorStop(1, `rgba(68, 42, 0, ${(0.15 * alphaScale).toFixed(3)})`)
    ctx.fillStyle = fillGrad
    ctx.fill()

    // Crisp horizontal pen-engraving hatching clipped inside the flat shaded underside belly
    ctx.save()
    outline()
    ctx.clip()
    ctx.strokeStyle = ink(0.22)
    ctx.lineWidth = 0.85
    const hatchRows = [
      { y: 21, x0: -128, x1: 132 },
      { y: 17, x0: -116, x1: 122 },
      { y: 13, x0: -92, x1: 104 },
      { y: 9, x0: -56, x1: 72 },
      { y: 5, x0: 26, x1: 86 },
      // Shaded crevice hatching under right billow fold
      { y: -4, x0: 46, x1: 92 },
      { y: -8, x0: 54, x1: 88 },
    ]
    for (const h of hatchRows) {
      ctx.beginPath()
      ctx.moveTo(h.x0, h.y)
      ctx.lineTo(h.x1, h.y)
      ctx.stroke()
    }
    ctx.restore()

    // Sunlit inner rim highlight along upper billows
    ctx.strokeStyle = hi(0.42)
    ctx.lineWidth = 1.6
    ctx.beginPath()
    ctx.moveTo(-66, -12)
    ctx.bezierCurveTo(-59, -31, -34, -41, -14, -32)
    ctx.moveTo(-9, -35)
    ctx.bezierCurveTo(-1, -61, 40, -64, 53, -38)
    ctx.stroke()

    // Primary crisp ink contour
    outline()
    ctx.strokeStyle = ink(0.44)
    ctx.lineWidth = 1.25
    ctx.stroke()

    // Internal overlapping 3D cumulus billow arcs (open-ended illustrator linework!)
    ctx.strokeStyle = ink(0.32)
    ctx.lineWidth = 1.0
    ctx.beginPath()
    // Inner fold behind left shoulder
    ctx.moveTo(-88, 12)
    ctx.bezierCurveTo(-82, -2, -62, -6, -48, 2)
    // Central overlapping puff ridge
    ctx.moveTo(-36, 6)
    ctx.bezierCurveTo(-28, -16, 4, -22, 22, -6)
    ctx.bezierCurveTo(32, -16, 54, -14, 62, 2)
    // Upper crown inner curl
    ctx.moveTo(-12, -34)
    ctx.bezierCurveTo(-2, -28, 6, -20, 4, -12)
    // Right shoulder inner tuck
    ctx.moveTo(56, -38)
    ctx.bezierCurveTo(50, -28, 56, -18, 68, -16)
    // Lower-right shelf ripple
    ctx.moveTo(78, 12)
    ctx.bezierCurveTo(86, 2, 106, 2, 114, 12)
    ctx.stroke()
  } else if (variant === 1) {
    // --- Variant 1: Asymmetric Towering Maritime Cumulus (dramatic stepped peak right-of-center) ---
    const outline = () => {
      ctx.beginPath()
      ctx.moveTo(-108, 26)
      ctx.bezierCurveTo(-114, 18, -104, 11, -90, 12)
      ctx.bezierCurveTo(-86, 0, -68, -6, -54, 0)
      ctx.bezierCurveTo(-48, -18, -24, -26, -6, -18)
      ctx.bezierCurveTo(-2, -46, 24, -64, 52, -52)
      ctx.bezierCurveTo(70, -60, 96, -44, 92, -22)
      ctx.bezierCurveTo(108, -20, 118, -4, 110, 12)
      ctx.bezierCurveTo(118, 15, 118, 24, 108, 26)
      ctx.bezierCurveTo(44, 28, -44, 28, -108, 26)
      ctx.closePath()
    }

    outline()
    const fillGrad = ctx.createLinearGradient(0, -60, 0, 28)
    fillGrad.addColorStop(0, `rgba(255, 248, 204, ${(0.2 * alphaScale).toFixed(3)})`)
    fillGrad.addColorStop(0.6, `rgba(247, 201, 39, ${(0.05 * alphaScale).toFixed(3)})`)
    fillGrad.addColorStop(1, `rgba(68, 42, 0, ${(0.16 * alphaScale).toFixed(3)})`)
    ctx.fillStyle = fillGrad
    ctx.fill()

    // Pen-engraving underside belly hatching
    ctx.save()
    outline()
    ctx.clip()
    ctx.strokeStyle = ink(0.22)
    ctx.lineWidth = 0.85
    const hatchRows = [
      { y: 23, x0: -104, x1: 108 },
      { y: 19, x0: -92, x1: 102 },
      { y: 15, x0: -64, x1: 96 },
      { y: 11, x0: -18, x1: 86 },
      { y: 7, x0: 14, x1: 78 },
      { y: -12, x0: 46, x1: 88 },
      { y: -16, x0: 54, x1: 84 },
    ]
    for (const h of hatchRows) {
      ctx.beginPath()
      ctx.moveTo(h.x0, h.y)
      ctx.lineTo(h.x1, h.y)
      ctx.stroke()
    }
    ctx.restore()

    // Sunlit rim highlight
    ctx.strokeStyle = hi(0.42)
    ctx.lineWidth = 1.55
    ctx.beginPath()
    ctx.moveTo(-4, -20)
    ctx.bezierCurveTo(1, -44, 24, -61, 50, -50)
    ctx.stroke()

    outline()
    ctx.strokeStyle = ink(0.44)
    ctx.lineWidth = 1.25
    ctx.stroke()

    // Internal overlapping cloud puff contours
    ctx.strokeStyle = ink(0.32)
    ctx.lineWidth = 1.0
    ctx.beginPath()
    ctx.moveTo(-66, 14)
    ctx.bezierCurveTo(-58, 2, -40, 2, -30, 10)
    ctx.moveTo(-18, 12)
    ctx.bezierCurveTo(-12, -8, 16, -16, 36, -2)
    ctx.moveTo(22, -26)
    ctx.bezierCurveTo(32, -38, 56, -38, 66, -22)
    ctx.moveTo(54, -50)
    ctx.bezierCurveTo(50, -40, 56, -32, 68, -30)
    ctx.moveTo(64, 8)
    ctx.bezierCurveTo(72, -4, 92, -4, 98, 10)
    ctx.stroke()
  } else {
    // --- Variant 2: Sleek Distant Stratocumulus Ribbon (wide, low coastal bank) ---
    const outline = () => {
      ctx.beginPath()
      ctx.moveTo(-148, 12)
      ctx.bezierCurveTo(-136, 4, -112, 4, -98, 6)
      ctx.bezierCurveTo(-88, -8, -62, -12, -44, -4)
      ctx.bezierCurveTo(-32, -22, 4, -26, 22, -10)
      ctx.bezierCurveTo(38, -20, 68, -16, 78, -2)
      ctx.bezierCurveTo(96, -6, 118, 2, 126, 8)
      ctx.bezierCurveTo(140, 8, 150, 11, 146, 13)
      ctx.bezierCurveTo(64, 15, -64, 15, -148, 12)
      ctx.closePath()
    }

    outline()
    ctx.fillStyle = `rgba(72, 46, 0, ${(0.08 * alphaScale).toFixed(3)})`
    ctx.fill()

    // Fine horizontal wind-lines at base
    ctx.strokeStyle = ink(0.2)
    ctx.lineWidth = 0.8
    ctx.beginPath()
    ctx.moveTo(-118, 10)
    ctx.lineTo(116, 10)
    ctx.moveTo(-76, 6)
    ctx.lineTo(84, 6)
    ctx.stroke()

    outline()
    ctx.strokeStyle = ink(0.34)
    ctx.lineWidth = 1.1
    ctx.stroke()

    // Internal ridge fold
    ctx.strokeStyle = ink(0.25)
    ctx.lineWidth = 0.9
    ctx.beginPath()
    ctx.moveTo(-24, 2)
    ctx.bezierCurveTo(-14, -10, 10, -10, 22, 0)
    ctx.moveTo(46, 2)
    ctx.bezierCurveTo(56, -6, 72, -6, 82, 2)
    ctx.stroke()
  }

  ctx.restore()
}

// High-altitude hand-drawn Pen-and-Ink Cirrus Wisps
function drawLineartCirrus(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  sc: number,
  alphaScale: number,
) {
  ctx.save()
  ctx.translate(cx, cy)
  ctx.scale(sc, sc)
  ctx.lineCap = 'round'
  ctx.strokeStyle = `rgba(26, 17, 0, ${(0.24 * alphaScale).toFixed(3)})`
  ctx.lineWidth = 0.95

  ctx.beginPath()
  // Main graceful sweeping wind filament with curled tail
  ctx.moveTo(-96, 8)
  ctx.bezierCurveTo(-48, 4, 22, 2, 76, -4)
  ctx.bezierCurveTo(92, -6, 102, -12, 94, -16)
  // Secondary parallel wisp
  ctx.moveTo(-64, 15)
  ctx.bezierCurveTo(-18, 12, 34, 10, 82, 4)
  // Delicate upper feather stroke
  ctx.moveTo(-28, -2)
  ctx.bezierCurveTo(8, -6, 42, -10, 68, -14)
  ctx.stroke()

  ctx.restore()
}

// Exact cubic-bezier evaluator for expressive slow-center-start -> smooth normal bloom
function cubicBezier(x1: number, y1: number, x2: number, y2: number, x: number): number {
  if (x <= 0) return 0
  if (x >= 1) return 1
  const sample = (t: number, p1: number, p2: number) =>
    ((1 - 3 * p2 + 3 * p1) * t + (3 * p2 - 6 * p1)) * t * t + 3 * p1 * t
  let lo = 0
  let hi = 1
  for (let i = 0; i < 12; i++) {
    const mid = (lo + hi) * 0.5
    if (sample(mid, x1, x2) < x) lo = mid
    else hi = mid
  }
  return sample((lo + hi) * 0.5, y1, y2)
}

interface LighthouseBeamCanvasProps {
  beamWide: boolean
  status: 'idle' | 'retrieving' | 'streaming'
  pointerXRef: RefObject<number>
  inputFocusedRef: RefObject<boolean>
  hasMessages: boolean
  hoverNarrowBeam: boolean
  accentHex: string
  beamGeomRef: RefObject<BeamGeometry>
}

// Custom 60fps Volumetric Lighthouse Beam Canvas (inspired by Temple.so, in warm golden lighthouse yellow)
export const LighthouseBeamCanvas = memo(function LighthouseBeamCanvas({
  beamWide,
  status,
  pointerXRef,
  inputFocusedRef,
  hasMessages,
  hoverNarrowBeam,
  accentHex,
  beamGeomRef,
}: LighthouseBeamCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const stateRef = useRef({
    fill: 0, // Phase 1: vertical bar pours top-center -> bottom (0..1)
    aperture: 0.085, // Phase 2: once 1 full vertical bar completes, sweeps wide (0.085..1)
    introStart: -1,
    toggleFrom: 0.085,
    toggleTo: 1.0,
    toggleStart: -1,
    toggleDuration: 660,
    lastWide: true,
    aim: 0,
    sweepPhase: 0,
    artAlpha: 1,
    hoverGlow: 0,
    horizonOffset: 68, // Sleek low horizon (68px) in empty state -> rises smoothly (120px) when composer docks
  })
  const propsRef = useRef({ beamWide, status, hasMessages, hoverNarrowBeam, accentHex })

  useEffect(() => {
    propsRef.current = { beamWide, status, hasMessages, hoverNarrowBeam, accentHex }
  }, [beamWide, status, hasMessages, hoverNarrowBeam, accentHex])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d', { alpha: false })
    if (!ctx) return

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const isCoarsePointer = window.matchMedia('(pointer: coarse)').matches

    let W = 0
    let H = 0
    let dpr = 1
    let cachedGrad: CanvasGradient | null = null
    let cachedGradKey = ''
    let lighthouseSprite: HTMLCanvasElement | null = null
    let spriteBaseY = 0
    let needsDraw = true

    const rebuildLighthouseSprite = () => {
      if (W === 0 || H === 0) return
      const off = document.createElement('canvas')
      off.width = Math.floor(W * dpr)
      off.height = Math.floor(H * dpr)
      const octx = off.getContext('2d')
      if (!octx) return
      octx.setTransform(dpr, 0, 0, dpr, 0, 0)
      spriteBaseY = H - 68
      drawLighthouseLineart(octx, W * 0.5, spriteBaseY + 6, W, H, 0, 1, false)
      lighthouseSprite = off
    }

    const resize = () => {
      const rect = canvas.getBoundingClientRect()
      W = rect.width
      H = rect.height
      if (W === 0 || H === 0) return
      const isMobile = isCoarsePointer || W < 768
      const maxDpr = isMobile ? 1.25 : 2
      dpr = Math.min(window.devicePixelRatio || 1, maxDpr)
      canvas.width = Math.floor(W * dpr)
      canvas.height = Math.floor(H * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      cachedGrad = null
      cachedGradKey = ''
      rebuildLighthouseSprite()
      needsDraw = true
    }

    resize()
    window.addEventListener('resize', resize)

    // Handcrafted parallax lineart cloud formations (3 cumulus variants + 2 high cirrus wisps)
    const cloudLayers: Array<{
      kind: 'cumulus' | 'cirrus'
      variant?: 0 | 1 | 2
      xFrac: number
      yFrac: number
      scale: number
      speed: number
      depth: number
      alpha: number
    }> = [
      { kind: 'cirrus', xFrac: 0.24, yFrac: 0.11, scale: 1.05, speed: 0.004, depth: 16, alpha: 0.9 },
      { kind: 'cirrus', xFrac: 0.78, yFrac: 0.15, scale: 0.85, speed: 0.0032, depth: 12, alpha: 0.8 },
      { kind: 'cumulus', variant: 2, xFrac: 0.48, yFrac: 0.12, scale: 0.88, speed: 0.005, depth: 20, alpha: 0.78 },
      { kind: 'cumulus', variant: 0, xFrac: 0.16, yFrac: 0.22, scale: 1.02, speed: 0.0078, depth: 34, alpha: 1.0 },
      { kind: 'cumulus', variant: 1, xFrac: 0.8, yFrac: 0.26, scale: 0.95, speed: 0.0066, depth: 30, alpha: 0.96 },
    ]

    let rafId = 0
    let lastDrawTime = 0
    let lastFrameNow = 0

    const render = (now: number) => {
      rafId = window.requestAnimationFrame(render)
      if (W === 0 || H === 0) return
      const dt = lastFrameNow > 0 ? Math.min(0.05, Math.max(0.001, (now - lastFrameNow) / 1000)) : 0.016
      lastFrameNow = now

      const {
        beamWide: wide,
        status: st,
        hasMessages: chatting,
        hoverNarrowBeam: hoveringBeam,
        accentHex: accent,
      } = propsRef.current
      const px = pointerXRef.current ?? 0.5
      const isMobile = isCoarsePointer || W < 768
      const typingOnMobile = isMobile && Boolean(inputFocusedRef.current)
      const s = stateRef.current

      const NARROW_APERTURE = 0.085
      const FILL_DURATION = 560 // Phase 1: top-center pours down into 1 full vertical bar
      const BLOOM_DURATION = 680 // Phase 2: immediately sweeps wide at smooth normal speed

      if (s.introStart < 0) {
        s.lastWide = wide
        if (reduced) {
          s.fill = 1
          s.aperture = wide ? 1.0 : NARROW_APERTURE
          s.introStart = now - (FILL_DURATION + BLOOM_DURATION + 100)
        } else {
          s.fill = 0
          s.aperture = NARROW_APERTURE
          s.introStart = now + 80
        }
      }

      const introElapsed = now - s.introStart
      const introDone = introElapsed >= FILL_DURATION + BLOOM_DURATION

      if (wide !== s.lastWide) {
        s.lastWide = wide
        s.fill = 1
        s.toggleFrom = s.aperture
        s.toggleTo = wide ? 1.0 : NARROW_APERTURE
        s.toggleStart = now
        s.toggleDuration = reduced ? 1 : wide ? 660 : 540
        needsDraw = true
      }

      const toggleActive =
        s.toggleStart >= 0 && now - s.toggleStart < s.toggleDuration
      const desiredAim = (px - 0.5) * (wide ? 0.42 : 0.92)
      const desiredArtAlpha = chatting ? 0.36 : 0.78
      const desiredHorizon = chatting ? (W < 640 ? 132 : 120) : W < 640 ? 74 : 68
      const desiredHoverGlow = !wide && hoveringBeam ? 1 : 0

      const isAnimating =
        !introDone ||
        toggleActive ||
        st === 'retrieving' ||
        Math.abs(desiredHorizon - s.horizonOffset) > 0.4 ||
        Math.abs(desiredArtAlpha - s.artAlpha) > 0.005 ||
        Math.abs(desiredHoverGlow - s.hoverGlow) > 0.005 ||
        Math.abs(desiredAim - s.aim) > (wide ? 0.004 : 0.0006)

      // Freeze settled idle redraws while typing on mobile so keystrokes get 100% of the main thread
      if (typingOnMobile && !isAnimating && !needsDraw) {
        return
      }

      // Throttle settled idle cloud drift on mobile to ~24 FPS (full native FPS during beam motion/gyro/scan)
      if (isMobile && !isAnimating && !needsDraw && now - lastDrawTime < 42) {
        return
      }

      lastDrawTime = now
      needsDraw = false

      const baseRgb = hexToRgb(accent)

      let ignitionFlash = 0

      if (s.toggleStart >= 0) {
        // Manual toggle narrow <-> wide via Lighthouse crest click
        s.fill = 1
        const u = Math.min(1, (now - s.toggleStart) / s.toggleDuration)
        const eased =
          s.toggleTo > s.toggleFrom
            ? cubicBezier(0.22, 0.06, 0.18, 1.0, u)
            : cubicBezier(0.4, 0.0, 0.2, 1.0, u)
        s.aperture = s.toggleFrom + (s.toggleTo - s.toggleFrom) * eased
      } else if (!introDone) {
        if (introElapsed <= 0) {
          s.fill = 0
          s.aperture = NARROW_APERTURE
        } else if (introElapsed < FILL_DURATION) {
          // Phase 1: Vertical beam smoothly fills from top-center downward to the Lighthouse lamp
          const uFill = introElapsed / FILL_DURATION
          s.fill = cubicBezier(0.28, 0.06, 0.24, 1.0, uFill)
          s.aperture = NARROW_APERTURE
        } else {
          // Phase 2: 1 full vertical bar complete -> ignite & bloom wide immediately!
          s.fill = 1
          const uBloom = Math.min(1, (introElapsed - FILL_DURATION) / BLOOM_DURATION)
          const eased = cubicBezier(0.22, 0.06, 0.18, 1.0, uBloom)
          s.aperture = NARROW_APERTURE + (1.0 - NARROW_APERTURE) * eased
          // Subtle ignition pulse right as the falling beam hits the lantern
          ignitionFlash = Math.max(0, 1 - uBloom * 3.2)
        }
      } else {
        s.fill = 1
        s.aperture = wide ? 1.0 : NARROW_APERTURE
      }

      // Frame-rate independent exponential smoothing (silky at 60Hz, 90Hz, and 120Hz!)
      const aimAlpha = 1 - Math.exp(-(wide ? 5.5 : 14) * dt)
      s.aim += (desiredAim - s.aim) * aimAlpha
      s.artAlpha += (desiredArtAlpha - s.artAlpha) * (1 - Math.exp(-6 * dt))
      s.horizonOffset += (desiredHorizon - s.horizonOffset) * (reduced ? 1 : 1 - Math.exp(-8 * dt))
      s.hoverGlow += (desiredHoverGlow - s.hoverGlow) * (1 - Math.exp(-10 * dt))

      if (st === 'retrieving' && !reduced) {
        s.sweepPhase += 0.085
      } else if (!reduced) {
        s.sweepPhase += 0.006
      }

      // 1. Pitch-black night sky
      ctx.fillStyle = '#0B0B0B'
      ctx.fillRect(0, 0, W, H)

      // Origin aligned dead-center behind the bottom lighthouse crest pedestal
      const ox = W * 0.5
      const oy = H - s.horizonOffset
      const maxLen = Math.hypot(W, H) * 1.25

      // 2. TRUE Circular Arc Clip + Phase 1 Vertical Fill-Down Clip (top-center -> bottom)
      const halfSpread = 0.055 + s.aperture * (Math.PI / 2 - 0.035) + s.hoverGlow * 0.018
      const aimOffset = wide ? s.aim * 0.18 : s.aim * 0.85
      const centerAngle = -Math.PI / 2 + aimOffset
      const leftAngle = centerAngle - halfSpread
      const rightAngle = centerAngle + halfSpread

      // Expose exact live cone geometry for pixel-accurate click hit-testing on the illuminated beam
      beamGeomRef.current = { ox, oy, leftAngle, rightAngle }

      const fillY = s.fill * (oy + 10)

      ctx.save()
      if (s.fill < 0.999) {
        ctx.beginPath()
        ctx.rect(0, 0, W, fillY)
        ctx.clip()
      }
      ctx.beginPath()
      ctx.moveTo(ox - 16, oy)
      ctx.arc(ox, oy, maxLen, leftAngle, rightAngle, false)
      ctx.lineTo(ox + 16, oy)
      ctx.closePath()
      ctx.clip()

      // 3. Rich Lighthouse Sky Fill derived from live accent color (cached per geometry + accent)
      const gradKey = `${Math.round(W)}:${Math.round(H)}:${Math.round(oy)}:${accent}`
      if (!cachedGrad || cachedGradKey !== gradKey) {
        const skyGrad = ctx.createRadialGradient(ox, oy, 16, ox, oy - H * 0.35, maxLen * 0.82)
        skyGrad.addColorStop(0, mixRgb(baseRgb, [255, 255, 245], 0.65))
        skyGrad.addColorStop(0.18, accent)
        skyGrad.addColorStop(0.65, mixRgb(baseRgb, [0, 0, 0], 0.12))
        skyGrad.addColorStop(1, mixRgb(baseRgb, [0, 0, 0], 0.34))
        cachedGrad = skyGrad
        cachedGradKey = gradKey
      }
      ctx.fillStyle = cachedGrad
      ctx.fillRect(0, 0, W, H)

      // 4. Crisp Temple-style Volumetric Radial Ray Wedges fanning cleanly to the top of the sky
      for (let i = 0; i < RAY_DEFS.length; i++) {
        const r = RAY_DEFS[i]
        const drift = Math.sin(now * 0.00045 + i * 1.3) * 0.028 + s.aim * 0.22
        const a0 = -Math.PI / 2 + r.a * Math.max(0.2, s.aperture) + drift
        const a1 = a0 + r.w * Math.max(0.32, s.aperture)

        ctx.fillStyle = r.dark
          ? `rgba(74, 48, 0, ${r.op})`
          : `rgba(255, 249, 206, ${r.op})`
        ctx.beginPath()
        ctx.moveTo(ox, oy)
        ctx.arc(ox, oy, maxLen, a0, a1, false)
        ctx.closePath()
        ctx.fill()
      }

      // 5. Active Scanning Searchlight Sweep when retrieving RAG context!
      if (st === 'retrieving') {
        const scanA = -Math.PI / 2 + Math.sin(s.sweepPhase) * 0.82
        ctx.fillStyle = 'rgba(255, 253, 228, 0.36)'
        ctx.beginPath()
        ctx.moveTo(ox, oy)
        ctx.arc(ox, oy, maxLen, scanA - 0.11, scanA + 0.11, false)
        ctx.closePath()
        ctx.fill()
      }

      // 6. Realistic Architectural Pen-and-Ink Lineart Clouds with Parallax
      const respScale = Math.min(1.12, Math.max(0.52, W / 1180))
      for (const layer of cloudLayers) {
        const sc = layer.scale * respScale
        const wrapW = W + 360 * sc
        const drift = reduced ? 0 : now * layer.speed
        const rawX = (layer.xFrac * wrapW + drift) % wrapW
        const cx = rawX - 180 * sc - s.aim * layer.depth
        const cy = H * layer.yFrac
        const alpha = layer.alpha * (0.55 + 0.45 * s.artAlpha)

        if (layer.kind === 'cirrus') {
          drawLineartCirrus(ctx, cx, cy, sc, alpha)
        } else {
          drawLineartCloud(ctx, cx, cy, sc, layer.variant ?? 0, alpha)
        }
      }

      // 7. Hand-crafted Architectural Lineart Lighthouse (cached offscreen sprite -> single GPU blit!)
      if (lighthouseSprite) {
        ctx.save()
        ctx.globalAlpha = s.artAlpha
        ctx.drawImage(lighthouseSprite, 0, oy - spriteBaseY, W, H)
        ctx.restore()
      } else {
        drawLighthouseLineart(ctx, ox, oy + 6, W, H, now, s.artAlpha, st === 'retrieving')
      }

      // Dynamic Fresnel lens pulse overlay only while retrieving
      if (st === 'retrieving') {
        const th = Math.min(H * 0.64, W * 1.15, 470)
        const sc = th / 420
        const lensY = oy + 6 - 314 * sc
        const pulse = 0.45 + 0.35 * Math.sin(now * 0.015)
        const lensGlow = ctx.createRadialGradient(ox, lensY, 2, ox, lensY, 38 * sc)
        lensGlow.addColorStop(0, `rgba(255, 254, 236, ${pulse})`)
        lensGlow.addColorStop(1, 'rgba(255, 220, 80, 0)')
        ctx.fillStyle = lensGlow
        ctx.beginPath()
        ctx.arc(ox, lensY, 38 * sc, 0, Math.PI * 2)
        ctx.fill()
      }

      // Luminous leading front edge while the vertical beam pours downward in Phase 1
      if (s.fill > 0.01 && s.fill < 0.995) {
        const edgeGrad = ctx.createLinearGradient(0, fillY - 56, 0, fillY)
        edgeGrad.addColorStop(0, 'rgba(255, 253, 224, 0)')
        edgeGrad.addColorStop(0.75, 'rgba(255, 253, 224, 0.42)')
        edgeGrad.addColorStop(1, 'rgba(255, 255, 240, 0.92)')
        ctx.fillStyle = edgeGrad
        ctx.fillRect(0, fillY - 56, W, 56)
      }

      // Subtle luminous warmth when hovering the clickable narrowed beam
      if (s.hoverGlow > 0.01) {
        ctx.fillStyle = `rgba(255, 252, 224, ${(s.hoverGlow * 0.14).toFixed(3)})`
        ctx.fillRect(0, 0, W, H)
      }

      // Crisp warm core glow directly around the bottom beacon notch (pulses brighter on Phase 1 -> 2 ignition!)
      const lanternR = 118 + ignitionFlash * 68 + s.hoverGlow * 36
      const lantern = ctx.createRadialGradient(ox, oy, 2, ox, oy, lanternR)
      lantern.addColorStop(0, `rgba(255, 253, 232, ${Math.min(1, 0.92 + ignitionFlash * 0.08)})`)
      lantern.addColorStop(0.45, `rgba(255, 224, 92, ${0.32 + ignitionFlash * 0.35})`)
      lantern.addColorStop(1, 'rgba(255, 210, 40, 0)')
      ctx.fillStyle = lantern
      ctx.beginPath()
      ctx.arc(ox, oy, lanternR, 0, Math.PI * 2)
      ctx.fill()

      ctx.restore()

      // 8. Temple-style Dark Angled Ground Horizon cradling the bottom Lighthouse Pedestal
      ctx.fillStyle = '#0B0B0B'
      ctx.beginPath()
      ctx.moveTo(0, oy - 38)
      ctx.lineTo(ox, oy + 4)
      ctx.lineTo(W, oy - 38)
      ctx.lineTo(W, H)
      ctx.lineTo(0, H)
      ctx.closePath()
      ctx.fill()
    }

    rafId = window.requestAnimationFrame(render)
    return () => {
      window.cancelAnimationFrame(rafId)
      window.removeEventListener('resize', resize)
    }
  }, [beamGeomRef, pointerXRef, inputFocusedRef])

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full"
    />
  )
})

