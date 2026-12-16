import {
  ContributionCardSkeleton,
  ContributionGroupHeaderSkeleton,
  FilterToolbarSkeleton,
  PageHeaderSkeleton,
  StatsRowSkeleton,
} from "../skeletons"

export default function Loading() {
  return (
    <section
      aria-busy="true"
      aria-label="Loading contributions"
      className="mx-auto w-full max-w-7xl px-4 py-6 md:px-8"
    >
      <PageHeaderSkeleton actions={1} />

      <div className="mb-6">
        <StatsRowSkeleton />
      </div>

      <div className="space-y-4">
        <FilterToolbarSkeleton selects={2} />

        <div className="space-y-10">
          <section>
            <ContributionGroupHeaderSkeleton />
            <div className="space-y-3.5">
              {Array.from({ length: 2 }).map((_, index) => (
                <ContributionCardSkeleton key={index} />
              ))}
            </div>
          </section>

          <section>
            <ContributionGroupHeaderSkeleton />
            <div className="space-y-3.5">
              <ContributionCardSkeleton />
            </div>
          </section>
        </div>
      </div>
      <span role="status" className="sr-only">
        Loading…
      </span>
    </section>
  )
}
