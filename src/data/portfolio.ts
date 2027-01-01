export interface WorkItem {
  slug: string
  title: string
  tagline: string
  year: string
  category: 'Full-Stack' | 'AI & Tooling' | 'DevOps' | 'IoT' | 'Security' | 'Studio & Web'
  role: string
  stack: string[]
  summary: string
  problem: string
  solution: string
  specs: Array<{ label: string; value: string }>
  previewKind:
    | 'openchess'
    | 'snapwithfriends'
    | 'pixpet'
    | 'ppta'
    | 'sheepstock'
    | 'serverdashboard'
    | 'iot'
    | 'library'
    | 'ayeuna'
    | 'db'
    | 'homelab'
    | 'sec'
  repoUrl?: string
  liveUrl?: string
}

export const OWNER = {
  fullName: 'Alif Baha',
  shortHandle: 'alifbaha.pages.dev',
  githubHandle: 'yoalsb',
  githubUrl: 'https://github.com/yoalsb',
  linkedinUrl: 'https://www.linkedin.com/in/alifbaha/',
  location: 'Bogor, Indonesia',
  email: 'alifbaha@apps.ipb.ac.id',
  studio: 'Ayeuna Creative',
}

export const WORKS: WorkItem[] = [
  {
    slug: 'openchess',
    title: 'OpenChess',
    tagline: 'Open-source chess training platform with 2,000+ ECO lines & Stockfish 19 review.',
    year: '2026',
    category: 'Full-Stack',
    role: 'Creator & Full-Stack Developer',
    stack: ['React', 'TypeScript', 'Vite', 'Supabase', 'Vercel'],
    summary:
      'Free, open-source chess training platform featuring 49 curated opening courses expanded with 2,000+ Lichess CC0 ECO variations, spaced repetition drills, structured learning paths, and local Stockfish 19 game review.',
    problem:
      'Many chess study platforms lock opening repertoires, spaced repetition drills, and deep engine analysis behind expensive subscriptions.',
    solution:
      'Built an interactive browser-based trainer combining Learn, Practice, Drill, Time Trial, Puzzles, and on-demand Stockfish 19 line expansion with Supabase persistence.',
    specs: [
      { label: 'Engine', value: 'Local Stockfish 19 Game Review' },
      { label: 'Content', value: '49 courses · 2,000+ Lichess ECO lines' },
      { label: 'Stack', value: 'React, TypeScript, Vite, Supabase' },
    ],
    previewKind: 'openchess',
    repoUrl: 'https://github.com/yoalsb/OpenChess',
    liveUrl: 'https://openchess-seven.vercel.app',
  },
  {
    slug: 'snapwithfriends',
    title: 'Snap With Friends',
    tagline: 'Offline-first desktop photobooth with DSLR USB control and 4R 300 DPI multi-printer.',
    year: '2026',
    category: 'Full-Stack',
    role: 'Lead Developer & Designer',
    stack: ['Electron', 'React', 'TypeScript', 'Sharp', 'Cloudflare'],
    summary:
      'Offline-first Windows desktop photobooth built with Electron, React, TypeScript, and Sharp. Supports direct USB DSLR/Mirrorless cameras, 4R 300 DPI multi-printer presets, and a Cloudflare Worker cloud gallery.',
    problem:
      'Event photobooth operators need reliable offline capture, instant high-DPI printing, and quick QR gallery sharing without heavy recurring SaaS licensing.',
    solution:
      'Engineered an Electron desktop app with fast Sharp image compositing, customizable frame templates, multi-printer preset switching, and a companion Cloudflare Worker gallery.',
    specs: [
      { label: 'Platform', value: 'Windows Desktop (Electron, offline-first)' },
      { label: 'Capture & Print', value: 'Direct USB DSLR + 4R 300 DPI presets' },
      { label: 'Gallery', value: 'Cloudflare Worker + swfriends.my.id' },
    ],
    previewKind: 'snapwithfriends',
    repoUrl: 'https://github.com/yoalsb/SnapWithFriends',
    liveUrl: 'https://swfriends.my.id',
  },
  {
    slug: 'pixpet',
    title: 'pixpet',
    tagline: 'Zero-dependency interactive pixel-art pet mascots for React and vanilla JS.',
    year: '2026',
    category: 'Full-Stack',
    role: 'Creator & Maintainer',
    stack: ['TypeScript', 'React', 'HTML5', 'Git'],
    summary:
      'Zero-dependency open-source package that drops interactive 22x16 canvas pixel-art pets onto React and vanilla JS websites. Ships with 31 distinct animals, 3 coats each, 11 species-aware locomotion styles, 8 tap interactions, hold-to-lift drag physics with gravity drop, and auto-sleep.',
    problem:
      'Most website mascot scripts rely on heavy GIFs, external image CDNs, or rigid one-size-fits-all walking sprites that lack personality and touch support.',
    solution:
      'Built a dual-entry TypeScript library (pixpet and pixpet/react) that renders crisp procedural canvas sprites directly in code with zero runtime dependencies, reduced-motion support, and an interactive live playground.',
    specs: [
      { label: 'Library', value: '31 animals · 3 coats each · 0 dependencies' },
      { label: 'Motion', value: '11 locomotion styles & 8 tap interactions' },
      { label: 'Exports', value: 'ESM/CJS dual entry (pixpet & pixpet/react)' },
    ],
    previewKind: 'pixpet',
    repoUrl: 'https://github.com/yoalsb/pixpet',
    liveUrl: 'https://yoalsb.github.io/pixpet/',
  },
  {
    slug: 'ppta-ipb-skills',
    title: 'PPTA IPB 2026 Skill',
    tagline: 'Modular Agent Skill for IPB University 2026 thesis guidelines & CSE 9th citations.',
    year: '2026',
    category: 'AI & Tooling',
    role: 'Author & Maintainer',
    stack: ['Markdown', 'Claude', 'Gemini', 'Git'],
    summary:
      'Open-source modular Agent Skill distilling IPB University 2026 thesis formatting rules (Peraturan Rektor No. 48/2025, Supplements 1–9, 18 official .dotx templates, EYD V, SI units, and CSE 9th citations) for Antigravity, Claude Code, Cursor, and Codex.',
    problem:
      'Students and developers constantly cross-check hundreds of pages of official thesis guidelines and updated 2026 citation rules while drafting or building formatting tools.',
    solution:
      'Structured the complete official rulebook into a modular, machine-readable Agent Skill with fast reference lookups so AI coding assistants audit and format drafts accurately.',
    specs: [
      { label: 'Standard', value: 'PPTA IPB 2026 (Perrek No. 48/2025)' },
      { label: 'Compatibility', value: 'Antigravity, Claude Code, Cursor, Codex' },
      { label: 'Adoption', value: '6 GitHub stars · Open-source' },
    ],
    previewKind: 'ppta',
    repoUrl: 'https://github.com/yoalsb/ppta-ipb-skills',
    liveUrl: 'https://yoalsb.github.io/ppta-ipb-skills/',
  },
  {
    slug: 'sheepstock',
    title: 'SheepStock',
    tagline: 'Modern sheep & goat livestock management platform with QR tagging and live dashboard.',
    year: '2026',
    category: 'Full-Stack',
    role: 'Full-Stack Developer',
    stack: ['Next.js', 'React', 'TypeScript', 'Supabase', 'PostgreSQL'],
    summary:
      'Modern livestock management web app designed to track, manage, and optimize sheep and goat farm operations using QR tagging, structured SQL records, and a real-time dashboard.',
    problem:
      'Manual paper logs make tracking individual livestock health, lineage, weight history, and inventory slow and error-prone as herds grow.',
    solution:
      'Built a Next.js 16 + React 19 + Supabase web platform where each animal is linked to a scannable QR tag tied to real-time farm analytics and PostgreSQL storage.',
    specs: [
      { label: 'Framework', value: 'Next.js 16 & React 19 (TypeScript)' },
      { label: 'Backend', value: 'Supabase + PostgreSQL' },
      { label: 'Key Feature', value: 'QR Tagging & real-time farm dashboard' },
    ],
    previewKind: 'sheepstock',
    repoUrl: 'https://github.com/yoalsb/sheepstock',
  },
  {
    slug: 'serverdashboard',
    title: "ULTRADOT's HQ",
    tagline: 'Zero-dependency Node.js VPS monitoring dashboard with built-in auth middleware.',
    year: '2026',
    category: 'DevOps',
    role: 'Systems & Backend Developer',
    stack: ['Node.js', 'JavaScript', 'HTML5', 'CSS', 'Linux'],
    summary:
      'Lightweight, zero-dependency Node.js server dashboard for monitoring self-hosted VPS apps, live host metrics, and uptime status with a high-contrast Neobrutalism UI and built-in session cookie authentication.',
    problem:
      'Full monitoring stacks can be heavy for small self-hosted VPS instances when you just want fast host metrics, uptime checks, and quick service controls.',
    solution:
      'Built purely on Node.js native modules (http, os, fs, child_process, crypto) with protected auth middleware and clean real-time service visibility.',
    specs: [
      { label: 'Runtime', value: 'Pure Node.js (0 external dependencies)' },
      { label: 'Security', value: 'Built-in session cookie auth middleware' },
      { label: 'Purpose', value: 'Self-hosted VPS metrics & uptime monitor' },
    ],
    previewKind: 'serverdashboard',
    repoUrl: 'https://github.com/yoalsb/serverdashboard',
  },
  {
    slug: 'sic6-innovatrix',
    title: 'SIC6 Innovatrix',
    tagline: 'ESP32 telemetry node with DHT11, PIR motion, OLED display, Flask API & MongoDB.',
    year: '2025',
    category: 'IoT',
    role: 'IoT & Backend Developer',
    stack: ['Python', 'Flask', 'MongoDB', 'Espressif'],
    summary:
      'End-to-end IoT monitoring system using ESP32 with DHT11 temperature/humidity and PIR motion sensors, live SSD1306 OLED readout, Ubidots cloud telemetry, and a Flask REST API backed by MongoDB.',
    problem:
      'Raw microcontroller sensor readings are hard to inspect historically or integrate into web dashboards without a structured telemetry pipeline.',
    solution:
      'Combined MicroPython firmware on ESP32 for local OLED display and motion alerts with WiFi ingestion into Ubidots and a Flask + MongoDB backend for persistent logging and analysis.',
    specs: [
      { label: 'Hardware', value: 'ESP32, DHT11, PIR Motion & SSD1306 OLED' },
      { label: 'Backend', value: 'Flask API + MongoDB + Ubidots' },
      { label: 'Firmware', value: 'Python / MicroPython over WiFi' },
    ],
    previewKind: 'iot',
    repoUrl: 'https://github.com/yoalsb/SIC6-Innovatrix',
  },
  {
    slug: 'searchone-library',
    title: 'SearchOne Library',
    tagline: 'Digital library management system for book circulation, asset records & search.',
    year: '2025',
    category: 'Full-Stack',
    role: 'Full-Stack & Database Developer',
    stack: ['PHP', 'PostgreSQL', 'Tailwind CSS', 'HTML5'],
    summary:
      'Web-based digital library management platform (PerpusSMA) built with PHP 8, PostgreSQL, and Tailwind CSS to streamline book circulation, catalog search, and accurate asset tracking.',
    problem:
      'Manual borrowing ledgers slow down book lookup, borrowing/return tracking, and inventory audits in school libraries.',
    solution:
      'Designed a normalized PostgreSQL schema paired with a clean PHP 8 and Tailwind CSS interface for fast catalog search, loan status tracking, and inventory management.',
    specs: [
      { label: 'Backend', value: 'PHP 8 + PostgreSQL' },
      { label: 'Frontend', value: 'Tailwind CSS, HTML5' },
      { label: 'Scope', value: 'Catalog search, circulation & asset tracking' },
    ],
    previewKind: 'library',
    repoUrl: 'https://github.com/yoalsb/searchone-library',
  },
  {
    slug: 'ayeuna-creative',
    title: 'Ayeuna Creative',
    tagline: 'Creative studio offering custom merchandise, 3D printing, and web development.',
    year: '2025',
    category: 'Studio & Web',
    role: 'Founder & Builder',
    stack: ['Next.js', 'TypeScript', 'Tailwind CSS', 'Blender'],
    summary:
      'Independent creative studio offering custom merchandise (lanyards, apparel, event goods), small-batch 3D printing, and clean web development services backed by internal order-tracking tooling.',
    problem:
      'Small-batch custom production easily gets messy across chat threads, inconsistent print specs, and manual order status follow-ups.',
    solution:
      'Standardized print templates and paired physical production with lightweight web tooling for proofing, quotes, and client order tracking.',
    specs: [
      { label: 'Services', value: 'Custom merch, 3D printing & web dev' },
      { label: 'Role', value: 'Founder, web tooling & production ops' },
      { label: 'Output', value: 'Lanyards, badges, FDM parts & web apps' },
    ],
    previewKind: 'ayeuna',
  },
]

export const CAPABILITIES = [
  {
    area: 'Full-Stack',
    items: ['TypeScript', 'React', 'Next.js', 'Vite', 'Node.js', 'Electron', 'PostgreSQL', 'Supabase'],
  },
  {
    area: 'Security',
    items: ['OWASP', 'Burp Suite', 'Wireshark', 'Kali Linux', 'Cloudflare', 'PostgreSQL RLS'],
  },
  {
    area: 'DevOps & Infra',
    items: ['Linux', 'Ubuntu', 'Docker', 'WireGuard', 'Nginx', 'Bash', 'Git'],
  },
]

export const RECENT_LOG = [
  {
    period: '2026',
    title: 'Teaching Assistant, Database Systems',
    detail: 'Guiding undergrad lab sessions on relational modeling, indexing, transactions, and PostgreSQL query plans.',
  },
  {
    period: '2026',
    title: 'Application Security & DevSecOps Track',
    detail: 'Auditing auth flows, hardening containerized services, and practicing blue-team logging on Linux homelab.',
  },
  {
    period: '2025',
    title: 'Founded Ayeuna Creative',
    detail: 'Running small-batch custom production alongside lightweight web tooling for orders and print proofs.',
  },
]
