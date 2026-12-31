import type { RagRoute } from '../../context/portfolioStore'
import type { WorkItem } from '../../data/portfolio'

export type AdminTab = 'identity' | 'work' | 'stack' | 'rag' | 'playlist' | 'appearance'

export const ADMIN_TABS: Array<{ id: AdminTab; label: string }> = [
  { id: 'identity', label: 'Identity' },
  { id: 'work', label: 'Work' },
  { id: 'stack', label: 'Stack & Log' },
  { id: 'rag', label: 'Lighthouse RAG' },
  { id: 'playlist', label: 'Playlist' },
  { id: 'appearance', label: 'Appearance & Sync' },
]

export const ACCENT_PRESETS = [
  { name: 'Golden Lighthouse', hex: '#F7C927' },
  { name: 'Amber Flare', hex: '#FF9F1C' },
  { name: 'Signal Coral', hex: '#FF6B4A' },
  { name: 'Mint Beacon', hex: '#34D399' },
  { name: 'Cobalt Sky', hex: '#4F8CFF' },
]

export const KNOWN_TECH_SUGGESTIONS = [
  'TypeScript', 'React', 'Next.js', 'Vite', 'Node.js', 'Electron', 'PostgreSQL', 'Supabase',
  'Tailwind CSS', 'OWASP', 'Burp Suite', 'Wireshark', 'Kali Linux', 'Cloudflare',
  'PostgreSQL RLS', 'Linux', 'Ubuntu', 'Docker', 'WireGuard', 'Nginx', 'Bash', 'Git',
]

export const WORK_CATEGORIES: WorkItem['category'][] = [
  'Full-Stack',
  'AI & Tooling',
  'DevOps',
  'IoT',
  'Security',
  'Studio & Web',
]

export const PROVIDER_PRESETS: Array<{
  id: string
  name: string
  provider: 'gemini' | 'openai'
  baseUrl: string
  defaultModel: string
  models: string[]
}> = [
  {
    id: 'gemini',
    name: 'Google Gemini',
    provider: 'gemini',
    baseUrl: '',
    defaultModel: 'gemini-2.5-flash',
    models: ['gemini-2.5-flash', 'gemini-2.5-flash-lite', 'gemini-2.5-pro', 'gemini-helium'],
  },
  {
    id: 'groq',
    name: 'Groq',
    provider: 'openai',
    baseUrl: 'https://api.groq.com/openai/v1',
    defaultModel: 'llama-3.3-70b-versatile',
    models: ['llama-3.3-70b-versatile', 'llama-3.1-8b-instant', 'qwen/qwen3-32b'],
  },
  {
    id: 'openrouter',
    name: 'OpenRouter',
    provider: 'openai',
    baseUrl: 'https://openrouter.ai/api/v1',
    defaultModel: 'google/gemini-2.5-flash',
    models: ['google/gemini-2.5-flash', 'deepseek/deepseek-chat-v3-0324:free', 'openai/gpt-4o-mini'],
  },
  {
    id: 'openai',
    name: 'OpenAI',
    provider: 'openai',
    baseUrl: 'https://api.openai.com/v1',
    defaultModel: 'gpt-4o-mini',
    models: ['gpt-4o-mini', 'gpt-4.1-mini', 'gpt-4.1-nano'],
  },
  {
    id: 'ollama',
    name: 'Ollama (Local)',
    provider: 'openai',
    baseUrl: 'http://localhost:11434/v1',
    defaultModel: 'llama3.2',
    models: ['llama3.2', 'qwen2.5', 'gemma3'],
  },
  {
    id: 'custom-openai',
    name: 'Custom OpenAI-Compatible',
    provider: 'openai',
    baseUrl: '',
    defaultModel: '',
    models: [],
  },
]

export function detectPresetId(route: RagRoute): string {
  if (route.provider === 'gemini') return 'gemini'
  const url = (route.baseUrl || '').toLowerCase()
  if (url.includes('groq.com')) return 'groq'
  if (url.includes('openrouter.ai')) return 'openrouter'
  if (url.includes('api.openai.com')) return 'openai'
  if (url.includes('localhost:11434') || url.includes('127.0.0.1:11434')) return 'ollama'
  return 'custom-openai'
}

export const INPUT_CLASS =
  'min-h-[44px] w-full rounded-[8px] border border-white/10 bg-[#0B0B0B] px-3.5 py-2.5 text-base text-[#F2F2F0] placeholder:text-[#5A5A56] outline-none transition-colors focus:border-[#F7C927]/65 sm:text-sm'

export const TEXTAREA_CLASS =
  'w-full rounded-[8px] border border-white/10 bg-[#0B0B0B] px-3.5 py-2.5 text-base leading-relaxed text-[#F2F2F0] placeholder:text-[#5A5A56] outline-none transition-colors focus:border-[#F7C927]/65 sm:text-sm'

export const LABEL_CLASS =
  'font-mono-clean mb-1.5 block text-[11px] uppercase tracking-[0.06em] text-[#8C8C88]'

export function slugify(input: string): string {
  return (
    input
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '') || `project-${Date.now()}`
  )
}

export function compressImageToDataUrl(file: File, maxDim = 760): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      const img = new Image()
      img.onload = () => {
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height))
        const w = Math.max(1, Math.round(img.width * scale))
        const h = Math.max(1, Math.round(img.height * scale))
        const canvas = document.createElement('canvas')
        canvas.width = w
        canvas.height = h
        const ctx = canvas.getContext('2d')
        if (!ctx) {
          resolve(String(reader.result))
          return
        }
        ctx.drawImage(img, 0, 0, w, h)
        resolve(canvas.toDataURL('image/jpeg', 0.86))
      }
      img.onerror = () => reject(new Error('Could not decode image'))
      img.src = String(reader.result)
    }
    reader.onerror = () => reject(new Error('Could not read file'))
    reader.readAsDataURL(file)
  })
}
