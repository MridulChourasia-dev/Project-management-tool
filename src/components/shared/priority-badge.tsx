"use client";

import type { TaskPriority } from "@prisma/client";
import { cn } from "@/lib/utils";

const PRIORITY_MAP: Record<
  TaskPriority,
  { label: string; dot: string; text: string }
> = {
  URGENT: {
    label: "Urgent",
    dot: "bg-rose-500 ring-2 ring-rose-500/30",
    text: "text-rose-500 dark:text-rose-400",
  },
  HIGH: {
    label: "High",
    dot: "bg-red-500",
    text: "text-red-500 dark:text-red-400",
  },
  MEDIUM: {
    label: "Medium",
    dot: "bg-amber-500",
    text: "text-amber-600 dark:text-amber-400",
  },
  LOW: {
    label: "Low",
    dot: "bg-emerald-500",
    text: "text-emerald-600 dark:text-emerald-400",
  },
};

export function PriorityDot({
  priority,
  className,
}: {
  priority: TaskPriority;
  className?: string;
}) {
  const cfg = PRIORITY_MAP[priority];
  return (
    <span
      title={`${cfg.label} priority`}
      className={cn("inline-block size-2 shrink-0 rounded-full", cfg.dot, className)}
    />
  );
}

export function PriorityBadge({ priority }: { priority: TaskPriority }) {
  const cfg = PRIORITY_MAP[priority];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-md border border-border bg-secondary/60 px-2 py-0.5 text-[11px] font-medium",
        cfg.text
      )}
    >
      <span className={cn("size-1.5 rounded-full", cfg.dot)} />
      {cfg.label}
    </span>
  );
}
