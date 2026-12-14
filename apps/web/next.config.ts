import type { NextConfig } from "next"

const nextConfig: NextConfig = {
  transpilePackages: ["@workspace/ui"],
  output: "standalone",
  images: {
    unoptimized: true,
  },
  outputFileTracingExcludes: {
    "/*": [
      "../../node_modules/.pnpm/sharp@*/**/*",
      "../../node_modules/.pnpm/@img+sharp-*/**/*",
    ],
  },
}

export default nextConfig
