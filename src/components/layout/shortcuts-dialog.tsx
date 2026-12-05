"use client";

import { useUIStore } from "@/stores/ui-store";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

const SHORTCUTS = [
  { keys: ["⌘", "K"], description: "Open command palette & search" },
  { keys: ["C"], description: "Create a new task" },
  { keys: ["G", "D"], description: "Go to Dashboard" },
  { keys: ["G", "B"], description: "Go to Kanban Board" },
  { keys: ["G", "T"], description: "Go to Tasks list" },
  { keys: ["G", "P"], description: "Go to Projects" },
  { keys: ["G", "C"], description: "Go to Calendar" },
  { keys: ["G", "M"], description: "Go to Team" },
  { keys: ["?"], description: "Show keyboard shortcuts" },
];

export function ShortcutsDialog() {
  const open = useUIStore((s) => s.shortcutsOpen);
  const setOpen = useUIStore((s) => s.setShortcutsOpen);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Keyboard Shortcuts</DialogTitle>
          <DialogDescription>
            Navigate and manage tasks without leaving your keyboard.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-2 pt-1">
          {SHORTCUTS.map((s) => (
            <div
              key={s.description}
              className="flex items-center justify-between rounded-lg border border-border/60 bg-secondary/30 px-3 py-2 text-xs"
            >
              <span className="text-foreground/90">{s.description}</span>
              <div className="flex items-center gap-1">
                {s.keys.map((k) => (
                  <kbd
                    key={k}
                    className="rounded border border-border bg-card px-1.5 py-0.5 text-[11px] font-medium text-muted-foreground"
                  >
                    {k}
                  </kbd>
                ))}
              </div>
            </div>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}
