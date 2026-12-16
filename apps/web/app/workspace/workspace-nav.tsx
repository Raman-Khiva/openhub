"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import {
  BriefcaseBusinessIcon,
  CompassIcon,
  FolderGit2Icon,
} from "lucide-react"
import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@workspace/ui/components/sidebar"

const primaryNavigation = [
  { href: "/workspace", label: "Issue Feed", icon: CompassIcon },
  {
    href: "/workspace/contributions",
    label: "My Contributions",
    icon: BriefcaseBusinessIcon,
  },
  {
    href: "/workspace/organizations",
    label: "Repositories",
    icon: FolderGit2Icon,
  },
]

export function WorkspaceNav() {
  const pathname = usePathname()

  return (
    <SidebarMenu>
      {primaryNavigation.map((item) => {
        const isActive = pathname === item.href
        return (
          <SidebarMenuItem key={item.href}>
            <SidebarMenuButton
              isActive={isActive}
              render={<Link href={item.href} />}
              tooltip={item.label}
            >
              <item.icon />
              <span>{item.label}</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        )
      })}
    </SidebarMenu>
  )
}
