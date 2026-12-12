"use client"
import {
  ArrowUpRightIcon,
  BookmarkIcon,
  CalendarIcon,
  FilterIcon,
  FlameIcon,
  GitForkIcon,
  MessageSquareIcon,
  SearchIcon,
  SparklesIcon,
  StarIcon,
  TagIcon,
  TimerIcon,
} from "lucide-react"
import { Avatar, AvatarFallback } from "@workspace/ui/components/avatar"
import { Badge } from "@workspace/ui/components/badge"
import { Button } from "@workspace/ui/components/button"
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card"
import { Input } from "@workspace/ui/components/input"
import { Separator } from "@workspace/ui/components/separator"
import { type IssueCard } from "./data"
import { useGetIssuesInfiniteQuery } from "@/features/issues/issues.api"

const categoryTone: Record<
  IssueCard["category"],
  "info" | "success" | "warning" | "outline"
> = {
  Frontend: "info",
  Backend: "success",
  DevOps: "warning",
  Docs: "outline",
  "AI/ML": "info",
}

const difficultyTone: Record<
  IssueCard["difficulty"],
  "success" | "warning" | "destructive"
> = {
  "Good First Issue": "success",
  Intermediate: "warning",
  Advanced: "destructive",
}

function daysAgo(iso: string) {
  const openedAt = new Date(iso).getTime()
  const now = Date.now()
  const elapsed = Math.max(0, now - openedAt)
  return Math.floor(elapsed / (1000 * 60 * 60 * 24))
}

export default function WorkspaceFeedPage() {
  const { issues, isLoading, isFetching, hasMore, fetchMore, isError } =
    useGetIssuesInfiniteQuery(undefined, {
      selectFromResult: (result) => ({
        ...result,
        issues: result.data?.pages.flatMap((page) => page.data) ?? [],
      }),
    })

  return (
    <section className="@container mx-auto w-full max-w-7xl px-4 py-6 @3xl:px-8 @3xl:py-8">
      <div className="grid gap-6 @6xl:grid-cols-[minmax(0,1fr)_320px]">
        <div className="space-y-5">
          <header className="space-y-3">
            <Badge className="gap-1.5" variant="outline">
              <SparklesIcon className="size-3" />
              Personalized Open Source Feed
            </Badge>
            <div>
              <h1 className="font-heading text-2xl font-semibold tracking-tight @3xl:text-3xl">
                Discover open issues that match your stack
              </h1>
              <p className="mt-2 max-w-3xl text-sm text-muted-foreground @3xl:text-base">
                Curated from repositories you follow, sorted by skill match and
                contribution velocity. Jump in with one click and keep your
                contribution pipeline active.
              </p>
            </div>
          </header>

          <Card className="ring-1 ring-border/70">
            <CardContent className="grid gap-3 @2xl:grid-cols-[minmax(0,1fr)_auto]">
              <div className="relative">
                <SearchIcon className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  className="pl-9"
                  defaultValue="is:open label:help-wanted"
                  placeholder="Filter by skill, label, repo, language"
                />
              </div>
              <div className="flex flex-wrap gap-2">
                <Button size="sm" variant="outline">
                  <FilterIcon />
                  Filters
                </Button>
                <Button size="sm" variant="ghost">
                  Latest
                </Button>
                <Button size="sm" variant="ghost">
                  Best Match
                </Button>
                <Button size="sm" variant="ghost">
                  Needs Review
                </Button>
              </div>
            </CardContent>
          </Card>

          <div className="grid gap-3 @4xl:grid-cols-3">
            <Card
              size="sm"
              className="bg-gradient-to-br from-card to-card/50 ring-1 ring-border/70"
            >
              <CardContent className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-muted-foreground">Open Matches</p>
                  <p className="mt-1 text-xl font-semibold">{issues.length}</p>
                </div>
                <div className="rounded-md bg-info/12 p-2 text-info-foreground">
                  <TagIcon className="size-4" />
                </div>
              </CardContent>
            </Card>
            <Card
              size="sm"
              className="bg-gradient-to-br from-card to-card/50 ring-1 ring-border/70"
            >
              <CardContent className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-muted-foreground">
                    Avg. Skill Match
                  </p>
                  <p className="mt-1 text-xl font-semibold">88%</p>
                </div>
                <div className="rounded-md bg-success/12 p-2 text-success-foreground">
                  <FlameIcon className="size-4" />
                </div>
              </CardContent>
            </Card>
            <Card
              size="sm"
              className="bg-gradient-to-br from-card to-card/50 ring-1 ring-border/70"
            >
              <CardContent className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-muted-foreground">
                    Saved This Week
                  </p>
                  <p className="mt-1 text-xl font-semibold">14</p>
                </div>
                <div className="rounded-md bg-warning/12 p-2 text-warning-foreground">
                  <BookmarkIcon className="size-4" />
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="space-y-3">
            {issues.map((issue) => (
              <Card
                key={issue.id}
                className="ring-1 ring-border/70 transition-colors hover:bg-accent/20"
              >
                <CardHeader>
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant={categoryTone[issue.category]}>
                      {issue.category}
                    </Badge>
                    <Badge variant={difficultyTone[issue.difficulty]}>
                      {issue.difficulty}
                    </Badge>
                    <Badge variant="outline">Match {issue.match}%</Badge>
                  </div>
                  <CardTitle className="mt-1 leading-snug text-balance">
                    {issue.title}
                  </CardTitle>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                    <span className="font-mono">
                      {issue.org}/{issue.repo}#{issue.number}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <CalendarIcon className="size-3.5" />
                      Opened {daysAgo(issue.openedAt)}d ago
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <TimerIcon className="size-3.5" />
                      Est. {issue.estHours}
                    </span>
                  </div>
                </CardHeader>

                <CardContent className="space-y-3">
                  <p className="text-sm text-muted-foreground">
                    {issue.summary}
                  </p>

                  <div className="flex flex-wrap gap-1.5">
                    {issue.labels.map((label) => (
                      <Badge key={label} size="sm" variant="outline">
                        {label}
                      </Badge>
                    ))}
                  </div>

                  <div>
                    <p className="mb-1.5 text-xs font-medium text-muted-foreground">
                      Skills used in this issue
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {issue.skills.map((skill) => (
                        <Badge key={skill} size="sm" variant="secondary">
                          {skill}
                        </Badge>
                      ))}
                    </div>
                  </div>
                </CardContent>

                <CardFooter className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-3 text-xs text-muted-foreground">
                    <span className="inline-flex items-center gap-1">
                      <MessageSquareIcon className="size-3.5" />
                      {issue.comments}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <GitForkIcon className="size-3.5" />
                      {issue.forks}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <StarIcon className="size-3.5" />
                      {issue.stars}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button size="sm" variant="outline">
                      Save
                    </Button>
                    <Button size="sm">
                      View Issue
                      <ArrowUpRightIcon />
                    </Button>
                  </div>
                </CardFooter>
              </Card>
            ))}
          </div>
        </div>

        <aside className="space-y-4">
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
                  <Badge size="sm" variant="secondary">
                    TypeScript
                  </Badge>
                  <Badge size="sm" variant="secondary">
                    React
                  </Badge>
                  <Badge size="sm" variant="secondary">
                    Node.js
                  </Badge>
                  <Badge size="sm" variant="secondary">
                    Testing
                  </Badge>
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
    </section>
  )
}
