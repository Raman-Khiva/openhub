import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react"

export const api = createApi({
  reducerPath: "api",
  baseQuery: fetchBaseQuery({
    baseUrl: process.env.NEXT_PUBLIC_BACKEND_URL ?? "http://localhost:5000",
  }),
  endpoints: () => ({}),
  tagTypes: ["Repos", "Issues", "Classifications"],
})
