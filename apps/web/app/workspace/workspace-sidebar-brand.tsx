import { SidebarHeader } from "@workspace/ui/components/sidebar"

export function WorkspaceSidebarBrand() {
  return (
    <SidebarHeader>
      <div className="flex items-center justify-between rounded-lg border bg-sidebar-accent/30 px-2.5 py-2 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:border-0 group-data-[collapsible=icon]:bg-transparent group-data-[collapsible=icon]:p-0">
        <div className="flex min-w-0 items-center gap-2 group-data-[collapsible=icon]:w-full group-data-[collapsible=icon]:justify-center">
          <span
            title="Open Hub Workspace"
            className="inline-flex size-8 shrink-0 items-center justify-center rounded-md bg-primary text-xs font-semibold text-primary-foreground"
          >
            OH
          </span>
          <div className="min-w-0 group-data-[collapsible=icon]:hidden">
            <p className="truncate text-sm font-medium">Open Hub Workspace</p>
            <p className="truncate text-xs text-sidebar-foreground/70">
              Contributor cockpit
            </p>
          </div>
        </div>
      </div>
    </SidebarHeader>
  )
}
