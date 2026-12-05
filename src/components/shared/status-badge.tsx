"use client";

import type { ProjectStatus, TaskStatus } from "@prisma/client";
import { Badge } from "@/components/ui/badge";

const TASK_STATUS_MAP: Record<
  TaskStatus,
  { label: string; variant: "secondary" | "info" | "warning" | "success" }
> = {
  TODO: { label: "To Do", variant: "secondary" },
  IN_PROGRESS: { label: "In Progress", variant: "info" },
  REVIEW: { label: "Review", variant: "warning" },
  DONE: { label: "Done", variant: "success" },
};

const PROJECT_STATUS_MAP: Record<
  ProjectStatus,
  { label: string; variant: "secondary" | "info" | "warning" | "success" }
> = {
  PLANNING: { label: "Planning", variant: "secondary" },
  ACTIVE: { label: "Active", variant: "info" },
  ON_HOLD: { label: "On Hold", variant: "warning" },
  COMPLETED: { label: "Completed", variant: "success" },
};

export function TaskStatusBadge({ status }: { status: TaskStatus }) {
  const cfg = TASK_STATUS_MAP[status];
  return <Badge variant={cfg.variant}>{cfg.label}</Badge>;
}

export function ProjectStatusBadge({ status }: { status: ProjectStatus }) {
  const cfg = PROJECT_STATUS_MAP[status];
  return <Badge variant={cfg.variant}>{cfg.label}</Badge>;
}
