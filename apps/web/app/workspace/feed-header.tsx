"use client"

import { Search, SlidersHorizontal, X } from "lucide-react"
import { Button } from "@workspace/ui/components/button"
import { Input } from "@workspace/ui/components/input"
import {
  ToggleGroup,
  ToggleGroupItem,
} from "@workspace/ui/components/toggle-group"

/* ---------- Page header ---------- */

type HeaderProps = {
  total?: number // undefined while loading
  repoCount: number
  savedThisWeek?: number
}

export function FeedHeader({ total, repoCount, savedThisWeek }: HeaderProps) {
  return (
    <header className="space-y-1.5">
      <h1 className="text-3xl font-semibold tracking-tight">Issues for you</h1>
      <p className="text-sm text-muted-foreground">
        {total === undefined ? (
          "Loading issues…"
        ) : (
          <>
            {total} open {total === 1 ? "issue" : "issues"} across {repoCount}{" "}
            {repoCount === 1 ? "repository" : "repositories"} you follow
            {savedThisWeek ? ` · ${savedThisWeek} saved this week` : ""}
          </>
        )}
      </p>
    </header>
  )
}

/* ---------- Filter bar ---------- */

export type Sort = "best-match" | "latest" | "needs-review"

export type ActiveFilter = { key: string; label: string }

type FilterBarProps = {
  query: string
  onQueryChange: (q: string) => void
  sort: Sort
  onSortChange: (s: Sort) => void
  activeFilters: ActiveFilter[]
  onRemoveFilter: (key: string) => void
  onClearFilters: () => void
  onOpenFilters: () => void
}

export function FilterBar({
  query,
  onQueryChange,
  sort,
  onSortChange,
  activeFilters,
  onRemoveFilter,
  onClearFilters,
  onOpenFilters,
}: FilterBarProps) {
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-3">
        {/* Search */}
        <div className="relative min-w-60 flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => onQueryChange(e.target.value)}
            placeholder="Search issues, e.g. label:help-wanted"
            aria-label="Search issues"
            className="h-9 pl-9"
          />
        </div>

        {/* Sort: one choice, always one selected */}
        <ToggleGroup
          variant="outline"
          size="sm"
          value={[sort]}
          onValueChange={(values) => {
            const value = values[0]
            if (value) onSortChange(value as Sort)
          }}
          aria-label="Sort issues"
        >
          <ToggleGroupItem value="best-match">Best match</ToggleGroupItem>
          <ToggleGroupItem value="latest">Latest</ToggleGroupItem>
          <ToggleGroupItem value="needs-review">Needs review</ToggleGroupItem>
        </ToggleGroup>

        {/* Filters */}
        <Button
          variant="outline"
          size="sm"
          onClick={onOpenFilters}
          className="gap-2"
        >
          <SlidersHorizontal className="size-4" />
          Filters
          {activeFilters.length > 0 && (
            <span className="rounded-full bg-primary px-1.5 text-xs text-primary-foreground">
              {activeFilters.length}
            </span>
          )}
        </Button>
      </div>

      {/* Applied filters, only when there are any */}
      {activeFilters.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5">
          {activeFilters.map((f) => (
            <button
              key={f.key}
              type="button"
              onClick={() => onRemoveFilter(f.key)}
              aria-label={`Remove filter ${f.label}`}
              className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-border bg-muted px-2.5 py-0.5 text-xs text-muted-foreground transition-colors duration-200 hover:bg-accent hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none motion-reduce:transition-none"
            >
              {f.label}
              <X className="size-3" />
            </button>
          ))}
          <button
            type="button"
            onClick={onClearFilters}
            className="ml-1 cursor-pointer rounded-sm text-xs text-muted-foreground underline-offset-2 transition-colors duration-200 hover:text-foreground hover:underline focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none motion-reduce:transition-none"
          >
            Clear all
          </button>
        </div>
      )}
    </div>
  )
}
