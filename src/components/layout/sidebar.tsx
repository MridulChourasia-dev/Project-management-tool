"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Calendar,
  ChevronLeft,
  ChevronRight,
  FolderKanban,
  Kanban,
  LayoutDashboard,
  ListTodo,
  Settings,
  Users,
} from "lucide-react";
import { useUIStore } from "@/stores/ui-store";
import { cn } from "@/lib/utils";
import type { WorkspaceSummary } from "@/types";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";

interface ProjectLink {
  id: string;
  name: string;
  color: string;
}

const NAV_ITEMS = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/board", label: "Board", icon: Kanban },
  { href: "/tasks", label: "Tasks", icon: ListTodo },
  { href: "/projects", label: "Projects", icon: FolderKanban },
  { href: "/calendar", label: "Calendar", icon: Calendar },
  { href: "/team", label: "Team", icon: Users },
  { href: "/settings", label: "Settings", icon: Settings },
];

function SidebarContent({
  workspace,
  projects,
  collapsed,
  realtimeConnected,
  onNavigate,
}: {
  workspace: WorkspaceSummary;
  projects: ProjectLink[];
  collapsed: boolean;
  realtimeConnected: boolean;
  onNavigate?: () => void;
}) {
  const pathname = usePathname();
  const toggleSidebar = useUIStore((s) => s.toggleSidebar);

  return (
    <div className="flex h-full flex-col bg-card">
      <div
        className={cn(
          "flex h-14 items-center border-b border-border px-3",
          collapsed ? "justify-center" : "justify-between"
        )}
      >
        <Link
          href="/dashboard"
          onClick={onNavigate}
          className="flex items-center gap-2.5 min-w-0"
        >
          <div className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              className="size-4"
            >
              <path d="M5 7h14M5 12h9M5 17h12" />
            </svg>
          </div>
          {!collapsed && (
            <div className="min-w-0">
              <p className="text-sm font-semibold tracking-tight truncate">
                TeamFlow
              </p>
              <p className="text-[10px] text-muted-foreground truncate">
                {workspace.name}
              </p>
            </div>
          )}
        </Link>

        {!collapsed && (
          <Button
            variant="ghost"
            size="icon"
            className="hidden lg:inline-flex size-7 text-muted-foreground"
            onClick={toggleSidebar}
            title="Collapse sidebar"
          >
            <ChevronLeft className="size-4" />
          </Button>
        )}
      </div>

      {collapsed && (
        <div className="flex justify-center py-2 border-b border-border">
          <Button
            variant="ghost"
            size="icon"
            className="size-7 text-muted-foreground"
            onClick={toggleSidebar}
            title="Expand sidebar"
          >
            <ChevronRight className="size-4" />
          </Button>
        </div>
      )}

      <ScrollArea className="flex-1 px-2.5 py-3">
        <nav className="space-y-1">
          {NAV_ITEMS.map((item) => {
            const active =
              pathname === item.href ||
              (item.href !== "/dashboard" &&
                pathname.startsWith(`${item.href}/`));
            const Icon = item.icon;

            const linkEl = (
              <Link
                key={item.href}
                href={item.href}
                onClick={onNavigate}
                className={cn(
                  "flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium transition-colors",
                  collapsed && "justify-center px-2",
                  active
                    ? "bg-primary/12 text-primary"
                    : "text-muted-foreground hover:bg-accent hover:text-foreground"
                )}
              >
                <Icon className="size-4 shrink-0" />
                {!collapsed && <span>{item.label}</span>}
              </Link>
            );

            if (collapsed) {
              return (
                <Tooltip key={item.href}>
                  <TooltipTrigger asChild>{linkEl}</TooltipTrigger>
                  <TooltipContent side="right">{item.label}</TooltipContent>
                </Tooltip>
              );
            }

            return linkEl;
          })}
        </nav>

        {!collapsed && projects.length > 0 && (
          <div className="mt-6">
            <div className="px-2.5 pb-1.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              Active Projects
            </div>
            <div className="space-y-0.5">
              {projects.slice(0, 6).map((project) => {
                const active = pathname === `/projects/${project.id}`;
                return (
                  <Link
                    key={project.id}
                    href={`/projects/${project.id}`}
                    onClick={onNavigate}
                    className={cn(
                      "flex items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-xs transition-colors",
                      active
                        ? "bg-accent text-foreground font-medium"
                        : "text-muted-foreground hover:bg-accent/60 hover:text-foreground"
                    )}
                  >
                    <span
                      className="size-2 shrink-0 rounded-full"
                      style={{ backgroundColor: project.color }}
                    />
                    <span className="truncate">{project.name}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        )}
      </ScrollArea>

      <div className="border-t border-border p-3">
        <div
          className={cn(
            "flex items-center gap-2 text-[11px] text-muted-foreground",
            collapsed && "justify-center"
          )}
        >
          <span
            className={cn(
              "size-2 shrink-0 rounded-full",
              realtimeConnected ? "bg-emerald-500" : "bg-amber-500"
            )}
          />
          {!collapsed && (
            <span className="truncate">
              {realtimeConnected ? "Live sync active" : "Reconnecting..."}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

export function Sidebar({
  workspace,
  projects,
  realtimeConnected,
}: {
  workspace: WorkspaceSummary;
  projects: ProjectLink[];
  realtimeConnected: boolean;
}) {
  const collapsed = useUIStore((s) => s.sidebarCollapsed);
  const mobileNavOpen = useUIStore((s) => s.mobileNavOpen);
  const setMobileNavOpen = useUIStore((s) => s.setMobileNavOpen);

  return (
    <>
      <aside
        className={cn(
          "hidden lg:block shrink-0 border-r border-border transition-all duration-200",
          collapsed ? "w-16" : "w-60"
        )}
      >
        <div className="sticky top-0 h-screen">
          <SidebarContent
            workspace={workspace}
            projects={projects}
            collapsed={collapsed}
            realtimeConnected={realtimeConnected}
          />
        </div>
      </aside>

      <Sheet open={mobileNavOpen} onOpenChange={setMobileNavOpen}>
        <SheetContent side="left" className="p-0 w-64">
          <SheetTitle className="sr-only">Navigation</SheetTitle>
          <SidebarContent
            workspace={workspace}
            projects={projects}
            collapsed={false}
            realtimeConnected={realtimeConnected}
            onNavigate={() => setMobileNavOpen(false)}
          />
        </SheetContent>
      </Sheet>
    </>
  );
}
