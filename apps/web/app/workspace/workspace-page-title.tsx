"use client"

import { usePathname } from "next/navigation"

function pageTitle(pathname: string) {
  if (pathname === "/workspace/contributions") return "My Contributions"
  if (pathname === "/workspace/organizations") return "Repositories"
  return "Issue Feed"
}

export function WorkspacePageTitle() {
  const pathname = usePathname()

  return (
    <span className="truncate text-sm font-medium md:text-base">
      {pageTitle(pathname)}
    </span>
  )
}
