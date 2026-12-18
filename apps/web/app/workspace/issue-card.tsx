"use client"

import * as React from "react"
import { Bookmark } from "lucide-react"
import { Button } from "@workspace/ui/components/button"
import { Skeleton } from "@workspace/ui/components/skeleton"
import { cn } from "@workspace/ui/lib/utils"

export type Issue = {
  number: number
  title: string
  url: string
  state: "open" | "closed"
  repoId?: string
  repo: string // "owner/name"
  author?: string
  updatedAt?: string // pre-formatted, e.g. "27m ago"
  createdAt?: string // ISO timestamp, kept for date filtering
  updatedAtDate?: string // ISO timestamp, kept for date filtering
  excerpt?: string
  /** Present only when the issue has been classified. */
  relevancy?: number
  /** Present only when the issue has been classified. */
  difficulty?: "Easy" | "Medium" | "Hard"
  /** Classification explanation; present only when provided by the API. */
  reason?: string
  /** Legacy alias accepted for compatibility with older callers. */
  matchScore?: number // 0-100
  labels?: string[]
  skills?: { name: string; matched: boolean }[]
  comments?: number
  assigneesCount?: number
  openPrs?: number
  assignee?: string | null
  estimate?: string // e.g. "2-3 hrs"
}

type Props = {
  issue: Issue
  saved?: boolean
  onToggleSave?: (issue: Issue) => void
  /** true while enrichment data (labels, skills, match) is still loading */
  loading?: boolean
}

const difficultyColor = {
  Easy: "text-emerald-500",
  Medium: "text-amber-500",
  Hard: "text-red-500",
} as const

const FALLBACK_AUTHOR = "Unknown author"
const FALLBACK_UPDATED_AT = "Recently updated"
const FALLBACK_EXCERPT =
  "No description is available for this issue yet. Open it on GitHub to read the full discussion and requirements."
const FALLBACK_LABELS = ["help wanted", "open source"] as const
const FALLBACK_SKILLS = [
  { name: "TypeScript", matched: true },
  { name: "React", matched: true },
  { name: "Node.js", matched: true },
] as const
const FALLBACK_COMMENTS = 0
const FALLBACK_ESTIMATE = "2-3 hrs"

function nonEmptyStrings(values?: string[]): string[] {
  return (values ?? []).map((value) => value.trim()).filter(Boolean)
}

function normalizeSkills(
  skills?: Issue["skills"]
): NonNullable<Issue["skills"]> {
  const validSkills = (skills ?? []).filter(
    (skill) => typeof skill?.name === "string" && skill.name.trim()
  )
  return validSkills.length > 0 ? validSkills : [...FALLBACK_SKILLS]
}

export function IssueCard({
  issue,
  saved = false,
  onToggleSave,
  loading = false,
}: Props) {
  const number =
    typeof issue.number === "number" && Number.isFinite(issue.number)
      ? issue.number
      : 0
  const title = issue.title?.trim() ? issue.title : "Untitled issue"
  const url = issue.url?.trim() ? issue.url : "#"
  const state = issue.state === "closed" ? "closed" : "open"
  const repo = issue.repo?.trim() ? issue.repo : "Repository unavailable"
  const author = issue.author?.trim() ? issue.author : FALLBACK_AUTHOR
  const updatedAt = issue.updatedAt?.trim()
    ? issue.updatedAt
    : FALLBACK_UPDATED_AT
  const excerpt = issue.excerpt?.trim() ? issue.excerpt : FALLBACK_EXCERPT
  const difficulty = issue.difficulty
  const rawMatchScore = issue.relevancy ?? issue.matchScore
  const matchScore =
    typeof rawMatchScore === "number" && Number.isFinite(rawMatchScore)
      ? rawMatchScore
      : undefined
  const reason = issue.reason?.trim() ? issue.reason.trim() : undefined
  const labels = (() => {
    const validLabels = nonEmptyStrings(issue.labels)
    return validLabels.length > 0 ? validLabels : [...FALLBACK_LABELS]
  })()
  const skills = normalizeSkills(issue.skills)
  const comments =
    typeof issue.comments === "number" &&
    Number.isFinite(issue.comments) &&
    issue.comments >= 0
      ? issue.comments
      : FALLBACK_COMMENTS
  const assignee =
    typeof issue.assignee === "string" && issue.assignee.trim()
      ? issue.assignee.trim()
      : null
  const estimate = issue.estimate?.trim() ? issue.estimate : FALLBACK_ESTIMATE
  const assigneesCount =
    typeof issue.assigneesCount === "number" &&
    Number.isFinite(issue.assigneesCount) &&
    issue.assigneesCount >= 0
      ? issue.assigneesCount
      : assignee
        ? 1
        : 0
  const openPrs =
    typeof issue.openPrs === "number" &&
    Number.isFinite(issue.openPrs) &&
    issue.openPrs >= 0
      ? issue.openPrs
      : 0

  return (
    <article
      aria-busy={loading}
      className="grid gap-3 rounded-xl border border-border bg-card p-5 text-card-foreground"
    >
      {/* Top row */}
      <div className="flex flex-wrap items-center gap-2 text-[13px] text-muted-foreground">
        <span
          className="inline-flex items-center gap-1.5"
          title={state === "open" ? "Open" : "Closed"}
        >
          <span
            aria-hidden="true"
            className={cn(
              "size-2 rounded-full",
              state === "open" ? "bg-emerald-500" : "bg-purple-500"
            )}
          />
          <span>{state === "open" ? "Open" : "Closed"}</span>
        </span>
        <span className="font-medium text-foreground">{repo}</span>
        <span>#{number}</span>
        <span>
          <>· opened by {author}</> · updated {updatedAt}
        </span>

        <span className="ml-auto">
          {loading && matchScore === undefined ? (
            <Skeleton className="h-3.5 w-20" />
          ) : matchScore !== undefined ? (
            <span
              className="flex items-center gap-2 font-medium text-foreground"
              role="img"
              aria-label={`Relevancy ${matchScore}%`}
              title={`Relevancy ${matchScore}%`}
            >
              <span
                className="h-1 w-12 overflow-hidden rounded-full bg-border"
                role="progressbar"
                aria-valuenow={Math.min(100, Math.max(0, matchScore))}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label="Relevancy"
              >
                <span
                  className="block h-full bg-emerald-500"
                  style={{
                    width: `${Math.min(100, Math.max(0, matchScore))}%`,
                  }}
                />
              </span>
              {matchScore}% match
            </span>
          ) : (
            <span className="text-muted-foreground italic">
              Not labeled yet
            </span>
          )}
        </span>
      </div>

      {/* Title */}
      <h3 className="text-lg leading-snug font-semibold tracking-tight">
        <a
          href={url}
          target="_blank"
          rel="noreferrer"
          className="cursor-pointer rounded-sm underline-offset-4 transition-colors duration-200 hover:underline focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none motion-reduce:transition-none"
        >
          {title}
        </a>
      </h3>

      {/* Excerpt */}
      <p className="line-clamp-2 max-w-[70ch] text-sm text-muted-foreground">
        {excerpt}
      </p>

      {/* Classification reasoning — only render when the API provides it. */}
      {reason ? (
        <p className="max-w-[70ch] text-sm text-muted-foreground">
          <span className="font-medium text-foreground">Why this match:</span>{" "}
          {reason}
        </p>
      ) : null}

      {/* Chips */}
      {loading ? (
        <div className="flex gap-1.5">
          <Skeleton className="h-5 w-16 rounded-full" />
          <Skeleton className="h-5 w-20 rounded-full" />
          <Skeleton className="h-5 w-14 rounded-full" />
        </div>
      ) : (
        <div className="flex flex-wrap gap-1.5">
          {difficulty ? (
            <Chip className={difficultyColor[difficulty]}>{difficulty}</Chip>
          ) : null}
          {skills.map((s) => (
            <Chip
              key={s.name}
              className={cn(
                s.matched && "border-primary/40 bg-transparent text-primary"
              )}
            >
              {s.name}
            </Chip>
          ))}
          {labels.map((l) => (
            <Chip key={l}>{l}</Chip>
          ))}
        </div>
      )}

      {/* Footer */}
      <div className="flex flex-wrap items-center gap-4 border-t border-border pt-3 text-[13px] text-muted-foreground">
        {loading ? (
          <>
            <Skeleton className="h-3.5 w-16" />
            <Skeleton className="h-3.5 w-16" />
            <Skeleton className="h-3.5 w-16" />
          </>
        ) : (
          <>
            <span>{comments} comments</span>
            <span>
              {assigneesCount === 0
                ? "Unassigned"
                : assignee
                  ? `Assigned to ${assignee}`
                  : `${assigneesCount} assignee${assigneesCount === 1 ? "" : "s"}`}
            </span>
            <span>
              {openPrs} open PR{openPrs === 1 ? "" : "s"}
            </span>
            <span>Est. {estimate}</span>
          </>
        )}

        <div className="ml-auto flex items-center gap-2">
          <Button
            variant="outline"
            size="icon"
            aria-label={saved ? "Remove from saved" : "Save issue"}
            aria-pressed={saved}
            disabled={loading}
            onClick={() => onToggleSave?.(issue)}
            className={cn(saved && "border-amber-500 text-amber-500")}
          >
            <Bookmark className={cn("size-4", saved && "fill-current")} />
          </Button>
          <Button
            size="sm"
            nativeButton={false}
            render={<a href={url} target="_blank" rel="noreferrer" />}
          >
            View issue
          </Button>
        </div>
      </div>
    </article>
  )
}

function Chip({
  children,
  className,
}: {
  children: React.ReactNode
  className?: string
}) {
  return (
    <span
      className={cn(
        "rounded-full border border-transparent bg-muted px-2.5 py-0.5 text-xs text-muted-foreground",
        className
      )}
    >
      {children}
    </span>
  )
}
