"use client"
import {
  CalendarIcon,
  FolderGit2Icon,
  ListFilterIcon,
  RefreshCwIcon,
  TagIcon,
  XIcon,
} from "lucide-react"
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
  Combobox,
  ComboboxChips,
  ComboboxChipsInput,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxItem,
  ComboboxList,
  ComboboxValue,
  useComboboxAnchor,
} from "@workspace/ui/components/combobox"
import { Input } from "@workspace/ui/components/input"
import { Label } from "@workspace/ui/components/label"
import {
  useGetIssuesInfiniteQuery,
  type ApiIssue,
  type GetIssuesQueryArg,
} from "@/features/issues/issues.api"
import { useGetReposInfiniteQuery } from "@/features/repos/repos.api"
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

function validDateTime(value?: string): string | undefined {
  if (!value) return undefined
  const ms = new Date(value).getTime()
  return Number.isFinite(ms) && ms > 0 && new Date(ms).getUTCFullYear() >= 2000
    ? value
    : undefined
}

function dateInputValue(iso?: string): string {
  const valid = validDateTime(iso)
  return valid ? valid.slice(0, 10) : ""
}

function formatDateInput(value: string): string {
  if (!value) return ""
  const date = new Date(`${value}T00:00:00`)
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleDateString(undefined, {
        month: "short",
        day: "numeric",
        year: "numeric",
      })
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
  classification?: ClassificationLike,
  repoLabel?: string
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
    repoId: apiIssue.repo_id,
    repo:
      repoLabel ?? repoLabelFromUrl(apiIssue.url) ?? "Repository unavailable",
    author: apiIssue.author?.trim() ? apiIssue.author : FALLBACK_AUTHOR,
    updatedAt:
      timeAgo(apiIssue.updated_at) ||
      timeAgo(apiIssue.created_at) ||
      FALLBACK_UPDATED_AT,
    createdAt: validDateTime(apiIssue.created_at),
    updatedAtDate: validDateTime(apiIssue.updated_at),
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

type RepoOption = {
  id: string
  label: string
  count: number
}

export default function WorkspaceFeedPage() {
  const [query, setQuery] = useState("")
  const [sort, setSort] = useState<Sort>("best-match")
  const [selectedFilters, setSelectedFilters] = useState<ReadonlySet<string>>(
    () => new Set()
  )
  const [filtersOpen, setFiltersOpen] = useState(false)
  const [createdOnOrAfter, setCreatedOnOrAfter] = useState("")
  const [selectedRepoIds, setSelectedRepoIds] = useState<ReadonlySet<string>>(
    () => new Set()
  )
  const repoComboboxAnchor = useComboboxAnchor()

  const issuesQueryArg = useMemo<GetIssuesQueryArg>(() => {
    const states = FILTER_OPTIONS.filter((filter) =>
      selectedFilters.has(filter.key)
    )
      .map((filter) => filter.key)
      .filter((key) => key.startsWith("state:"))
      .map((key) => key.slice("state:".length))
    const difficulties = FILTER_OPTIONS.filter((filter) =>
      selectedFilters.has(filter.key)
    )
      .map((filter) => filter.key)
      .filter((key) => key.startsWith("difficulty:"))
      .map((key) => key.slice("difficulty:".length).toLowerCase())
    const labels = selectedFilters.has("label:help-wanted")
      ? ["help wanted"]
      : []
    const skills = FILTER_OPTIONS.filter((filter) =>
      selectedFilters.has(filter.key)
    )
      .map((filter) => filter.key)
      .filter((key) => key.startsWith("skill:"))
      .map((key) => key.slice("skill:".length))
    const hasAssigned = selectedFilters.has("assigned:true")
    const hasUnassigned = selectedFilters.has("assigned:false")

    return {
      query: query.trim(),
      sort,
      repoIds: selectedRepoIds.size > 0 ? [...selectedRepoIds] : undefined,
      createdAt: createdOnOrAfter
        ? new Date(`${createdOnOrAfter}T00:00:00`).toISOString()
        : undefined,
      states: states.length > 0 ? states : undefined,
      difficulties: difficulties.length > 0 ? difficulties : undefined,
      labels: labels.length > 0 ? labels : undefined,
      skills: skills.length > 0 ? skills : undefined,
      assigned: hasAssigned === hasUnassigned ? undefined : hasAssigned,
    }
  }, [createdOnOrAfter, query, selectedFilters, selectedRepoIds, sort])

  const {
    issues,
    isLoading,
    isFetching,
    isFetchingNextPage,
    hasNextPage,
    fetchNextPage,
    isError,
    refetch,
  } = useGetIssuesInfiniteQuery(issuesQueryArg, {
    selectFromResult: (result) => ({
      ...result,
      issues: result.data?.pages.flatMap((page) => page.data) ?? [],
    }),
  })

  const { isLoading: isClassificationsLoading } =
    useGetClassificationsInfiniteQuery()

  const { repos: fetchedRepos, isLoading: isReposLoading } =
    useGetReposInfiniteQuery(undefined, {
      selectFromResult: (result) => ({
        ...result,
        repos: result.data?.pages.flatMap((page) => page.data) ?? [],
      }),
    })

  const classificationsMap = useSelector((store: RootState) =>
    selectClassificationsMap(store)
  )

  const repoLabelById = useMemo(() => {
    const labels = new Map<string, string>()
    for (const repo of fetchedRepos) {
      labels.set(
        repo.id,
        repo.owner?.trim() && repo.name?.trim()
          ? `${repo.owner}/${repo.name}`
          : (repo.organisation?.trim() ?? repo.id)
      )
    }
    return labels
  }, [fetchedRepos])

  const issueCards = useMemo(
    () =>
      issues.map((issue) =>
        toIssueCard(
          issue,
          classificationsMap[issue.id],
          repoLabelById.get(issue.repo_id)
        )
      ),
    [issues, classificationsMap, repoLabelById]
  )
  const [savedIssueIds, setSavedIssueIds] = useState<ReadonlySet<string>>(
    () => new Set()
  )
  const toggleSaved = (card: Issue) => {
    const key = `${card.repoId ?? card.repo}#${card.number}`
    setSavedIssueIds((current) => {
      const next = new Set(current)
      if (next.has(key)) next.delete(key)
      else next.add(key)
      return next
    })
  }

  const repoOptions = useMemo<RepoOption[]>(() => {
    const counts = new Map<string, number>()
    for (const issue of issueCards) {
      const repoId = issue.repoId ?? issue.repo
      counts.set(repoId, (counts.get(repoId) ?? 0) + 1)
    }

    const optionsById = new Map<string, RepoOption>()
    for (const repo of fetchedRepos) {
      optionsById.set(repo.id, {
        id: repo.id,
        label: repoLabelById.get(repo.id) ?? repo.id,
        count: counts.get(repo.id) ?? 0,
      })
    }
    for (const issue of issueCards) {
      const repoId = issue.repoId ?? issue.repo
      if (!optionsById.has(repoId)) {
        optionsById.set(repoId, {
          id: repoId,
          label: issue.repo,
          count: counts.get(repoId) ?? 0,
        })
      }
    }

    return [...optionsById.values()].sort((a, b) =>
      a.label.localeCompare(b.label)
    )
  }, [fetchedRepos, issueCards, repoLabelById])

  const repoCount = repoOptions.length
  const openIssueCount = useMemo(
    () => issueCards.filter((issue) => issue.state === "open").length,
    [issueCards]
  )

  const activeFilters = useMemo<ActiveFilter[]>(() => {
    const filters: ActiveFilter[] = FILTER_OPTIONS.filter((filter) =>
      selectedFilters.has(filter.key)
    ).map((filter) => ({ key: filter.key, label: filter.label }))

    if (createdOnOrAfter) {
      filters.push({
        key: "created-on-or-after",
        label: `Since ${formatDateInput(createdOnOrAfter)}`,
      })
    }

    for (const repoId of selectedRepoIds) {
      const repo = repoOptions.find((option) => option.id === repoId)
      filters.push({
        key: `repo:${repoId}`,
        label: `Repo: ${repo?.label ?? repoId}`,
      })
    }

    return filters
  }, [createdOnOrAfter, repoOptions, selectedFilters, selectedRepoIds])

  const railFilterCount = (createdOnOrAfter ? 1 : 0) + selectedRepoIds.size

  const toggleFilter = (key: string) => {
    if (key === "created-on-or-after") {
      setCreatedOnOrAfter("")
      return
    }
    if (key.startsWith("repo:")) {
      toggleRepo(key.slice("repo:".length))
      return
    }
    setSelectedFilters((current) => {
      const next = new Set(current)
      if (next.has(key)) next.delete(key)
      else next.add(key)
      return next
    })
  }

  const toggleRepo = (repoId: string) => {
    setSelectedRepoIds((current) => {
      const next = new Set(current)
      if (next.has(repoId)) next.delete(repoId)
      else next.add(repoId)
      return next
    })
  }

  const clearRailFilters = () => {
    setCreatedOnOrAfter("")
    setSelectedRepoIds(new Set())
  }

  const clearFilters = () => {
    setQuery("")
    setSelectedFilters(new Set())
    clearRailFilters()
  }

  const visibleIssueCards = useMemo(() => {
    const needle = query.trim().toLowerCase()
    const fromMs = createdOnOrAfter
      ? Date.parse(`${createdOnOrAfter}T00:00:00`)
      : undefined
    const filtered = issueCards.filter((issue) => {
      if (
        selectedRepoIds.size > 0 &&
        !selectedRepoIds.has(issue.repoId ?? issue.repo)
      )
        return false

      if (fromMs !== undefined) {
        const issueMs = Date.parse(issue.createdAt ?? "")
        if (!Number.isFinite(issueMs) || issueMs < fromMs) return false
      }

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
  }, [
    createdOnOrAfter,
    issueCards,
    query,
    selectedFilters,
    selectedRepoIds,
    sort,
  ])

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
                    key={`${issue.repoId ?? issue.repo}#${issue.number}`}
                    issue={issue}
                    saved={savedIssueIds.has(
                      `${issue.repoId ?? issue.repo}#${issue.number}`
                    )}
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
              <div className="flex items-center justify-between gap-2">
                <CardTitle className="flex items-center gap-2 text-base">
                  <ListFilterIcon className="size-4.5 text-muted-foreground" />
                  Filters
                </CardTitle>
                {railFilterCount > 0 ? (
                  <Badge variant="secondary" className="tabular-nums">
                    {railFilterCount}
                  </Badge>
                ) : null}
              </div>
            </CardHeader>
            <CardContent className="space-y-6 text-sm">
              <div className="space-y-2.5">
                <Label
                  htmlFor="feed-date-from"
                  className="flex items-center gap-2 text-sm font-medium"
                >
                  <CalendarIcon className="size-4 text-muted-foreground" />
                  Created on or after
                </Label>
                <Input
                  id="feed-date-from"
                  type="date"
                  value={createdOnOrAfter}
                  onChange={(event) => setCreatedOnOrAfter(event.target.value)}
                  className="h-10 text-sm transition-[border-color,box-shadow] duration-200 motion-reduce:transition-none"
                />
                <p className="text-xs leading-relaxed text-muted-foreground">
                  Matches the API’s `createdAt` filter.
                </p>
              </div>

              <Separator />

              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <p className="flex items-center gap-2 text-sm font-medium">
                    <FolderGit2Icon className="size-4 text-muted-foreground" />
                    Repositories
                  </p>
                  <span className="text-xs text-muted-foreground">
                    {selectedRepoIds.size > 0
                      ? `${selectedRepoIds.size} selected`
                      : "All"}
                  </span>
                </div>

                {repoOptions.length === 0 ? (
                  <p className="text-sm text-muted-foreground">
                    {isLoading || isReposLoading
                      ? "Loading repositories…"
                      : "No repositories in the loaded issues yet."}
                  </p>
                ) : (
                  <div ref={repoComboboxAnchor}>
                    <Combobox
                      multiple
                      items={repoOptions}
                      value={repoOptions.filter((option) =>
                        selectedRepoIds.has(option.id)
                      )}
                      onValueChange={(values) =>
                        setSelectedRepoIds(
                          new Set(
                            (values ?? []).map(
                              (option) => (option as RepoOption).id
                            )
                          )
                        )
                      }
                      itemToStringLabel={(option) =>
                        (option as RepoOption).label
                      }
                      itemToStringValue={(option) => (option as RepoOption).id}
                    >
                      <ComboboxChips className="min-h-10 text-sm transition-[border-color,box-shadow] duration-200 motion-reduce:transition-none">
                        <ComboboxValue>
                          {(values: RepoOption[]) =>
                            values.map((option) => (
                              <span key={option.id} className="truncate">
                                {option.label}
                              </span>
                            ))
                          }
                        </ComboboxValue>
                        <ComboboxChipsInput
                          placeholder={
                            selectedRepoIds.size > 0
                              ? "Add repository…"
                              : "Search repositories…"
                          }
                          aria-label="Search repositories"
                          className="h-7 text-sm"
                        />
                      </ComboboxChips>
                      <ComboboxContent
                        anchor={repoComboboxAnchor}
                        className="transition-opacity duration-150 motion-reduce:transition-none"
                      >
                        <ComboboxList className="max-h-72 text-sm">
                          {repoOptions.map((option) => (
                            <ComboboxItem
                              key={option.id}
                              value={option}
                              className="min-h-9 py-1.5 text-sm transition-colors duration-150 motion-reduce:transition-none"
                            >
                              <span
                                className="min-w-0 flex-1 truncate"
                                title={option.label}
                              >
                                {option.label}
                              </span>
                              <span className="text-xs text-muted-foreground tabular-nums">
                                {option.count}
                              </span>
                            </ComboboxItem>
                          ))}
                          <ComboboxEmpty>No repositories found.</ComboboxEmpty>
                        </ComboboxList>
                      </ComboboxContent>
                    </Combobox>
                  </div>
                )}
              </div>

              {railFilterCount > 0 ? (
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  className="w-full transition-colors duration-200 motion-reduce:transition-none"
                  onClick={clearRailFilters}
                >
                  <XIcon />
                  Clear date and repo filters
                </Button>
              ) : null}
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
