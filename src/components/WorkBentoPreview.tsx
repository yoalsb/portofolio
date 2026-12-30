import type { WorkItem } from '../data/portfolio'

interface WorkBentoPreviewProps {
  kind: WorkItem['previewKind']
  title: string
  compact?: boolean
}

export function WorkBentoPreview({ kind, title, compact = false }: WorkBentoPreviewProps) {
  const heightCls = compact ? 'h-44 sm:h-52' : 'h-48 sm:h-56 md:h-64'

  if (kind === 'ayeuna') {
    return (
      <div
        className={`relative flex ${heightCls} w-full items-center justify-center overflow-hidden rounded-[10px] bg-[#0D0D0C] px-6`}
      >
        <img
          src="/ayeuna-logo.png"
          alt={title}
          className="h-12 w-auto object-contain transition-transform duration-300 group-hover:scale-[1.04] sm:h-16"
        />
      </div>
    )
  }

  if (kind === 'openchess') {
    const squares = Array.from({ length: 32 }, (_, i) => {
      const r = Math.floor(i / 8)
      const c = i % 8
      return (r + c) % 2 === 1
    })
    return (
      <div
        className={`relative flex ${heightCls} w-full items-center justify-center overflow-hidden rounded-[10px] bg-[#0D0D0C] p-5`}
      >
        <div className="relative w-full max-w-[260px] overflow-hidden rounded-[8px] border border-white/8 bg-[#141413] p-2.5 transition-transform duration-300 group-hover:scale-[1.025]">
          <div className="grid grid-cols-8 gap-0 overflow-hidden rounded-[4px]">
            {squares.map((dark, idx) => (
              <div
                key={idx}
                className="aspect-square"
                style={{ backgroundColor: dark ? '#242422' : '#3A3A36' }}
              />
            ))}
          </div>
          {/* 8 cols x 4 rows (each square = 20x20 in 160x80 viewBox) */}
          <svg
            viewBox="0 0 160 80"
            className="pointer-events-none absolute inset-2.5 h-[calc(100%-20px)] w-[calc(100%-20px)]"
            aria-hidden="true"
          >
            <defs>
              <marker
                id="oc-arrow"
                viewBox="0 0 8 8"
                refX="6"
                refY="4"
                markerWidth="5"
                markerHeight="5"
                orient="auto"
              >
                <path d="M0 0 L8 4 L0 8 z" fill="#F7C927" />
              </marker>
            </defs>

            {/* Opening move arrow (e.g. e4 advance) */}
            <path
              d="M90 70 L90 36"
              stroke="#F7C927"
              strokeWidth="2.8"
              strokeLinecap="round"
              markerEnd="url(#oc-arrow)"
              opacity="0.92"
            />

            {/* White Knight on f3 (col 5, row 2 -> x:100..120, y:40..60) */}
            <g transform="translate(101.5, 41.5) scale(0.38)">
              <path
                d="M22 10c10.5 1 16.5 8 16 29H15c0-9 10-6.5 8-21M24 18c.38 2.91-5.55 7.37-8 9-3 2-2.82 4.34-5 4-1.042-.94 1.41-3.04 0-3-1 0 .19 1.23-1 2-1 0-4.003 1-4-4 0-2 6-12 6-12s1.89-1.9 2-3.5c-.73-.994-.5-2-.5-3 1-1 3 2.5 3 2.5h2s.78-1.992 2.5-3c1 0 1 3 1 3"
                fill="#F2F2F0"
                stroke="#0B0B0B"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <circle cx="15" cy="15.5" r="1.4" fill="#0B0B0B" />
            </g>

            {/* White Pawn on d4 (col 3, row 2 -> x:60..80, y:40..60) */}
            <g transform="translate(61.5, 41.5) scale(0.38)">
              <path
                d="M22.5 9c-2.21 0-4 1.79-4 4 0 .89.29 1.71.78 2.38C17.33 16.5 16 18.59 16 21c0 2.03.94 3.84 2.41 5.03-3 1.06-7.41 5.55-7.41 13.47h23c0-7.92-4.41-12.41-7.41-13.47 1.47-1.19 2.41-3 2.41-5.03 0-2.41-1.33-4.5-3.28-5.62.49-.67.78-1.49.78-2.38 0-2.21-1.79-4-4-4z"
                fill="#F2F2F0"
                stroke="#0B0B0B"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </g>

            {/* Black Pawn on c5 (col 2, row 1 -> x:40..60, y:20..40) */}
            <g transform="translate(41.5, 21.5) scale(0.38)">
              <path
                d="M22.5 9c-2.21 0-4 1.79-4 4 0 .89.29 1.71.78 2.38C17.33 16.5 16 18.59 16 21c0 2.03.94 3.84 2.41 5.03-3 1.06-7.41 5.55-7.41 13.47h23c0-7.92-4.41-12.41-7.41-13.47 1.47-1.19 2.41-3 2.41-5.03 0-2.41-1.33-4.5-3.28-5.62.49-.67.78-1.49.78-2.38 0-2.21-1.79-4-4-4z"
                fill="#121211"
                stroke="#D6D6D2"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </g>

            {/* Black Knight on c6 (col 2, row 0 -> x:40..60, y:0..20) */}
            <g transform="translate(121.5, 1.5) scale(0.38)">
              <path
                d="M22 10c10.5 1 16.5 8 16 29H15c0-9 10-6.5 8-21M24 18c.38 2.91-5.55 7.37-8 9-3 2-2.82 4.34-5 4-1.042-.94 1.41-3.04 0-3-1 0 .19 1.23-1 2-1 0-4.003 1-4-4 0-2 6-12 6-12s1.89-1.9 2-3.5c-.73-.994-.5-2-.5-3 1-1 3 2.5 3 2.5h2s.78-1.992 2.5-3c1 0 1 3 1 3"
                fill="#121211"
                stroke="#D6D6D2"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <circle cx="15" cy="15.5" r="1.4" fill="#D6D6D2" />
            </g>
          </svg>
        </div>
      </div>
    )
  }

  if (kind === 'snapwithfriends') {
    return (
      <div
        className={`relative flex ${heightCls} w-full items-center justify-center overflow-hidden rounded-[10px] bg-[#0D0D0C] p-4`}
      >
        <div className="flex items-center gap-3">
          <div className="flex w-[86px] -rotate-3 flex-col gap-1.5 rounded-[5px] bg-[#F2F2F0] p-1.5 pb-3 shadow-2xl transition-transform duration-300 group-hover:rotate-0 group-hover:scale-[1.04] sm:w-[94px]">
            <div className="aspect-[4/3] w-full rounded-[2px] bg-[#1D1D1B]" />
            <div className="aspect-[4/3] w-full rounded-[2px] bg-[#2D2D2A]" />
            <div className="aspect-[4/3] w-full rounded-[2px] bg-[#181816]" />
          </div>
          <div className="flex w-[76px] translate-y-2 rotate-6 flex-col gap-1.5 rounded-[5px] border border-white/10 bg-[#1B1B19] p-1.5 pb-3 opacity-80 transition-transform duration-300 group-hover:rotate-3 sm:w-[82px]">
            <div className="aspect-[4/3] w-full rounded-[2px] bg-[#2A2A27]" />
            <div className="aspect-[4/3] w-full rounded-[2px] bg-[#363632]" />
            <div className="aspect-[4/3] w-full rounded-[2px] bg-[#222220]" />
          </div>
        </div>
      </div>
    )
  }

  if (kind === 'pixpet') {
    const drawPixelRows = (rows: string[], map: Record<string, string>, ox: number, oy: number, px = 3) =>
      rows.flatMap((row, r) =>
        row.split('').map((ch, c) =>
          ch === '.' || !map[ch] ? null : (
            <rect
              key={`${ox}-${oy}-${r}-${c}`}
              x={ox + c * px}
              y={oy + r * px}
              width={px}
              height={px}
              fill={map[ch]}
            />
          ),
        ),
      )

    const catWalk = [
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
    ]
    const duckWalk = [
      '...........ooooo......',
      '..........obbbbbo.....',
      '.........obbbbbbeo....',
      '.........obbbbbbbppo..',
      '.........obbbbbbbpppo.',
      '.........obwwwwwbboo..',
      '..oo....oobbbbbbbbo...',
      '.obbo..obbdddbbbbbo...',
      '.obbooobbdddddbbbbo...',
      '..obbbbbbbdddbbbbbbo..',
      '..obbbbbwwwwwwbbbbbo..',
      '...oobbbbbbbbbbbboo...',
      '.....opo....opo.......',
      '....oppo...oppo.......',
    ]
    const frogSit = [
      '......oooo...oooo.....',
      '.....obwwbo.obwwbo....',
      '.....obwebo.obwebo....',
      '....obbbbbbobbbbbbo...',
      '...obbbbbbbbbbbbbbbo..',
      '...obpbwwwwwwwwwwpbo..',
      '..obbbwwwwwwwwwwwwbbo.',
      '..obbbbbwwwwwwwwbbbbo.',
      '...obddbbbbbbbbddbbo..',
      '..obbo.oooooooo.obbo..',
      '.obbbo..........obbbo.',
      '..ooo............ooo..',
    ]

    return (
      <div
        className={`relative flex ${heightCls} w-full items-center justify-center overflow-hidden rounded-[10px] bg-[#0D0D0C] px-4`}
      >
        <div className="relative flex w-full max-w-[300px] items-end justify-center rounded-[10px] border border-white/8 bg-[#141413] px-4 pt-6 pb-4 transition-transform duration-300 group-hover:scale-[1.02]">
          <svg
            viewBox="0 0 240 72"
            className="h-16 w-full sm:h-[70px]"
            shapeRendering="crispEdges"
            aria-hidden="true"
          >
            {/* Subtle ground line & pet shadows */}
            <line x1="12" y1="62" x2="228" y2="62" stroke="rgba(255,255,255,0.08)" strokeWidth="1" />
            <ellipse cx="48" cy="62" rx="20" ry="2.5" fill="rgba(0,0,0,0.5)" />
            <ellipse cx="122" cy="62" rx="18" ry="2.5" fill="rgba(0,0,0,0.5)" />
            <ellipse cx="192" cy="62" rx="19" ry="2.5" fill="rgba(0,0,0,0.5)" />

            {/* Floating pixel heart over cat */}
            <g className="transition-transform duration-300 group-hover:-translate-y-1.5">
              <path
                d="M52 10h2v2h2v-2h2v2h2v3h-2v2h-2v2h-2v-2h-2v-2h-2v-3h2z"
                fill="#F7C927"
                opacity="0.92"
              />
            </g>

            {/* Tuxedo Cat */}
            {drawPixelRows(
              catWalk,
              {
                o: '#565650',
                b: '#222220',
                d: '#32322E',
                s: '#141413',
                w: '#F2F2F0',
                p: '#E8A4A4',
                e: '#F7C927',
                c: '#F7C927',
              },
              14,
              20,
              3,
            )}

            {/* Plump Duck */}
            {drawPixelRows(
              duckWalk,
              {
                o: '#635B3A',
                b: '#F7C927',
                d: '#D8A216',
                w: '#FFF6D0',
                p: '#EE762A',
                e: '#181816',
              },
              89,
              20,
              3,
            )}

            {/* Frog */}
            {drawPixelRows(
              frogSit,
              {
                o: '#22522E',
                b: '#5CC062',
                d: '#3E9246',
                w: '#D8F4C4',
                p: '#F098A2',
                e: '#141814',
              },
              159,
              26,
              3,
            )}
          </svg>
        </div>
      </div>
    )
  }

  if (kind === 'ppta') {
    return (
      <div
        className={`relative flex ${heightCls} w-full items-center justify-center overflow-hidden rounded-[10px] bg-[#0D0D0C] p-5`}
      >
        <div className="w-full max-w-[240px] rounded-[10px] border border-white/8 bg-[#141413] p-5 transition-transform duration-300 group-hover:-translate-y-0.5">
          <div className="h-1.5 w-10 rounded-full bg-[#F7C927]/85" />
          <div className="mt-4 space-y-2.5">
            <div className="h-2 w-4/5 rounded-full bg-[#F2F2F0]/80" />
            <div className="h-1.5 w-full rounded-full bg-white/14" />
            <div className="h-1.5 w-11/12 rounded-full bg-white/12" />
            <div className="h-1.5 w-3/4 rounded-full bg-white/10" />
          </div>
          <div className="mt-5 flex gap-2">
            <div className="h-1.5 w-10 rounded-full bg-white/18" />
            <div className="h-1.5 w-8 rounded-full bg-white/12" />
            <div className="h-1.5 w-12 rounded-full bg-white/12" />
          </div>
        </div>
      </div>
    )
  }

  if (kind === 'sheepstock') {
    const qrPattern = [
      1, 1, 1, 0, 1, 1, 1,
      1, 0, 1, 1, 1, 0, 1,
      1, 1, 1, 0, 1, 1, 1,
      0, 1, 0, 1, 0, 1, 0,
      1, 1, 1, 1, 1, 0, 1,
      1, 0, 1, 0, 1, 1, 0,
      1, 1, 1, 0, 0, 1, 1,
    ]
    return (
      <div
        className={`relative flex ${heightCls} w-full items-center justify-center overflow-hidden rounded-[10px] bg-[#0D0D0C] p-5`}
      >
        <div className="flex w-full max-w-[250px] items-center gap-4 rounded-[10px] border border-white/8 bg-[#141413] p-4 transition-transform duration-300 group-hover:scale-[1.02]">
          <div className="grid h-16 w-16 shrink-0 grid-cols-7 gap-[2px] rounded-[6px] bg-[#F2F2F0] p-1.5">
            {qrPattern.map((on, i) => (
              <div
                key={i}
                className="rounded-[1px]"
                style={{ backgroundColor: on ? '#0B0B0B' : 'transparent' }}
              />
            ))}
          </div>
          <div className="flex h-12 min-w-0 flex-1 items-end gap-1.5">
            {[38, 62, 54, 78, 72, 94, 82].map((pct, i) => (
              <div
                key={i}
                className="flex-1 rounded-t-[2px]"
                style={{
                  height: `${pct}%`,
                  backgroundColor: i === 5 ? '#F2F2F0' : 'rgba(242,242,240,0.2)',
                }}
              />
            ))}
          </div>
        </div>
      </div>
    )
  }

  if (kind === 'iot') {
    return (
      <div
        className={`relative flex ${heightCls} w-full items-center justify-center overflow-hidden rounded-[10px] bg-[#0D0D0C] p-5`}
      >
        <div className="flex w-full max-w-[252px] items-center gap-4 rounded-[10px] border border-white/8 bg-[#141413] p-4 transition-transform duration-300 group-hover:scale-[1.02]">
          {/* Minimalist ESP32 board silhouette with side header pins */}
          <div className="relative flex h-16 w-12 shrink-0 flex-col items-center justify-center rounded-[5px] border border-white/15 bg-[#1C1C1A]">
            <div className="h-5 w-6 rounded-[2px] bg-[#2D2D2A]" />
            <div className="mt-1.5 h-1.5 w-1.5 rounded-full bg-[#F7C927]" />
          </div>
          {/* Minimalist OLED screen with clean sensor waveform */}
          <div className="flex h-16 min-w-0 flex-1 items-center justify-center rounded-[6px] border border-white/10 bg-[#0B0B0B] px-3">
            <svg viewBox="0 0 120 40" className="h-8 w-full" fill="none" aria-hidden="true">
              <path
                d="M4 28 C18 28, 22 12, 36 16 C48 20, 56 30, 70 18 C82 8, 94 24, 116 14"
                stroke="#F2F2F0"
                strokeWidth="2.2"
                strokeLinecap="round"
              />
              <circle cx="116" cy="14" r="3" fill="#F7C927" />
            </svg>
          </div>
        </div>
      </div>
    )
  }

  if (kind === 'library') {
    return (
      <div
        className={`relative flex ${heightCls} w-full items-center justify-center overflow-hidden rounded-[10px] bg-[#0D0D0C] p-5`}
      >
        <div className="w-full max-w-[248px] rounded-[10px] border border-white/8 bg-[#141413] p-4 transition-transform duration-300 group-hover:scale-[1.02]">
          {/* Minimalist search bar silhouette */}
          <div className="flex items-center gap-2 rounded-[6px] bg-[#0B0B0B] px-3 py-2">
            <div className="h-2.5 w-2.5 rounded-full border border-white/40" />
            <div className="h-1.5 w-20 rounded-full bg-white/20" />
          </div>
          {/* Minimalist stacked book spines on shelf */}
          <div className="mt-4 flex h-12 items-end justify-center gap-2 px-2">
            <div className="h-11 w-3.5 rounded-[2px] bg-white/22" />
            <div className="h-9 w-3 rounded-[2px] bg-white/14" />
            <div className="h-12 w-4 rounded-[2px] bg-[#F2F2F0]/80" />
            <div className="h-10 w-3.5 rounded-[2px] bg-white/18" />
            <div className="h-11 w-3 rounded-[2px] bg-white/26" />
            <div className="h-8 w-4 -rotate-6 rounded-[2px] bg-[#F7C927]/80" />
          </div>
        </div>
      </div>
    )
  }

  return (
    <div
      className={`relative flex ${heightCls} w-full items-center justify-center overflow-hidden rounded-[10px] bg-[#0D0D0C] p-5`}
    >
      <div className="w-full max-w-[256px] space-y-3 rounded-[10px] border border-white/8 bg-[#141413] p-5 transition-transform duration-300 group-hover:scale-[1.02]">
        {[34, 68, 48].map((pct, idx) => (
          <div key={idx} className="h-2 w-full overflow-hidden rounded-full bg-white/10">
            <div
              className="h-full rounded-full"
              style={{
                width: `${pct}%`,
                backgroundColor: idx === 1 ? '#F2F2F0' : 'rgba(242,242,240,0.45)',
              }}
            />
          </div>
        ))}
      </div>
    </div>
  )
}
