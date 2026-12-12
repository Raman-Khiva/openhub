import { api } from "@/store/api"
import { components } from "@openhub/api-contract/types"

type ReposResponse =
  components["responses"]["ReposResponse"]["content"]["application/json"]
export const reposApi = api.injectEndpoints({
  endpoints: (builder) => ({
    getRepos: builder.infiniteQuery<ReposResponse, void, string | undefined>({
      infiniteQueryOptions: {
        initialPageParam: undefined,
        getNextPageParam: (lastpage) => {
          return lastpage.meta.hasMore ? lastpage.meta.cursor : undefined
        },
      },
      query: ({ pageParam }) => ({
        url: "/repos",
        params: {
          cursor: pageParam,
        },
      }),
      providesTags: ["Repos"],
    }),
  }),
})

export const { useGetReposInfiniteQuery } = reposApi
