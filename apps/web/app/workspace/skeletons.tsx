import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
} from "@workspace/ui/components/card"
import { Separator } from "@workspace/ui/components/separator"
import { Skeleton } from "@workspace/ui/components/skeleton"

/** Mirrors the real page headers: title + subtitle on the left, actions on the right. */
export function PageHeaderSkeleton({ actions = 2 }: { actions?: number }) {
  return (
    <header className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div className="space-y-2">
        <Skeleton className="h-7 w-64 max-w-[70vw]" />
        <Skeleton className="h-4 w-96 max-w-[80vw]" />
      </div>
      {actions > 0 ? (
        <div className="flex gap-2">
          {Array.from({ length: actions }).map((_, index) => (
            <Skeleton key={index} className="h-7 w-24 rounded-lg sm:w-28" />
          ))}
        </div>
      ) : null}
    </header>
  )
}

/** Mirrors the gradient stat cards: label + value + icon tile + hint (4 across on desktop). */
export function StatsRowSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {Array.from({ length: count }).map((_, index) => (
        <Card
          key={index}
          size="sm"
          className="bg-gradient-to-br from-card to-card/50 ring-1 ring-border/70"
        >
          <CardContent className="flex flex-1 flex-col gap-2.5">
            <div className="flex items-start justify-between gap-2">
              <div className="space-y-1.5">
                <Skeleton className="h-3 w-20" />
                <Skeleton className="h-6 w-10" />
              </div>
              <Skeleton className="size-8 rounded-md" />
            </div>
            <div className="mt-auto space-y-2">
              <Skeleton className="h-3 w-28 max-w-full" />
              {index === 2 ? (
                <Skeleton className="h-1.5 w-full rounded-full" />
              ) : null}
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  )
}

/** Mirrors the single-row filter toolbar: search left, dropdowns right. */
export function FilterToolbarSkeleton({ selects = 3 }: { selects?: number }) {
  return (
    <Card className="ring-1 ring-border/70">
      <CardContent>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2.5">
          <Skeleton className="h-8 min-w-[180px] flex-1 rounded-lg" />
          {Array.from({ length: selects }).map((_, index) => (
            <div key={index} className="flex items-center gap-1.5">
              <Skeleton className="hidden h-3 w-12 sm:block" />
              <Skeleton className="h-8 w-[124px] rounded-lg" />
            </div>
          ))}
          <Skeleton className="ml-auto hidden h-3 w-32 md:block" />
        </div>
      </CardContent>
    </Card>
  )
}

/** Mirrors the issue feed's compact stat card, now placed at the top of the right rail. */
export function FeedStatsSkeleton({ count = 1 }: { count?: number }) {
  return (
    <div aria-hidden="true">
      {Array.from({ length: count }).map((_, index) => (
        <Card
          key={index}
          size="sm"
          className="bg-gradient-to-br from-card to-card/50 ring-1 ring-border/70"
        >
          <CardContent className="flex items-center justify-between">
            <div className="space-y-1.5">
              <Skeleton className="h-3 w-24" />
              <Skeleton className="h-6 w-12" />
            </div>
            <Skeleton className="size-8 rounded-md" />
          </CardContent>
        </Card>
      ))}
    </div>
  )
}

/** Mirrors the issue feed's right rail: stat, date/repo filters, profile, and saved searches. */
export function FeedAsideSkeleton() {
  return (
    <aside className="space-y-4" aria-hidden="true">
      <FeedStatsSkeleton />
      <Card className="ring-1 ring-border/70">
        <CardHeader>
          <Skeleton className="h-4 w-24" />
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-2.5">
            <Skeleton className="h-4 w-36" />
            <Skeleton className="h-10 w-full rounded-lg" />
            <Skeleton className="h-3 w-48" />
          </div>
          <Separator />
          <div className="space-y-2.5">
            <Skeleton className="h-4 w-28" />
            <Skeleton className="h-10 w-full rounded-lg" />
          </div>
        </CardContent>
      </Card>
      <Card className="ring-1 ring-border/70">
        <CardHeader>
          <Skeleton className="h-4 w-36" />
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
          <div className="flex items-center gap-2">
            <Skeleton className="size-8 shrink-0 rounded-full" />
            <div className="space-y-1.5">
              <Skeleton className="h-3.5 w-20" />
              <Skeleton className="h-3 w-28" />
            </div>
          </div>
          <Separator />
          <div className="space-y-2">
            <Skeleton className="h-3 w-16" />
            <div className="flex flex-wrap gap-1.5">
              {Array.from({ length: 4 }).map((_, index) => (
                <Skeleton key={index} className="h-4 w-16 rounded-sm" />
              ))}
            </div>
          </div>
          <Skeleton className="h-12 w-full rounded-lg" />
        </CardContent>
      </Card>

      <Card className="ring-1 ring-border/70">
        <CardHeader>
          <Skeleton className="h-4 w-28" />
        </CardHeader>
        <CardContent className="space-y-2">
          {Array.from({ length: 3 }).map((_, index) => (
            <Skeleton key={index} className="h-8 w-full rounded-md" />
          ))}
        </CardContent>
      </Card>
    </aside>
  )
}

/** Mirrors a contribution group header: icon tile + title + count badge + description. */
export function ContributionGroupHeaderSkeleton() {
  return (
    <div className="mb-3.5 flex items-center gap-2.5" aria-hidden="true">
      <Skeleton className="size-8 rounded-md" />
      <Skeleton className="h-5 w-36" />
      <Skeleton className="h-5 w-8 rounded-sm" />
      <Skeleton className="hidden h-4 w-56 sm:block" />
    </div>
  )
}

/** Mirrors the Repositories explorer body: filter toolbar + two-column repo card grid. */
export function RepositoriesListSkeleton() {
  return (
    <div
      className="space-y-4"
      aria-busy="true"
      aria-label="Loading repositories"
    >
      <FilterToolbarSkeleton selects={3} />
      <div
        className="grid items-stretch gap-4 lg:grid-cols-2"
        aria-hidden="true"
      >
        {Array.from({ length: 4 }).map((_, index) => (
          <RepoCardSkeleton key={index} />
        ))}
      </div>
      <span role="status" className="sr-only">
        Loading…
      </span>
    </div>
  )
}

/** Mirrors the issue feed's search, sort toggle, and Filters button row. */
export function FeedSearchSkeleton() {
  return (
    <div className="flex flex-wrap items-center gap-3" aria-hidden="true">
      <Skeleton className="h-9 min-w-60 flex-1 rounded-lg" />
      <div className="flex gap-2">
        {Array.from({ length: 3 }).map((_, index) => (
          <Skeleton key={index} className="h-7 w-24 rounded-lg sm:w-28" />
        ))}
      </div>
      <Skeleton className="h-7 w-24 rounded-lg sm:w-28" />
    </div>
  )
}

/** Mirrors the compact "Issues for you" header and its one-line summary. */
export function FeedHeaderSkeleton() {
  return (
    <header className="space-y-1.5" aria-hidden="true">
      <Skeleton className="h-9 w-64 max-w-[70vw]" />
      <Skeleton className="h-4 w-96 max-w-[80vw]" />
    </header>
  )
}

/** Mirrors a repository card: raw logo + big name, owner line, meta row, footer actions. */
export function RepoCardSkeleton() {
  return (
    <Card className="h-full ring-1 ring-border/70" aria-hidden="true">
      <CardHeader>
        <div className="flex items-start gap-3.5">
          <Skeleton className="size-11 shrink-0 rounded-none" />
          <div className="min-w-0 flex-1 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <Skeleton className="h-6 w-32" />
              <Skeleton className="h-4 w-24" />
            </div>
            <div className="flex items-center gap-1.5">
              <Skeleton className="size-[18px] rounded-full" />
              <Skeleton className="h-3 w-20" />
              <Skeleton className="h-3 w-16" />
            </div>
          </div>
          <Skeleton className="h-5 w-16 shrink-0 rounded-sm" />
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="space-y-1.5">
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-3/4" />
        </div>
        <div className="flex flex-wrap gap-x-4 gap-y-1.5">
          {Array.from({ length: 5 }).map((_, index) => (
            <Skeleton key={index} className="h-3 w-14" />
          ))}
        </div>
        <div className="flex gap-1.5">
          {Array.from({ length: 3 }).map((_, index) => (
            <Skeleton key={index} className="h-4 w-16 rounded-sm" />
          ))}
        </div>
      </CardContent>
      <CardFooter className="mt-auto flex items-center justify-between gap-2">
        <Skeleton className="h-3 w-24" />
        <div className="flex gap-2">
          <Skeleton className="h-7 w-20 rounded-lg" />
          <Skeleton className="h-7 w-16 rounded-lg" />
        </div>
      </CardFooter>
    </Card>
  )
}

/** Mirrors a contribution card: badges + org, title + impact, stage stepper, footer meta. */
export function ContributionCardSkeleton() {
  return (
    <Card className="ring-1 ring-border/70" aria-hidden="true">
      <CardHeader>
        <div className="flex flex-wrap items-center gap-2">
          <Skeleton className="h-6 w-12 rounded-sm" />
          <Skeleton className="h-6 w-20 rounded-sm" />
          <div className="ml-auto flex items-center gap-1.5">
            <Skeleton className="size-5 rounded-full" />
            <Skeleton className="h-3 w-20" />
            <Skeleton className="h-3 w-24" />
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-1.5">
          <Skeleton className="h-5 w-3/4 max-w-md" />
          <Skeleton className="h-4 w-1/2 max-w-sm" />
        </div>
        <div className="flex items-start">
          {Array.from({ length: 4 }).map((_, index) => (
            <div key={index} className="contents">
              <div className="flex w-[72px] shrink-0 flex-col items-center gap-2">
                <Skeleton className="size-6 rounded-full" />
                <Skeleton className="h-3 w-12" />
              </div>
              {index < 3 ? (
                <Skeleton className="mt-[11px] h-0.5 min-w-4 flex-1 rounded-full" />
              ) : null}
            </div>
          ))}
        </div>
      </CardContent>
      <CardFooter className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
        <div className="flex flex-wrap gap-x-4 gap-y-1.5">
          {Array.from({ length: 4 }).map((_, index) => (
            <Skeleton key={index} className="h-3 w-20" />
          ))}
        </div>
        <Skeleton className="h-3 w-36" />
      </CardFooter>
    </Card>
  )
}

/**
 * Scoped fallback for only the dynamic issue-list region.
 * Used as the Suspense fallback around <WorkspaceIssueList /> so the
 * static page shell (header, filters, right rail) paints immediately.
 */
export function IssueListSkeleton() {
  return (
    <div className="space-y-3" aria-busy="true" aria-label="Loading issues">
      <IssueCardSkeleton />
      <IssueCardSkeleton />
      <IssueCardSkeleton />
      <span role="status" className="sr-only">
        Loading issues…
      </span>
    </div>
  )
}

/** Mirrors the redesigned article issue card: top context, title, excerpt, chips, footer. */
export function IssueCardSkeleton() {
  return (
    <article
      aria-hidden="true"
      className="grid gap-3 rounded-xl border border-border bg-card p-5 text-card-foreground"
    >
      <div className="flex flex-wrap items-center gap-2">
        <Skeleton className="size-2 rounded-full" />
        <Skeleton className="h-3.5 w-28" />
        <Skeleton className="h-3.5 w-10" />
        <Skeleton className="h-3.5 w-32" />
        <Skeleton className="ml-auto h-3.5 w-20" />
      </div>

      <div className="space-y-1.5">
        <Skeleton className="h-6 w-full max-w-lg" />
        <Skeleton className="h-6 w-2/3 max-w-md" />
      </div>

      <div className="space-y-1.5">
        <Skeleton className="h-4 w-full max-w-[70ch]" />
        <Skeleton className="h-4 w-5/6 max-w-[70ch]" />
        <Skeleton className="h-4 w-3/4 max-w-[70ch]" />
      </div>

      <div className="flex flex-wrap gap-1.5">
        {Array.from({ length: 3 }).map((_, index) => (
          <Skeleton key={index} className="h-5 w-16 rounded-full" />
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-4 border-t border-border pt-3">
        <Skeleton className="h-3.5 w-16" />
        <Skeleton className="h-3.5 w-16" />
        <div className="ml-auto flex items-center gap-2">
          <Skeleton className="size-8 rounded-lg" />
          <Skeleton className="h-9 w-24 rounded-lg" />
        </div>
      </div>
    </article>
  )
}
