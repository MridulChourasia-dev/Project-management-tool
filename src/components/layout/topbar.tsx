"use client";

import { usePathname, useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import {
  Keyboard,
  LogOut,
  Menu,
  Moon,
  Plus,
  Search,
  Settings,
  Sun,
} from "lucide-react";
import { logoutAction } from "@/actions/auth.actions";
import { useUIStore } from "@/stores/ui-store";
import type { SafeUser, WorkspaceSummary } from "@/types";
import { UserAvatar } from "@/components/shared/user-avatar";
import { NotificationCenter } from "@/components/layout/notification-center";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const PAGE_TITLES: Record<string, string> = {
  "/dashboard": "Dashboard",
  "/board": "Kanban Board",
  "/tasks": "Tasks",
  "/projects": "Projects",
  "/calendar": "Calendar",
  "/team": "Team",
  "/settings": "Settings",
};

export function Topbar({
  user,
  workspace,
  unreadCount,
}: {
  user: SafeUser;
  workspace: WorkspaceSummary;
  unreadCount: number;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { theme, setTheme } = useTheme();
  const setMobileNavOpen = useUIStore((s) => s.setMobileNavOpen);
  const setCommandOpen = useUIStore((s) => s.setCommandOpen);
  const setShortcutsOpen = useUIStore((s) => s.setShortcutsOpen);
  const openCreateTask = useUIStore((s) => s.openCreateTask);

  const pageTitle =
    PAGE_TITLES[pathname] ??
    (pathname.startsWith("/projects/") ? "Project Details" : "TeamFlow");

  return (
    <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b border-border bg-background/85 px-4 backdrop-blur-md lg:px-6">
      <div className="flex items-center gap-3 min-w-0">
        <Button
          variant="ghost"
          size="icon"
          className="lg:hidden size-8"
          onClick={() => setMobileNavOpen(true)}
          aria-label="Open navigation"
        >
          <Menu className="size-4" />
        </Button>

        <div className="flex items-center gap-2 min-w-0">
          <h1 className="text-sm font-semibold tracking-tight truncate">
            {pageTitle}
          </h1>
          <span className="hidden sm:inline-flex rounded-md border border-border bg-secondary px-2 py-0.5 text-[11px] text-muted-foreground">
            {workspace.name}
          </span>
        </div>
      </div>

      <div className="flex items-center gap-1.5 sm:gap-2">
        <Button
          variant="outline"
          size="sm"
          className="hidden md:flex h-8 w-56 justify-between text-xs text-muted-foreground font-normal"
          onClick={() => setCommandOpen(true)}
        >
          <span className="flex items-center gap-2">
            <Search className="size-3.5" />
            Search tasks & projects...
          </span>
          <kbd className="rounded border border-border bg-secondary px-1.5 py-0.5 text-[10px]">
            ⌘K
          </kbd>
        </Button>

        <Button
          variant="ghost"
          size="icon"
          className="md:hidden size-8"
          onClick={() => setCommandOpen(true)}
          aria-label="Search"
        >
          <Search className="size-4" />
        </Button>

        <Button
          size="sm"
          className="h-8 gap-1.5 text-xs"
          onClick={() => openCreateTask()}
        >
          <Plus className="size-3.5" />
          <span className="hidden sm:inline">New Task</span>
        </Button>

        <NotificationCenter initialUnreadCount={unreadCount} />

        <Button
          variant="ghost"
          size="icon"
          className="size-8"
          onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
          aria-label="Toggle theme"
          title="Toggle light/dark theme"
        >
          <Sun className="size-4 rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0" />
          <Moon className="absolute size-4 rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100" />
        </Button>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              className="flex items-center gap-2 rounded-full p-0.5 transition-opacity hover:opacity-85 focus:outline-none focus:ring-2 focus:ring-ring cursor-pointer"
            >
              <UserAvatar user={user} size="sm" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-52">
            <DropdownMenuLabel className="font-normal">
              <div className="flex flex-col space-y-0.5">
                <p className="text-xs font-semibold text-foreground">
                  {user.name}
                </p>
                <p className="text-[11px] text-muted-foreground truncate">
                  {user.email}
                </p>
              </div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => router.push("/settings")}>
              <Settings className="size-3.5" />
              Settings
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => setShortcutsOpen(true)}>
              <Keyboard className="size-3.5" />
              Keyboard shortcuts
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              variant="destructive"
              onClick={() => logoutAction()}
            >
              <LogOut className="size-3.5" />
              Sign out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
