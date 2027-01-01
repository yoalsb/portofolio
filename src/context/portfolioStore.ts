import { createContext } from 'react'
import { ISLAND_PLAYLIST, type PlaylistTrack } from '../data/islandPlaylist'
import { CAPABILITIES, OWNER, RECENT_LOG, WORKS, type WorkItem } from '../data/portfolio'

export interface OwnerConfig {
  fullName: string
  wordmarkLine1: string
  wordmarkLine2: string
  shortHandle: string
  githubHandle: string
  githubUrl: string
  linkedinUrl: string
  location: string
  email: string
  studio: string
  studioWorkSlug: string
  portraitUrl: string
  bioPrimary: string
  bioSecondary: string
  contactIntro: string
}

export interface CapabilityGroup {
  area: string
  items: string[]
}

export interface TimelineEntry {
  period: string
  title: string
  detail: string
}

export interface StarterPrompt {
  label: string
  query: string
}

export interface CustomKnowledgeNote {
  id: string
  title: string
  keywords: string
  content: string
}

export interface RagRoute {
  id: string
  label: string
  provider: 'gemini' | 'openai'
  model: string
  baseUrl: string
  enabled: boolean
}

export interface RagSettings {
  headline: string
  placeholder: string
  starterPrompts: StarterPrompt[]
  greetingId: string
  greetingEn: string
  refusalId: string
  refusalEn: string
  extraSystemPrompt: string
  customNotes: CustomKnowledgeNote[]
  routes: RagRoute[]
  customEndpoint: string
  stickyCount: number
}

export type CatCoat = 'tux' | 'cream' | 'ginger'

export interface AppearanceSettings {
  accentHex: string
  showWaveField: boolean
  showCornerPeel: boolean
  showIntroWordmark: boolean
  showCatPet: boolean
  catCoat: CatCoat
  tileLabels: {
    about: string
    work: string
    studio: string
    labs: string
    building: string
    ask: string
    contact: string
  }
}

export interface PortfolioConfig {
  owner: OwnerConfig
  works: WorkItem[]
  capabilities: CapabilityGroup[]
  recentLog: TimelineEntry[]
  rag: RagSettings
  appearance: AppearanceSettings
  islandPlaylist: PlaylistTrack[]
}

/**
 * Private browser-only secrets (API keys & admin PIN).
 * Strictly isolated from `PortfolioConfig` so they are NEVER exported or committed to `public/portfolio-config.json`.
 */
export interface LocalAdminSecrets {
  routeKeys: Record<string, string>
  adminPin: string
  /** Legacy fields preserved only for automatic one-time migration */
  geminiApiKeys?: string[]
  openAiApiKeys?: string[]
}

export interface PortfolioContextValue {
  config: PortfolioConfig
  secrets: LocalAdminSecrets
  updateConfig: (updater: (prev: PortfolioConfig) => PortfolioConfig) => void
  replaceConfig: (next: Partial<PortfolioConfig>) => void
  updateSecrets: (patch: Partial<LocalAdminSecrets>) => void
  resetConfig: () => void
  saveToProjectDisk: () => Promise<{ ok: boolean; message: string }>
}

export const CONFIG_STORAGE_KEY = 'alif_portfolio_config_v1'
export const SECRETS_STORAGE_KEY = 'alif_portfolio_secrets_v1'

export const PortfolioContext = createContext<PortfolioContextValue | null>(null)

const LEGACY_OWNER_DEFAULTS = {
  shortHandle: 'alif.space',
  email: 'hello@alif.space',
  bioPrimary:
    'Computer Science undergrad and Database Systems Teaching Assistant based in Indonesia. I focus on full-stack engineering, Linux/DevOps infrastructure, and application security.',
  bioSecondary:
    'I also run Ayeuna Creative, pairing custom physical production with clean internal web tooling.',
}

const LEGACY_ROBOTIC_DEFAULTS = {
  greetingId:
    'Halo! Saya asisten portofolio Alif Baha. Silakan tanya seputar profil, project, tech stack, security & DevOps, Ayeuna Creative, atau cara menghubungi Alif.',
  greetingEn:
    "Hi! I'm Alif Baha's portfolio assistant. Feel free to ask about his background, projects, tech stack, security & DevOps work, Ayeuna Creative, or how to reach him.",
  refusalId: [
    'Maaf, saya khusus menjawab pertanyaan seputar portofolio Alif Baha (profil, project, tech stack, security/DevOps, Ayeuna Creative, dan kontak). Coba tanya hal terkait Alif ya!',
    'Waduh, di luar jalur tuh haha. Di sini gua cuma bisa cerita soal Alif, project-projectnya, stack & security, sama Ayeuna Creative. Mau kepoin yang mana?',
  ],
  refusalEn: [
    "Sorry, I'm scoped strictly to Alif Baha's portfolio (profile, projects, tech stack, security/DevOps, Ayeuna Creative, and contact info). Ask me anything about Alif's work!",
    "Haha that's outside my lane. I only know Alif's world: his builds, tech stack, security & homelab setup, Ayeuna Creative, and how to reach him. What do you want to check out?",
  ],
}

export const DEFAULT_CONFIG: PortfolioConfig = {
  owner: {
    fullName: OWNER.fullName,
    wordmarkLine1: 'alif',
    wordmarkLine2: 'baha',
    shortHandle: OWNER.shortHandle,
    githubHandle: OWNER.githubHandle,
    githubUrl: OWNER.githubUrl,
    linkedinUrl: OWNER.linkedinUrl,
    location: OWNER.location,
    email: OWNER.email,
    studio: OWNER.studio,
    studioWorkSlug: 'ayeuna-creative',
    portraitUrl: '/portrait-photo.jpg',
    bioPrimary:
      'Computer Science undergrad based in Indonesia. I focus on full-stack engineering, DevOps infrastructure, and security.',
    bioSecondary:
      'I also run Ayeuna Creative, a creative studio offering custom merchandise, 3D printing, and web development services.',
    contactIntro:
      'Open for software engineering roles, full-stack & DevOps projects, security collaborations, or custom production inquiries via Ayeuna Creative.',
  },
  works: WORKS,
  capabilities: CAPABILITIES,
  recentLog: RECENT_LOG,
  rag: {
    headline: 'Ask Alif anything.',
    placeholder: 'Ask about Alif, projects, or stack...',
    starterPrompts: [
      { label: 'Tech stack', query: "What is Alif's tech stack?" },
      { label: 'QueryPlan Visual Lab', query: 'Tell me about QueryPlan Visual Lab' },
      { label: 'Linux homelab', query: 'Can I break into his Linux homelab?' },
      { label: 'Ayeuna Creative', query: 'What does Ayeuna Creative do?' },
    ],
    greetingId:
      'Halo! Mau kepoin apa nih soal Alif? Bisa tanya soal project, tech stack, homelab & security, Ayeuna Creative, atau cara ngontak dia.',
    greetingEn:
      "Hey! Curious about Alif? Ask away about his projects, stack, security & homelab setup, Ayeuna Creative, or how to reach him.",
    refusalId:
      'Waduh, itu agak di luar topik portofolio nih haha. Tapi kalau kamu ada rencana project, ajakan kerja sama, atau hal khusus yang mau dibahas langsung sama Alif, langsung aja kontak dia lewat halaman Contact atau LinkedIn ya!',
    refusalEn:
      "Haha that's a bit outside what I cover here. If you've got a project, collaboration idea, or anything specific to chat about, feel free to reach out to Alif directly via the Contact page or LinkedIn!",
    extraSystemPrompt: '',
    customNotes: [
      {
        id: 'homelab-security',
        title: 'Homelab Security & Hardening',
        keywords:
          'break, hack, bobol, retas, ssh, firewall, nftables, homelab, server, wireguard, vpn, port, keamanan, hardening',
        content:
          'All admin-facing services sit behind a WireGuard VPN tunnel (UDP :51820) with SSH pubkey-only authentication and drop-by-default nftables firewall rules. Public ingress terminates TLS 1.3 via reverse proxy, Docker Compose networks are segmented, and encrypted pg_dump backups are restore-tested weekly.',
      },
    ],
    routes: [],
    customEndpoint: '',
    stickyCount: 1,
  },
  appearance: {
    accentHex: '#F7C927',
    showWaveField: true,
    showCornerPeel: true,
    showIntroWordmark: true,
    showCatPet: true,
    catCoat: 'tux',
    tileLabels: {
      about: 'About me',
      work: 'Work',
      studio: 'Ayeuna Creative',
      labs: 'Labs',
      building: 'Building',
      ask: 'Ask Me',
      contact: 'Contact',
    },
  },
  islandPlaylist: ISLAND_PLAYLIST,
}

const DEFAULT_SECRETS: LocalAdminSecrets = {
  routeKeys: {},
  adminPin: '',
}

export function mergeConfig(incoming: Partial<PortfolioConfig> | null | undefined): PortfolioConfig {
  if (!incoming || typeof incoming !== 'object') return DEFAULT_CONFIG
  const incOwner: Partial<OwnerConfig> = incoming.owner ?? {}
  return {
    owner: {
      ...DEFAULT_CONFIG.owner,
      ...incOwner,
      shortHandle:
        !incOwner.shortHandle || incOwner.shortHandle === LEGACY_OWNER_DEFAULTS.shortHandle
          ? DEFAULT_CONFIG.owner.shortHandle
          : incOwner.shortHandle,
      email:
        !incOwner.email || incOwner.email === LEGACY_OWNER_DEFAULTS.email
          ? DEFAULT_CONFIG.owner.email
          : incOwner.email,
      bioPrimary:
        !incOwner.bioPrimary || incOwner.bioPrimary === LEGACY_OWNER_DEFAULTS.bioPrimary
          ? DEFAULT_CONFIG.owner.bioPrimary
          : incOwner.bioPrimary,
      bioSecondary:
        !incOwner.bioSecondary || incOwner.bioSecondary === LEGACY_OWNER_DEFAULTS.bioSecondary
          ? DEFAULT_CONFIG.owner.bioSecondary
          : incOwner.bioSecondary,
    },
    works:
      Array.isArray(incoming.works) &&
      !incoming.works.some(
        (w) =>
          w.slug === 'queryplan-lab' ||
          (w.slug === 'ppta-ipb-skills' && w.stack.includes('Agent Skills')),
      ) &&
      incoming.works.some((w) => w.slug === 'sic6-innovatrix') &&
      incoming.works.some((w) => w.slug === 'pixpet')
        ? incoming.works.map((w) =>
            w.slug === 'ppta-ipb-skills' && !w.liveUrl
              ? { ...w, liveUrl: 'https://yoalsb.github.io/ppta-ipb-skills/' }
              : w,
          )
        : DEFAULT_CONFIG.works,
    capabilities: Array.isArray(incoming.capabilities)
      ? incoming.capabilities
      : DEFAULT_CONFIG.capabilities,
    recentLog: Array.isArray(incoming.recentLog) ? incoming.recentLog : DEFAULT_CONFIG.recentLog,
    rag: {
      ...DEFAULT_CONFIG.rag,
      ...(incoming.rag ?? {}),
      greetingId:
        !incoming.rag?.greetingId ||
        incoming.rag.greetingId === LEGACY_ROBOTIC_DEFAULTS.greetingId
          ? DEFAULT_CONFIG.rag.greetingId
          : incoming.rag.greetingId,
      greetingEn:
        !incoming.rag?.greetingEn ||
        incoming.rag.greetingEn === LEGACY_ROBOTIC_DEFAULTS.greetingEn
          ? DEFAULT_CONFIG.rag.greetingEn
          : incoming.rag.greetingEn,
      refusalId:
        !incoming.rag?.refusalId ||
        LEGACY_ROBOTIC_DEFAULTS.refusalId.includes(incoming.rag.refusalId)
          ? DEFAULT_CONFIG.rag.refusalId
          : incoming.rag.refusalId,
      refusalEn:
        !incoming.rag?.refusalEn ||
        LEGACY_ROBOTIC_DEFAULTS.refusalEn.includes(incoming.rag.refusalEn)
          ? DEFAULT_CONFIG.rag.refusalEn
          : incoming.rag.refusalEn,
      routes: Array.isArray(incoming.rag?.routes) ? incoming.rag.routes : DEFAULT_CONFIG.rag.routes,
      starterPrompts: Array.isArray(incoming.rag?.starterPrompts)
        ? incoming.rag.starterPrompts
        : DEFAULT_CONFIG.rag.starterPrompts,
      customNotes: Array.isArray(incoming.rag?.customNotes)
        ? incoming.rag.customNotes
        : DEFAULT_CONFIG.rag.customNotes,
    },
    appearance: {
      ...DEFAULT_CONFIG.appearance,
      ...(incoming.appearance ?? {}),
      showCatPet:
        typeof incoming.appearance?.showCatPet === 'boolean'
          ? incoming.appearance.showCatPet
          : DEFAULT_CONFIG.appearance.showCatPet,
      catCoat:
        incoming.appearance?.catCoat === 'cream' ||
        incoming.appearance?.catCoat === 'ginger' ||
        incoming.appearance?.catCoat === 'tux'
          ? incoming.appearance.catCoat
          : DEFAULT_CONFIG.appearance.catCoat,
      tileLabels: {
        ...DEFAULT_CONFIG.appearance.tileLabels,
        ...(incoming.appearance?.tileLabels ?? {}),
        ask:
          !incoming.appearance?.tileLabels?.ask ||
          incoming.appearance.tileLabels.ask === 'Ask Alif'
            ? DEFAULT_CONFIG.appearance.tileLabels.ask
            : incoming.appearance.tileLabels.ask,
      },
    },
    islandPlaylist:
      Array.isArray(incoming.islandPlaylist) &&
      incoming.islandPlaylist.length > 0 &&
      incoming.islandPlaylist.every(
        (t) => t && typeof t.id === 'string' && t.id.trim() && typeof t.title === 'string',
      )
        ? incoming.islandPlaylist
        : DEFAULT_CONFIG.islandPlaylist,
  }
}

export function loadLocalSecrets(): LocalAdminSecrets {
  try {
    const raw = window.localStorage.getItem(SECRETS_STORAGE_KEY)
    if (!raw) return DEFAULT_SECRETS
    const parsed = JSON.parse(raw) as Partial<LocalAdminSecrets> & {
      geminiApiKey?: string
      openAiApiKey?: string
    }
    const routeKeys: Record<string, string> =
      parsed.routeKeys && typeof parsed.routeKeys === 'object' ? { ...parsed.routeKeys } : {}
    const geminiApiKeys = Array.isArray(parsed.geminiApiKeys)
      ? parsed.geminiApiKeys.filter((k) => typeof k === 'string' && k.trim().length > 0)
      : parsed.geminiApiKey?.trim()
        ? [parsed.geminiApiKey.trim()]
        : []
    const openAiApiKeys = Array.isArray(parsed.openAiApiKeys)
      ? parsed.openAiApiKeys.filter((k) => typeof k === 'string' && k.trim().length > 0)
      : parsed.openAiApiKey?.trim()
        ? [parsed.openAiApiKey.trim()]
        : []
    return {
      routeKeys,
      geminiApiKeys,
      openAiApiKeys,
      adminPin: typeof parsed.adminPin === 'string' ? parsed.adminPin : '',
    }
  } catch {
    return DEFAULT_SECRETS
  }
}

/**
 * Loads initial config + secrets synchronously and performs one-time migration
 * of legacy key pools into `rag.routes` without triggering effect-time re-renders.
 */
export function loadInitialPortfolioState(): {
  config: PortfolioConfig
  secrets: LocalAdminSecrets
} {
  let config: PortfolioConfig = DEFAULT_CONFIG
  let legacyRagMeta: { model?: string; baseUrl?: string } | undefined

  try {
    const raw = window.localStorage.getItem(CONFIG_STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PortfolioConfig> & {
        rag?: { model?: string; baseUrl?: string }
      }
      legacyRagMeta = parsed.rag
      config = mergeConfig(parsed)
    }
  } catch {
    config = DEFAULT_CONFIG
  }

  let secrets = loadLocalSecrets()
  const legacyGemini = secrets.geminiApiKeys ?? []
  const legacyOpenAi = secrets.openAiApiKeys ?? []

  if (config.rag.routes.length === 0 && (legacyGemini.length > 0 || legacyOpenAi.length > 0)) {
    const migratedRoutes: RagRoute[] = []
    const nextRouteKeys: Record<string, string> = { ...secrets.routeKeys }

    legacyGemini.forEach((key, idx) => {
      const id = `route-gem-${idx + 1}`
      migratedRoutes.push({
        id,
        label: `Gemini #${idx + 1}`,
        provider: 'gemini',
        model: legacyRagMeta?.model?.trim() || 'gemini-2.5-flash',
        baseUrl: '',
        enabled: true,
      })
      nextRouteKeys[id] = key
    })

    legacyOpenAi.forEach((key, idx) => {
      const id = `route-oai-${idx + 1}`
      migratedRoutes.push({
        id,
        label: `OpenAI #${idx + 1}`,
        provider: 'openai',
        model: legacyRagMeta?.model?.trim() || 'gpt-4o-mini',
        baseUrl: legacyRagMeta?.baseUrl?.trim() || 'https://api.openai.com/v1',
        enabled: true,
      })
      nextRouteKeys[id] = key
    })

    if (migratedRoutes.length > 0) {
      config = { ...config, rag: { ...config.rag, routes: migratedRoutes } }
      secrets = { adminPin: secrets.adminPin, routeKeys: nextRouteKeys }
      try {
        window.localStorage.setItem(CONFIG_STORAGE_KEY, JSON.stringify(config))
        window.localStorage.setItem(SECRETS_STORAGE_KEY, JSON.stringify(secrets))
      } catch {
        // Ignore storage errors
      }
    }
  }

  return { config, secrets }
}
