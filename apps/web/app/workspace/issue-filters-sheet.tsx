"use client"

import { useEffect, useState } from "react"
import { X } from "lucide-react"
import { Button } from "@workspace/ui/components/button"
import { Input } from "@workspace/ui/components/input"
import { Label } from "@workspace/ui/components/label"
import { Toggle } from "@workspace/ui/components/toggle"
import {
  ToggleGroup,
  ToggleGroupItem,
} from "@workspace/ui/components/toggle-group"
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@workspace/ui/components/sheet"
import { cn } from "@workspace/ui/lib/utils"

export type IssueFilters = {
  state: "all" | "open" | "closed"
  /** YYYY-MM-DD — sent to the API as the `createdAt` lower bound. */
  createdAfter: string | null
  labels: string[]
  /** Exact assignee count (0/1) understood by the API; null = any. */
  assignees: number | null
  /** Exact open-PR count (0/1) understood by the API; null = any. */
  openPrs: number | null
  /** Exact comments count (0/1) understood by the API; null = any. */
  comments: number | null
}

export const DEFAULT_FILTERS: IssueFilters = {
  state: "all",
  createdAfter: null,
  labels: [],
  assignees: null,
  openPrs: null,
  comments: null,
}

const LABELS = [
  "good first issue",
  "help wanted",
  "bug",
  "documentation",
  "enhancement",
]
const COUNT_OPTIONS = ["any", "0", "1", "2", "3", "4", "5+"]
const DATE_PRESETS = [
  { label: "Last 7 days", days: 7 },
  { label: "30 days", days: 30 },
  { label: "3 months", days: 90 },
]

const toDateString = (d: Date) => d.toISOString().slice(0, 10)
const daysAgo = (n: number) =>
  toDateString(new Date(Date.now() - n * 86_400_000))

export function countActive(f: IssueFilters) {
  return (
    (f.state !== "all" ? 1 : 0) +
    (f.createdAfter ? 1 : 0) +
    (f.labels.length ? 1 : 0) +
    (f.assignees !== null ? 1 : 0) +
    (f.openPrs !== null ? 1 : 0) +
    (f.comments !== null ? 1 : 0)
  )
}

/* Segmented control: one choice, can't be deselected */
function Segmented({
  value,
  onChange,
  options,
  label,
}: {
  value: string
  onChange: (v: string) => void
  options: { value: string; label: string }[]
  label: string
}) {
  return (
    <ToggleGroup
      variant="outline"
      size="lg"
      spacing={0}
      value={[value]}
      onValueChange={(values) => {
        const next = values[0]
        if (next) onChange(next)
      }}
      aria-label={label}
      className="grid w-full gap-[3px] rounded-lg border border-border bg-background p-[3px] transition-colors duration-200 motion-reduce:transition-none"
      style={{
        gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))`,
      }}
    >
      {options.map((o) => (
        <ToggleGroupItem
          key={o.value}
          value={o.value}
          className={cn(
            "h-9 rounded-md border-transparent bg-transparent text-sm text-muted-foreground shadow-none transition-all duration-200",
            "hover:bg-muted hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50",
            "data-[state=on]:bg-accent data-[state=on]:font-medium data-[state=on]:text-foreground data-[state=on]:shadow-sm",
            "motion-reduce:transition-none"
          )}
        >
          {o.label}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  )
}

function Section({
  title,
  hint,
  children,
}: {
  title: string
  hint?: string
  children: React.ReactNode
}) {
  return (
    <div className="flex flex-col gap-2.5">
      <div className="flex items-baseline justify-between gap-3">
        <p className="text-[13px] font-semibold">{title}</p>
        {hint && <p className="text-[13px] text-muted-foreground">{hint}</p>}
      </div>
      {children}
    </div>
  )
}

type Props = {
  open: boolean
  onOpenChange: (open: boolean) => void
  value: IssueFilters // applied filters
  onApply: (f: IssueFilters) => void
  resultCount?: number // live count for the button, if you have it
}

const pillClassName =
  "h-9 cursor-pointer rounded-full border border-border px-3.5 text-sm transition-all duration-200 hover:bg-muted motion-reduce:transition-none data-[state=on]:border-transparent data-[state=on]:bg-primary data-[state=on]:text-primary-foreground"

export function IssueFiltersSheet({
  open,
  onOpenChange,
  value,
  onApply,
  resultCount,
}: Props) {
  // Draft state: changes only apply when the user taps the primary button
  const [draft, setDraft] = useState<IssueFilters>(value)

  useEffect(() => {
    if (open) setDraft(value)
  }, [open, value])

  const set = <K extends keyof IssueFilters>(k: K, v: IssueFilters[K]) =>
    setDraft((d) => ({ ...d, [k]: v }))

  const toggleLabel = (l: string) =>
    set(
      "labels",
      draft.labels.includes(l)
        ? draft.labels.filter((x) => x !== l)
        : [...draft.labels, l]
    )

  const countToString = (n: number | null) => (n === null ? "any" : String(n))
  const stringToCount = (s: string) =>
    s === "any" ? null : s === "5+" ? 5 : Number(s)
  const countOptions = COUNT_OPTIONS.map((v) => ({
    value: v,
    label: v === "any" ? "Any" : v,
  }))

  const active = countActive(draft)

  return (
    <Sheet
      open={open}
      onOpenChange={(o) => {
        if (o) setDraft(value) // re-sync draft each time it opens
        onOpenChange(o)
      }}
    >
      <SheetContent
        side="right"
        showCloseButton={false}
        className="flex w-full flex-col gap-0 p-0 transition-transform duration-[380ms] ease-[cubic-bezier(0.32,0.72,0,1)] motion-reduce:transition-none sm:max-w-[420px] [&>button]:hidden"
      >
        <SheetHeader className="flex-row items-start justify-between space-y-0 border-b border-border px-6 pt-6 pb-4">
          <div>
            <SheetTitle className="text-xl font-semibold">Filters</SheetTitle>
            <p className="mt-1 text-[13px] text-muted-foreground">
              {active === 0 ? "No filters" : `${active} active`}
            </p>
          </div>
          <SheetClose
            render={
              <Button
                variant="ghost"
                size="icon"
                className="-mt-1 -mr-2 size-11 transition-colors duration-200 motion-reduce:transition-none"
                aria-label="Close filters"
              />
            }
          >
            <X className="size-5" />
          </SheetClose>
        </SheetHeader>

        <div className="flex flex-1 flex-col gap-7 overflow-y-auto scroll-smooth px-6 py-6 motion-reduce:scroll-auto">
          <Section title="State">
            <Segmented
              label="State"
              value={draft.state}
              onChange={(v) => set("state", v as IssueFilters["state"])}
              options={[
                { value: "all", label: "All" },
                { value: "open", label: "Open" },
                { value: "closed", label: "Closed" },
              ]}
            />
          </Section>

          <div className="flex flex-col gap-2.5">
            <Label
              htmlFor="created-after"
              className="text-[13px] font-semibold"
            >
              Created after
            </Label>
            <Input
              id="created-after"
              type="date"
              max={toDateString(new Date())}
              value={draft.createdAfter ?? ""}
              onChange={(e) => set("createdAfter", e.target.value || null)}
              className="h-11 [color-scheme:dark] transition-[border-color,box-shadow] duration-200 motion-reduce:transition-none"
            />
            <div className="flex flex-wrap gap-2">
              {DATE_PRESETS.map((p) => {
                const v = daysAgo(p.days)
                return (
                  <Toggle
                    key={p.days}
                    pressed={draft.createdAfter === v}
                    onPressedChange={(on) => set("createdAfter", on ? v : null)}
                    className={pillClassName}
                  >
                    {p.label}
                  </Toggle>
                )
              })}
            </div>
          </div>

          <Section
            title="Labels"
            hint={
              draft.labels.length
                ? `${draft.labels.length} selected`
                : undefined
            }
          >
            <div className="flex flex-wrap gap-2">
              {LABELS.map((l) => (
                <Toggle
                  key={l}
                  pressed={draft.labels.includes(l)}
                  onPressedChange={() => toggleLabel(l)}
                  className={pillClassName}
                >
                  {l}
                </Toggle>
              ))}
            </div>
          </Section>

          <Section title="Assignees" hint="Exact count">
            <Segmented
              label="Assignees"
              value={countToString(draft.assignees)}
              onChange={(v) => set("assignees", stringToCount(v))}
              options={countOptions}
            />
          </Section>

          <Section title="Open PRs" hint="Exact count">
            <Segmented
              label="Open pull requests"
              value={countToString(draft.openPrs)}
              onChange={(v) => set("openPrs", stringToCount(v))}
              options={countOptions}
            />
          </Section>

          <Section title="Comments" hint="Exact count">
            <Segmented
              label="Comments"
              value={countToString(draft.comments)}
              onChange={(v) => set("comments", stringToCount(v))}
              options={countOptions}
            />
          </Section>
        </div>

        <div className="flex gap-3 border-t border-border px-6 pt-4 pb-6">
          <Button
            variant="outline"
            className="h-12 rounded-xl px-5 transition-colors duration-200 motion-reduce:transition-none"
            onClick={() => setDraft(DEFAULT_FILTERS)}
          >
            Clear all
          </Button>
          <Button
            className="h-12 flex-1 rounded-xl font-semibold transition-colors duration-200 motion-reduce:transition-none"
            onClick={() => {
              onApply(draft)
              onOpenChange(false)
            }}
          >
            {resultCount === undefined
              ? "Show issues"
              : `Show ${resultCount} ${resultCount === 1 ? "issue" : "issues"}`}
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  )
}
