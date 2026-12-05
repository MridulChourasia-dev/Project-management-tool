"use client";

import { useCallback, useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { format } from "date-fns";
import {
  CalendarIcon,
  Clock,
  Loader2,
  MessageSquare,
  Send,
  Trash2,
  Activity,
} from "lucide-react";
import { toast } from "sonner";
import type { TaskPriority, TaskStatus } from "@prisma/client";
import {
  addTaskCommentAction,
  deleteTaskAction,
  updateTaskAction,
} from "@/actions/task.actions";
import { useUIStore } from "@/stores/ui-store";
import { cn, formatDueLabel, formatRelativeTime } from "@/lib/utils";
import type {
  SafeUser,
  TaskActivityItem,
  TaskCommentItem,
  TaskItem,
} from "@/types";
import { UserAvatar } from "@/components/shared/user-avatar";
import { PriorityBadge } from "@/components/shared/priority-badge";
import { TaskStatusBadge } from "@/components/shared/status-badge";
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
import { Calendar } from "@/components/ui/calendar";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";

interface ProjectOption {
  id: string;
  name: string;
  color: string;
}

export function TaskDetailSheet({
  projects,
  members,
}: {
  projects: ProjectOption[];
  members: SafeUser[];
}) {
  const router = useRouter();
  const selectedTaskId = useUIStore((s) => s.selectedTaskId);
  const setSelectedTaskId = useUIStore((s) => s.setSelectedTaskId);

  const [loading, setLoading] = useState(false);
  const [task, setTask] = useState<TaskItem | null>(null);
  const [comments, setComments] = useState<TaskCommentItem[]>([]);
  const [activities, setActivities] = useState<TaskActivityItem[]>([]);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [estimatedHours, setEstimatedHours] = useState("2");
  const [commentText, setCommentText] = useState("");
  const [isPending, startTransition] = useTransition();

  const loadDetail = useCallback(async (id: string) => {
    setLoading(true);
    try {
      const res = await fetch(`/api/tasks/${id}`, { cache: "no-store" });
      if (!res.ok) {
        toast.error("Could not load task details");
        setSelectedTaskId(null);
        return;
      }
      const data = (await res.json()) as {
        task: TaskItem;
        comments: TaskCommentItem[];
        activities: TaskActivityItem[];
      };
      setTask(data.task);
      setComments(data.comments);
      setActivities(data.activities);
      setTitle(data.task.title);
      setDescription(data.task.description ?? "");
      setEstimatedHours(String(data.task.estimatedHours ?? 2));
    } catch {
      toast.error("Failed to fetch task");
    } finally {
      setLoading(false);
    }
  }, [setSelectedTaskId]);

  useEffect(() => {
    if (selectedTaskId) {
      loadDetail(selectedTaskId);
    } else {
      setTask(null);
    }
  }, [selectedTaskId, loadDetail]);

  function handleFieldUpdate(patch: Record<string, unknown>) {
    if (!task) return;
    startTransition(async () => {
      const res = await updateTaskAction({ id: task.id, ...patch });
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      await loadDetail(task.id);
      router.refresh();
    });
  }

  function handleSaveDetails() {
    if (!task) return;
    handleFieldUpdate({
      title: title.trim(),
      description: description.trim(),
      estimatedHours: Number(estimatedHours) || 1,
    });
    toast.success("Task updated");
  }

  function handleAddComment(e: React.FormEvent) {
    e.preventDefault();
    if (!task || !commentText.trim()) return;
    const text = commentText.trim();
    startTransition(async () => {
      const res = await addTaskCommentAction({ taskId: task.id, content: text });
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      setCommentText("");
      await loadDetail(task.id);
      router.refresh();
    });
  }

  function handleDeleteTask() {
    if (!task) return;
    startTransition(async () => {
      const res = await deleteTaskAction(task.id);
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      toast.success("Task deleted");
      setSelectedTaskId(null);
      router.refresh();
    });
  }

  const dueInfo = task
    ? formatDueLabel(task.dueDate, task.status)
    : { label: "", isLate: false, isDueSoon: false };

  return (
    <Sheet
      open={Boolean(selectedTaskId)}
      onOpenChange={(open) => !open && setSelectedTaskId(null)}
    >
      <SheetContent side="right" className="p-0 flex flex-col">
        <SheetHeader className="px-6 py-4">
          <div className="flex items-center justify-between pr-8">
            <div className="flex items-center gap-2">
              {task && <TaskStatusBadge status={task.status} />}
              {task && <PriorityBadge priority={task.priority} />}
            </div>
            {task && (
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="size-8 text-muted-foreground hover:text-red-500"
                    title="Delete task"
                  >
                    <Trash2 className="size-4" />
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Delete this task?</AlertDialogTitle>
                    <AlertDialogDescription>
                      This permanently deletes &ldquo;{task.title}&rdquo; along
                      with its comments and activity history.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <AlertDialogAction onClick={handleDeleteTask}>
                      Delete Task
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            )}
          </div>
          <SheetTitle className="text-left">
            {loading && !task ? "Loading task..." : task?.project.name}
          </SheetTitle>
          <SheetDescription>
            {task
              ? `Created by ${task.createdBy.name} · ${formatRelativeTime(task.createdAt)}`
              : "Task details, comments, and audit trail"}
          </SheetDescription>
        </SheetHeader>

        {loading && !task ? (
          <div className="space-y-4 p-6">
            <Skeleton className="h-9 w-full" />
            <Skeleton className="h-24 w-full" />
            <div className="grid grid-cols-2 gap-3">
              <Skeleton className="h-9 w-full" />
              <Skeleton className="h-9 w-full" />
            </div>
          </div>
        ) : task ? (
          <ScrollArea className="flex-1">
            <div className="space-y-6 p-6">
              <div className="space-y-3">
                <div className="space-y-1.5">
                  <Label htmlFor="detail-title">Title</Label>
                  <Input
                    id="detail-title"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="detail-desc">Description</Label>
                  <Textarea
                    id="detail-desc"
                    rows={3}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Add context, links, or acceptance criteria..."
                  />
                </div>
                <div className="flex justify-end">
                  <Button
                    size="sm"
                    onClick={handleSaveDetails}
                    disabled={isPending}
                  >
                    {isPending && <Loader2 className="size-3.5 animate-spin" />}
                    Save Text
                  </Button>
                </div>
              </div>

              <Separator />

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label>Status</Label>
                  <Select
                    value={task.status}
                    onValueChange={(v) =>
                      handleFieldUpdate({ status: v as TaskStatus })
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="TODO">To Do</SelectItem>
                      <SelectItem value="IN_PROGRESS">In Progress</SelectItem>
                      <SelectItem value="REVIEW">Review</SelectItem>
                      <SelectItem value="DONE">Done</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label>Priority</Label>
                  <Select
                    value={task.priority}
                    onValueChange={(v) =>
                      handleFieldUpdate({ priority: v as TaskPriority })
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="LOW">Low</SelectItem>
                      <SelectItem value="MEDIUM">Medium</SelectItem>
                      <SelectItem value="HIGH">High</SelectItem>
                      <SelectItem value="URGENT">Urgent</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label>Assignee</Label>
                  <Select
                    value={task.assigneeId ?? "UNASSIGNED"}
                    onValueChange={(v) =>
                      handleFieldUpdate({
                        assigneeId: v === "UNASSIGNED" ? null : v,
                      })
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="UNASSIGNED">Unassigned</SelectItem>
                      {members.map((m) => (
                        <SelectItem key={m.id} value={m.id}>
                          {m.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label>Project</Label>
                  <Select
                    value={task.projectId}
                    onValueChange={(v) => handleFieldUpdate({ projectId: v })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {projects.map((p) => (
                        <SelectItem key={p.id} value={p.id}>
                          {p.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label>Due Date</Label>
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button
                        type="button"
                        variant="outline"
                        className={cn(
                          "w-full justify-start text-left text-xs font-normal",
                          dueInfo.isLate && "border-red-500/40 text-red-400"
                        )}
                      >
                        <CalendarIcon className="mr-2 size-3.5" />
                        {task.dueDate
                          ? `${format(new Date(task.dueDate), "MMM d, yyyy")} (${dueInfo.label})`
                          : "No due date"}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="start">
                      <Calendar
                        mode="single"
                        selected={
                          task.dueDate ? new Date(task.dueDate) : undefined
                        }
                        onSelect={(date) =>
                          handleFieldUpdate({
                            dueDate: date ? date.toISOString() : null,
                          })
                        }
                      />
                    </PopoverContent>
                  </Popover>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="detail-hours">Estimated Hours</Label>
                  <div className="flex gap-2">
                    <div className="relative flex-1">
                      <Clock className="pointer-events-none absolute top-2.5 left-3 size-3.5 text-muted-foreground" />
                      <Input
                        id="detail-hours"
                        type="number"
                        step="0.5"
                        min="0.5"
                        className="pl-8"
                        value={estimatedHours}
                        onChange={(e) => setEstimatedHours(e.target.value)}
                      />
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        handleFieldUpdate({
                          estimatedHours: Number(estimatedHours) || 1,
                        })
                      }
                    >
                      Set
                    </Button>
                  </div>
                </div>
              </div>

              <Separator />

              <Tabs defaultValue="comments">
                <TabsList className="w-full justify-start">
                  <TabsTrigger value="comments">
                    <MessageSquare className="size-3.5" />
                    Comments ({comments.length})
                  </TabsTrigger>
                  <TabsTrigger value="activity">
                    <Activity className="size-3.5" />
                    Activity ({activities.length})
                  </TabsTrigger>
                </TabsList>

                <TabsContent value="comments" className="mt-4 space-y-4">
                  <form onSubmit={handleAddComment} className="flex gap-2">
                    <Input
                      value={commentText}
                      onChange={(e) => setCommentText(e.target.value)}
                      placeholder="Write a comment or update..."
                    />
                    <Button
                      type="submit"
                      size="sm"
                      disabled={isPending || !commentText.trim()}
                    >
                      <Send className="size-3.5" />
                      Post
                    </Button>
                  </form>

                  <div className="space-y-3">
                    {comments.length === 0 ? (
                      <p className="py-4 text-center text-xs text-muted-foreground">
                        No comments yet. Share an update with the team.
                      </p>
                    ) : (
                      comments.map((c) => (
                        <div
                          key={c.id}
                          className="rounded-lg border border-border bg-secondary/40 p-3 space-y-1.5"
                        >
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <UserAvatar user={c.user} size="xs" />
                              <span className="text-xs font-medium">
                                {c.user.name}
                              </span>
                            </div>
                            <span className="text-[11px] text-muted-foreground">
                              {formatRelativeTime(c.createdAt)}
                            </span>
                          </div>
                          <p className="text-xs leading-relaxed text-foreground/90 pl-7">
                            {c.content}
                          </p>
                        </div>
                      ))
                    )}
                  </div>
                </TabsContent>

                <TabsContent value="activity" className="mt-4 space-y-2.5">
                  {activities.length === 0 ? (
                    <p className="py-4 text-center text-xs text-muted-foreground">
                      No recorded activity yet.
                    </p>
                  ) : (
                    activities.map((a) => (
                      <div
                        key={a.id}
                        className="flex items-start gap-2.5 rounded-lg border border-border/60 bg-secondary/20 px-3 py-2 text-xs"
                      >
                        <UserAvatar user={a.actor} size="xs" />
                        <div className="flex-1 min-w-0">
                          <p className="text-foreground/90">
                            <span className="font-medium">{a.actor.name}</span>{" "}
                            {a.description}
                          </p>
                          <span className="text-[11px] text-muted-foreground">
                            {formatRelativeTime(a.createdAt)}
                          </span>
                        </div>
                      </div>
                    ))
                  )}
                </TabsContent>
              </Tabs>
            </div>
          </ScrollArea>
        ) : null}
      </SheetContent>
    </Sheet>
  );
}
