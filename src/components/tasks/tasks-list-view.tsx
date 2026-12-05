"use client";

import { useCallback, useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  ChevronLeft,
  ChevronRight,
  Clock,
  FilterX,
  MessageSquare,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import type { TaskPriority, TaskStatus } from "@prisma/client";
import { deleteTaskAction } from "@/actions/task.actions";
import { useUIStore } from "@/stores/ui-store";
import { cn, formatDueLabel } from "@/lib/utils";
import type { SafeUser, TaskItem } from "@/types";
import { PriorityDot } from "@/components/shared/priority-badge";
import { TaskStatusBadge } from "@/components/shared/status-badge";
import { UserAvatar } from "@/components/shared/user-avatar";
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
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";

interface ProjectOption {
  id: string;
  name: string;
  color: string;
}

export function TasksListView({
  initialData,
  members,
  projects,
}: {
  initialData: {
    items: TaskItem[];
    total: number;
    page: number;
    pageSize: number;
    totalPages: number;
  };
  members: SafeUser[];
  projects: ProjectOption[];
}) {
  const router = useRouter();
  const [data, setData] = useState(initialData);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<"ALL" | TaskStatus>("ALL");
  const [priority, setPriority] = useState<"ALL" | TaskPriority>("ALL");
  const [assigneeId, setAssigneeId] = useState("ALL");
  const [projectId, setProjectId] = useState("ALL");
  const [overdueOnly, setOverdueOnly] = useState(false);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<TaskItem | null>(null);
  const [, startTransition] = useTransition();

  const openCreateTask = useUIStore((s) => s.openCreateTask);
  const setSelectedTaskId = useUIStore((s) => s.setSelectedTaskId);

  const fetchFiltered = useCallback(
    async (targetPage = page) => {
      setLoading(true);
      try {
        const params = new URLSearchParams({
          page: String(targetPage),
          pageSize: "12",
          status,
          priority,
          assigneeId,
          projectId,
          overdueOnly: String(overdueOnly),
        });
        if (search.trim()) params.set("search", search.trim());

        const res = await fetch(`/api/tasks?${params.toString()}`, {
          cache: "no-store",
        });
        if (res.ok) {
          const json = await res.json();
          setData(json);
        }
      } finally {
        setLoading(false);
      }
    },
    [page, status, priority, assigneeId, projectId, overdueOnly, search]
  );

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchFiltered(page);
    }, 150);
    return () => clearTimeout(timer);
  }, [fetchFiltered, page]);

  useEffect(() => {
    setData(initialData);
  }, [initialData]);

  function resetAll() {
    setSearch("");
    setStatus("ALL");
    setPriority("ALL");
    setAssigneeId("ALL");
    setProjectId("ALL");
    setOverdueOnly(false);
    setPage(1);
  }

  function handleDelete() {
    if (!deleteTarget) return;
    const target = deleteTarget;
    setDeleteTarget(null);
    startTransition(async () => {
      const res = await deleteTaskAction(target.id);
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      toast.success("Task deleted");
      await fetchFiltered(page);
      router.refresh();
    });
  }

  return (
    <div className="space-y-5">
      {/* Filter Toolbar */}
      <Card className="p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative flex-1 max-w-sm">
            <Search className="pointer-events-none absolute top-2.5 left-3 size-4 text-muted-foreground" />
            <Input
              placeholder="Search tasks by title or description..."
              className="pl-9"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Select
              value={status}
              onValueChange={(v) => {
                setStatus(v as "ALL" | TaskStatus);
                setPage(1);
              }}
            >
              <SelectTrigger className="h-9 w-32 text-xs">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All Statuses</SelectItem>
                <SelectItem value="TODO">To Do</SelectItem>
                <SelectItem value="IN_PROGRESS">In Progress</SelectItem>
                <SelectItem value="REVIEW">Review</SelectItem>
                <SelectItem value="DONE">Done</SelectItem>
              </SelectContent>
            </Select>

            <Select
              value={priority}
              onValueChange={(v) => {
                setPriority(v as "ALL" | TaskPriority);
                setPage(1);
              }}
            >
              <SelectTrigger className="h-9 w-32 text-xs">
                <SelectValue placeholder="Priority" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All Priorities</SelectItem>
                <SelectItem value="URGENT">Urgent</SelectItem>
                <SelectItem value="HIGH">High</SelectItem>
                <SelectItem value="MEDIUM">Medium</SelectItem>
                <SelectItem value="LOW">Low</SelectItem>
              </SelectContent>
            </Select>

            <Select
              value={assigneeId}
              onValueChange={(v) => {
                setAssigneeId(v);
                setPage(1);
              }}
            >
              <SelectTrigger className="h-9 w-32 text-xs">
                <SelectValue placeholder="Assignee" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All Members</SelectItem>
                <SelectItem value="UNASSIGNED">Unassigned</SelectItem>
                {members.map((m) => (
                  <SelectItem key={m.id} value={m.id}>
                    {m.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select
              value={projectId}
              onValueChange={(v) => {
                setProjectId(v);
                setPage(1);
              }}
            >
              <SelectTrigger className="h-9 w-36 text-xs">
                <SelectValue placeholder="Project" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All Projects</SelectItem>
                {projects.map((p) => (
                  <SelectItem key={p.id} value={p.id}>
                    {p.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <div className="flex items-center gap-2 rounded-lg border border-border px-2.5 py-1.5">
              <Switch
                id="overdue-switch"
                checked={overdueOnly}
                onCheckedChange={(v) => {
                  setOverdueOnly(v);
                  setPage(1);
                }}
              />
              <Label htmlFor="overdue-switch" className="cursor-pointer">
                Overdue
              </Label>
            </div>

            <Button variant="ghost" size="sm" onClick={resetAll}>
              <FilterX className="size-3.5" />
              Reset
            </Button>

            <Button size="sm" onClick={() => openCreateTask()}>
              <Plus className="size-3.5" />
              New Task
            </Button>
          </div>
        </div>
      </Card>

      {/* Tasks Table */}
      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-border bg-secondary/40 text-[11px] font-medium text-muted-foreground">
                <th className="py-2.5 px-4">Task</th>
                <th className="py-2.5 px-3">Project</th>
                <th className="py-2.5 px-3">Status</th>
                <th className="py-2.5 px-3">Assignee</th>
                <th className="py-2.5 px-3">Due</th>
                <th className="py-2.5 px-3">Est.</th>
                <th className="py-2.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className={cn("divide-y divide-border/60", loading && "opacity-60")}>
              {data.items.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="py-12 text-center text-xs text-muted-foreground"
                  >
                    No tasks match your current filters.
                  </td>
                </tr>
              ) : (
                data.items.map((task) => {
                  const due = formatDueLabel(task.dueDate, task.status);
                  return (
                    <tr
                      key={task.id}
                      onClick={() => setSelectedTaskId(task.id)}
                      className="transition-colors hover:bg-accent/50 cursor-pointer"
                    >
                      <td className="py-3 px-4 max-w-md">
                        <div className="flex items-start gap-2.5">
                          <PriorityDot
                            priority={task.priority}
                            className="mt-1.5"
                          />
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
                      </td>

                      <td className="py-3 px-3">
                        <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                          <span
                            className="size-2 rounded-full"
                            style={{ backgroundColor: task.project.color }}
                          />
                          {task.project.name}
                        </span>
                      </td>

                      <td className="py-3 px-3">
                        <TaskStatusBadge status={task.status} />
                      </td>

                      <td className="py-3 px-3">
                        {task.assignee ? (
                          <div className="flex items-center gap-2 text-xs">
                            <UserAvatar user={task.assignee} size="xs" />
                            <span>{task.assignee.name}</span>
                          </div>
                        ) : (
                          <span className="text-xs text-muted-foreground">
                            Unassigned
                          </span>
                        )}
                      </td>

                      <td className="py-3 px-3">
                        <span
                          className={cn(
                            "text-xs tabular-nums",
                            due.isLate
                              ? "text-red-500 font-medium"
                              : "text-muted-foreground"
                          )}
                        >
                          {due.label}
                        </span>
                      </td>

                      <td className="py-3 px-3">
                        <span className="inline-flex items-center gap-1 text-xs text-muted-foreground tabular-nums">
                          <Clock className="size-3" />
                          {task.estimatedHours ?? 0}h
                        </span>
                      </td>

                      <td
                        className="py-3 px-4 text-right"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="inline-flex items-center gap-1">
                          {(task._count?.comments ?? 0) > 0 && (
                            <span className="inline-flex items-center gap-1 mr-2 text-[11px] text-muted-foreground">
                              <MessageSquare className="size-3" />
                              {task._count?.comments}
                            </span>
                          )}
                          <Button
                            variant="ghost"
                            size="icon"
                            className="size-7 text-muted-foreground hover:text-red-500"
                            onClick={() => setDeleteTarget(task)}
                          >
                            <Trash2 className="size-3.5" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="flex items-center justify-between border-t border-border px-4 py-3 text-xs text-muted-foreground">
          <span>
            Showing {data.items.length} of {data.total} tasks
          </span>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              className="h-7 px-2"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              <ChevronLeft className="size-3.5" />
              Prev
            </Button>
            <span className="tabular-nums">
              Page {data.page} of {data.totalPages}
            </span>
            <Button
              variant="outline"
              size="sm"
              className="h-7 px-2"
              disabled={page >= data.totalPages}
              onClick={() => setPage((p) => Math.min(data.totalPages, p + 1))}
            >
              Next
              <ChevronRight className="size-3.5" />
            </Button>
          </div>
        </div>
      </Card>

      <AlertDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete task?</AlertDialogTitle>
            <AlertDialogDescription>
              This permanently removes &ldquo;{deleteTarget?.title}&rdquo;.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete}>Delete</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
