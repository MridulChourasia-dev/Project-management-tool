"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { format } from "date-fns";
import {
  Archive,
  ArrowLeft,
  Calendar,
  Edit3,
  Plus,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import {
  archiveProjectAction,
  deleteProjectAction,
} from "@/actions/project.actions";
import { useUIStore } from "@/stores/ui-store";
import { cn, formatDueLabel } from "@/lib/utils";
import type { ProjectSummary, TaskItem } from "@/types";
import { UserAvatar } from "@/components/shared/user-avatar";
import { PriorityDot } from "@/components/shared/priority-badge";
import {
  ProjectStatusBadge,
  TaskStatusBadge,
} from "@/components/shared/status-badge";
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
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";

export function ProjectDetailView({
  project,
  tasks,
}: {
  project: ProjectSummary;
  tasks: TaskItem[];
}) {
  const router = useRouter();
  const [editOpen, setEditOpen] = useState(false);
  const [, startTransition] = useTransition();
  const openCreateTask = useUIStore((s) => s.openCreateTask);
  const setSelectedTaskId = useUIStore((s) => s.setSelectedTaskId);

  function handleArchive() {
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

  function handleDelete() {
    startTransition(async () => {
      const res = await deleteProjectAction(project.id);
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      toast.success("Project deleted");
      router.push("/projects");
      router.refresh();
    });
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <Link
            href="/projects"
            className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="size-3.5" />
            Back to Projects
          </Link>
          <div className="flex items-center gap-3">
            <span
              className="size-3.5 rounded-sm"
              style={{ backgroundColor: project.color }}
            />
            <h2 className="text-xl font-semibold tracking-tight">
              {project.name}
            </h2>
            <ProjectStatusBadge status={project.status} />
          </div>
          {project.description && (
            <p className="text-xs text-muted-foreground max-w-2xl">
              {project.description}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            size="sm"
            onClick={() => openCreateTask({ projectId: project.id })}
          >
            <Plus className="size-3.5" />
            Add Task
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setEditOpen(true)}
          >
            <Edit3 className="size-3.5" />
            Edit
          </Button>
          <Button variant="outline" size="sm" onClick={handleArchive}>
            <Archive className="size-3.5" />
            {project.isArchived ? "Restore" : "Archive"}
          </Button>
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="outline" size="sm" className="text-red-500">
                <Trash2 className="size-3.5" />
                Delete
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Delete {project.name}?</AlertDialogTitle>
                <AlertDialogDescription>
                  This permanently deletes the project and all {tasks.length}{" "}
                  associated tasks.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction onClick={handleDelete}>
                  Delete
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </div>

      {/* Metrics & Members */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <Card className="p-4 space-y-2">
          <span className="text-xs text-muted-foreground">Progress</span>
          <div className="flex items-baseline justify-between">
            <span className="text-2xl font-bold tabular-nums">
              {project.stats.progress}%
            </span>
            <span className="text-xs text-muted-foreground">
              {project.stats.completedTasks}/{project.stats.totalTasks} done
            </span>
          </div>
          <Progress value={project.stats.progress} className="h-1.5" />
        </Card>

        <Card className="p-4 space-y-2">
          <span className="text-xs text-muted-foreground">Schedule</span>
          <div className="flex items-center gap-2 text-sm font-medium pt-1">
            <Calendar className="size-4 text-muted-foreground" />
            {project.dueDate
              ? `Due ${format(new Date(project.dueDate), "MMM d, yyyy")}`
              : "No target date"}
          </div>
          <p className="text-xs text-muted-foreground">
            {project.stats.overdueTasks > 0
              ? `${project.stats.overdueTasks} overdue tasks`
              : "All tasks on schedule"}
          </p>
        </Card>

        <Card className="p-4 space-y-2">
          <span className="text-xs text-muted-foreground">
            Project Members ({project.members.length})
          </span>
          <div className="flex flex-wrap gap-2 pt-1">
            {project.members.map((m) => (
              <div
                key={m.id}
                className="flex items-center gap-1.5 rounded-full border border-border bg-secondary/50 px-2.5 py-1 text-xs"
              >
                <UserAvatar user={m} size="xs" />
                <span>{m.name}</span>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Tasks List */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle>Project Tasks ({tasks.length})</CardTitle>
        </CardHeader>
        <CardContent>
          {tasks.length === 0 ? (
            <div className="py-10 text-center text-xs text-muted-foreground">
              No tasks in this project yet. Click &ldquo;Add Task&rdquo; to
              create one.
            </div>
          ) : (
            <div className="divide-y divide-border/60">
              {tasks.map((task) => {
                const due = formatDueLabel(task.dueDate, task.status);
                return (
                  <button
                    key={task.id}
                    type="button"
                    onClick={() => setSelectedTaskId(task.id)}
                    className="flex w-full items-center justify-between gap-3 py-3 px-2 rounded-lg text-left transition-colors hover:bg-accent/60 cursor-pointer"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <PriorityDot priority={task.priority} />
                      <div className="min-w-0">
                        <p className="text-xs font-medium truncate">
                          {task.title}
                        </p>
                        {task.description && (
                          <p className="text-[11px] text-muted-foreground truncate">
                            {task.description}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      <TaskStatusBadge status={task.status} />
                      <span
                        className={cn(
                          "text-[11px] tabular-nums",
                          due.isLate ? "text-red-500" : "text-muted-foreground"
                        )}
                      >
                        {due.label}
                      </span>
                      <span className="text-[11px] text-muted-foreground tabular-nums">
                        {task.estimatedHours ?? 0}h
                      </span>
                      {task.assignee && (
                        <UserAvatar user={task.assignee} size="xs" />
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      <ProjectFormDialog
        open={editOpen}
        onOpenChange={setEditOpen}
        project={project}
      />
    </div>
  );
}
