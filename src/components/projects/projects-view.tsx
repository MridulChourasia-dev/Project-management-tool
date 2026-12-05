"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { format } from "date-fns";
import {
  Archive,
  ArchiveRestore,
  Calendar,
  Edit3,
  FolderKanban,
  MoreHorizontal,
  Plus,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import {
  archiveProjectAction,
  deleteProjectAction,
} from "@/actions/project.actions";
import type { ProjectSummary } from "@/types";
import { UserAvatar } from "@/components/shared/user-avatar";
import { ProjectStatusBadge } from "@/components/shared/status-badge";
import { ProjectFormDialog } from "@/components/projects/project-form-dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";

export function ProjectsView({ projects }: { projects: ProjectSummary[] }) {
  const router = useRouter();
  const [tab, setTab] = useState<"active" | "archived">("active");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<ProjectSummary | null>(
    null
  );
  const [deleteTarget, setDeleteTarget] = useState<ProjectSummary | null>(null);
  const [, startTransition] = useTransition();

  const filtered = projects.filter((p) =>
    tab === "archived" ? p.isArchived : !p.isArchived
  );

  function handleArchiveToggle(project: ProjectSummary) {
    startTransition(async () => {
      const res = await archiveProjectAction(project.id, !project.isArchived);
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      toast.success(
        project.isArchived ? "Project restored" : "Project archived"
      );
      router.refresh();
    });
  }

  function handleDeleteConfirm() {
    if (!deleteTarget) return;
    const target = deleteTarget;
    setDeleteTarget(null);
    startTransition(async () => {
      const res = await deleteProjectAction(target.id);
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      toast.success("Project deleted");
      router.refresh();
    });
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Tabs
          value={tab}
          onValueChange={(v) => setTab(v as "active" | "archived")}
        >
          <TabsList>
            <TabsTrigger value="active">
              Active ({projects.filter((p) => !p.isArchived).length})
            </TabsTrigger>
            <TabsTrigger value="archived">
              Archived ({projects.filter((p) => p.isArchived).length})
            </TabsTrigger>
          </TabsList>
        </Tabs>

        <Button
          size="sm"
          onClick={() => {
            setEditingProject(null);
            setDialogOpen(true);
          }}
        >
          <Plus className="size-4" />
          New Project
        </Button>
      </div>

      {filtered.length === 0 ? (
        <Card className="p-12 text-center">
          <FolderKanban className="mx-auto size-8 text-muted-foreground/60 mb-3" />
          <p className="text-sm font-medium">
            {tab === "archived"
              ? "No archived projects"
              : "No active projects yet"}
          </p>
          <p className="text-xs text-muted-foreground mt-1 mb-4">
            {tab === "archived"
              ? "Archived projects will appear here."
              : "Create your first project to organize tasks and deadlines."}
          </p>
          {tab === "active" && (
            <Button
              size="sm"
              onClick={() => {
                setEditingProject(null);
                setDialogOpen(true);
              }}
            >
              Create Project
            </Button>
          )}
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((project) => (
            <Card
              key={project.id}
              className="group flex flex-col justify-between transition-colors hover:border-primary/40"
            >
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between gap-2">
                  <Link
                    href={`/projects/${project.id}`}
                    className="flex items-center gap-2.5 min-w-0"
                  >
                    <span
                      className="size-3 shrink-0 rounded-sm"
                      style={{ backgroundColor: project.color }}
                    />
                    <CardTitle className="truncate hover:text-primary transition-colors">
                      {project.name}
                    </CardTitle>
                  </Link>

                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon" className="size-7">
                        <MoreHorizontal className="size-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem
                        onClick={() => {
                          setEditingProject(project);
                          setDialogOpen(true);
                        }}
                      >
                        <Edit3 className="size-3.5" />
                        Edit project
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        onClick={() => handleArchiveToggle(project)}
                      >
                        {project.isArchived ? (
                          <>
                            <ArchiveRestore className="size-3.5" />
                            Restore project
                          </>
                        ) : (
                          <>
                            <Archive className="size-3.5" />
                            Archive project
                          </>
                        )}
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem
                        variant="destructive"
                        onClick={() => setDeleteTarget(project)}
                      >
                        <Trash2 className="size-3.5" />
                        Delete project
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>

                <p className="text-xs text-muted-foreground line-clamp-2 pt-1 min-h-[32px]">
                  {project.description || "No description provided."}
                </p>
              </CardHeader>

              <CardContent className="space-y-4">
                <div className="flex items-center justify-between">
                  <ProjectStatusBadge status={project.status} />
                  {project.dueDate && (
                    <span className="flex items-center gap-1 text-[11px] text-muted-foreground">
                      <Calendar className="size-3" />
                      Due {format(new Date(project.dueDate), "MMM d")}
                    </span>
                  )}
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-muted-foreground">
                      {project.stats.completedTasks}/{project.stats.totalTasks}{" "}
                      tasks done
                      {project.stats.overdueTasks > 0 && (
                        <span className="text-red-500">
                          {" "}
                          · {project.stats.overdueTasks} late
                        </span>
                      )}
                    </span>
                    <span className="font-semibold tabular-nums">
                      {project.stats.progress}%
                    </span>
                  </div>
                  <Progress value={project.stats.progress} className="h-1.5" />
                </div>

                <div className="flex items-center justify-between pt-1 border-t border-border/60">
                  <div className="flex -space-x-1.5">
                    {project.members.map((m) => (
                      <UserAvatar key={m.id} user={m} size="xs" />
                    ))}
                  </div>
                  <Link
                    href={`/projects/${project.id}`}
                    className="text-xs font-medium text-primary hover:underline"
                  >
                    Open details →
                  </Link>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <ProjectFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        project={editingProject}
      />

      <AlertDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete project permanently?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete &ldquo;{deleteTarget?.name}&rdquo;
              and all {deleteTarget?.stats.totalTasks ?? 0} tasks inside it.
              This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteConfirm}>
              Delete Project
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
