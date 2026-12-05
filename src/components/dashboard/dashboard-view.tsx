"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  Activity,
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  FolderKanban,
  Layers,
  AlertTriangle,
  Clock,
} from "lucide-react";
import { useUIStore } from "@/stores/ui-store";
import {
  cn,
  formatDueLabel,
  formatRelativeTime,
  isTaskDueThisWeek,
  isTaskOverdue,
} from "@/lib/utils";
import type {
  DashboardActivityItem,
  ProjectSummary,
  SafeUser,
  TaskItem,
  TeamMemberStats,
} from "@/types";
import { UserAvatar } from "@/components/shared/user-avatar";
import { PriorityDot } from "@/components/shared/priority-badge";
import { ProjectStatusBadge, TaskStatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";

interface DashboardViewProps {
  stats: {
    totalProjects: number;
    totalTasks: number;
    overdueTasks: number;
    dueThisWeekTasks: number;
    openTasks: number;
    completedTasks: number;
  };
  projects: ProjectSummary[];
  tasks: TaskItem[];
  members: SafeUser[];
  teamWorkload: TeamMemberStats[];
  upcomingDeadlines: TaskItem[];
  recentActivities: DashboardActivityItem[];
}

export function DashboardView({
  stats,
  projects,
  tasks,
  members,
  teamWorkload,
  recentActivities,
}: DashboardViewProps) {
  const [selectedMember, setSelectedMember] = useState<string>("ALL");
  const setSelectedTaskId = useUIStore((s) => s.setSelectedTaskId);
  const openCreateTask = useUIStore((s) => s.openCreateTask);

  const visibleTasks = useMemo(() => {
    if (selectedMember === "ALL") return tasks;
    return tasks.filter((t) => t.assigneeId === selectedMember);
  }, [tasks, selectedMember]);

  const kpis = useMemo(() => {
    const late = visibleTasks.filter((t) =>
      isTaskOverdue(t.dueDate, t.status)
    ).length;
    const dueThisWeek = visibleTasks.filter((t) =>
      isTaskDueThisWeek(t.dueDate, t.status)
    ).length;
    const open = visibleTasks.filter((t) => t.status !== "DONE").length;
    const done = visibleTasks.filter((t) => t.status === "DONE").length;
    return { late, dueThisWeek, open, done };
  }, [visibleTasks]);

  const visibleDeadlines = useMemo(() => {
    return visibleTasks
      .filter((t) => t.status !== "DONE" && t.dueDate !== null)
      .sort(
        (a, b) =>
          new Date(a.dueDate!).getTime() - new Date(b.dueDate!).getTime()
      )
      .slice(0, 6);
  }, [visibleTasks]);

  return (
    <div className="space-y-6">
      {/* Header & Member Filter Strip (inspired by refrance.html) */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm text-muted-foreground">
            <span className="font-medium text-foreground tabular-nums">
              {kpis.late} late
            </span>
            ,{" "}
            <span className="font-medium text-foreground tabular-nums">
              {kpis.dueThisWeek} due this week
            </span>
            .{" "}
            <span className="tabular-nums">{kpis.open} open tasks</span> across{" "}
            <span className="tabular-nums">{stats.totalProjects}</span> active
            projects.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center rounded-lg border border-border bg-card p-1 gap-0.5">
            <button
              type="button"
              onClick={() => setSelectedMember("ALL")}
              className={cn(
                "rounded-md px-3 py-1 text-xs transition-colors cursor-pointer",
                selectedMember === "ALL"
                  ? "bg-accent text-foreground font-medium"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              All ({members.length})
            </button>
            {members.map((member) => (
              <button
                key={member.id}
                type="button"
                onClick={() => setSelectedMember(member.id)}
                className={cn(
                  "rounded-md px-3 py-1 text-xs transition-colors cursor-pointer",
                  selectedMember === member.id
                    ? "bg-accent text-foreground font-medium"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                {member.name}
              </button>
            ))}
          </div>

          <Button variant="outline" size="sm" asChild>
            <Link href="/board">
              Open Board
              <ArrowRight className="size-3.5" />
            </Link>
          </Button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {[
          {
            label: "Total Projects",
            value: stats.totalProjects,
            icon: FolderKanban,
            color: "text-primary",
          },
          {
            label: "Total Tasks",
            value: visibleTasks.length,
            icon: Layers,
            color: "text-foreground",
          },
          {
            label: "Overdue",
            value: kpis.late,
            icon: AlertTriangle,
            color: "text-red-500",
          },
          {
            label: "Due This Week",
            value: kpis.dueThisWeek,
            icon: Clock,
            color: "text-amber-500",
          },
          {
            label: "Open",
            value: kpis.open,
            icon: CalendarClock,
            color: "text-blue-500",
          },
          {
            label: "Completed",
            value: kpis.done,
            icon: CheckCircle2,
            color: "text-emerald-500",
          },
        ].map((kpi, idx) => {
          const Icon = kpi.icon;
          return (
            <motion.div
              key={kpi.label}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2, delay: idx * 0.03 }}
            >
              <Card className="p-4">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-medium text-muted-foreground">
                    {kpi.label}
                  </span>
                  <Icon className={cn("size-3.5", kpi.color)} />
                </div>
                <div
                  className={cn(
                    "mt-2 text-2xl font-bold tracking-tight tabular-nums",
                    kpi.color
                  )}
                >
                  {kpi.value}
                </div>
              </Card>
            </motion.div>
          );
        })}
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Team Workload */}
        <Card className="lg:col-span-5">
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <div>
              <CardTitle>Team Workload</CardTitle>
              <CardDescription>
                Open hours & task capacity per member
              </CardDescription>
            </div>
            <Button variant="ghost" size="sm" asChild className="text-xs">
              <Link href="/team">View Team</Link>
            </Button>
          </CardHeader>
          <CardContent className="space-y-4">
            {teamWorkload.map((member) => (
              <div
                key={member.memberId}
                className="rounded-lg border border-border/70 bg-secondary/30 p-3 space-y-2.5"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <UserAvatar user={member.user} size="sm" />
                    <div>
                      <p className="text-xs font-semibold">
                        {member.user.name}
                      </p>
                      <p className="text-[11px] text-muted-foreground">
                        {member.pendingTasks} pending · {member.completedTasks}{" "}
                        done
                        {member.overdueTasks > 0 && (
                          <span className="text-red-500 font-medium">
                            {" "}
                            · {member.overdueTasks} late
                          </span>
                        )}
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-xs font-semibold tabular-nums">
                      {member.estimatedHoursRemaining}h
                    </p>
                    <p className="text-[10px] text-muted-foreground">
                      est. remaining
                    </p>
                  </div>
                </div>
                <Progress
                  value={member.workloadPercent}
                  className="h-1.5"
                  indicatorClassName={cn(
                    member.workloadPercent >= 85
                      ? "bg-red-500"
                      : member.workloadPercent >= 60
                      ? "bg-amber-500"
                      : "bg-primary"
                  )}
                />
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Upcoming Deadlines */}
        <Card className="lg:col-span-7">
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <div>
              <CardTitle>Upcoming Deadlines</CardTitle>
              <CardDescription>
                Prioritized schedule across open tasks
              </CardDescription>
            </div>
            <Button
              variant="ghost"
              size="sm"
              className="text-xs"
              onClick={() => openCreateTask()}
            >
              + Add Task
            </Button>
          </CardHeader>
          <CardContent>
            {visibleDeadlines.length === 0 ? (
              <div className="py-10 text-center text-xs text-muted-foreground">
                No pending deadlines for this filter.
              </div>
            ) : (
              <div className="divide-y divide-border/60">
                {visibleDeadlines.map((task) => {
                  const due = formatDueLabel(task.dueDate, task.status);
                  return (
                    <button
                      key={task.id}
                      type="button"
                      onClick={() => setSelectedTaskId(task.id)}
                      className="flex w-full items-center justify-between gap-3 py-2.5 px-2 text-left rounded-lg transition-colors hover:bg-accent/60 cursor-pointer"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <PriorityDot priority={task.priority} />
                        <div className="min-w-0">
                          <p className="text-xs font-medium truncate">
                            {task.title}
                          </p>
                          <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
                            <span
                              className="inline-block size-1.5 rounded-full"
                              style={{ backgroundColor: task.project.color }}
                            />
                            <span className="truncate">
                              {task.project.name}
                            </span>
                            <span>·</span>
                            <span>{task.estimatedHours ?? 0}h</span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2.5 shrink-0">
                        <TaskStatusBadge status={task.status} />
                        <span
                          className={cn(
                            "text-[11px] font-medium tabular-nums min-w-[74px] text-right",
                            due.isLate
                              ? "text-red-500"
                              : due.isDueSoon
                              ? "text-amber-500"
                              : "text-muted-foreground"
                          )}
                        >
                          {due.label}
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
      </div>

      {/* Projects Progress & Recent Activity */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-6">
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <div>
              <CardTitle>Active Projects</CardTitle>
              <CardDescription>
                Completion progress across workspace initiatives
              </CardDescription>
            </div>
            <Button variant="ghost" size="sm" asChild className="text-xs">
              <Link href="/projects">All Projects</Link>
            </Button>
          </CardHeader>
          <CardContent className="space-y-3">
            {projects.length === 0 ? (
              <p className="py-6 text-center text-xs text-muted-foreground">
                No active projects yet.
              </p>
            ) : (
              projects.slice(0, 4).map((project) => (
                <Link
                  key={project.id}
                  href={`/projects/${project.id}`}
                  className="block rounded-lg border border-border/70 bg-secondary/25 p-3.5 transition-colors hover:border-primary/40 hover:bg-accent/50"
                >
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="size-2.5 shrink-0 rounded-full"
                        style={{ backgroundColor: project.color }}
                      />
                      <span className="text-xs font-semibold truncate">
                        {project.name}
                      </span>
                    </div>
                    <ProjectStatusBadge status={project.status} />
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-muted-foreground mb-1.5">
                    <span>
                      {project.stats.completedTasks} of{" "}
                      {project.stats.totalTasks} tasks completed
                    </span>
                    <span className="font-medium text-foreground tabular-nums">
                      {project.stats.progress}%
                    </span>
                  </div>
                  <Progress value={project.stats.progress} className="h-1.5" />
                </Link>
              ))
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-6">
          <CardHeader className="pb-3">
            <div className="flex items-center gap-2">
              <Activity className="size-4 text-primary" />
              <CardTitle>Recent Team Activity</CardTitle>
            </div>
            <CardDescription>
              Persisted audit log of task changes and comments
            </CardDescription>
          </CardHeader>
          <CardContent>
            {recentActivities.length === 0 ? (
              <p className="py-6 text-center text-xs text-muted-foreground">
                No team activity recorded yet.
              </p>
            ) : (
              <div className="space-y-2.5">
                {recentActivities.slice(0, 7).map((act) => (
                  <button
                    key={act.id}
                    type="button"
                    onClick={() => setSelectedTaskId(act.task.id)}
                    className="flex w-full items-start gap-2.5 rounded-lg px-2 py-1.5 text-left transition-colors hover:bg-accent/60 cursor-pointer"
                  >
                    <UserAvatar user={act.actor} size="xs" />
                    <div className="flex-1 min-w-0">
                      <p className="text-xs text-foreground/90 leading-snug">
                        <span className="font-semibold">{act.actor.name}</span>{" "}
                        {act.description}
                      </p>
                      <div className="flex items-center gap-2 text-[10px] text-muted-foreground mt-0.5">
                        <span>{act.task.project.name}</span>
                        <span>·</span>
                        <span>{formatRelativeTime(act.createdAt)}</span>
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
