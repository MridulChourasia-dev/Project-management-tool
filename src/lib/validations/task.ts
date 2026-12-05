import { z } from "zod";
import { TaskPriority, TaskStatus } from "@prisma/client";

export const taskSchema = z.object({
  title: z
    .string()
    .trim()
    .min(2, "Title must be at least 2 characters")
    .max(140, "Title cannot exceed 140 characters"),
  description: z
    .string()
    .trim()
    .max(2000, "Description cannot exceed 2000 characters")
    .optional()
    .nullable(),
  status: z.nativeEnum(TaskStatus).default(TaskStatus.TODO),
  priority: z.nativeEnum(TaskPriority).default(TaskPriority.MEDIUM),
  dueDate: z.string().optional().nullable(),
  estimatedHours: z.coerce
    .number()
    .min(0.5, "Minimum 0.5 hours")
    .max(500, "Maximum 500 hours")
    .optional()
    .nullable(),
  projectId: z.string().min(1, "Please select a project"),
  assigneeId: z.string().optional().nullable(),
});

export const updateTaskSchema = taskSchema.partial().extend({
  id: z.string().min(1),
  position: z.number().int().min(0).optional(),
});

export const moveTaskSchema = z.object({
  taskId: z.string().min(1),
  status: z.nativeEnum(TaskStatus),
  position: z.number().int().min(0).default(0),
});

export const taskCommentSchema = z.object({
  taskId: z.string().min(1),
  content: z
    .string()
    .trim()
    .min(1, "Comment cannot be empty")
    .max(2000, "Comment cannot exceed 2000 characters"),
});

export type TaskInput = z.infer<typeof taskSchema>;
export type UpdateTaskInput = z.infer<typeof updateTaskSchema>;
export type MoveTaskInput = z.infer<typeof moveTaskSchema>;
export type TaskCommentInput = z.infer<typeof taskCommentSchema>;
