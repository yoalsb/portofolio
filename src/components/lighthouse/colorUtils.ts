export interface BeamGeometry {
  ox: number
  oy: number
  leftAngle: number
  rightAngle: number
}

export function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '').trim()
  if (clean.length === 3) {
    return [
      parseInt(clean[0] + clean[0], 16),
      parseInt(clean[1] + clean[1], 16),
      parseInt(clean[2] + clean[2], 16),
    ]
  }
  if (clean.length === 6) {
    const n = parseInt(clean, 16)
    if (!Number.isNaN(n)) return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
  }
  return [247, 201, 39]
}

export function mixRgb(
  rgb: [number, number, number],
  target: [number, number, number],
  t: number,
  alpha = 1,
): string {
  const r = Math.round(rgb[0] + (target[0] - rgb[0]) * t)
  const g = Math.round(rgb[1] + (target[1] - rgb[1]) * t)
  const b = Math.round(rgb[2] + (target[2] - rgb[2]) * t)
  return alpha >= 1 ? `rgb(${r}, ${g}, ${b})` : `rgba(${r}, ${g}, ${b}, ${alpha})`
}
