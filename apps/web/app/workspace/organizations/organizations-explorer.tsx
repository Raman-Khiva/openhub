"use client"

import { useMemo, useEffect, useRef, useState } from "react"
import {
  ArrowUpRightIcon,
  CircleDotIcon,
  ClockIcon,
  FlameIcon,
  GitForkIcon,
  ScaleIcon,
  SearchIcon,
  SearchXIcon,
  StarIcon,
  XIcon,
} from "lucide-react"
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "@workspace/ui/components/avatar"
import { Badge } from "@workspace/ui/components/badge"
import { Button } from "@workspace/ui/components/button"
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@workspace/ui/components/empty"
import { Input } from "@workspace/ui/components/input"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select"
import {
  formatCount,
  isPopularProject,
  languageColor,
  orgAvatarUrl,
  orgDisplayName,
  projectDisplayName,
  projectLogoUrl,
  projectMonogram,
  repositories,
  timeAgo,
  type Repo,
} from "../data"
import { useGetReposInfiniteQuery } from "@/features/repos/repos.api"
import { RepositoriesListSkeleton } from "../skeletons"

type WatchStatusFilter = "all" | "watching" | "paused"

function ProjectLogo({ repo }: { repo: Repo }) {
  const name = projectDisplayName(repo)
  const color = languageColor(repo.language)
  const logoUrl =
    projectLogoUrl(repo) ?? `https://github.com/${repo.owner}.png?size=96`

  return (
    // Raw logo, edge to edge — no tile, background or padding.
    <Avatar
      className="size-11 shrink-0 overflow-visible rounded-none bg-transparent"
      aria-label={`${name} logo`}
    >
      <AvatarImage src={logoUrl} alt="" className="object-contain" />
      <AvatarFallback
        className="rounded-none bg-transparent text-sm font-semibold"
        style={{ backgroundColor: `${color}1a`, color }}
      >
        {projectMonogram(name)}
      </AvatarFallback>
    </Avatar>
  )
}

function OrgOwner({ repo }: { repo: Repo }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
      <Avatar className="size-[18px] shrink-0 rounded-full bg-info/14">
        <AvatarImage
          src={orgAvatarUrl(repo.org)}
          alt=""
          className="object-cover"
        />
        <AvatarFallback className="bg-transparent text-[8px] font-semibold text-info-foreground">
          {projectMonogram(orgDisplayName(repo.org))}
        </AvatarFallback>
      </Avatar>
      <span className="font-medium">{orgDisplayName(repo.org)}</span>
      <span aria-hidden="true">·</span>
      <span>@{repo.owner}</span>
    </span>
  )
}

function MetaItem({
  label,
  children,
}: {
  label: string
  children: React.ReactNode
}) {
  return (
    <span className="inline-flex items-center gap-1.5" title={label}>
      {children}
    </span>
  )
}

// The repo/project is the primary item — logo + name lead the card,
// the owning organization is demoted to a small attribution line.
function RepoCard({ repo }: { repo: Repo }) {
  const name = projectDisplayName(repo)
  const repoUrl = `https://github.com/${repo.org}/${repo.name}`
  const visibleTopics = repo.topics.slice(0, 3)

  return (
    <Card className="h-full border border-1 ring-1 ring-border/70 transition-colors hover:bg-accent/20">
      <CardHeader>
        <div className="flex items-start gap-3.5">
          <ProjectLogo repo={repo} />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <a
                href={repoUrl}
                target="_blank"
                rel="noreferrer"
                className="group inline-flex min-w-0 cursor-pointer items-center gap-1.5 rounded-sm transition-colors duration-200 focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none motion-reduce:transition-none"
              >
                <CardTitle className="truncate text-xl leading-tight font-semibold tracking-tight underline-offset-4 transition-colors duration-200 group-hover:underline motion-reduce:transition-none">
                  {name}
                </CardTitle>
                <ArrowUpRightIcon className="size-4 shrink-0 text-muted-foreground" />
              </a>
              {isPopularProject(repo) ? (
                <Badge size="sm" variant="warning" className="shrink-0">
                  <FlameIcon className="size-3" />
                  Popular
                </Badge>
              ) : null}
              <span className="truncate font-mono text-sm text-muted-foreground">
                {repo.org}/{repo.name}
              </span>
            </div>
            <div className="mt-1.5">
              <OrgOwner repo={repo} />
            </div>
          </div>
          <Badge
            variant={repo.watching ? "success" : "outline"}
            className="shrink-0"
          >
            {repo.watching ? "Watching" : "Paused"}
          </Badge>
        </div>
      </CardHeader>

      <CardContent className="space-y-3">
        <p className="line-clamp-2 min-h-10 text-sm text-muted-foreground">
          {repo.description}
        </p>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-muted-foreground">
          <MetaItem label={`${repo.language}`}>
            <span
              className="size-2.5 rounded-full"
              style={{ backgroundColor: languageColor(repo.language) }}
            />
            {repo.language}
          </MetaItem>
          <MetaItem label={`${repo.stars.toLocaleString()} stars`}>
            <StarIcon className="size-3.5" />
            {formatCount(repo.stars)}
          </MetaItem>
          <MetaItem label={`${repo.forks.toLocaleString()} forks`}>
            <GitForkIcon className="size-3.5" />
            {formatCount(repo.forks)}
          </MetaItem>
          <MetaItem label={`${repo.openIssues.toLocaleString()} open issues`}>
            <CircleDotIcon className="size-3.5" />
            {formatCount(repo.openIssues)} open
          </MetaItem>
          <MetaItem label={`License: ${repo.license}`}>
            <ScaleIcon className="size-3.5" />
            {repo.license}
          </MetaItem>
        </div>

        {visibleTopics.length > 0 ? (
          <div className="flex flex-wrap items-center gap-1.5">
            {visibleTopics.map((topic) => (
              <Badge key={topic} size="sm" variant="secondary">
                {topic}
              </Badge>
            ))}
            {repo.topics.length > visibleTopics.length ? (
              <span className="text-xs text-muted-foreground">
                +{repo.topics.length - visibleTopics.length} more
              </span>
            ) : null}
          </div>
        ) : null}
      </CardContent>

      <CardFooter className="mt-auto flex items-center justify-between gap-2">
        <span
          className="inline-flex items-center gap-1.5 text-xs text-muted-foreground"
          suppressHydrationWarning
        >
          <ClockIcon className="size-3.5" />
          Synced {timeAgo(repo.syncedAt)}
        </span>
        <div className="flex items-center gap-2">
          <Button size="sm" variant="outline">
            Configure
          </Button>
          <Button size="sm" variant={repo.watching ? "ghost" : "default"}>
            {repo.watching ? "Pause" : "Watch"}
          </Button>
        </div>
      </CardFooter>
    </Card>
  )
}

function FilterSelect<T extends string>({
  label,
  value,
  onChange,
  options,
  triggerClassName,
}: {
  label: string
  value: T
  onChange: (value: T) => void
  options: readonly { value: T; label: string }[]
  triggerClassName?: string
}) {
  const items = Object.fromEntries(
    options.map((option) => [option.value, option.label])
  )

  return (
    <div className="flex items-center gap-1.5">
      <span className="text-xs font-medium whitespace-nowrap text-muted-foreground">
        {label}
      </span>
      <Select
        value={value}
        items={items}
        onValueChange={(nextValue) => {
          if (nextValue) onChange(nextValue as T)
        }}
      >
        <SelectTrigger className={triggerClassName} aria-label={label}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectGroup>
            {options.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectGroup>
        </SelectContent>
      </Select>
    </div>
  )
}

//main
export function OrganizationsExplorer() {
  const {
    repos: fetchedRepos,
    isFetching,
    hasNextPage,
    fetchNextPage,
    isLoading,
    isError,
  } = useGetReposInfiniteQuery(undefined, {
    selectFromResult: (result) => ({
      ...result,
      repos: result.data?.pages.flatMap((page) => page.data),
    }),
  })
  const [query, setQuery] = useState("")
  const [status, setStatus] = useState<WatchStatusFilter>("all")
  const [org, setOrg] = useState<string>("all")
  const [projectFilter, setProjectFilter] = useState<"all" | "popular">("all")

  const orgs = useMemo(
    () =>
      [
        ...new Map(
          repositories.map((repo) => [repo.org, orgDisplayName(repo.org)])
        ),
      ].sort((a, b) => a[1].localeCompare(b[1])),
    []
  )

  const repos: Repo[] = [
    ...repositories,
    ...(fetchedRepos?.map((repo): Repo => ({
      // API ids are strings; local Repo ids are numbers — hash to a stable
      // negative number so React keys never collide with local repos.
      id: -[...repo.id].reduce(
        (acc, ch) => (acc * 31 + ch.charCodeAt(0)) | 0,
        1
      ),
      name: repo.name,
      org: repo.organisation,
      owner: repo.owner,

      // Temporary placeholders
      description: "No description available",
      language: "Unknown",
      stars: 0,
      forks: 0,
      openIssues: 0,
      license: "Unknown",
      topics: [],
      syncedAt: "syncedAt",
      watching: false,
    })) ?? []),
  ]
  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase()
    return repos.filter((repo) => {
      if (status === "watching" && !repo.watching) return false
      if (status === "paused" && repo.watching) return false
      if (org !== "all" && repo.org !== org) return false
      if (projectFilter === "popular" && !isPopularProject(repo)) return false
      if (needle) {
        const haystack = [
          projectDisplayName(repo),
          orgDisplayName(repo.org),
          repo.org,
          repo.name,
          repo.description,
          repo.language,
          ...repo.topics,
        ]
          .join(" ")
          .toLowerCase()
        if (!haystack.includes(needle)) return false
      }
      return true
    })
  }, [query, status, fetchedRepos, org, projectFilter])

  const hasActiveFilters =
    query.trim() !== "" ||
    status !== "all" ||
    org !== "all" ||
    projectFilter !== "all"

  const clearFilters = () => {
    setQuery("")
    setStatus("all")
    setOrg("all")
    setProjectFilter("all")
  }

  const statusOptions: { value: WatchStatusFilter; label: string }[] = [
    { value: "all", label: "All" },
    { value: "watching", label: "Watching" },
    { value: "paused", label: "Paused" },
  ]
  const ownerOptions = [
    { value: "all", label: "All owners" },
    ...orgs.map(([slug, name]) => ({ value: slug, label: name })),
  ]
  const projectOptions: { value: "all" | "popular"; label: string }[] = [
    { value: "all", label: "All repos" },
    { value: "popular", label: "Popular only" },
  ]

  const bottomRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const element = bottomRef.current
    if (!element) return

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting && hasNextPage && !isFetching && !isError) {
          fetchNextPage()
        }
      },
      {
        rootMargin: "200px",
      }
    )

    observer.observe(element)

    return () => observer.disconnect()
  }, [hasNextPage, isFetching, isError, fetchNextPage])

  if (isLoading) {
    return <RepositoriesListSkeleton />
  }
  return (
    <div className="space-y-4">
      <Card className="ring-1 ring-border/70">
        <CardContent>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2.5">
            <div className="relative min-w-[180px] flex-1">
              <SearchIcon className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                className="pl-9"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search repos, owners, topics…"
                aria-label="Search repositories"
              />
            </div>
            <FilterSelect
              label="Status"
              value={status}
              onChange={setStatus}
              options={statusOptions}
              triggerClassName="w-[122px]"
            />
            <FilterSelect
              label="Owner"
              value={org}
              onChange={setOrg}
              options={ownerOptions}
              triggerClassName="w-[158px]"
            />
            <FilterSelect
              label="Project"
              value={projectFilter}
              onChange={setProjectFilter}
              options={projectOptions}
              triggerClassName="w-[138px]"
            />
            <p className="ml-auto text-xs whitespace-nowrap text-muted-foreground">
              Showing {filtered.length} of {repos.length} repos
            </p>
            {hasActiveFilters ? (
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={clearFilters}
              >
                <XIcon />
                Clear filters
              </Button>
            ) : null}
          </div>
        </CardContent>
      </Card>

      {filtered.length > 0 ? (
        <div className="grid items-stretch gap-4 lg:grid-cols-2">
          {filtered.map((repo) => (
            <RepoCard key={repo.id} repo={repo} />
          ))}
          <div ref={bottomRef} className="h-1" />
        </div>
      ) : (
        <Empty className="border">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <SearchXIcon />
            </EmptyMedia>
            <EmptyTitle>No repos match your filters</EmptyTitle>
            <EmptyDescription>
              Try a different search term, or clear the filters to see all
              tracked repositories.
            </EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={clearFilters}
            >
              Clear filters
            </Button>
          </EmptyContent>
        </Empty>
      )}
    </div>
  )
}
