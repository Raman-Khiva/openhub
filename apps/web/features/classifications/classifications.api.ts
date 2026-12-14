import { api } from "@/store/api"
import { RootState } from "@/store/store"
import { components } from "@openhub/api-contract/types"
import { createSelector } from "@reduxjs/toolkit"

type ClassificationsResponse =
  components["responses"]["ClassificationsResponse"]["content"]["application/json"]

export const classificationsApi = api.injectEndpoints({
  endpoints: (builder) => ({
    getClassifications: builder.infiniteQuery<
      ClassificationsResponse,
      void,
      string | undefined
    >({
      infiniteQueryOptions: {
        initialPageParam: undefined,
        getNextPageParam: (lastpage) =>
          lastpage.meta.hasMore ? lastpage.meta.cursor : undefined,
      },
      query: ({ pageParam }) => ({
        url: `/classifications`,
        params: {
          cursor: pageParam,
        },
        headers: {
          Authorization: `Bearer 28c9a4b9-d9e0-4215-bfdb-62afb8a0c5eb`,
        },
      }),
      providesTags: ["Classifications"],
    }),
  }),
})

export const { useGetClassificationsInfiniteQuery } = classificationsApi

const selectClassifications =
  classificationsApi.endpoints.getClassifications.select()

export const selectClassificationsMap = createSelector(
  [(state: RootState) => selectClassifications(state).data],
  (data) => {
    const classifications = data?.pages.flatMap((page) => page.data) ?? []

    return Object.fromEntries(
      classifications.map((classification) => [
        classification.issue_id,
        classification,
      ])
    )
  }
)
