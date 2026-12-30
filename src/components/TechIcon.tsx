import {
  siBurpsuite,
  siCloudflare,
  siDocker,
  siElectron,
  siGit,
  siGnubash,
  siKalilinux,
  siLinux,
  siNextdotjs,
  siNginx,
  siNodedotjs,
  siOwasp,
  siPostgresql,
  siReact,
  siSupabase,
  siTailwindcss,
  siTypescript,
  siUbuntu,
  siVite,
  siWireguard,
  siWireshark,
  type SimpleIcon,
} from 'simple-icons'

const ICON_MAP: Record<string, { icon: SimpleIcon; hoverColor: string }> = {
  TypeScript: { icon: siTypescript, hoverColor: '#3178C6' },
  React: { icon: siReact, hoverColor: '#61DAFB' },
  'Next.js': { icon: siNextdotjs, hoverColor: '#FFFFFF' },
  Vite: { icon: siVite, hoverColor: '#646CFF' },
  'Node.js': { icon: siNodedotjs, hoverColor: '#5FA04E' },
  Electron: { icon: siElectron, hoverColor: '#9FEAF9' },
  PostgreSQL: { icon: siPostgresql, hoverColor: '#4169E1' },
  Supabase: { icon: siSupabase, hoverColor: '#3ECF8E' },
  'Tailwind CSS': { icon: siTailwindcss, hoverColor: '#06B6D4' },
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
