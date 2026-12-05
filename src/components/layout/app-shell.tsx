"use client";

import { TooltipProvider } from "@/components/ui/tooltip";
import { useKeyboardShortcuts } from "@/hooks/use-keyboard-shortcuts";
import { useWorkspaceEvents } from "@/hooks/use-workspace-events";
import type { SafeUser, WorkspaceSummary } from "@/types";
import { Sidebar } from "@/components/layout/sidebar";
import { Topbar } from "@/components/layout/topbar";
import { CommandPalette } from "@/components/layout/command-palette";
import { ShortcutsDialog } from "@/components/layout/shortcuts-dialog";
import { CreateTaskDialog } from "@/components/tasks/create-task-dialog";
import { TaskDetailSheet } from "@/components/tasks/task-detail-sheet";

interface ProjectOption {
  id: string;
  name: string;
  color: string;
}

export function AppShell({
  user,
  workspace,
  members,
  projects,
  unreadCount,
  children,
}: {
  user: SafeUser;
  workspace: WorkspaceSummary;
  members: SafeUser[];
  projects: ProjectOption[];
  unreadCount: number;
  children: React.ReactNode;
}) {
  const { connected } = useWorkspaceEvents(user.id);
  useKeyboardShortcuts();

  return (
    <TooltipProvider>
      <div className="flex min-h-screen bg-background text-foreground">
        <Sidebar
          workspace={workspace}
          projects={projects}
          realtimeConnected={connected}
        />

        <div className="flex flex-1 flex-col min-w-0">
          <Topbar
            user={user}
            workspace={workspace}
            unreadCount={unreadCount}
          />
          <main className="flex-1 px-4 py-6 lg:px-8 max-w-[1440px] w-full mx-auto">
            {children}
          </main>
        </div>

        <CommandPalette projects={projects} members={members} />
        <ShortcutsDialog />
        <CreateTaskDialog projects={projects} members={members} />
        <TaskDetailSheet projects={projects} members={members} />
      </div>
    </TooltipProvider>
  );
}
