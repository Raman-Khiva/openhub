import { Avatar, AvatarFallback } from "@workspace/ui/components/avatar"
import { Badge } from "@workspace/ui/components/badge"
import { SidebarFooter } from "@workspace/ui/components/sidebar"

export function WorkspaceSidebarFooter() {
  return (
    <SidebarFooter>
      <div className="group-data-[collapsible=icon]:hidden">
        <p className="px-2 text-xs text-sidebar-foreground/70">Status</p>
        <div className="mt-1 flex flex-wrap gap-1 px-2">
          <Badge size="sm" variant="success">
            2 synced
          </Badge>
          <Badge size="sm" variant="warning">
            1 needs review
          </Badge>
        </div>
      </div>
      <div
        title="Raman — Contributor"
        className="flex items-center gap-2 rounded-lg border bg-sidebar-accent/30 p-2 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:border-0 group-data-[collapsible=icon]:bg-transparent group-data-[collapsible=icon]:p-0"
      >
        <Avatar className="size-7 shrink-0">
          <AvatarFallback className="bg-info/15 text-[10px] text-info-foreground">
            RH
          </AvatarFallback>
        </Avatar>
        <div className="min-w-0 group-data-[collapsible=icon]:hidden">
          <p className="truncate text-xs">Raman</p>
          <p className="truncate text-xs text-sidebar-foreground/70">
            Contributor
          </p>
        </div>
      </div>
    </SidebarFooter>
  )
}
