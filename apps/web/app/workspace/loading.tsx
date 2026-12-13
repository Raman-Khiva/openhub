import {
  FeedAsideSkeleton,
  FeedHeaderSkeleton,
  FeedSearchSkeleton,
  IssueCardSkeleton,
} from "./skeletons"

export default function Loading() {
  return (
    <section
      aria-busy="true"
      aria-label="Loading issue feed"
      className="@container mx-auto w-full max-w-7xl px-4 py-6 @3xl:px-8 @3xl:py-8"
    >
      <div className="grid gap-6 @6xl:grid-cols-[minmax(0,1fr)_320px]">
        <div className="space-y-5">
          <FeedHeaderSkeleton />
          <FeedSearchSkeleton />

          <div className="space-y-3">
            {Array.from({ length: 3 }).map((_, index) => (
              <IssueCardSkeleton key={index} />
            ))}
          </div>
        </div>

        <FeedAsideSkeleton />
      </div>
      <span role="status" className="sr-only">
        Loading…
      </span>
    </section>
  )
}
