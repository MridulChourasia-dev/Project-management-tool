"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  closestCorners,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragOverEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { MessageSquare, Plus } from "lucide-react";
import { toast } from "sonner";
import type { TaskPriority, TaskStatus } from "@prisma/client";
import { moveTaskAction } from "@/actions/task.actions";
import { useUIStore } from "@/stores/ui-store";
import {
  cn,
  formatDueLabel,
  isTaskDueThisWeek,
  isTaskOverdue,
} from "@/lib/utils";
import type { SafeUser, TaskItem } from "@/types";
import { PriorityDot } from "@/components/shared/priority-badge";
import { UserAvatar } from "@/components/shared/user-avatar";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const COLUMNS: { id: TaskStatus; title: string; dotColor: string }[] = [
  { id: "TODO", title: "To Do", dotColor: "bg-slate-400" },
  { id: "IN_PROGRESS", title: "In Progress", dotColor: "bg-blue-500" },
  { id: "REVIEW", title: "Review", dotColor: "bg-amber-500" },
  { id: "DONE", title: "Done", dotColor: "bg-emerald-500" },
];

interface ProjectOption {
  id: string;
  name: string;
  color: string;
}

function TaskCardContent({
  task,
  onMoveSelect,
  onOpenDetail,
  isOverlay = false,
}: {
  task: TaskItem;
  onMoveSelect?: (taskId: string, status: TaskStatus) => void;
  onOpenDetail?: (taskId: string) => void;
  isOverlay?: boolean;
}) {
  const due = formatDueLabel(task.dueDate, task.status);

  return (
    <article
      onClick={() => !isOverlay && onOpenDetail?.(task.id)}
      className={cn(
        "rounded-xl border border-border bg-card p-3.5 transition-all select-none",
        !isOverlay &&
          "hover:border-primary/40 hover:bg-accent/40 cursor-pointer",
        isOverlay && "shadow-2xl border-primary/60 rotate-[1deg]"
      )}
    >
      <div className="flex items-start gap-2 mb-1.5">
        <PriorityDot priority={task.priority} className="mt-1.5" />
        <h3 className="text-[13px] font-semibold leading-snug text-foreground">
          {task.title}
        </h3>
      </div>

      {task.description && (
        <p className="text-xs text-muted-foreground leading-relaxed line-clamp-2 pl-4 mb-2.5">
          {task.description}
        </p>
      )}

      <div className="flex flex-wrap items-center gap-2 pl-4 mb-2.5 text-[11px] text-muted-foreground">
        <span
          className={cn(
            "tabular-nums",
            due.isLate && "text-red-500 font-medium"
          )}
        >
          {due.label}
        </span>

        {task.assignee && (
          <span className="inline-flex items-center gap-1 rounded-full bg-secondary px-2 py-0.5 text-[11px] text-secondary-foreground">
            <UserAvatar user={task.assignee} size="xs" className="size-4" />
            {task.assignee.name}
          </span>
        )}

        <span className="tabular-nums">{task.estimatedHours ?? 0}h</span>

        {(task._count?.comments ?? 0) > 0 && (
          <span className="inline-flex items-center gap-0.5 text-muted-foreground">
            <MessageSquare className="size-3" />
            {task._count?.comments}
          </span>
        )}
      </div>

      <div className="flex items-center justify-between gap-2 pl-4 pt-1">
        <span className="inline-flex items-center gap-1.5 text-[10px] text-muted-foreground truncate">
          <span
            className="size-1.5 shrink-0 rounded-full"
            style={{ backgroundColor: task.project.color }}
          />
          <span className="truncate">{task.project.name}</span>
        </span>

        {onMoveSelect && (
          <div onClick={(e) => e.stopPropagation()}>
            <select
              aria-label={`Move ${task.title}`}
              value=""
              onChange={(e) => {
                const next = e.target.value as TaskStatus;
                if (next) onMoveSelect(task.id, next);
              }}
              className="rounded-md border border-border bg-secondary px-2 py-1 text-[11px] text-muted-foreground hover:text-foreground cursor-pointer focus:outline-none focus:ring-1 focus:ring-ring"
            >
              <option value="" disabled>
                Move to
              </option>
              {COLUMNS.filter((c) => c.id !== task.status).map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>
    </article>
  );
}

function SortableTaskCard({
  task,
  onMoveSelect,
  onOpenDetail,
}: {
  task: TaskItem;
  onMoveSelect: (taskId: string, status: TaskStatus) => void;
  onOpenDetail: (taskId: string) => void;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: task.id,
    data: { type: "Task", task },
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      className={cn(isDragging && "opacity-35")}
    >
      <TaskCardContent
        task={task}
        onMoveSelect={onMoveSelect}
        onOpenDetail={onOpenDetail}
      />
    </div>
  );
}

function BoardColumn({
  column,
  tasks,
  onAddClick,
  onMoveSelect,
  onOpenDetail,
}: {
  column: { id: TaskStatus; title: string; dotColor: string };
  tasks: TaskItem[];
  onAddClick: (status: TaskStatus) => void;
  onMoveSelect: (taskId: string, status: TaskStatus) => void;
  onOpenDetail: (taskId: string) => void;
}) {
  const { setNodeRef, isOver } = useDroppable({
    id: column.id,
    data: { type: "Column", status: column.id },
  });

  return (
    <section
      ref={setNodeRef}
      className={cn(
        "flex flex-col rounded-xl border border-border bg-card/60 p-3.5 min-h-[420px] transition-colors",
        isOver && "border-primary/60 bg-primary/[0.04]"
      )}
    >
      <div className="flex items-center justify-between mb-3 px-0.5">
        <div className="flex items-center gap-2">
          <span className={cn("size-2 rounded-full", column.dotColor)} />
          <h2 className="text-xs font-semibold text-foreground">
            {column.title}
          </h2>
          <span className="rounded-md bg-secondary px-1.5 py-0.5 text-[11px] text-muted-foreground tabular-nums">
            {tasks.length}
          </span>
        </div>

        <Button
          variant="ghost"
          size="icon"
          className="size-6 text-muted-foreground hover:text-foreground"
          onClick={() => onAddClick(column.id)}
          title={`Add task to ${column.title}`}
        >
          <Plus className="size-3.5" />
        </Button>
      </div>

      <SortableContext
        items={tasks.map((t) => t.id)}
        strategy={verticalListSortingStrategy}
      >
        <div className="flex flex-1 flex-col gap-2.5">
          {tasks.map((task) => (
            <SortableTaskCard
              key={task.id}
              task={task}
              onMoveSelect={onMoveSelect}
              onOpenDetail={onOpenDetail}
            />
          ))}
          {tasks.length === 0 && (
            <div className="flex flex-1 items-center justify-center rounded-lg border border-dashed border-border/70 p-6 text-center text-[11px] text-muted-foreground">
              Drop tasks here
            </div>
          )}
        </div>
      </SortableContext>
    </section>
  );
}

export function KanbanBoardView({
  initialTasks,
  members,
  projects,
}: {
  initialTasks: TaskItem[];
  members: SafeUser[];
  projects: ProjectOption[];
}) {
  const router = useRouter();
  const [, startTransition] = useTransition();
  const [tasks, setTasks] = useState<TaskItem[]>(initialTasks);
  const [activeDragTask, setActiveDragTask] = useState<TaskItem | null>(null);
  const [dragOriginStatus, setDragOriginStatus] = useState<TaskStatus | null>(
    null
  );

  const activeMemberFilter = useUIStore((s) => s.activeMemberFilter);
  const setActiveMemberFilter = useUIStore((s) => s.setActiveMemberFilter);
  const activeProjectFilter = useUIStore((s) => s.activeProjectFilter);
  const setActiveProjectFilter = useUIStore((s) => s.setActiveProjectFilter);
  const activePriorityFilter = useUIStore((s) => s.activePriorityFilter);
  const setActivePriorityFilter = useUIStore((s) => s.setActivePriorityFilter);
  const openCreateTask = useUIStore((s) => s.openCreateTask);
  const setSelectedTaskId = useUIStore((s) => s.setSelectedTaskId);

  useEffect(() => {
    setTasks(initialTasks);
  }, [initialTasks]);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 6 },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const visibleTasks = useMemo(() => {
    return tasks.filter((t) => {
      if (activeMemberFilter !== "ALL" && t.assigneeId !== activeMemberFilter) {
        return false;
      }
      if (
        activeProjectFilter !== "ALL" &&
        t.projectId !== activeProjectFilter
      ) {
        return false;
      }
      if (
        activePriorityFilter !== "ALL" &&
        t.priority !== activePriorityFilter
      ) {
        return false;
      }
      return true;
    });
  }, [tasks, activeMemberFilter, activeProjectFilter, activePriorityFilter]);

  const kpis = useMemo(() => {
    const late = visibleTasks.filter((t) =>
      isTaskOverdue(t.dueDate, t.status)
    ).length;
    const dueWeek = visibleTasks.filter((t) =>
      isTaskDueThisWeek(t.dueDate, t.status)
    ).length;
    const open = visibleTasks.filter((t) => t.status !== "DONE").length;
    const done = visibleTasks.filter((t) => t.status === "DONE").length;
    return { late, dueWeek, open, done };
  }, [visibleTasks]);

  function persistMove(
    taskId: string,
    targetStatus: TaskStatus,
    targetPosition: number,
    snapshot: TaskItem[]
  ) {
    startTransition(async () => {
      const res = await moveTaskAction({
        taskId,
        status: targetStatus,
        position: targetPosition,
      });

      if (!res.ok) {
        setTasks(snapshot);
        toast.error(res.error || "Could not move task — changes reverted");
        return;
      }

      router.refresh();
    });
  }

  function handleMoveSelect(taskId: string, nextStatus: TaskStatus) {
    const snapshot = tasks;
    const targetColTasks = tasks.filter((t) => t.status === nextStatus);
    const nextPos = targetColTasks.length;

    setTasks((prev) =>
      prev.map((t) =>
        t.id === taskId ? { ...t, status: nextStatus, position: nextPos } : t
      )
    );

    persistMove(taskId, nextStatus, nextPos, snapshot);
  }

  function handleDragStart(event: DragStartEvent) {
    const task = tasks.find((t) => t.id === event.active.id);
    if (task) {
      setActiveDragTask(task);
      setDragOriginStatus(task.status);
    }
  }

  function handleDragOver(event: DragOverEvent) {
    const { active, over } = event;
    if (!over) return;

    const activeId = String(active.id);
    const overId = String(over.id);

    const activeTask = tasks.find((t) => t.id === activeId);
    if (!activeTask) return;

    const isColumn = COLUMNS.some((c) => c.id === overId);
    const overTask = tasks.find((t) => t.id === overId);
    const nextStatus = isColumn
      ? (overId as TaskStatus)
      : overTask?.status;

    if (nextStatus && activeTask.status !== nextStatus) {
      setTasks((prev) =>
        prev.map((t) =>
          t.id === activeId ? { ...t, status: nextStatus } : t
        )
      );
    }
  }

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    const originStatus = dragOriginStatus;
    setActiveDragTask(null);
    setDragOriginStatus(null);

    if (!over) {
      if (originStatus) {
        setTasks((prev) =>
          prev.map((t) =>
            t.id === String(active.id) ? { ...t, status: originStatus } : t
          )
        );
      }
      return;
    }

    const activeId = String(active.id);
    const overId = String(over.id);
    const currentTask = tasks.find((t) => t.id === activeId);
    if (!currentTask) return;

    const isColumn = COLUMNS.some((c) => c.id === overId);
    const overTask = tasks.find((t) => t.id === overId);
    const targetStatus = isColumn
      ? (overId as TaskStatus)
      : overTask?.status ?? currentTask.status;

    const columnTasks = tasks.filter(
      (t) => t.status === targetStatus && t.id !== activeId
    );
    const targetIndex = overTask
      ? Math.max(
          0,
          columnTasks.findIndex((t) => t.id === overTask.id)
        )
      : columnTasks.length;

    const snapshot = initialTasks;
    setTasks((prev) =>
      prev.map((t) =>
        t.id === activeId
          ? { ...t, status: targetStatus, position: targetIndex }
          : t
      )
    );

    persistMove(activeId, targetStatus, targetIndex, snapshot);
  }

  return (
    <div className="space-y-5">
      {/* Controls & Member Filters (preserving refrance.html workflow) */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <p className="text-sm text-muted-foreground">
            <span className="font-medium text-red-500 tabular-nums">
              {kpis.late} late
            </span>
            ,{" "}
            <span className="font-medium text-amber-500 tabular-nums">
              {kpis.dueWeek} due this week
            </span>
            .{" "}
            <span className="text-foreground font-medium tabular-nums">
              {kpis.open} open tasks
            </span>
            .
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center rounded-lg border border-border bg-card p-1 gap-0.5">
            <button
              type="button"
              onClick={() => setActiveMemberFilter("ALL")}
              className={cn(
                "rounded-md px-2.5 py-1 text-xs transition-colors cursor-pointer",
                activeMemberFilter === "ALL"
                  ? "bg-accent text-foreground font-medium"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              All ({members.length})
            </button>
            {members.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setActiveMemberFilter(m.id)}
                className={cn(
                  "rounded-md px-2.5 py-1 text-xs transition-colors cursor-pointer",
                  activeMemberFilter === m.id
                    ? "bg-accent text-foreground font-medium"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                {m.name}
              </button>
            ))}
          </div>

          <Select
            value={activeProjectFilter}
            onValueChange={setActiveProjectFilter}
          >
            <SelectTrigger className="h-8 w-40 text-xs">
              <SelectValue placeholder="All projects" />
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

          <Select
            value={activePriorityFilter}
            onValueChange={(v) =>
              setActivePriorityFilter(v as "ALL" | TaskPriority)
            }
          >
            <SelectTrigger className="h-8 w-32 text-xs">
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
        </div>
      </div>

      {/* 4 KPI Cards (matching refrance.html) */}
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 max-w-xl">
        <div className="rounded-xl border border-border bg-card px-3.5 py-2.5">
          <div className="text-xl font-bold text-red-500 tabular-nums">
            {kpis.late}
          </div>
          <div className="text-[11px] text-muted-foreground">Late</div>
        </div>
        <div className="rounded-xl border border-border bg-card px-3.5 py-2.5">
          <div className="text-xl font-bold text-amber-500 tabular-nums">
            {kpis.dueWeek}
          </div>
          <div className="text-[11px] text-muted-foreground">Due this week</div>
        </div>
        <div className="rounded-xl border border-border bg-card px-3.5 py-2.5">
          <div className="text-xl font-bold text-blue-500 tabular-nums">
            {kpis.open}
          </div>
          <div className="text-[11px] text-muted-foreground">Open</div>
        </div>
        <div className="rounded-xl border border-border bg-card px-3.5 py-2.5">
          <div className="text-xl font-bold text-emerald-500 tabular-nums">
            {kpis.done}
          </div>
          <div className="text-[11px] text-muted-foreground">Done</div>
        </div>
      </div>

      {/* 4-Column Drag-and-Drop Board */}
      <DndContext
        sensors={sensors}
        collisionDetection={closestCorners}
        onDragStart={handleDragStart}
        onDragOver={handleDragOver}
        onDragEnd={handleDragEnd}
      >
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4 items-start">
          {COLUMNS.map((col) => (
            <BoardColumn
              key={col.id}
              column={col}
              tasks={visibleTasks.filter((t) => t.status === col.id)}
              onAddClick={(status) => openCreateTask({ status })}
              onMoveSelect={handleMoveSelect}
              onOpenDetail={(id) => setSelectedTaskId(id)}
            />
          ))}
        </div>

        <DragOverlay>
          {activeDragTask ? (
            <TaskCardContent task={activeDragTask} isOverlay />
          ) : null}
        </DragOverlay>
      </DndContext>
    </div>
  );
}
