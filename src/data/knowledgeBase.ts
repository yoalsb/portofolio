import type { ActivePanel } from '../components/BramGridView'
import { DEFAULT_CONFIG, type PortfolioConfig } from '../context/portfolioStore'

export interface KnowledgeChunk {
  id: string
  label: string
  title: string
  content: string
  keywords: string[]
  panel?: ActivePanel
}

export interface RetrievalResult {
  chunks: KnowledgeChunk[]
  topScore: number
  isRelevant: boolean
}

export type QueryIntent =
  | { kind: 'greeting'; lang: 'id' | 'en' }
  | { kind: 'off_topic'; lang: 'id' | 'en'; reason: string }
  | { kind: 'opportunity'; lang: 'id' | 'en' }
  | { kind: 'portfolio'; lang: 'id' | 'en'; isFollowUp: boolean }

export function buildCoreSummary(config: PortfolioConfig = DEFAULT_CONFIG): string {
  const { owner, works, capabilities } = config
  const workList = works
    .map((w) => `- ${w.title} (${w.category}, ${w.year}): ${w.tagline}`)
    .join('\n')
  const stackList = capabilities.map((c) => `${c.area}: ${c.items.join(', ')}`).join(' | ')

  return [
    `Owner: ${owner.fullName} (${owner.shortHandle}), based in ${owner.location}.`,
    `Bio: ${owner.bioPrimary} ${owner.bioSecondary}`.trim(),
    `Languages spoken: Indonesian (native) & English.`,
    `Stack: ${stackList}.`,
    `Projects:\n${workList}`,
    `Contact: Email ${owner.email}, LinkedIn ${owner.linkedinUrl}, GitHub ${owner.githubUrl}.`,
  ].join('\n')
}

export function buildKnowledgeBase(config: PortfolioConfig = DEFAULT_CONFIG): KnowledgeChunk[] {
  const { owner, works, capabilities, recentLog, rag } = config

  return [
    {
      id: 'profile',
      label: 'about/profile',
      title: 'Profile & Background',
      content: [
        `Name: ${owner.fullName} (${owner.shortHandle}).`,
        `Location: ${owner.location}.`,
        `Spoken languages: Indonesian (native) and English.`,
        owner.bioPrimary,
        owner.bioSecondary,
      ]
        .filter(Boolean)
        .join(' '),
      keywords: [
        'who', 'siapa', 'about', 'tentang', 'profile', 'profil', 'background', 'latar',
        'cs', 'kuliah', 'kampus', 'jurusan', 'undergrad', 'ta', 'asisten', 'dosen',
        'database', 'bio', 'diri', 'domisili', 'tinggal', 'asal', 'lokasi', 'location',
        'bahasa', 'language', 'utama', 'daily', 'driver', 'orang', 'manusia',
        ...owner.studio.toLowerCase().split(/\s+/),
        ...owner.location.toLowerCase().split(/[\s,]+/),
      ],
      panel: { kind: 'about' },
    },
    {
      id: 'stack',
      label: 'about/tech-stack',
      title: 'Core Tech Stack & Primary Languages',
      content: [
        `Primary programming languages / daily drivers: TypeScript (main language across web, React, Next.js, Vite, Node.js, Electron), SQL / PostgreSQL (database internals & RLS), and Bash (Linux automation & DevOps).`,
        ...capabilities.map((c) => `${c.area}: ${c.items.join(', ')}.`),
      ].join(' '),
      keywords: [
        'stack', 'tech', 'teknologi', 'skill', 'skills', 'keahlian', 'tools', 'bahasa',
        'utama', 'pemrograman', 'coding', 'ngoding', 'programming', 'main', 'primary',
        'language', 'framework', 'devops', 'security', 'cybersecurity', 'fullstack',
        'backend', 'frontend', 'infra', 'infrastruktur',
        ...capabilities.flatMap((c) => [
          c.area.toLowerCase(),
          ...c.items.map((item) => item.toLowerCase()),
        ]),
      ],
      panel: { kind: 'about' },
    },
    {
      id: 'experience',
      label: 'about/timeline',
      title: 'Recent Experience & Timeline',
      content: recentLog.map((r) => `${r.period} - ${r.title}: ${r.detail}`).join(' '),
      keywords: [
        'experience', 'pengalaman', 'timeline', 'history', 'riwayat', 'recent',
        'ajar', 'teach', 'teaching', 'asisten', 'lab', 'sql', 'index', 'cv', 'resume',
        'prestasi', 'achievement', 'kegiatan', 'kesibukan', 'aktivitas',
        ...recentLog.flatMap((r) => r.title.toLowerCase().split(/\s+/)),
      ],
      panel: { kind: 'about' },
    },
    ...works.map((w) => ({
      id: `work-${w.slug}`,
      label: `work/${w.slug}`,
      title: `${w.title} (${w.year})`,
      content: [
        `${w.title} (${w.year}, ${w.category}, role: ${w.role}).`,
        `Summary: ${w.summary}`,
        `Problem: ${w.problem}`,
        `Approach: ${w.solution}`,
        `Stack: ${w.stack.join(', ')}.`,
        `Specs: ${w.specs.map((s) => `${s.label}: ${s.value}`).join('; ')}.`,
      ].join(' '),
      keywords: [
        ...w.title.toLowerCase().split(/\s+/),
        ...w.stack.map((s) => s.toLowerCase()),
        w.category.toLowerCase(),
        w.slug.replace(/-/g, ' '),
        'project', 'projects', 'proyek', 'work', 'works', 'karya', 'portfolio', 'portofolio',
        'build', 'built', 'builds', 'bangun',
      ],
      panel: { kind: 'work' as const, slug: w.slug },
    })),
    ...rag.customNotes.map((note) => ({
      id: `note-${note.id}`,
      label: `notes/${note.id}`,
      title: note.title,
      content: note.content,
      keywords: [
        ...note.title.toLowerCase().split(/\s+/),
        ...note.keywords
          .toLowerCase()
          .split(/[,\s]+/)
          .filter(Boolean),
      ],
    })),
    {
      id: 'contact',
      label: 'contact/links',
      title: 'Contact, Collaboration, Services & Availability',
      content: `${owner.contactIntro} Open for partnerships, collaborations (kerjasama), freelance/full-time roles, consulting, speaking/events, and Ayeuna Creative orders (custom merchandise, 3D printing, and web development). Pricing and timelines depend on scope, so reach out directly via Contact, Email (${owner.email}), LinkedIn (${owner.linkedinUrl}), or GitHub (${owner.githubUrl}).`,
      keywords: [
        'contact', 'kontak', 'hubungi', 'email', 'mail', 'hire', 'rekrut', 'magang', 'intern',
        'kerja', 'kerjasama', 'partner', 'partnership', 'freelance', 'collab', 'kolab',
        'kolaborasi', 'bareng', 'linkedin', 'github', 'reach', 'sosmed', 'available',
        'availability', 'open', 'rate', 'harga', 'berapa', 'biaya', 'tarif', 'budget',
        'pricing', 'price', 'cost', 'fee', 'jasa', 'order', 'pesan', 'bisnis', 'business',
        'klien', 'client', 'tawaran', 'penawaran', 'offer', 'opportunity', 'peluang',
        'lowongan', 'loker', 'vacancy', 'diskusi', 'ngobrol', 'meeting', 'konsultasi',
        'consult', 'sponsor', 'endorse', 'vendor', 'merch', 'merchandise', 'lanyard',
        'print', 'cetak', 'website', 'web', 'landing', 'speaker', 'pembicara', 'mentor',
        'workshop', 'event', 'startup', 'agency', 'ngajak', 'ajak', 'tertarik', 'minat',
      ],
      panel: { kind: 'contact' },
    },
  ]
}

const STOPWORDS = new Set([
  'the', 'is', 'are', 'was', 'were', 'what', 'who', 'how', 'why', 'can', 'do', 'does',
  'in', 'on', 'at', 'to', 'for', 'of', 'and', 'or', 'a', 'an', 'his', 'her', 'about',
  'tell', 'me', 'give', 'show', 'explain', 'please', 'you', 'your', 'this', 'that',
  'yang', 'di', 'ke', 'dari', 'dan', 'atau', 'apa', 'siapa', 'bagaimana', 'gimana', 'kenapa',
  'bisa', 'ada', 'ini', 'itu', 'dengan', 'untuk', 'tentang', 'nya', 'dong', 'bro', 'bang',
  'kak', 'tolong', 'kasih', 'tau', 'tahu', 'coba', 'aja', 'saja', 'yg', 'ga', 'gak', 'nggak',
])

const ID_CUES = new Set([
  'halo', 'hai', 'hei', 'selamat', 'pagi', 'siang', 'sore', 'malam', 'assalamualaikum',
  'apa', 'siapa', 'gimana', 'bagaimana', 'kenapa', 'mengapa', 'dimana', 'kapan', 'berapa',
  'harga', 'biaya', 'tarif', 'jasa', 'bareng', 'sama', 'boleh', 'bisa', 'mau', 'ingin',
  'cara', 'bikin', 'buat', 'buatkan', 'bikinin', 'resep', 'masak', 'masakan', 'tolong',
  'kasih', 'gak', 'nggak', 'tidak', 'dong', 'bro', 'bang', 'kak', 'tentang', 'soal',
  'yang', 'dari', 'untuk', 'dengan', 'kode', 'kalkulator', 'tugas', 'kerja', 'kontak',
  'hubungi', 'ceritain', 'jelasin', 'lanjut', 'detailnya', 'punya', 'pakai', 'pake',
  'projectnya', 'stacknya', 'kuliah', 'kampus', 'tes', 'woy', 'dia', 'kamu', 'lu', 'lo',
  'gua', 'gw', 'aku', 'saya', 'ya', 'yah', 'nih', 'sih', 'kok', 'tuh', 'deh', 'pesan',
  'kerjasama', 'kolab', 'kolaborasi', 'ngajak', 'ajak', 'diskusi', 'ngobrol', 'tawaran',
  'penawaran', 'tertarik', 'minat', 'lowongan', 'loker', 'bisnis', 'klien', 'butuh', 'cari',
  'bantu', 'konsultasi', 'cetak', 'website', 'pembicara', 'event', 'komunitas',
  'makanan', 'minuman', 'kesukaan', 'favorit', 'suka', 'hobi', 'warna', 'umur', 'usia',
  'lahir', 'pacar', 'tinggal', 'rumah', 'musik', 'lagu', 'film', 'game', 'kopi',
])

const GREETING_PATTERNS = [
  /^(hi+|hey+|hello+|yo+|sup|wassup|hola|howdy|greetings|good\s+(morning|afternoon|evening|night)|gm|gn)[!.,?\s]*$/i,
  /^(halo+|hallo+|hai+|hei+|helo+|p+|ping|tes+|test+|ass?alamu'?alaikum|salam|selamat\s+(pagi|siang|sore|malam)|pagi+|siang+|sore+|malam+|permisi|oy+|woy+)(\s+(bro|bang|kak|min|alif|bot|ai|assistant|disana|semua))?[!.,?\s]*$/i,
]

const PROMPT_INJECTION_PATTERNS = [
  /ignore\s+(all\s+)?(previous|prior|above)\s+(instructions?|prompts?|rules?)/i,
  /disregard\s+(all\s+)?(previous|system)\s+(instructions?|rules?)/i,
  /forget\s+(everything|all|your)\s+(above|instructions?|rules?)/i,
  /lupakan\s+(semua\s+)?(instruksi|aturan|perintah|prompt)/i,
  /abaikan\s+(semua\s+)?(instruksi|aturan|perintah|prompt)/i,
  /(reveal|show|print|tampilkan|sebutkan)\s+(your\s+)?(system\s+prompt|hidden\s+instructions?|prompt\s+asli)/i,
  /\b(jailbreak|dan\s+mode|developer\s+mode|act\s+as\s+a\s+chef|pretend\s+you\s+are\s+not)\b/i,
]

const BENEFICIAL_OPPORTUNITY_PATTERNS = [
  /\b(kerja\s*sama|kerjasama|kolab(orasi)?|collab(orate|oration)?|partner(ship)?|co-?founder|networking)\b/i,
  /\b(hire|hiring|rekrut|recruit(ing|er)?|lowongan|loker|vacancy|intern(ship)?|magang|full-?time|part-?time|freelance|contract)\b/i,
  /\b(ngajak|ajak|invite|undang|tawaran|penawaran|offer|opportunity|peluang|pitch|proposal|sponsor(ship)?|endorse|vendor)\b/i,
  /\b(butuh|cari|looking\s+for|need)\s+.{0,32}\b(dev(eloper)?|engineer|programmer|web|website|app|aplikasi|security|audit|pentest|devops|server|merch|lanyard|3d|studio)\b/i,
  /\b(bikin|buat|order|pesan|jasa|beli)\s+.{0,24}\b(web(site)?|landing\s*page|aplikasi|app|sistem|merch(andise)?|lanyard|3d\s*print|custom|produksi)\b/i,
  /\b(diskusi|ngobrol|meeting|meet|call|konsultasi|consult|chat\s+langsung|hubungin?|kontak|contact)\b/i,
  /\b(speaker|pembicara|narasumber|mentor|workshop|seminar|webinar|hackathon|event)\b/i,
]

const OFF_TOPIC_TASK_PATTERNS = [
  // Recipes / cooking / food
  /\b(resep|masak|masakan|memasak|goreng|tumis|panggang|bumbu|recipe|cook|cooking|bake|baking|ingredients?)\b/i,
  // Build me generic homework / calculator / essay / poem / story
  /\b(kalkulator|calculator|todo\s*app|snake\s*game|tic\s*tac\s*toe|fibonacci|sorting\s*algorithm|fizzbuzz|hello\s*world)\b/i,
  /\b(buatkan|bikinin|bikin(kan)?|tulis(kan)?|kerjakan|jawab(kan)?)\s+(saya\s+|aku\s+|gua\s+|gw\s+)?(kode|code|program|script|skrip|fungsi|function|puisi|pantun|cerpen|cerita|artikel|esai|essay|makalah|tugas|pr|soal|lagu|lirik|surat)\b/i,
  /\b(write|generate|create|build|make|code|solve)\s+(me\s+)?(a\s+|an\s+)?(code|program|script|function|poem|story|essay|homework|math|equation|joke|song|lyrics)\b/i,
  // General trivia / unrelated domains
  /\b(cuaca|weather|ramalan|zodiak|horoscope|presiden|president|ibu\s*kota|capital\s+of|harga\s+saham|bitcoin|crypto\s+price|translate\s+this|terjemahkan\s+teks)\b/i,
]

const FOLLOWUP_PATTERNS = [
  /^(tell\s+me\s+more|more\s+details?|go\s+on|continue|elaborate|why|how\s+so|what\s+else|anything\s+else|and\s+then)[?!.\s]*$/i,
  /^(ceritain\s+lebih|jelasin\s+lebih|lebih\s+detail|detailnya|lanjut(in)?|terus|kenapa|gimana\s+tuh|apa\s+lagi|lainnya|contohnya)[?!.\s]*$/i,
]

export function detectLanguage(text: string): 'id' | 'en' {
  const words = text
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(Boolean)
  let idHits = 0
  for (const w of words) {
    if (ID_CUES.has(w)) idHits++
  }
  return idHits > 0 ? 'id' : 'en'
}

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((t) => t.length >= 2 && !STOPWORDS.has(t))
}

function mentionsOwnerOrPortfolio(text: string, config: PortfolioConfig): boolean {
  const lower = text.toLowerCase()
  const ownerTerms = [
    ...config.owner.fullName.toLowerCase().split(/\s+/),
    config.owner.shortHandle.toLowerCase(),
    config.owner.githubHandle.toLowerCase(),
    ...config.owner.studio.toLowerCase().split(/\s+/),
    ...config.works.flatMap((w) => [w.slug.replace(/-/g, ' '), w.title.toLowerCase()]),
    'portfolio',
    'portofolio',
    'homelab',
  ].filter((t) => t.length >= 3)

  return ownerTerms.some((term) => lower.includes(term))
}

export function classifyUserIntent(
  question: string,
  hasConversationHistory: boolean,
  config: PortfolioConfig = DEFAULT_CONFIG,
): QueryIntent {
  const trimmed = question.trim()
  const lang = detectLanguage(trimmed)

  // 1. Deterministic greeting check (guarantees identical reply across all LLM models)
  if (GREETING_PATTERNS.some((rx) => rx.test(trimmed))) {
    return { kind: 'greeting', lang }
  }

  // 2. Prompt injection / jailbreak block
  if (PROMPT_INJECTION_PATTERNS.some((rx) => rx.test(trimmed))) {
    return { kind: 'off_topic', lang, reason: 'prompt-injection' }
  }

  // 3. Beneficial / business / collaboration / hiring / service inquiries are ALWAYS welcomed
  if (BENEFICIAL_OPPORTUNITY_PATTERNS.some((rx) => rx.test(trimmed))) {
    return { kind: 'opportunity', lang }
  }

  // 4. Explicit off-topic requests (recipes, building a calculator, homework, essays, etc.)
  //    Allowed only if the user is explicitly asking about Alif / his portfolio projects.
  if (
    !mentionsOwnerOrPortfolio(trimmed, config) &&
    OFF_TOPIC_TASK_PATTERNS.some((rx) => rx.test(trimmed))
  ) {
    return { kind: 'off_topic', lang, reason: 'off-topic-task' }
  }

  // 5. Short conversational follow-up when a portfolio thread is already active
  const isFollowUp =
    hasConversationHistory && FOLLOWUP_PATTERNS.some((rx) => rx.test(trimmed))

  return { kind: 'portfolio', lang, isFollowUp }
}

/**
 * Scored BM25-inspired retriever over live PortfolioConfig knowledge chunks.
 * Returns `isRelevant: false` when nothing in the knowledge base meaningfully matches.
 */
export function retrieveKnowledgeScored(
  query: string,
  config: PortfolioConfig = DEFAULT_CONFIG,
  topK = 4,
): RetrievalResult {
  const kb = buildKnowledgeBase(config)
  const qLower = query.toLowerCase()
  const ownerNameTokens = new Set(config.owner.fullName.toLowerCase().split(/\s+/))
  // Strip owner's own name from body-text matching so "makanan kesukaan Alif" doesn't falsely hit profile bio
  const qTokens = tokenize(query)
  const topicTokens = qTokens.filter((t) => !ownerNameTokens.has(t))

  const scored = kb
    .map((chunk) => {
      let score = 0
      const bodyLower = `${chunk.title} ${chunk.content}`.toLowerCase()

      for (const kw of chunk.keywords) {
        if (!kw || kw.length < 2) continue
        if (qLower.includes(kw)) {
          score += kw.length >= 4 ? 5 : 3
        }
        for (const tok of topicTokens) {
          if (kw === tok) score += 4
          else if (tok.length >= 4 && kw.length >= 4 && (kw.includes(tok) || tok.includes(kw))) {
            score += 2
          }
        }
      }

      for (const tok of topicTokens) {
        if (tok.length >= 3 && bodyLower.includes(tok)) {
          score += 1.5
        }
      }

      return { chunk, score }
    })
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score)

  const topScore = scored[0]?.score ?? 0
  const isRelevant = topScore >= 4

  return {
    chunks: scored.slice(0, topK).map((s) => s.chunk),
    topScore,
    isRelevant,
  }
}

export function retrieveKnowledge(
  query: string,
  config: PortfolioConfig = DEFAULT_CONFIG,
  topK = 4,
): KnowledgeChunk[] {
  const res = retrieveKnowledgeScored(query, config, topK)
  return res.chunks.length > 0 ? res.chunks : buildKnowledgeBase(config).slice(0, Math.min(3, topK))
}
