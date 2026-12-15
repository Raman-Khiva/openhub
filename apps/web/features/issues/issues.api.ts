import { api } from "@/store/api"

import { components, paths } from "@openhub/api-contract/types"

type IssuesResponse =
  components["responses"]["IssuesResponse"]["content"]["application/json"]

/**
 * The generated contract types are stale relative to the current API:
 * `/issues` now returns classified issues, with classification fields only
 * on issues that have been classified.
 */
export type ApiIssue = Omit<components["schemas"]["Issue"], "id"> & {
  id: string
  relevancy?: number
  difficulty?: string
  reason?: string
  /**
   * Fields the card is designed for but the Issues API does not return yet.
   * Declared optional here so the UI can light up automatically once the
   * backend provides them.
   */
  labels?: string[]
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
}

/**
 * RTK Query argument for the issues feed. This object is the cache key:
 * changing any of these values starts a new server-side filtered query.
 *
 * `repoIds` and `createdAt` are supported by the backend. The remaining
 * fields are sent as query parameters for forward compatibility and are
 * also applied locally until the backend accepts them natively.
 */
export type GetIssuesQueryArg = ContractIssuesQuery & {
  query?: string
  sort?: "best-match" | "latest" | "needs-review"
  states?: string[]
  difficulties?: string[]
  labels?: string[]
  skills?: string[]
  assigned?: boolean
  /** Inclusive upper bound for created_at filtering (client-side until the API supports it). */
  createdBefore?: string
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
        const sortedStates = [...(queryArgs.states ?? [])].sort()
        const sortedDifficulties = [...(queryArgs.difficulties ?? [])].sort()
        const sortedLabels = [...(queryArgs.labels ?? [])].sort()
        const sortedSkills = [...(queryArgs.skills ?? [])].sort()

        return [
          endpointName,
          queryArgs.query ?? "",
          queryArgs.sort ?? "best-match",
          sortedRepoIds.join(","),
          queryArgs.createdAt ?? "",
          queryArgs.createdBefore ?? "",
          sortedStates.join(","),
          sortedDifficulties.join(","),
          sortedLabels.join(","),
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
          ...(queryArg.query?.trim() ? { query: queryArg.query.trim() } : {}),
          ...(queryArg.sort ? { sort: queryArg.sort } : {}),
          ...(queryArg.states?.length ? { states: queryArg.states } : {}),
          ...(queryArg.difficulties?.length
            ? { difficulties: queryArg.difficulties }
            : {}),
          ...(queryArg.labels?.length ? { labels: queryArg.labels } : {}),
          ...(queryArg.skills?.length ? { skills: queryArg.skills } : {}),
          ...(queryArg.assigned !== undefined
            ? { assigned: queryArg.assigned }
            : {}),
          ...(queryArg.milestone ? { milestone: queryArg.milestone } : {}),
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
