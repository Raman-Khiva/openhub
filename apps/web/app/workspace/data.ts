export type IssueCategory = "Frontend" | "Backend" | "DevOps" | "Docs" | "AI/ML"

export type IssueDifficulty = "Good First Issue" | "Intermediate" | "Advanced"

export type IssueCard = {
  id: number
  title: string
  summary: string
  org: string
  repo: string
  number: number
  openedAt: string
  category: IssueCategory
  labels: string[]
  skills: string[]
  difficulty: IssueDifficulty
  comments: number
  forks: number
  stars: number
  estHours: string
  match: number
}

export type ContributionEntry = {
  id: number
  kind: "PR" | "Issue" | "Review"
  title: string
  org: string
  repo: string
  state: "Merged" | "Closed" | "Open"
  /** Index into the kind's pipeline in CONTRIBUTION_STAGES. */
  stageIndex: number
  /** What the current stage means / what happens next, in one line. */
  stageNote: string
  /** True when the next move is on the contributor (changes requested, review pending, failing CI). */
  needsAttention?: boolean
  checks?: "passing" | "failing" | "pending"
  approvals?: number
  createdAt: string
  updatedAt: string
  linesChanged?: string
  impact: string
}

/** Ordered pipeline stages for each contribution kind. */
export const CONTRIBUTION_STAGES: Record<ContributionEntry["kind"], string[]> =
  {
    PR: ["Opened", "In review", "Approved", "Merged"],
    Issue: ["Opened", "Triaged", "In progress", "Closed"],
    Review: ["Requested", "Reviewing", "Feedback given", "Completed"],
  }

export function contributionStageLabel(entry: ContributionEntry): string {
  if (entry.state !== "Open") return entry.state
  return CONTRIBUTION_STAGES[entry.kind][entry.stageIndex] ?? "Open"
}

// repo type
export type Repo = {
  id: number
  org: string
  name: string
  owner: string
  description: string
  language: string
  stars: number
  forks: number
  openIssues: number
  license: string
  topics: string[]
  syncedAt: string
  watching: boolean
}

const DISPLAY_OVERRIDES: Record<string, string> = {
  ai: "AI",
  api: "API",
  cli: "CLI",
  ml: "ML",
  sdk: "SDK",
  ui: "UI",
  "next.js": "Next.js",
  "node.js": "Node.js",
}

export function prettifySlug(slug: string = "org_name"): string {
  const override = DISPLAY_OVERRIDES[slug?.toLowerCase()]
  if (override) return override
  return slug
    .split(/[-_]/)
    .filter(Boolean)
    .map((part) => {
      const lower = part.toLowerCase()
      return (
        DISPLAY_OVERRIDES[lower] ??
        lower.charAt(0).toUpperCase() + lower.slice(1)
      )
    })
    .join(" ")
}

const ORG_DISPLAY_NAMES: Record<string, string> = {
  grafana: "Grafana",
  kubernetes: "Kubernetes",
  "open-hub": "Open Hub",
  prometheus: "Prometheus",
}

export function orgDisplayName(org: string = "org_name"): string {
  return ORG_DISPLAY_NAMES[org.toLowerCase()] ?? prettifySlug(org)
}

/**
 * Well-known projects keyed by `org/repo`, with their official brand logo
 * (via Simple Icons). Projects not listed here fall back to a monogram tile.
 */
export const KNOWN_PROJECTS: Record<
  string,
  { name: string; logoSlug: string }
> = {
  "facebook/react": { name: "React", logoSlug: "react" },
  "golang/go": { name: "Go", logoSlug: "go" },
  "grafana/grafana": { name: "Grafana", logoSlug: "grafana" },
  "kubernetes/kubernetes": { name: "Kubernetes", logoSlug: "kubernetes" },
  "microsoft/typescript": { name: "TypeScript", logoSlug: "typescript" },
  "nodejs/node": { name: "Node.js", logoSlug: "nodedotjs" },
  "prometheus/prometheus": { name: "Prometheus", logoSlug: "prometheus" },
  "vercel/next.js": { name: "Next.js", logoSlug: "nextdotjs" },
}

function knownProject(org: string, repo: string) {
  return KNOWN_PROJECTS[`${org}/${repo}`.toLowerCase()]
}

export function projectDisplayName(entry: Pick<Repo, "org" | "name">): string {
  return knownProject(entry.org, entry.name)?.name ?? prettifySlug(entry.name)
}

export function projectLogoUrl(
  entry: Pick<Repo, "org" | "name">
): string | undefined {
  const logoSlug = knownProject(entry.org, entry.name)?.logoSlug
  return logoSlug ? `https://cdn.simpleicons.org/${logoSlug}` : undefined
}

export function isPopularProject(entry: Repo): boolean {
  return Boolean(knownProject(entry.org, entry.name)) || entry.stars >= 10000
}

export function orgAvatarUrl(org: string): string {
  return `https://github.com/${encodeURIComponent(org)}.png?size=64`
}

export function projectMonogram(name: string): string {
  const [first, second] = name.split(/\s+/).filter(Boolean)
  if (first && second) return (first.charAt(0) + second.charAt(0)).toUpperCase()
  return (
    name
      .replace(/[^A-Za-z]/g, "")
      .slice(0, 2)
      .toUpperCase() || "?"
  )
}

const LANGUAGE_COLORS: Record<string, string> = {
  css: "#663399",
  go: "#00add8",
  html: "#e34c26",
  java: "#b07219",
  javascript: "#d4b916",
  mdx: "#1f8ac4",
  python: "#3572a5",
  rust: "#dea584",
  shell: "#89e051",
  typescript: "#3178c6",
}

export function languageColor(language: string): string {
  return LANGUAGE_COLORS[language.toLowerCase()] ?? "#8b949e"
}

export function formatCount(count: number): string {
  if (count < 1000) return String(count)
  const thousands = count / 1000
  return `${thousands >= 100 ? Math.round(thousands) : thousands.toFixed(1).replace(/\.0$/, "")}k`
}

export function timeAgo(iso: string): string {
  const ms = new Date(iso).getTime()
  // Guard against null/epoch/zero dates leaking from the API (they render
  // as hundreds of thousands of days). Callers hide the field instead.
  if (!Number.isFinite(ms) || ms <= 0 || new Date(ms).getUTCFullYear() < 2000)
    return ""
  const elapsedMinutes = Math.max(0, Math.floor((Date.now() - ms) / 60000))
  if (elapsedMinutes < 60) return `${Math.max(elapsedMinutes, 1)}m ago`
  const elapsedHours = Math.floor(elapsedMinutes / 60)
  if (elapsedHours < 24) return `${elapsedHours}h ago`
  return `${Math.floor(elapsedHours / 24)}d ago`
}

export function pluralize(
  count: number,
  singular: string,
  pluralForm = `${singular}s`
): string {
  return `${count} ${count === 1 ? singular : pluralForm}`
}

export const issues: IssueCard[] = [
  {
    id: 1,
    title:
      "Refactor stale cache invalidation for issue recommendation endpoint",
    summary:
      "The matching endpoint currently invalidates all keys on every sync. Introduce scoped cache keys and add tests for selective invalidation.",
    org: "open-hub",
    repo: "api",
    number: 284,
    openedAt: "2026-12-01T10:12:00.000Z",
    category: "Backend",
    labels: ["help wanted", "performance", "typescript"],
    skills: ["Node.js", "Redis", "Testing"],
    difficulty: "Intermediate",
    comments: 6,
    forks: 18,
    stars: 112,
    estHours: "4-6h",
    match: 92,
  },
  {
    id: 2,
    title: "Improve keyboard navigation in issue filter command menu",
    summary:
      "Some filter combinations are not reachable with keyboard only. Align behavior with ARIA patterns and add regression coverage.",
    org: "open-hub",
    repo: "web",
    number: 317,
    openedAt: "2026-11-28T07:45:00.000Z",
    category: "Frontend",
    labels: ["a11y", "ui", "good first issue"],
    skills: ["React", "Accessibility", "Tailwind"],
    difficulty: "Good First Issue",
    comments: 12,
    forks: 9,
    stars: 112,
    estHours: "2-4h",
    match: 98,
  },
  {
    id: 3,
    title: "Containerize local worker with reproducible dev profile",
    summary:
      "Contributor onboarding requires multiple manual setup steps. Add a lightweight container profile and clear startup targets.",
    org: "open-hub",
    repo: "workers",
    number: 79,
    openedAt: "2026-11-24T16:22:00.000Z",
    category: "DevOps",
    labels: ["docker", "onboarding", "dx"],
    skills: ["Docker", "CI/CD", "Linux"],
    difficulty: "Intermediate",
    comments: 4,
    forks: 5,
    stars: 35,
    estHours: "3-5h",
    match: 85,
  },
  {
    id: 4,
    title: "Write contributor guide for triage workflow and label taxonomy",
    summary:
      "New contributors need a practical guide for triage flow, ownership rules, and label meaning across repositories.",
    org: "open-hub",
    repo: "docs",
    number: 41,
    openedAt: "2026-12-03T19:40:00.000Z",
    category: "Docs",
    labels: ["documentation", "triage", "community"],
    skills: ["Technical Writing", "GitHub", "Workflow Design"],
    difficulty: "Good First Issue",
    comments: 2,
    forks: 7,
    stars: 58,
    estHours: "2-3h",
    match: 88,
  },
  {
    id: 5,
    title: "Tune ranking model to reduce duplicate recommendations",
    summary:
      "Issue recommendations can repeat across sessions. Add diversity constraints and evaluate precision impact before rollout.",
    org: "open-hub",
    repo: "ranking",
    number: 132,
    openedAt: "2026-11-26T11:04:00.000Z",
    category: "AI/ML",
    labels: ["ml", "ranking", "experimentation"],
    skills: ["Python", "Feature Engineering", "Metrics"],
    difficulty: "Advanced",
    comments: 9,
    forks: 13,
    stars: 74,
    estHours: "6-10h",
    match: 79,
  },
]

export const contributions: ContributionEntry[] = [
  {
    id: 1,
    kind: "PR",
    title: "Add scoped cache invalidation for recommendation endpoints",
    org: "open-hub",
    repo: "api",
    state: "Merged",
    stageIndex: 3,
    stageNote: "Merged into main",
    checks: "passing",
    approvals: 2,
    createdAt: "2026-12-04T08:20:00.000Z",
    updatedAt: "2026-12-05T16:20:00.000Z",
    linesChanged: "+312 / -74",
    impact: "Reduced stale feed incidents by 38%",
  },
  {
    id: 2,
    kind: "Review",
    title: "Accessibility pass for filter command menu",
    org: "open-hub",
    repo: "web",
    state: "Open",
    stageIndex: 2,
    stageNote: "Feedback submitted — waiting on the author",
    createdAt: "2026-12-05T14:00:00.000Z",
    updatedAt: "2026-12-06T08:50:00.000Z",
    impact: "Improved keyboard-only flow and focus visibility",
  },
  {
    id: 3,
    kind: "Issue",
    title: "Document org-level label taxonomy and triage guardrails",
    org: "open-hub",
    repo: "docs",
    state: "Closed",
    stageIndex: 3,
    stageNote: "Closed as completed",
    createdAt: "2026-11-30T12:10:00.000Z",
    updatedAt: "2026-12-05T09:15:00.000Z",
    impact: "Lowered duplicate issue labeling",
  },
  {
    id: 4,
    kind: "PR",
    title: "Add worker container profile and reproducible local targets",
    org: "open-hub",
    repo: "workers",
    state: "Merged",
    stageIndex: 3,
    stageNote: "Merged into main",
    checks: "passing",
    approvals: 1,
    createdAt: "2026-11-29T17:50:00.000Z",
    updatedAt: "2026-11-30T12:10:00.000Z",
    linesChanged: "+198 / -31",
    impact: "Cut onboarding time for new contributors",
  },
  {
    id: 5,
    kind: "PR",
    title: "Add diversity constraints to the ranking model",
    org: "open-hub",
    repo: "ranking",
    state: "Open",
    stageIndex: 1,
    stageNote: "Waiting for maintainer approval",
    checks: "passing",
    approvals: 1,
    createdAt: "2026-12-05T10:00:00.000Z",
    updatedAt: "2026-12-06T08:15:00.000Z",
    linesChanged: "+186 / -42",
    impact: "Reduces duplicate recommendations across sessions",
  },
  {
    id: 6,
    kind: "PR",
    title: "Add keyboard shortcuts to the issue filter menu",
    org: "open-hub",
    repo: "web",
    state: "Open",
    stageIndex: 1,
    stageNote: "Changes requested by a maintainer",
    needsAttention: true,
    checks: "failing",
    createdAt: "2026-12-03T14:30:00.000Z",
    updatedAt: "2026-12-06T07:40:00.000Z",
    linesChanged: "+254 / -61",
    impact: "Faster triage for keyboard-first contributors",
  },
  {
    id: 7,
    kind: "Review",
    title: "Add tests for selective cache invalidation",
    org: "open-hub",
    repo: "api",
    state: "Open",
    stageIndex: 0,
    stageNote: "Review requested — waiting on you",
    needsAttention: true,
    createdAt: "2026-12-06T09:05:00.000Z",
    updatedAt: "2026-12-06T09:05:00.000Z",
    impact: "Catches cache regressions before they reach production",
  },
]

export const repositories: Repo[] = [
  {
    id: 1,
    org: "open-hub",
    owner: "open-hub",
    name: "web",
    description:
      "Open Hub web app — personalized open-source issue feed and contribution workspace.",
    language: "TypeScript",
    stars: 112,
    forks: 23,
    openIssues: 47,
    license: "MIT",
    topics: ["nextjs", "react", "typescript"],
    syncedAt: "2026-12-06T09:10:00.000Z",
    watching: true,
  },
  {
    id: 2,
    org: "open-hub",
    owner: "open-hub",
    name: "api",
    description:
      "Recommendation API — issue matching, ranking endpoints and GitHub sync workers.",
    language: "TypeScript",
    stars: 96,
    forks: 18,
    openIssues: 31,
    license: "MIT",
    topics: ["nodejs", "redis", "postgresql"],
    syncedAt: "2026-12-06T08:58:00.000Z",
    watching: true,
  },
  {
    id: 3,
    org: "open-hub",
    owner: "open-hub",
    name: "ranking",
    description:
      "Ranking models that diversify issue recommendations and cut duplicates.",
    language: "Python",
    stars: 74,
    forks: 9,
    openIssues: 14,
    license: "MIT",
    topics: ["python", "machine-learning", "ranking"],
    syncedAt: "2026-12-06T08:42:00.000Z",
    watching: false,
  },
  {
    id: 4,
    org: "open-hub",
    owner: "open-hub",
    name: "docs",
    description:
      "Contributor guides, triage workflow and label taxonomy documentation.",
    language: "MDX",
    stars: 58,
    forks: 7,
    openIssues: 19,
    license: "MIT",
    topics: ["documentation", "mdx", "community"],
    syncedAt: "2026-12-06T08:34:00.000Z",
    watching: true,
  },
  {
    id: 5,
    org: "prometheus",
    owner: "prometheus",
    name: "prometheus",
    description: "The Prometheus monitoring system and time series database.",
    language: "Go",
    stars: 59400,
    forks: 9218,
    openIssues: 387,
    license: "Apache-2.0",
    topics: ["monitoring", "metrics", "time-series", "alerting"],
    syncedAt: "2026-12-06T09:24:00.000Z",
    watching: true,
  },
  {
    id: 6,
    org: "kubernetes",
    owner: "kubernetes",
    name: "kubernetes",
    description:
      "Production-grade container orchestration — deployment, scaling and management.",
    language: "Go",
    stars: 116400,
    forks: 39400,
    openIssues: 1642,
    license: "Apache-2.0",
    topics: ["containers", "orchestration", "k8s", "cloud-native"],
    syncedAt: "2026-12-06T09:02:00.000Z",
    watching: false,
  },
]
