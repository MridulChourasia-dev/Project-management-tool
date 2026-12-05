"use client";

import { useEffect, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { format } from "date-fns";
import { CalendarIcon, Loader2 } from "lucide-react";
import { toast } from "sonner";
import type { TaskPriority, TaskStatus } from "@prisma/client";
import { createTaskAction } from "@/actions/task.actions";
import { taskSchema, type TaskInput } from "@/lib/validations/task";
import { useUIStore } from "@/stores/ui-store";
import { cn } from "@/lib/utils";
import type { SafeUser } from "@/types";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

interface ProjectOption {
  id: string;
  name: string;
  color: string;
}

export function CreateTaskDialog({
  projects,
  members,
}: {
  projects: ProjectOption[];
  members: SafeUser[];
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const open = useUIStore((s) => s.createTaskOpen);
  const defaultStatus = useUIStore((s) => s.createTaskDefaultStatus);
  const defaultProjectId = useUIStore((s) => s.createTaskDefaultProjectId);
  const closeCreateTask = useUIStore((s) => s.closeCreateTask);

  const form = useForm<TaskInput>({
    resolver: zodResolver(taskSchema),
    defaultValues: {
      title: "",
      description: "",
      status: "TODO",
      priority: "MEDIUM",
      dueDate: null,
      estimatedHours: 2,
      projectId: projects[0]?.id ?? "",
      assigneeId: members[0]?.id ?? null,
    },
  });

  useEffect(() => {
    if (open) {
      form.reset({
        title: "",
        description: "",
        status: defaultStatus,
        priority: "MEDIUM",
        dueDate: null,
        estimatedHours: 2,
        projectId: defaultProjectId ?? projects[0]?.id ?? "",
        assigneeId: members[0]?.id ?? null,
      });
    }
  }, [open, defaultStatus, defaultProjectId, projects, members, form]);

  const selectedDueDate = form.watch("dueDate");

  function onSubmit(values: TaskInput) {
    startTransition(async () => {
      const res = await createTaskAction(values);
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      toast.success("Task created");
      closeCreateTask();
      router.refresh();
    });
  }

  return (
    <Dialog open={open} onOpenChange={(next) => !next && closeCreateTask()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>New Task</DialogTitle>
          <DialogDescription>
            Create and assign a task in your shared workspace.
          </DialogDescription>
        </DialogHeader>

        {projects.length === 0 ? (
          <div className="rounded-lg border border-border bg-secondary/40 p-4 text-xs text-muted-foreground">
            Create a project first before adding tasks.
          </div>
        ) : (
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="new-task-title">Title</Label>
              <Input
                id="new-task-title"
                placeholder="e.g., Finalize sprint scope"
                autoFocus
                {...form.register("title")}
              />
              {form.formState.errors.title && (
                <p className="text-xs text-red-500">
                  {form.formState.errors.title.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="new-task-desc">Description</Label>
              <Textarea
                id="new-task-desc"
                rows={3}
                placeholder="Short context or acceptance criteria..."
                {...form.register("description")}
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Project</Label>
                <Select
                  value={form.watch("projectId")}
                  onValueChange={(v) => form.setValue("projectId", v)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select project" />
                  </SelectTrigger>
                  <SelectContent>
                    {projects.map((p) => (
                      <SelectItem key={p.id} value={p.id}>
                        <span className="flex items-center gap-2">
                          <span
                            className="size-2 rounded-full"
                            style={{ backgroundColor: p.color }}
                          />
                          {p.name}
                        </span>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label>Assignee</Label>
                <Select
                  value={form.watch("assigneeId") ?? "UNASSIGNED"}
                  onValueChange={(v) =>
                    form.setValue("assigneeId", v === "UNASSIGNED" ? null : v)
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Unassigned" />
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
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="space-y-1.5">
                <Label>Status</Label>
                <Select
                  value={form.watch("status")}
                  onValueChange={(v) =>
                    form.setValue("status", v as TaskStatus)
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
                  value={form.watch("priority")}
                  onValueChange={(v) =>
                    form.setValue("priority", v as TaskPriority)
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
                <Label htmlFor="new-task-hours">Est. Hours</Label>
                <Input
                  id="new-task-hours"
                  type="number"
                  step="0.5"
                  min="0.5"
                  {...form.register("estimatedHours")}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>Due Date</Label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    type="button"
                    variant="outline"
                    className={cn(
                      "w-full justify-start text-left font-normal",
                      !selectedDueDate && "text-muted-foreground"
                    )}
                  >
                    <CalendarIcon className="mr-2 size-4" />
                    {selectedDueDate
                      ? format(new Date(selectedDueDate), "PPP")
                      : "Pick a due date"}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar
                    mode="single"
                    selected={
                      selectedDueDate ? new Date(selectedDueDate) : undefined
                    }
                    onSelect={(date) =>
                      form.setValue("dueDate", date ? date.toISOString() : null)
                    }
                  />
                </PopoverContent>
              </Popover>
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={closeCreateTask}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isPending}>
                {isPending && <Loader2 className="size-4 animate-spin" />}
                Create Task
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
