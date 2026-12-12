import {
  Building2Icon,
  CircleDotIcon,
  FolderGit2Icon,
  GitForkIcon,
  RefreshCwIcon,
  ShieldCheckIcon,
} from "lucide-react"
import { Button } from "@workspace/ui/components/button"
import { Card, CardContent } from "@workspace/ui/components/card"
import { formatCount, orgDisplayName, repositories } from "../data"
import { OrganizationsExplorer } from "./organizations-explorer"
//import { useRef } from "react"

export default function OrganizationsPage() {
  const tracked = repositories.length
  const watching = repositories.filter((repo) => repo.watching).length
  const paused = tracked - watching
  const totalOpenIssues = repositories.reduce(
    (total, repo) => total + repo.openIssues,
    0
  )

  const orgProjectCounts = new Map<string, number>()
  for (const repo of repositories) {
    orgProjectCounts.set(repo.org, (orgProjectCounts.get(repo.org) ?? 0) + 1)
  }
  const topOrg = [...orgProjectCounts.entries()].sort((a, b) => b[1] - a[1])[0]
  const topOrgHint = topOrg
    ? `${orgDisplayName(topOrg[0])} · ${topOrg[1]} repo${topOrg[1] === 1 ? "" : "s"}`
    : "No repositories tracked"

  const stats: {
    label: string
    value: number
    hint: string
    icon: React.ComponentType<{ className?: string }>
    tileClassName: string
    progress?: number
  }[] = [
    {
      label: "Tracked repositories",
      value: tracked,
      hint: topOrgHint,
      icon: FolderGit2Icon,
      tileClassName: "bg-info/12 text-info-foreground",
    },
    {
      label: "Owners",
      value: orgProjectCounts.size,
      hint: `Across ${orgProjectCounts.size} owners`,
      icon: Building2Icon,
      tileClassName: "bg-warning/12 text-warning-foreground",
    },
    {
      label: "Watch enabled",
      value: watching,
      hint: `${paused} paused`,
      icon: ShieldCheckIcon,
      tileClassName: "bg-success/12 text-success-foreground",
      progress: tracked > 0 ? Math.round((watching / tracked) * 100) : 0,
    },
    {
      label: "Open issues",
      value: totalOpenIssues,
      hint:
        tracked > 0
          ? `${formatCount(Math.round(totalOpenIssues / tracked))} avg per repo`
          : "No tracked repos",
      icon: CircleDotIcon,
      tileClassName: "bg-destructive/12 text-destructive-foreground",
    },
  ]
  return (
    <section className="mx-auto w-full max-w-7xl px-4 py-6 md:px-8">
      <header className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-heading text-2xl font-semibold tracking-tight">
            Repositories
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Repos and projects you track — watch status, health and sync
            controls. Owners are shown as attribution only.
          </p>
        </div>
        <div className="flex gap-2">
          <Button size="sm" variant="outline">
            <RefreshCwIcon />
            Sync all
          </Button>
          <Button size="sm">
            <FolderGit2Icon />
            Add repository
          </Button>
        </div>
      </header>

      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stats.map((stat) => {
          const Icon = stat.icon
          return (
            <Card
              key={stat.label}
              size="sm"
              className="bg-gradient-to-br from-card to-card/50 ring-1 ring-border/70"
            >
              <CardContent className="flex flex-1 flex-col gap-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-xs text-muted-foreground">
                      {stat.label}
                    </p>
                    <p className="mt-1 text-2xl font-semibold tabular-nums">
                      {formatCount(stat.value)}
                    </p>
                  </div>
                  <div className={`rounded-md p-2 ${stat.tileClassName}`}>
                    <Icon className="size-4" />
                  </div>
                </div>
                <div className="mt-auto space-y-2">
                  <p className="text-xs text-muted-foreground">{stat.hint}</p>
                  {stat.progress !== undefined ? (
                    <div
                      className="h-1.5 overflow-hidden rounded-full bg-muted"
                      role="progressbar"
                      aria-valuenow={stat.progress}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-label={`${stat.progress}% of projects watched`}
                    >
                      <div
                        className="h-full rounded-full bg-success"
                        style={{ width: `${stat.progress}%` }}
                      />
                    </div>
                  ) : null}
                </div>
              </CardContent>
            </Card>
          )
        })}
      </div>

      <OrganizationsExplorer />
    </section>
  )
}
