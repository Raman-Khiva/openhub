import { api } from "@/store/api"
import { components } from "@openhub/api-contract/types"

type IssuesResponse =
  components["responses"]["IssuesResponse"]["content"]["application/json"]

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
