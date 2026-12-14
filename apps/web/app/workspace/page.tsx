"use client"
import { RefreshCwIcon, TagIcon, XIcon } from "lucide-react"
import { Avatar, AvatarFallback } from "@workspace/ui/components/avatar"
import { Badge } from "@workspace/ui/components/badge"
import { Button } from "@workspace/ui/components/button"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@workspace/ui/components/sheet"
import { Separator } from "@workspace/ui/components/separator"
import { Toggle } from "@workspace/ui/components/toggle"
import {
  useGetIssuesInfiniteQuery,
  type ApiIssue,
} from "@/features/issues/issues.api"
import { timeAgo } from "./data"
import {
  FeedHeader,
  FilterBar,
  type ActiveFilter,
  type Sort,
} from "./feed-header"
import { IssueCard, type Issue } from "./issue-card"
import { IssueCardSkeleton } from "./skeletons"
import { useEffect, useMemo, useRef, useState } from "react"
import {
  selectClassificationsMap,
  useGetClassificationsInfiniteQuery,
} from "@/features/classifications/classifications.api"
import { useSelector } from "react-redux"
import { RootState, store } from "@/store/store"

/**
 * Skills from the contribution profile in the sidebar — matched chips get the blue outline.
 * Also used as the fallback skill set when the API does not provide skills,
 * so every card’s chip row can still render meaningful profile matches.
 */
const PROFILE_SKILLS = ["TypeScript", "React", "Node.js", "Testing"] as const
const profileSkillSet = new Set(PROFILE_SKILLS.map((s) => s.toLowerCase()))

const FILTER_OPTIONS = [
  { key: "state:open", label: "State: Open" },
  { key: "state:closed", label: "State: Closed" },
  { key: "difficulty:Easy", label: "Difficulty: Easy" },
  { key: "difficulty:Medium", label: "Difficulty: Medium" },
  { key: "difficulty:Hard", label: "Difficulty: Hard" },
  { key: "label:help-wanted", label: "Label: help wanted" },
  { key: "skill:TypeScript", label: "Skill: TypeScript" },
  { key: "skill:React", label: "Skill: React" },
  { key: "skill:Node.js", label: "Skill: Node.js" },
  { key: "skill:Testing", label: "Skill: Testing" },
  { key: "assigned:true", label: "Assigned" },
  { key: "assigned:false", label: "Unassigned" },
] as const

const FALLBACK_AUTHOR = "Unknown author"
const FALLBACK_UPDATED_AT = "Recently updated"
const FALLBACK_EXCERPT =
  "No description is available for this issue yet. Open it on GitHub to read the full discussion and requirements."
const FALLBACK_LABELS = ["help wanted", "open source"] as const
const FALLBACK_COMMENTS = 0
const FALLBACK_ESTIMATE = "2-3 hrs"

/** Owner + repo name parsed from the issue URL, e.g. …/open-hub/api/issues/284. */
function repoLabelFromUrl(url: string): string | null {
  try {
    const parts = new URL(url).pathname.split("/").filter(Boolean)
    if (parts.length >= 2 && parts[2] === "issues")
      return `${parts[0]}/${parts[1]}`
  } catch {
    // fall through — hide the label rather than guess
  }
  return null
}

function normalizeDifficulty(difficulty?: string): Issue["difficulty"] {
  if (!difficulty?.trim()) return undefined
  const value = difficulty.trim().toLowerCase()
  if (
    value.includes("good first") ||
    value.includes("beginner") ||
    value.includes("easy")
  )
    return "Easy"
  if (
    value.includes("advanced") ||
    value.includes("hard") ||
    value.includes("expert")
  )
    return "Hard"
  if (value.includes("intermediate") || value.includes("medium"))
    return "Medium"
  return undefined
}

function finiteNumber(value: unknown): number | undefined {
  return typeof value === "number" && Number.isFinite(value) ? value : undefined
}

function nonEmptyString(value?: string): string | undefined {
  const trimmed = value?.trim()
  return trimmed ? trimmed : undefined
}

function nonEmptyStrings(values?: string[]): string[] {
  return (values ?? []).map((value) => value.trim()).filter(Boolean)
}

/** One-line preview of the GitHub body (markdown fences/code collapsed). */
function bodyPreview(body?: string): string {
  const text = (body ?? "")
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/[#>*`_~|]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
  return text.length > 220 ? `${text.slice(0, 220).trimEnd()}…` : text
}

type ClassificationLike = {
  relevancy?: number
  difficulty?: string
  reason?: string
}

function toIssueCard(
  apiIssue: ApiIssue,
  classification?: ClassificationLike
): Issue {
  const excerpt = bodyPreview(apiIssue.body)
  const labels = nonEmptyStrings(apiIssue.labels)
  const skills = nonEmptyStrings(apiIssue.skills)
  const relevancy =
    finiteNumber(apiIssue.relevancy) ??
    finiteNumber(classification?.relevancy) ??
    finiteNumber(apiIssue.match)
  const difficulty = normalizeDifficulty(
    nonEmptyString(apiIssue.difficulty) ??
      nonEmptyString(classification?.difficulty)
  )
  const reason =
    nonEmptyString(apiIssue.reason) ?? nonEmptyString(classification?.reason)
  const comments = finiteNumber(apiIssue.comments)

  return {
    number: apiIssue.number,
    title: apiIssue.title?.trim() ? apiIssue.title : "Untitled issue",
    url: apiIssue.url?.trim() ? apiIssue.url : "#",
    state: apiIssue.state.trim().toLowerCase() === "closed" ? "closed" : "open",
    repo: repoLabelFromUrl(apiIssue.url) ?? "Repository unavailable",
    author: apiIssue.author?.trim() ? apiIssue.author : FALLBACK_AUTHOR,
    updatedAt:
      timeAgo(apiIssue.updated_at) ||
      timeAgo(apiIssue.created_at) ||
      FALLBACK_UPDATED_AT,
    excerpt: excerpt || FALLBACK_EXCERPT,
    relevancy,
    difficulty,
    reason,
    labels: labels.length > 0 ? labels : [...FALLBACK_LABELS],
    skills:
      skills.length > 0
        ? skills.map((name) => ({
            name,
            matched: profileSkillSet.has(name.toLowerCase()),
          }))
        : PROFILE_SKILLS.map((name) => ({ name, matched: true })),
    comments:
      comments !== undefined && comments >= 0 ? comments : FALLBACK_COMMENTS,
    assignee: apiIssue.assignee?.trim() ? apiIssue.assignee : null,
    estimate: apiIssue.estHours?.trim() ? apiIssue.estHours : FALLBACK_ESTIMATE,
  }
}

export default function WorkspaceFeedPage() {
  const {
    issues,
    isLoading,
    isFetching,
    isFetchingNextPage,
    hasNextPage,
    fetchNextPage,
    isError,
    refetch,
  } = useGetIssuesInfiniteQuery(undefined, {
    selectFromResult: (result) => ({
      ...result,
      issues: result.data?.pages.flatMap((page) => page.data) ?? [],
    }),
  })

  const { isLoading: isClassificationsLoading } =
    useGetClassificationsInfiniteQuery()

  const classificationsMap = useSelector((store: RootState) =>
    selectClassificationsMap(store)
  )

  const issueCards = useMemo(
    () =>
      issues.map((issue) => toIssueCard(issue, classificationsMap[issue.id])),
    [issues, classificationsMap]
  )
  const [savedIssueIds, setSavedIssueIds] = useState<ReadonlySet<string>>(
    () => new Set()
  )
  const toggleSaved = (card: Issue) => {
    const key = `${card.repo}#${card.number}`
    setSavedIssueIds((current) => {
      const next = new Set(current)
      if (next.has(key)) next.delete(key)
      else next.add(key)
      return next
    })
  }

  const [query, setQuery] = useState("")
  const [sort, setSort] = useState<Sort>("best-match")
  const [selectedFilters, setSelectedFilters] = useState<ReadonlySet<string>>(
    () => new Set()
  )
  const [filtersOpen, setFiltersOpen] = useState(false)

  const repoCount = useMemo(
    () => new Set(issueCards.map((issue) => issue.repo)).size,
    [issueCards]
  )
  const openIssueCount = useMemo(
    () => issueCards.filter((issue) => issue.state === "open").length,
    [issueCards]
  )

  const activeFilters = useMemo<ActiveFilter[]>(
    () =>
      FILTER_OPTIONS.filter((filter) => selectedFilters.has(filter.key)).map(
        (filter) => ({ key: filter.key, label: filter.label })
      ),
    [selectedFilters]
  )

  const toggleFilter = (key: string) => {
    setSelectedFilters((current) => {
      const next = new Set(current)
      if (next.has(key)) next.delete(key)
      else next.add(key)
      return next
    })
  }

  const clearFilters = () => {
    setQuery("")
    setSelectedFilters(new Set())
  }

  const visibleIssueCards = useMemo(() => {
    const needle = query.trim().toLowerCase()
    const filtered = issueCards.filter((issue) => {
      if (needle) {
        const haystack = [
          issue.title,
          issue.repo,
          `#${issue.number}`,
          issue.state,
          issue.author,
          issue.excerpt,
          issue.difficulty,
          issue.reason ?? "",
          ...(issue.labels ?? []),
          ...(issue.skills?.map((skill) => skill.name) ?? []),
          issue.assignee ?? "",
          issue.estimate ?? "",
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase()
        if (!haystack.includes(needle)) return false
      }
      for (const filter of FILTER_OPTIONS) {
        if (!selectedFilters.has(filter.key)) continue
        if (filter.key === "state:open" && issue.state !== "open") return false
        if (filter.key === "state:closed" && issue.state !== "closed")
          return false
        if (
          filter.key.startsWith("difficulty:") &&
          issue.difficulty !== filter.key.split(":")[1]
        )
          return false
        if (
          filter.key === "label:help-wanted" &&
          !(issue.labels ?? []).some((label) =>
            label.toLowerCase().includes("help wanted")
          )
        )
          return false
        if (filter.key.startsWith("skill:")) {
          const skillName = filter.key.split(":")[1] ?? ""
          if (
            !(issue.skills ?? []).some(
              (skill) => skill.name.toLowerCase() === skillName.toLowerCase()
            )
          )
            return false
        }
        if (filter.key === "assigned:true" && !issue.assignee) return false
        if (filter.key === "assigned:false" && issue.assignee) return false
      }
      return true
    })

    return [...filtered].sort((a, b) => {
      if (sort === "latest") {
        const aTime = Date.parse(a.updatedAt ?? "") || 0
        const bTime = Date.parse(b.updatedAt ?? "") || 0
        return bTime - aTime
      }
      if (sort === "needs-review") {
        const aAttention = a.assignee ? 1 : 0
        const bAttention = b.assignee ? 1 : 0
        return (
          aAttention - bAttention || (b.relevancy ?? -1) - (a.relevancy ?? -1)
        )
      }
      return (b.relevancy ?? -1) - (a.relevancy ?? -1)
    })
  }, [issueCards, query, selectedFilters, sort])

  const bottomRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const element = bottomRef.current

    if (element == null) return

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting && hasNextPage && !isFetching && !isError) {
          fetchNextPage()
        }
      },

      {
        rootMargin: "300px",
      }
    )

    observer.observe(element)
    return () => observer.disconnect()
  }, [isFetching, isLoading, isError, hasNextPage, fetchNextPage])

  return (
    <section className="@container mx-auto w-full max-w-7xl px-4 py-6 @3xl:px-8 @3xl:py-8">
      <div className="grid gap-6 @6xl:grid-cols-[minmax(0,1fr)_320px]">
        <div className="space-y-5">
          <FeedHeader
            total={isLoading ? undefined : openIssueCount}
            repoCount={repoCount}
          />

          <FilterBar
            query={query}
            onQueryChange={setQuery}
            sort={sort}
            onSortChange={setSort}
            activeFilters={activeFilters}
            onRemoveFilter={toggleFilter}
            onClearFilters={clearFilters}
            onOpenFilters={() => setFiltersOpen(true)}
          />

          {isLoading ? (
            <div
              className="space-y-3"
              aria-busy="true"
              aria-label="Loading issues"
            >
              <IssueCardSkeleton />
              <IssueCardSkeleton />
              <span role="status" className="sr-only">
                Loading issues…
              </span>
            </div>
          ) : isError ? (
            <Card className="ring-1 ring-border/70">
              <CardContent className="flex flex-col items-start gap-3 py-10 text-sm text-muted-foreground">
                <p>Couldn’t load issues from the API.</p>
                <Button size="sm" variant="outline" onClick={() => refetch()}>
                  <RefreshCwIcon />
                  Retry
                </Button>
              </CardContent>
            </Card>
          ) : issues.length === 0 ? (
            <Card className="ring-1 ring-border/70">
              <CardContent className="py-10 text-sm text-muted-foreground">
                No issues returned yet.
              </CardContent>
            </Card>
          ) : visibleIssueCards.length === 0 ? (
            <Card className="ring-1 ring-border/70">
              <CardContent className="flex flex-col items-start gap-3 py-10 text-sm text-muted-foreground">
                <p>No issues match your current search and filters.</p>
                <Button size="sm" variant="outline" onClick={clearFilters}>
                  <XIcon />
                  Clear search and filters
                </Button>
              </CardContent>
            </Card>
          ) : (
            <>
              <div className="space-y-3">
                {visibleIssueCards.map((issue) => (
                  <IssueCard
                    key={`${issue.repo}#${issue.number}`}
                    issue={issue}
                    saved={savedIssueIds.has(`${issue.repo}#${issue.number}`)}
                    onToggleSave={toggleSaved}
                    loading={
                      isClassificationsLoading &&
                      issue.relevancy === undefined &&
                      issue.difficulty === undefined &&
                      issue.reason === undefined
                    }
                  />
                ))}
                <div ref={bottomRef} className="h-1" />
              </div>

              <div
                className="space-y-3 pt-2"
                aria-busy={hasNextPage || undefined}
                aria-label={hasNextPage ? "Loading more issues" : undefined}
              >
                {hasNextPage ? (
                  <>
                    <IssueCardSkeleton />
                    <IssueCardSkeleton />
                    <span role="status" className="sr-only">
                      Loading more issues…
                    </span>
                  </>
                ) : (
                  <p className="text-center text-xs text-muted-foreground">
                    You’ve reached the end of the loaded issues.
                  </p>
                )}
                {isFetching && !isFetchingNextPage ? (
                  <p className="text-center text-xs text-muted-foreground">
                    Refreshing…
                  </p>
                ) : null}
              </div>
            </>
          )}
        </div>

        <aside className="space-y-4">
          {/* Moved from the main column — uses the rail's empty space. */}
          <Card
            size="sm"
            className="bg-gradient-to-br from-card to-card/50 ring-1 ring-border/70"
          >
            <CardContent className="flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground">
                  Open issues loaded
                </p>
                <p className="mt-1 text-xl font-semibold tabular-nums">
                  {isLoading ? "—" : openIssueCount}
                </p>
              </div>
              <div className="rounded-md bg-info/12 p-2 text-info-foreground">
                <TagIcon className="size-4" />
              </div>
            </CardContent>
          </Card>

          <Card className="ring-1 ring-border/70">
            <CardHeader>
              <CardTitle className="text-sm">
                Your Contribution Profile
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <div className="flex items-center gap-2">
                <Avatar className="size-8">
                  <AvatarFallback className="bg-info/14 text-info-foreground">
                    RH
                  </AvatarFallback>
                </Avatar>
                <div>
                  <p className="font-medium">Raman</p>
                  <p className="text-xs text-muted-foreground">
                    Full-stack contributor
                  </p>
                </div>
              </div>
              <Separator />
              <div>
                <p className="mb-2 text-xs font-medium text-muted-foreground">
                  Top Skills
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {PROFILE_SKILLS.map((skill) => (
                    <Badge key={skill} size="sm" variant="secondary">
                      {skill}
                    </Badge>
                  ))}
                </div>
              </div>
              <div className="rounded-lg border bg-muted/30 p-2.5 text-xs text-muted-foreground">
                You are 2 merged PRs away from your weekly contribution streak.
              </div>
            </CardContent>
          </Card>

          <Card className="ring-1 ring-border/70">
            <CardHeader>
              <CardTitle className="text-sm">Saved Searches</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {[
                "is:open label:good-first-issue language:typescript",
                "is:open label:help-wanted org:open-hub",
                "is:open label:documentation no:assignee",
              ].map((query) => (
                <button
                  key={query}
                  className="w-full rounded-md border bg-background px-2.5 py-2 text-left font-mono text-xs text-muted-foreground transition-colors hover:bg-accent"
                  type="button"
                >
                  {query}
                </button>
              ))}
            </CardContent>
          </Card>
        </aside>
      </div>

      <Sheet open={filtersOpen} onOpenChange={setFiltersOpen}>
        <SheetContent side="right">
          <SheetHeader>
            <SheetTitle>Filters</SheetTitle>
            <SheetDescription>
              Refine the loaded issues by state, difficulty, labels, skills, and
              assignment.
            </SheetDescription>
          </SheetHeader>

          <div className="space-y-5 overflow-y-auto px-4 pb-4">
            {(
              [
                {
                  title: "State",
                  keys: ["state:open", "state:closed"],
                },
                {
                  title: "Difficulty",
                  keys: [
                    "difficulty:Easy",
                    "difficulty:Medium",
                    "difficulty:Hard",
                  ],
                },
                {
                  title: "Labels and skills",
                  keys: [
                    "label:help-wanted",
                    "skill:TypeScript",
                    "skill:React",
                    "skill:Node.js",
                    "skill:Testing",
                  ],
                },
                {
                  title: "Assignment",
                  keys: ["assigned:true", "assigned:false"],
                },
              ] as const
            ).map((group) => {
              const groupKeys: readonly string[] = group.keys
              return (
                <div key={group.title} className="space-y-2">
                  <p className="text-xs font-medium text-muted-foreground">
                    {group.title}
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {FILTER_OPTIONS.filter((filter) =>
                      groupKeys.includes(filter.key)
                    ).map((filter) => (
                      <Toggle
                        key={filter.key}
                        size="sm"
                        variant="outline"
                        pressed={selectedFilters.has(filter.key)}
                        onPressedChange={() => toggleFilter(filter.key)}
                        aria-label={filter.label}
                      >
                        {filter.label}
                      </Toggle>
                    ))}
                  </div>
                </div>
              )
            })}
          </div>

          <SheetFooter>
            <Button
              variant="outline"
              onClick={() => {
                clearFilters()
                setFiltersOpen(false)
              }}
            >
              Clear all
            </Button>
            <Button onClick={() => setFiltersOpen(false)}>
              Show {visibleIssueCards.length}{" "}
              {visibleIssueCards.length === 1 ? "issue" : "issues"}
            </Button>
          </SheetFooter>
        </SheetContent>
      </Sheet>
    </section>
  )
}
