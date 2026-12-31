import { motion } from 'motion/react'
import { usePortfolio } from '../hooks/usePortfolio'
import {
  buildCalendarWeeks,
  CONTRIB_LEVELS,
  type ContributionDay,
} from '../hooks/useGithubContributions'

export type ActivePanel =
  | null
  | { kind: 'about' }
  | { kind: 'building' }
  | { kind: 'work'; slug?: string }
  | { kind: 'labs' }
  | { kind: 'contact' }

interface BramGridViewProps {
  days: ContributionDay[]
  totalContribs: number | null
  timeWib: string
  onOpenPanel: (panel: ActivePanel) => void
  onOpenShell: () => void
}

export function BramGridView({
  days,
  totalContribs,
  timeWib,
  onOpenPanel,
  onOpenShell,
}: BramGridViewProps) {
  const { config } = usePortfolio()
  const { owner, works, appearance } = config
  const { tileLabels } = appearance
  const previewWeeks = buildCalendarWeeks(days, 22)

  return (
    <section
      id="workspace-grid"
      className="flex min-h-[100dvh] w-full snap-start flex-col gap-2.5 bg-[#0B0B0B] p-3 pb-[max(1rem,env(safe-area-inset-bottom))] sm:gap-3 lg:h-[100dvh]"
    >
      {/* ================= TOP ROW: Phone (1 col) -> Tablet (5+7) -> Desktop (4+8) ================= */}
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-12 sm:gap-3 lg:flex-1">
        {/* Tile 1: About me */}
        <motion.button
          type="button"
          onClick={() => onOpenPanel({ kind: 'about' })}
          whileHover={{ backgroundColor: '#1C1C1C' }}
          whileTap={{ scale: 0.994 }}
          className="group relative flex min-h-[164px] cursor-pointer flex-col justify-between overflow-hidden rounded-[10px] bg-[#161616] p-5 text-left transition-colors active:bg-[#1E1E1E] sm:col-span-5 sm:min-h-[230px] sm:p-6 lg:col-span-4 lg:min-h-0"
        >
          <div className="flex w-full items-start justify-between gap-4">
            <div className="min-w-0 space-y-1.5 transition-opacity duration-300 hover-desktop:opacity-0 hover-desktop:group-hover:opacity-100">
              <p className="font-mono-clean text-[11px] text-[#8C8C88]">
                {owner.shortHandle}
                {timeWib ? ` · ${timeWib}` : ''}
              </p>
              <p className="hidden text-xs leading-relaxed text-[#6E6E68] sm:line-clamp-3">
                {owner.bioPrimary}
              </p>
            </div>
            {/* Visible calmly on mobile/tablet touchscreens; hover-revealed on desktop mouse */}
            <div className="pointer-events-none ml-auto h-20 w-16 shrink-0 overflow-hidden rounded-md opacity-85 grayscale transition-all duration-500 ease-out sm:h-28 sm:w-22 lg:h-32 lg:w-26 hover-desktop:opacity-0 hover-desktop:group-hover:translate-y-0 hover-desktop:group-hover:opacity-85">
              <img
                src={owner.portraitUrl}
                alt={owner.fullName}
                className="h-full w-full object-cover object-top"
              />
            </div>
          </div>

          <div className="mt-4 flex items-end justify-between gap-3 sm:mt-0">
            <span className="shrink-0 whitespace-nowrap text-[18px] font-medium tracking-[-0.02em] text-[#F2F2F0] sm:text-[19px]">
              {tileLabels.about}
            </span>
            <span className="font-mono-clean shrink-0 text-[11px] text-[#8C8C88] transition-opacity duration-300 hover-desktop:opacity-0 hover-desktop:group-hover:opacity-100">
              →
            </span>
          </div>
        </motion.button>

        {/* Tile 2: Work */}
        <motion.button
          type="button"
          onClick={() => onOpenPanel({ kind: 'work' })}
          whileHover={{ backgroundColor: '#1C1C1C' }}
          whileTap={{ scale: 0.994 }}
          className="group relative flex min-h-[184px] cursor-pointer flex-col justify-between overflow-hidden rounded-[10px] bg-[#161616] p-5 text-left transition-colors active:bg-[#1E1E1E] sm:col-span-7 sm:min-h-[230px] sm:p-6 lg:col-span-8 lg:min-h-0"
        >
          {/* Structured editorial project index (clean visual rhythm on tablet/mobile + hover reveal on desktop) */}
          <div className="w-full divide-y divide-white/[0.06] pr-0 transition-opacity duration-300 sm:pr-14 lg:pr-20 hover-desktop:opacity-0 hover-desktop:group-hover:opacity-100">
            {works.map((w, idx) => (
              <div
                key={w.slug}
                className="flex items-baseline justify-between gap-3 py-1.5 first:pt-0 last:pb-0 sm:py-2"
              >
                <div className="flex min-w-0 items-baseline gap-2.5">
                  <span className="font-mono-clean shrink-0 text-[10px] text-[#5A5A56]">
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  <span className="truncate text-[12.5px] text-[#B8B8B2] sm:text-[13px]">
                    {w.title}
                  </span>
                </div>
                <span className="font-mono-clean hidden shrink-0 text-[10.5px] text-[#6A6A64] sm:inline">
                  {w.category} · {w.year}
                </span>
              </div>
            ))}
          </div>

          <div className="mt-5 flex items-end justify-between gap-3 sm:mt-0">
            <span className="shrink-0 whitespace-nowrap text-[18px] font-medium tracking-[-0.02em] text-[#F2F2F0] sm:text-[19px]">
              {tileLabels.work}
            </span>
            <span className="font-mono-clean shrink-0 text-[11px] text-[#8C8C88] transition-opacity duration-300 hover-desktop:opacity-0 hover-desktop:group-hover:opacity-100">
              {String(works.length).padStart(2, '0')} →
            </span>
          </div>
        </motion.button>
      </div>

      {/* ================= BOTTOM ROW: Phone (stack + 2-col pair) -> Tablet (12 + 6 + 6) -> Desktop (3 + 6 + 3) ================= */}
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-12 sm:gap-3 lg:flex-1">
        {/* Left Pair: Ayeuna + Labs (Side-by-side 2 cols on Phone, Stacked 2 rows on Tablet & Desktop) */}
        <div className="order-2 grid grid-cols-2 gap-2.5 sm:col-span-6 sm:grid-cols-1 sm:grid-rows-2 sm:gap-3 lg:order-1 lg:col-span-3">
          <motion.button
            type="button"
            onClick={() =>
              onOpenPanel({ kind: 'work', slug: owner.studioWorkSlug || works[0]?.slug })
            }
            whileHover={{ backgroundColor: '#1C1C1C' }}
            whileTap={{ scale: 0.99 }}
            className="group flex min-h-[116px] cursor-pointer flex-col justify-between overflow-hidden rounded-[10px] bg-[#161616] p-4 text-left transition-colors active:bg-[#1E1E1E] sm:min-h-[94px] sm:p-6 lg:min-h-0"
          >
            <span className="font-mono-clean text-[11px] text-[#8C8C88] transition-opacity duration-300 hover-desktop:opacity-0 hover-desktop:group-hover:opacity-100">
              Studio
            </span>

            <div className="pointer-events-none my-1 flex items-center justify-center opacity-90 transition-all duration-400 ease-out hover-desktop:opacity-0 hover-desktop:group-hover:scale-105 hover-desktop:group-hover:opacity-95">
              <img
                src="/ayeuna-logo.png"
                alt={owner.studio}
                className="max-h-7 w-auto max-w-[78%] object-contain sm:max-h-9 lg:max-h-10"
              />
            </div>

            <div className="flex items-end justify-between gap-2">
              <span className="shrink-0 whitespace-nowrap text-[17px] font-medium tracking-[-0.02em] text-[#F2F2F0] sm:text-[19px]">
                {tileLabels.studio}
              </span>
              <span className="font-mono-clean shrink-0 text-[11px] text-[#8C8C88] transition-opacity duration-300 hover-desktop:opacity-0 hover-desktop:group-hover:opacity-100">
                →
              </span>
            </div>
          </motion.button>

          <motion.button
            type="button"
            onClick={() => onOpenPanel({ kind: 'labs' })}
            whileHover={{ backgroundColor: '#1C1C1C' }}
            whileTap={{ scale: 0.99 }}
            className="group flex min-h-[116px] cursor-pointer flex-col justify-between rounded-[10px] bg-[#161616] p-4 text-left transition-colors active:bg-[#1E1E1E] sm:min-h-[94px] sm:p-6 lg:min-h-0"
          >
            <span className="font-mono-clean text-[11px] text-[#8C8C88] transition-opacity duration-300 hover-desktop:opacity-0 hover-desktop:group-hover:opacity-100">
              <span className="sm:hidden">Play</span>
              <span className="hidden sm:inline">Experiments</span>
            </span>
            <div className="flex items-end justify-between gap-2">
              <span className="shrink-0 whitespace-nowrap text-[17px] font-medium tracking-[-0.02em] text-[#F2F2F0] sm:text-[19px]">
                {tileLabels.labs}
              </span>
              <span className="font-mono-clean shrink-0 text-[11px] text-[#8C8C88] transition-opacity duration-300 hover-desktop:opacity-0 hover-desktop:group-hover:opacity-100">
                →
              </span>
            </div>
          </motion.button>
        </div>

        {/* Tile 4: Building (GitHub), prominent full-width on tablet, 6 cols on desktop */}
        <motion.button
          type="button"
          onClick={() => onOpenPanel({ kind: 'building' })}
          whileHover={{ backgroundColor: '#1C1C1C' }}
          whileTap={{ scale: 0.994 }}
          className="group order-1 flex min-h-[176px] cursor-pointer flex-col justify-between overflow-hidden rounded-[10px] bg-[#161616] p-5 text-left transition-colors active:bg-[#1E1E1E] sm:col-span-12 sm:min-h-[220px] sm:p-6 lg:order-2 lg:col-span-6 lg:min-h-0"
        >
          <div className="font-mono-clean flex w-full items-center justify-between gap-2 text-[11px] text-[#8C8C88] transition-opacity duration-300 hover-desktop:opacity-0 hover-desktop:group-hover:opacity-100">
            <span className="truncate">github.com/{owner.githubHandle}</span>
            <span className="shrink-0">
              {totalContribs !== null ? `${totalContribs} commits` : ''}
            </span>
          </div>

          {previewWeeks.length > 0 && (
            <div
              className="my-3.5 grid w-full gap-[3px] opacity-85 transition-opacity duration-400 sm:my-auto sm:gap-1 hover-desktop:opacity-0 hover-desktop:group-hover:opacity-95"
              style={{ gridTemplateColumns: `repeat(${previewWeeks.length}, minmax(0, 1fr))` }}
              aria-hidden="true"
            >
              {previewWeeks.map((week, wIdx) => (
                <div key={wIdx} className="grid grid-rows-7 gap-[3px] sm:gap-1">
                  {week.map((d, dIdx) =>
                    d ? (
                      <span
                        key={d.date}
                        className="aspect-square rounded-[2px]"
                        style={{ backgroundColor: CONTRIB_LEVELS[d.level] }}
                      />
                    ) : (
                      <span key={`e-${dIdx}`} className="aspect-square" />
                    ),
                  )}
                </div>
              ))}
            </div>
          )}

          <div className="flex items-end justify-between gap-3">
            <span className="shrink-0 whitespace-nowrap text-[18px] font-medium tracking-[-0.02em] text-[#F2F2F0] sm:text-[19px]">
              {tileLabels.building}
            </span>
            <span className="font-mono-clean shrink-0 text-[11px] text-[#8C8C88] transition-opacity duration-300 hover-desktop:opacity-0 hover-desktop:group-hover:opacity-100">
              @{owner.githubHandle} →
            </span>
          </div>
        </motion.button>

        {/* Right Pair: Side-by-side 2 cols on Phone, Stacked 2 rows on Tablet & Desktop */}
        <div className="order-3 grid grid-cols-2 gap-2.5 sm:col-span-6 sm:grid-cols-1 sm:grid-rows-2 sm:gap-3 lg:col-span-3">
          <motion.button
            type="button"
            onClick={onOpenShell}
            whileHover={{ backgroundColor: '#1C1C1C' }}
            whileTap={{ scale: 0.99 }}
            className="group flex min-h-[116px] cursor-pointer flex-col justify-between rounded-[10px] bg-[#161616] p-4 text-left transition-colors active:bg-[#1E1E1E] sm:min-h-[94px] sm:p-6 lg:min-h-0"
          >
            <span className="font-mono-clean text-[11px] text-[#8C8C88] transition-opacity duration-300 hover-desktop:opacity-0 hover-desktop:group-hover:opacity-100">
              <span className="hover-desktop:hidden">Ask AI</span>
              <span className="hidden hover-desktop:inline">Ask AI · ⌘K</span>
            </span>
            <div className="flex items-end justify-between gap-2">
              <span className="shrink-0 whitespace-nowrap text-[17px] font-medium tracking-[-0.02em] text-[#F2F2F0] sm:text-[19px]">
                {tileLabels.ask}
              </span>
              <span className="font-mono-clean shrink-0 text-[11px] text-[#8C8C88] transition-opacity duration-300 hover-desktop:opacity-0 hover-desktop:group-hover:opacity-100">
                →
              </span>
            </div>
          </motion.button>

          <motion.button
            type="button"
            onClick={() => onOpenPanel({ kind: 'contact' })}
            whileHover={{ backgroundColor: '#1C1C1C' }}
            whileTap={{ scale: 0.99 }}
            className="group flex min-h-[116px] cursor-pointer flex-col justify-between rounded-[10px] bg-[#161616] p-4 text-left transition-colors active:bg-[#1E1E1E] sm:min-h-[94px] sm:p-6 lg:min-h-0"
          >
            <span className="font-mono-clean text-[11px] text-[#8C8C88] transition-opacity duration-300 hover-desktop:opacity-0 hover-desktop:group-hover:opacity-100">
              <span className="sm:hidden">Say hi</span>
              <span className="hidden sm:inline">Email · LinkedIn · GitHub</span>
            </span>
            <div className="flex items-end justify-between gap-2">
              <span className="shrink-0 whitespace-nowrap text-[17px] font-medium tracking-[-0.02em] text-[#F2F2F0] sm:text-[19px]">
                {tileLabels.contact}
              </span>
              <span className="font-mono-clean shrink-0 text-[11px] text-[#8C8C88] transition-opacity duration-300 hover-desktop:opacity-0 hover-desktop:group-hover:opacity-100">
                →
              </span>
            </div>
          </motion.button>
        </div>
      </div>
    </section>
  )
}
