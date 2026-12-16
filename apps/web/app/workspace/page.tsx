import { Suspense } from "react"
import {
  WorkspaceFeedFilterBar,
  WorkspaceFeedHeaderSummary,
  WorkspaceFilterSheet,
  WorkspaceIssueList,
  WorkspaceOpenIssuesCount,
  WorkspaceRailFilterCount,
  WorkspaceRailFilterControls,
  WorkspaceFeedProvider,
} from "./workspace-feed-client"
import { IssueListSkeleton } from "./skeletons"
import {
  WorkspaceContributionProfile,
  WorkspaceDateFilterShell,
  WorkspaceFeedHeaderShell,
  WorkspaceOpenIssuesStatShell,
  WorkspaceRailFiltersShell,
  WorkspaceRailSeparator,
  WorkspaceSavedSearches,
} from "./workspace-feed-static"

export default function WorkspaceFeedPage() {
  return (
    <WorkspaceFeedProvider>
      <section className="mx-auto w-full max-w-[80rem] px-4 py-6 md:px-8 md:py-8">
        <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
          <div className="space-y-5">
            <WorkspaceFeedHeaderShell>
              <WorkspaceFeedHeaderSummary />
            </WorkspaceFeedHeaderShell>

            <WorkspaceFeedFilterBar />

            <Suspense fallback={<IssueListSkeleton />}>
              <WorkspaceIssueList />
            </Suspense>
          </div>

          <aside className="space-y-4">
            <WorkspaceOpenIssuesStatShell>
              <WorkspaceOpenIssuesCount />
            </WorkspaceOpenIssuesStatShell>

            <WorkspaceRailFiltersShell countSlot={<WorkspaceRailFilterCount />}>
              <WorkspaceDateFilterShell>
                <WorkspaceRailFilterControls variant="date" />
              </WorkspaceDateFilterShell>

              <WorkspaceRailSeparator />

              <WorkspaceRailFilterControls variant="repos" />
            </WorkspaceRailFiltersShell>

            <WorkspaceContributionProfile />
            <WorkspaceSavedSearches />
          </aside>
        </div>

        <WorkspaceFilterSheet />
      </section>
    </WorkspaceFeedProvider>
  )
}
