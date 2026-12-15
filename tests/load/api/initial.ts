import http from "k6/http"
import { sleep, check } from "k6"

export const options = {
  vus: 400,
  iterations: 13000,

  summaryTrendStats: [
    "avg",
    "min",
    "med",
    "max",
    "p(90)",
    "p(95)",
    "p(99)",
    "count",
  ],

  summaryTimeUnit: "ms",
}
const BASE_URL = "http://localhost:5000"

const params = {
  headers: {
    Authorization: `Bearer ${__ENV.TOKEN}`,
  },
}

export default function () {
  let cursor: string | undefined
  for (let page = 0; page < 5; page++) {
    const url = cursor
      ? `${BASE_URL}/issues?cursor=${encodeURIComponent(cursor)}`
      : `${BASE_URL}/issues`

    const res = http.get(url, params)

    const success = check(res, {
      "status is 200": (r) => r.status == 200,
    })

    if (!success) break

    const { meta } = res.json() as {
      meta: {
        hasMore: boolean
        cursor?: string
      }
    }

    if (!meta.hasMore || !meta.cursor) break

    cursor = meta.cursor
  }
}
