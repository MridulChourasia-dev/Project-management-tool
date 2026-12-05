"use client";

import { useMemo, useState } from "react";
import {
  addDays,
  addMonths,
  addWeeks,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isSameDay,
  isSameMonth,
  isToday,
  startOfMonth,
  startOfWeek,
  subMonths,
  subWeeks,
} from "date-fns";
import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { useUIStore } from "@/stores/ui-store";
import { cn, isTaskOverdue } from "@/lib/utils";
import type { SafeUser, TaskItem } from "@/types";
import { PriorityDot } from "@/components/shared/priority-badge";
import { UserAvatar } from "@/components/shared/user-avatar";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";

export function CalendarView({
  tasks,
  members,
}: {
  tasks: TaskItem[];
  members: SafeUser[];
}) {
  const [view, setView] = useState<"month" | "week">("month");
  const [cursor, setCursor] = useState(() => new Date());
  const [memberFilter, setMemberFilter] = useState<string>("ALL");

  const setSelectedTaskId = useUIStore((s) => s.setSelectedTaskId);
  const openCreateTask = useUIStore((s) => s.openCreateTask);

  const filteredTasks = useMemo(() => {
    return tasks.filter((t) => {
      if (!t.dueDate) return false;
      if (memberFilter !== "ALL" && t.assigneeId !== memberFilter) return false;
      return true;
    });
  }, [tasks, memberFilter]);

  const days = useMemo(() => {
    if (view === "month") {
      const monthStart = startOfMonth(cursor);
      const monthEnd = endOfMonth(cursor);
      const start = startOfWeek(monthStart, { weekStartsOn: 1 });
      const end = endOfWeek(monthEnd, { weekStartsOn: 1 });
      return eachDayOfInterval({ start, end });
    }
    const start = startOfWeek(cursor, { weekStartsOn: 1 });
    const end = addDays(start, 6);
    return eachDayOfInterval({ start, end });
  }, [cursor, view]);

  function handlePrev() {
    setCursor((d) => (view === "month" ? subMonths(d, 1) : subWeeks(d, 1)));
  }

  function handleNext() {
    setCursor((d) => (view === "month" ? addMonths(d, 1) : addWeeks(d, 1)));
  }

  const headerLabel =
    view === "month"
      ? format(cursor, "MMMM yyyy")
      : `${format(days[0], "MMM d")} – ${format(days[days.length - 1], "MMM d, yyyy")}`;

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          <Button variant="outline" size="icon" className="size-8" onClick={handlePrev}>
            <ChevronLeft className="size-4" />
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="h-8 text-xs"
            onClick={() => setCursor(new Date())}
          >
            Today
          </Button>
          <Button variant="outline" size="icon" className="size-8" onClick={handleNext}>
            <ChevronRight className="size-4" />
          </Button>
          <h2 className="ml-2 text-sm font-semibold tracking-tight">
            {headerLabel}
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center rounded-lg border border-border bg-card p-1 gap-0.5">
            <button
              type="button"
              onClick={() => setMemberFilter("ALL")}
              className={cn(
                "rounded-md px-2.5 py-1 text-xs transition-colors cursor-pointer",
                memberFilter === "ALL"
                  ? "bg-accent text-foreground font-medium"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              All
            </button>
            {members.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setMemberFilter(m.id)}
                className={cn(
                  "rounded-md px-2.5 py-1 text-xs transition-colors cursor-pointer",
                  memberFilter === m.id
                    ? "bg-accent text-foreground font-medium"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                {m.name}
              </button>
            ))}
          </div>

          <Tabs
            value={view}
            onValueChange={(v) => setView(v as "month" | "week")}
          >
            <TabsList>
              <TabsTrigger value="month">Month</TabsTrigger>
              <TabsTrigger value="week">Week</TabsTrigger>
            </TabsList>
          </Tabs>

          <Button size="sm" className="h-8" onClick={() => openCreateTask()}>
            <Plus className="size-3.5" />
            New Task
          </Button>
        </div>
      </div>

      <Card className="overflow-hidden">
        <div className="grid grid-cols-7 border-b border-border bg-secondary/40 text-center text-[11px] font-medium text-muted-foreground">
          {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((dayName) => (
            <div key={dayName} className="py-2 border-r border-border/50 last:border-r-0">
              {dayName}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-7">
          {days.map((day) => {
            const dayTasks = filteredTasks.filter(
              (t) => t.dueDate && isSameDay(new Date(t.dueDate), day)
            );
            const inMonth = view === "week" || isSameMonth(day, cursor);
            const today = isToday(day);

            return (
              <div
                key={day.toISOString()}
                className={cn(
                  "border-r border-b border-border/60 p-2 flex flex-col gap-1.5",
                  view === "month" ? "min-h-[120px]" : "min-h-[320px]",
                  !inMonth && "bg-secondary/20 opacity-50"
                )}
              >
                <div className="flex items-center justify-between">
                  <span
                    className={cn(
                      "inline-flex size-6 items-center justify-center rounded-full text-xs tabular-nums",
                      today
                        ? "bg-primary text-primary-foreground font-semibold"
                        : "text-muted-foreground"
                    )}
                  >
                    {format(day, "d")}
                  </span>
                  {dayTasks.length > 0 && (
                    <span className="text-[10px] text-muted-foreground tabular-nums">
                      {dayTasks.length}
                    </span>
                  )}
                </div>

                <div className="flex flex-col gap-1">
                  {dayTasks.map((task) => {
                    const late = isTaskOverdue(task.dueDate, task.status);
                    return (
                      <button
                        key={task.id}
                        type="button"
                        onClick={() => setSelectedTaskId(task.id)}
                        className={cn(
                          "flex items-center gap-1.5 rounded-md border px-1.5 py-1 text-left text-[11px] transition-colors cursor-pointer",
                          task.status === "DONE"
                            ? "border-border/50 bg-secondary/30 text-muted-foreground line-through"
                            : late
                            ? "border-red-500/40 bg-red-500/10 text-red-500 dark:text-red-400"
                            : "border-border bg-secondary/60 hover:border-primary/50"
                        )}
                      >
                        <PriorityDot priority={task.priority} />
                        <span className="truncate flex-1">{task.title}</span>
                        {task.assignee && view === "week" && (
                          <UserAvatar
                            user={task.assignee}
                            size="xs"
                            className="size-4"
                          />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </Card>
    </div>
  );
}
