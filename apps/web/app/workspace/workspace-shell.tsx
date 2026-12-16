import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarInset,
  SidebarProvider,
  SidebarRail,
  SidebarSeparator,
  SidebarTrigger,
} from "@workspace/ui/components/sidebar"
import { WorkspaceNav } from "./workspace-nav"
import { WorkspacePageTitle } from "./workspace-page-title"
import { WorkspaceSidebarBrand } from "./workspace-sidebar-brand"
import { WorkspaceSidebarFooter } from "./workspace-sidebar-footer"
import { WorkspaceTopbarActions } from "./workspace-topbar-actions"
import { WorkspaceTrackedRepositories } from "./workspace-tracked-repositories"

export function WorkspaceShell({ children }: { children: React.ReactNode }) {
  return (
    <SidebarProvider className="">
      <Sidebar collapsible="icon" variant="inset" className="border-2 border-r">
        <WorkspaceSidebarBrand />

        <SidebarContent>
          <SidebarGroup>
            <SidebarGroupLabel>Workspace</SidebarGroupLabel>
            <SidebarGroupContent>
              <WorkspaceNav />
            </SidebarGroupContent>
          </SidebarGroup>

          <WorkspaceTrackedRepositories />
        </SidebarContent>

        <SidebarSeparator />

        <WorkspaceSidebarFooter />
        <SidebarRail />
      </Sidebar>

      <SidebarInset className="min-h-svh bg-background">
        <header className="sticky top-0 z-10 flex h-14 items-center justify-between border-b bg-background/95 px-3 backdrop-blur md:px-5">
          <div className="flex min-w-0 items-center gap-2">
            <SidebarTrigger />
            <WorkspacePageTitle />
          </div>
          <WorkspaceTopbarActions />
        </header>
        <main className="min-h-[calc(100svh-3.5rem)]">{children}</main>
      </SidebarInset>
    </SidebarProvider>
  )
}
