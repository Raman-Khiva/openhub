import { BellIcon, PlusIcon } from "lucide-react"
import { Button } from "@workspace/ui/components/button"

export function WorkspaceTopbarActions() {
  return (
    <div className="flex items-center gap-2">
      <Button size="sm" variant="outline" className="hidden sm:inline-flex">
        <PlusIcon />
        Add source
      </Button>
      <Button size="icon-sm" variant="ghost" aria-label="Notifications">
        <BellIcon />
      </Button>
    </div>
  )
}
