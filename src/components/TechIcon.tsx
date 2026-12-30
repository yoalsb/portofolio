import {
  siBlender,
  siBurpsuite,
  siClaude,
  siCloudflare,
  siCss,
  siDocker,
  siElectron,
  siEspressif,
  siFlask,
  siGit,
  siGnubash,
  siGooglegemini,
  siHtml5,
  siJavascript,
  siKalilinux,
  siLinux,
  siMarkdown,
  siMicropython,
  siMongodb,
  siNextdotjs,
  siNginx,
  siNodedotjs,
  siOwasp,
  siPhp,
  siPostgresql,
  siPython,
  siReact,
  siSharp,
  siSupabase,
  siTailwindcss,
  siTypescript,
  siUbuntu,
  siVercel,
  siVite,
  siWireguard,
  siWireshark,
  type SimpleIcon,
} from 'simple-icons'

const ICON_MAP: Record<string, { icon: SimpleIcon; hoverColor: string }> = {
  TypeScript: { icon: siTypescript, hoverColor: '#3178C6' },
  JavaScript: { icon: siJavascript, hoverColor: '#F7DF1E' },
  React: { icon: siReact, hoverColor: '#61DAFB' },
  'Next.js': { icon: siNextdotjs, hoverColor: '#FFFFFF' },
  Vite: { icon: siVite, hoverColor: '#646CFF' },
  'Node.js': { icon: siNodedotjs, hoverColor: '#5FA04E' },
  Electron: { icon: siElectron, hoverColor: '#9FEAF9' },
  Sharp: { icon: siSharp, hoverColor: '#99CC00' },
  PostgreSQL: { icon: siPostgresql, hoverColor: '#4169E1' },
  Supabase: { icon: siSupabase, hoverColor: '#3ECF8E' },
  'Tailwind CSS': { icon: siTailwindcss, hoverColor: '#06B6D4' },
  HTML5: { icon: siHtml5, hoverColor: '#E34F26' },
  CSS: { icon: siCss, hoverColor: '#663399' },
  Markdown: { icon: siMarkdown, hoverColor: '#FFFFFF' },
  Python: { icon: siPython, hoverColor: '#3776AB' },
  MicroPython: { icon: siMicropython, hoverColor: '#FFFFFF' },
  Flask: { icon: siFlask, hoverColor: '#FFFFFF' },
  MongoDB: { icon: siMongodb, hoverColor: '#47A248' },
  Espressif: { icon: siEspressif, hoverColor: '#E7352C' },
  PHP: { icon: siPhp, hoverColor: '#777BB4' },
  Blender: { icon: siBlender, hoverColor: '#E87D0D' },
  Vercel: { icon: siVercel, hoverColor: '#FFFFFF' },
  Claude: { icon: siClaude, hoverColor: '#D97757' },
  Gemini: { icon: siGooglegemini, hoverColor: '#8E75B2' },
  OWASP: { icon: siOwasp, hoverColor: '#FFFFFF' },
  'Burp Suite': { icon: siBurpsuite, hoverColor: '#FF6633' },
  Wireshark: { icon: siWireshark, hoverColor: '#1679A7' },
  'Kali Linux': { icon: siKalilinux, hoverColor: '#557C94' },
  Cloudflare: { icon: siCloudflare, hoverColor: '#F38020' },
  'PostgreSQL RLS': { icon: siPostgresql, hoverColor: '#4169E1' },
  Linux: { icon: siLinux, hoverColor: '#FCC624' },
  Ubuntu: { icon: siUbuntu, hoverColor: '#E95420' },
  Docker: { icon: siDocker, hoverColor: '#2496ED' },
  WireGuard: { icon: siWireguard, hoverColor: '#E84522' },
  Nginx: { icon: siNginx, hoverColor: '#009639' },
  Bash: { icon: siGnubash, hoverColor: '#4EAA25' },
  Git: { icon: siGit, hoverColor: '#F05032' },
}

interface TechIconProps {
  name: string
}

export function TechRow({ name }: TechIconProps) {
  const entry = ICON_MAP[name]
  if (!entry) {
    return <li className="text-sm text-[#D6D6D2]">{name}</li>
  }

  return (
    <li className="group flex items-center gap-2.5 text-sm text-[#D6D6D2] transition-colors hover:text-[#FFFFFF]">
      <span
        className="flex h-4 w-4 shrink-0 items-center justify-center text-[#8C8C88] transition-colors duration-200 group-hover:text-[var(--brand)]"
        style={{ '--brand': entry.hoverColor } as React.CSSProperties}
      >
        <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current" aria-hidden="true">
          <path d={entry.icon.path} />
        </svg>
      </span>
      <span>{name}</span>
    </li>
  )
}

interface TechLogoStripProps {
  items: string[]
  size?: 'sm' | 'md'
}

export function TechLogoStrip({ items, size = 'sm' }: TechLogoStripProps) {
  const dim = size === 'md' ? 'h-4 w-4' : 'h-3.5 w-3.5'
  const recognized = items.filter((name) => Boolean(ICON_MAP[name]))
  if (recognized.length === 0) return null

  return (
    <div className="flex flex-wrap items-center gap-2.5" aria-label="Tech stack">
      {recognized.map((name) => {
        const entry = ICON_MAP[name]
        return (
          <span
            key={name}
            title={name}
            className="flex items-center justify-center text-[#787872] transition-colors duration-200 group-hover:text-[var(--brand)] hover:text-[var(--brand)]"
            style={{ '--brand': entry.hoverColor } as React.CSSProperties}
          >
            <svg viewBox="0 0 24 24" className={`${dim} fill-current`} aria-hidden="true">
              <path d={entry.icon.path} />
            </svg>
            <span className="sr-only">{name}</span>
          </span>
        )
      })}
    </div>
  )
}
