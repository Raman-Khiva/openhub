import { CalendarIcon, ListFilterIcon, TagIcon } from "lucide-react"
import { Badge } from "@workspace/ui/components/badge"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card"
import { Separator } from "@workspace/ui/components/separator"

/** Static profile skills shown in the contribution profile rail. */
export const PROFILE_SKILLS = [
  "TypeScript",
  "React",
  "Node.js",
  "Testing",
] as const

/** Static shell for the feed header; the dynamic summary is slotted in. */
export function WorkspaceFeedHeaderShell({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <header className="space-y-1.5">
      <h1 className="text-3xl font-semibold tracking-tight">Issues for you</h1>
      {children}
    </header>
  )
}

/** Static shell for "Open issues loaded"; the dynamic count is slotted in. */
export function WorkspaceOpenIssuesStatShell({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <Card
      size="sm"
      className="bg-gradient-to-br from-card to-card/50 ring-1 ring-border/70"
    >
      <CardContent className="flex items-center justify-between">
        <div>
          <p className="text-xs text-muted-foreground">Open issues loaded</p>
          <p className="mt-1 text-xl font-semibold tabular-nums">{children}</p>
        </div>
        <div className="rounded-md bg-info/12 p-2 text-info-foreground">
          <TagIcon className="size-4" />
        </div>
      </CardContent>
    </Card>
  )
}

/** Static shell for the rail filters card; interactive controls are slotted in. */
export function WorkspaceRailFiltersShell({
  countSlot,
  children,
}: {
  countSlot?: React.ReactNode
  children: React.ReactNode
}) {
  return (
    <Card className="ring-1 ring-border/70">
      <CardHeader>
        <div className="flex items-center justify-between gap-2">
          <CardTitle className="flex items-center gap-2 text-base">
            <ListFilterIcon className="size-4.5 text-muted-foreground" />
            Filters
          </CardTitle>
          {countSlot}
        </div>
      </CardHeader>
      <CardContent className="space-y-6 text-sm">{children}</CardContent>
    </Card>
  )
}

/** Static shell for the date filter section; the controlled input is slotted in. */
export function WorkspaceDateFilterShell({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <div className="space-y-2.5">
      <p className="flex items-center gap-2 text-sm font-medium">
        <CalendarIcon className="size-4 text-muted-foreground" />
        Created on or after
      </p>
      {children}
      <p className="text-xs leading-relaxed text-muted-foreground">
        Matches the API’s `createdAt` filter.
      </p>
    </div>
  )
}

/** Static separator used between the rail filter sections. */
export function WorkspaceRailSeparator() {
  return <Separator />
}

export function WorkspaceContributionProfile() {
  return (
    <Card className="ring-1 ring-border/70">
      <CardHeader>
        <CardTitle className="text-sm">Your Contribution Profile</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3 text-sm">
        <div className="flex items-center gap-2">
          <span
            aria-hidden="true"
            className="inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-info/14 text-xs font-medium text-info-foreground"
          >
            RH
          </span>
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
  )
}

export function WorkspaceSavedSearches() {
  return (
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
            className="w-full cursor-pointer rounded-md border bg-background px-2.5 py-2 text-left font-mono text-xs text-muted-foreground transition-colors duration-200 hover:bg-accent hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none motion-reduce:transition-none"
            type="button"
          >
            {query}
          </button>
        ))}
      </CardContent>
    </Card>
  )
}
