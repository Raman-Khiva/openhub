import { api } from "@/store/api"

import { components } from "@openhub/api-contract/types"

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

export const issuesApi = api.injectEndpoints({
  endpoints: (builder) => ({
    getIssues: builder.infiniteQuery<IssuesResponse, void, string | undefined>({
      infiniteQueryOptions: {
        initialPageParam: undefined,
        getNextPageParam: (lastPage) => {
          return lastPage.meta.hasMore ? lastPage.meta.cursor : undefined
        },
      },
      query: ({ pageParam }) => ({
        url: "/issues",
        params: {
          cursor: pageParam,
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
