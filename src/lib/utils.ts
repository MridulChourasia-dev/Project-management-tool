import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import {
  differenceInCalendarDays,
  endOfWeek,
  format,
  isAfter,
  isBefore,
  isToday,
  isTomorrow,
  startOfDay,
  startOfWeek,
} from "date-fns";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function getInitials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

export function isTaskOverdue(
  dueDate: Date | string | null | undefined,
  status: string
): boolean {
  if (!dueDate || status === "DONE") return false;
  const d = typeof dueDate === "string" ? new Date(dueDate) : dueDate;
  return isBefore(startOfDay(d), startOfDay(new Date()));
}

export function isTaskDueThisWeek(
  dueDate: Date | string | null | undefined,
  status: string
): boolean {
  if (!dueDate || status === "DONE") return false;
  const d = typeof dueDate === "string" ? new Date(dueDate) : dueDate;
  const today = startOfDay(new Date());
  const weekStart = startOfWeek(today, { weekStartsOn: 1 });
  const weekEnd = endOfWeek(today, { weekStartsOn: 1 });
  return !isBefore(d, today) && !isAfter(d, weekEnd) && !isBefore(d, weekStart);
}

export function formatDueLabel(
  dueDate: Date | string | null | undefined,
  status: string
): { label: string; isLate: boolean; isDueSoon: boolean } {
  if (!dueDate) {
    return { label: "No due date", isLate: false, isDueSoon: false };
  }
  const d = typeof dueDate === "string" ? new Date(dueDate) : dueDate;
  const today = startOfDay(new Date());
  const target = startOfDay(d);
  const diff = differenceInCalendarDays(target, today);

  if (status !== "DONE" && diff < 0) {
    const daysLate = Math.abs(diff);
    return {
      label: daysLate === 1 ? "1 day late" : `${daysLate} days late`,
      isLate: true,
      isDueSoon: false,
    };
  }

  if (isToday(d)) {
    return { label: "Due today", isLate: false, isDueSoon: true };
  }
  if (isTomorrow(d)) {
    return { label: "Due tomorrow", isLate: false, isDueSoon: true };
  }
  if (diff > 0 && diff <= 6) {
    return { label: `Due ${format(d, "EEE")}`, isLate: false, isDueSoon: true };
  }
  return { label: format(d, "MMM d"), isLate: false, isDueSoon: false };
}

export function formatRelativeTime(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  const seconds = Math.floor((Date.now() - d.getTime()) / 1000);
  if (seconds < 60) return "just now";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return format(d, "MMM d");
}
