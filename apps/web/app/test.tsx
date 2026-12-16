import { Card, CardContent, CardHeader } from "@workspace/ui/components/card"
import { Skeleton } from "@workspace/ui/components/skeleton"

export default function Loading() {
  return (
    <main
      aria-busy="true"
      aria-label="Loading Open Hub"
      className="relative flex min-h-svh items-center justify-center overflow-hidden bg-background px-6 py-24"
    >
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,color-mix(in_oklch,var(--info),transparent_85%),transparent_40%),radial-gradient(circle_at_80%_10%,color-mix(in_oklch,var(--success),transparent_88%),transparent_35%),radial-gradient(circle_at_60%_80%,color-mix(in_oklch,var(--warning),transparent_90%),transparent_35%)]" />
      <Card
        className="relative z-10 w-full max-w-2xl ring-1 ring-border/70"
        aria-hidden="true"
      >
        <CardHeader className="space-y-2">
          <Skeleton className="h-5 w-44 rounded-sm" />
          <Skeleton className="h-4 w-28 rounded-sm" />
          <Skeleton className="h-9 w-36" />
          <div className="space-y-1.5">
            <Skeleton className="h-4 w-full max-w-xl" />
            <Skeleton className="h-4 w-3/4 max-w-md" />
          </div>
        </CardHeader>
        <CardContent>
          <Skeleton className="h-11 w-full rounded-lg sm:w-48" />
        </CardContent>
      </Card>
      <span role="status" className="sr-only">
        Loading…
      </span>
    </main>
  )
}
