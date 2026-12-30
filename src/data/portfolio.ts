export interface WorkItem {
  slug: string
  title: string
  tagline: string
  year: string
  category: 'Full-Stack' | 'Security' | 'DevOps' | 'Studio & Web'
  role: string
  stack: string[]
  summary: string
  problem: string
  solution: string
  specs: Array<{ label: string; value: string }>
  previewKind: 'ayeuna' | 'db' | 'homelab' | 'sec'
}

export const OWNER = {
  fullName: 'Alif Baha',
  shortHandle: 'alifbaha.pages.dev',
  githubHandle: 'yoalsb',
  githubUrl: 'https://github.com/yoalsb',
  linkedinUrl: 'https://www.linkedin.com/in/alifbaha/',
  location: 'Bogor, Indonesia',
  email: 'hello@alif.space',
  studio: 'Ayeuna Creative',
}

export const WORKS: WorkItem[] = [
  {
    slug: 'queryplan-lab',
    title: 'QueryPlan Visual Lab',
    tagline: 'Interactive PostgreSQL execution plan explorer for Database Systems lab classes.',
    year: '2026',
    category: 'Full-Stack',
    role: 'Database Systems TA & Developer',
    stack: ['Next.js', 'TypeScript', 'PostgreSQL', 'Supabase'],
    summary:
      'Turns raw PostgreSQL EXPLAIN ANALYZE JSON output into an interactive visual tree so students can see exactly how B-Tree indexes, joins, and sequential scans affect query cost.',
    problem:
      'Computer Science students often struggle to connect textbook indexing theory with nested text output in psql.',
    solution:
      'Built a parser and interactive SVG tree viewer that highlights sequential scan bottlenecks, row-estimate drift, and before/after index improvements side by side.',
    specs: [
      { label: 'Database', value: 'PostgreSQL 16 EXPLAIN (FORMAT JSON)' },
      { label: 'Stack', value: 'Next.js, TypeScript, Tailwind CSS' },
      { label: 'Context', value: 'Database Systems Teaching Assistant tool' },
    ],
    previewKind: 'db',
  },
  {
    slug: 'homelab-devops-stack',
    title: 'Linux Homelab & DevOps Stack',
    tagline: 'Self-hosted Docker infrastructure, WireGuard access, and automated backup verification.',
    year: '2026',
    category: 'DevOps',
    role: 'Systems & Infrastructure',
    stack: ['Linux', 'Docker', 'WireGuard', 'PostgreSQL', 'Bash'],
    summary:
      'A personal Linux server environment running isolated containerized services behind reverse proxies, private WireGuard tunnels, and cron-driven encrypted PostgreSQL backups.',
    problem:
      'Deploying apps to managed platforms hides how networking, container isolation, firewalls, and disaster recovery actually behave under failure.',
    solution:
      'Structured segmented Docker networks with nftables drop-by-default rules, key-only SSH over WireGuard, and a weekly restore job that spins up a test container to prove every backup works.',
    specs: [
      { label: 'Host', value: 'Ubuntu Server + Docker Compose' },
      { label: 'Network', value: 'WireGuard VPN, zero exposed admin ports' },
      { label: 'Reliability', value: 'Automated encrypted pg_dump + restore test' },
    ],
    previewKind: 'homelab',
  },
  {
    slug: 'appsec-auth-workbench',
    title: 'AppSec & Auth Hardening Lab',
    tagline: 'Practical security audit notes and hardened patterns for modern web backends.',
    year: '2025',
    category: 'Security',
    role: 'Security Research & Backend',
    stack: ['PostgreSQL RLS', 'TypeScript', 'Node.js', 'OWASP'],
    summary:
      'A structured collection of reproducible vulnerability demos and secure implementations covering session handling, SSRF boundaries, SQL injection defenses, and Row-Level Security.',
    problem:
      'Many full-stack templates ship authentication flows that look complete on the surface while leaving subtle authorization and token-handling gaps.',
    solution:
      'Built minimal test harnesses for common OWASP web misconfigurations paired with verified, production-safe fixes using strict PostgreSQL RLS and server-side session checks.',
    specs: [
      { label: 'Focus', value: 'Auth flows, RLS policies, SSRF & API boundaries' },
      { label: 'Methodology', value: 'Reproduce exploit locally, then verify patch' },
      { label: 'Runtime', value: 'Node.js, TypeScript, PostgreSQL' },
    ],
    previewKind: 'sec',
  },
  {
    slug: 'ayeuna-creative',
    title: 'Ayeuna Creative',
    tagline: 'Independent studio and custom production workflow for physical merch and 3D prints.',
    year: '2025',
    category: 'Studio & Web',
    role: 'Founder & Builder',
    stack: ['Next.js', 'TypeScript', 'CAD / 3D Print', 'Print Ops'],
    summary:
      'Started as a hands-on side venture producing custom woven lanyards and small-batch 3D-printed hardware, backed by clean web tooling for proofing and order tracking.',
    problem:
      'Small-batch custom production easily gets messy across chat threads, inconsistent print specs, and manual order status follow-ups.',
    solution:
      'Standardized print templates, built lightweight web tracking for orders and specs, and combined digital design workflows with physical production.',
    specs: [
      { label: 'Role', value: 'Founder, web tooling & production ops' },
      { label: 'Web', value: 'Next.js proofing & order tracker' },
      { label: 'Output', value: 'Custom lanyards, badges & FDM 3D parts' },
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
