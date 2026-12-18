import { api } from "@/store/api"

import { components, paths } from "@openhub/api-contract/types"

type IssuesResponse =
  components["responses"]["IssuesResponse"]["content"]["application/json"]

/**
 * `/issues` returns classified issues. Classification fields
 * (`relevancy`, `difficulty`, `reason`) are present only on labeled issues.
 * `labels` may be null when an issue has no labels in the database.
 */
export type ApiIssue = Omit<
  components["schemas"]["ClassifiedIssue"],
  "id" | "labels"
> & {
  id: string
  labels?: string[] | null
  /** Optional enrichment not yet provided by the API; kept for forward compatibility. */
  skills?: string[]
  match?: number
  comments?: number
  assignee?: string
  milestone?: string
  estHours?: string
}

export type IssueClassification = components["schemas"]["Classification"]

type ContractIssuesQuery = NonNullable<
  paths["/issues"]["get"]["parameters"]["query"]
> & {
  milestone?: string
  /** Inclusive upper bound for created_at filtering (client-side until the API supports it). */
  createdBefore?: string
}

/**
 * RTK Query argument for the issues feed. This object is the cache key:
 * changing any of these values starts a new server-side filtered query.
 *
 * Server-supported parameters (per contract): `repoIds`, `cursor`,
 * `createdAt` (>=), `labels` (overlap), `openPrs`,
 * `assigneesCount`, `commentsCount`, `state` (exact, e.g. "OPEN").
 * `query`, `sort`, `difficulties`, `skills`, `assigned`, and
 * `createdBefore` are applied locally until the backend supports them.
 */
export type GetIssuesQueryArg = ContractIssuesQuery & {
  query?: string
  sort?: "best-match" | "latest" | "needs-review"
  difficulties?: string[]
  skills?: string[]
  assigned?: boolean
}

export const issuesApi = api.injectEndpoints({
  endpoints: (builder) => ({
    getIssues: builder.infiniteQuery<
      IssuesResponse,
      GetIssuesQueryArg,
      string | undefined
    >({
      infiniteQueryOptions: {
        initialPageParam: undefined,
        getNextPageParam: (lastPage) => {
          return lastPage.meta.hasMore ? lastPage.meta.cursor : undefined
        },
      },
      serializeQueryArgs: ({ queryArgs, endpointName }) => {
        const sortedRepoIds = [...(queryArgs.repoIds ?? [])].sort()
        const sortedLabels = [...(queryArgs.labels ?? [])].sort()
        const sortedDifficulties = [...(queryArgs.difficulties ?? [])].sort()
        const sortedSkills = [...(queryArgs.skills ?? [])].sort()

        return [
          endpointName,
          queryArgs.query ?? "",
          queryArgs.sort ?? "best-match",
          sortedRepoIds.join(","),
          queryArgs.createdAt ?? "",
          queryArgs.createdBefore ?? "",
          queryArgs.state ?? "",
          sortedLabels.join(","),
          queryArgs.openPrs ?? "",
          queryArgs.assigneesCount ?? "",
          queryArgs.commentsCount ?? "",
          sortedDifficulties.join(","),
          sortedSkills.join(","),
          queryArgs.assigned === undefined ? "" : String(queryArgs.assigned),
          queryArgs.milestone ?? "",
        ].join("|")
      },
      query: ({ queryArg, pageParam }) => ({
        url: "/issues",
        params: {
          ...(queryArg.repoIds?.length ? { repoIds: queryArg.repoIds } : {}),
          ...(queryArg.createdAt ? { createdAt: queryArg.createdAt } : {}),
          ...(queryArg.state ? { state: queryArg.state } : {}),
          ...(queryArg.labels?.length ? { labels: queryArg.labels } : {}),
          ...(queryArg.openPrs !== undefined
            ? { openPrs: queryArg.openPrs }
            : {}),
          ...(queryArg.assigneesCount !== undefined
            ? { assigneesCount: queryArg.assigneesCount }
            : {}),
          ...(queryArg.commentsCount !== undefined
            ? { commentsCount: queryArg.commentsCount }
            : {}),
          ...(pageParam ? { cursor: pageParam } : {}),
        },
        headers: {
          Authorization: `Bearer 28c9a4b9-d9e0-4215-bfdb-62afb8a0c5eb`,
        },
      }),
      providesTags: ["Issues"],
    }),
  }),
})

export const { useGetIssuesInfiniteQuery } = issuesApi
