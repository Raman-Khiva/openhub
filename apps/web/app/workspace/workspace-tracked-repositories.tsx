import { FolderGit2Icon } from "lucide-react"
import {
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@workspace/ui/components/sidebar"

const integrations = [
  { id: "open-hub/web", health: "Healthy" },
  { id: "open-hub/api", health: "Healthy" },
  { id: "open-hub/ranking", health: "Attention" },
]

export function WorkspaceTrackedRepositories() {
  return (
    <SidebarGroup>
      <SidebarGroupLabel>Tracked Repositories</SidebarGroupLabel>
      <SidebarGroupContent>
        <SidebarMenu>
          {integrations.map((repo) => (
            <SidebarMenuItem key={repo.id}>
              <SidebarMenuButton tooltip={repo.id}>
                <FolderGit2Icon />
                <span className="truncate">{repo.id}</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
          ))}
        </SidebarMenu>
      </SidebarGroupContent>
    </SidebarGroup>
  )
}
