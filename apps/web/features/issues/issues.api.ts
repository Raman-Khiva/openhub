import { api } from "@/store/api"
import { components } from "@openhub/api-contract/types"

type IssuesResponse =
  components["responses"]["IssuesResponse"]["content"]["application/json"]

export type ApiIssue = components["schemas"]["Issue"] & {
  /**
   * Fields the card is designed for but the Issues API does not return yet.
   * Declared optional here so the UI can light up automatically once the
   * backend (or issue_classifications) provides them — no UI code change.
   */
  labels?: string[]
  skills?: string[]
  difficulty?: string
  match?: number
  comments?: number
  assignee?: string
  milestone?: string
  estHours?: string
}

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
      }),
      providesTags: ["Issues"],
    }),
  }),
})

export const { useGetIssuesInfiniteQuery } = issuesApi
