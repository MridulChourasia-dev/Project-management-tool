"use server";

import { revalidatePath } from "next/cache";
import { NotificationType, TaskStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import {
  AuthorizationError,
  assertAssigneeInWorkspace,
  assertProjectInWorkspace,
  assertTaskInWorkspace,
  requireWorkspaceContext,
} from "@/lib/permissions";
import {
  moveTaskSchema,
  taskCommentSchema,
  taskSchema,
  updateTaskSchema,
  type MoveTaskInput,
  type TaskCommentInput,
  type TaskInput,
  type UpdateTaskInput,
} from "@/lib/validations/task";
import { realtimeBroker } from "@/lib/realtime";

const STATUS_LABELS: Record<TaskStatus, string> = {
  TODO: "To Do",
  IN_PROGRESS: "In Progress",
  REVIEW: "Review",
  DONE: "Done",
};

function revalidateTaskPaths(projectId?: string) {
  revalidatePath("/dashboard");
  revalidatePath("/board");
  revalidatePath("/tasks");
  revalidatePath("/calendar");
  revalidatePath("/team");
  revalidatePath("/projects");
  if (projectId) {
    revalidatePath(`/projects/${projectId}`);
  }
}

export async function createTaskAction(input: TaskInput) {
  try {
    const ctx = await requireWorkspaceContext();
    const parsed = taskSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false as const,
        error: parsed.error.issues[0]?.message ?? "Invalid task input",
      };
    }

    const project = await assertProjectInWorkspace(
      parsed.data.projectId,
      ctx.workspace.id
    );

    const assignee = await assertAssigneeInWorkspace(
      parsed.data.assigneeId,
      ctx.workspace.id
    );

    const countInColumn = await prisma.task.count({
      where: {
        project: { workspaceId: ctx.workspace.id },
        status: parsed.data.status,
      },
    });

    const task = await prisma.$transaction(async (tx) => {
      const created = await tx.task.create({
        data: {
          title: parsed.data.title,
          description: parsed.data.description || null,
          status: parsed.data.status,
          priority: parsed.data.priority,
          dueDate: parsed.data.dueDate ? new Date(parsed.data.dueDate) : null,
          estimatedHours: parsed.data.estimatedHours ?? 2,
          position: countInColumn,
          projectId: project.id,
          assigneeId: assignee?.id ?? null,
          createdById: ctx.user.id,
        },
      });

      await tx.taskActivity.create({
        data: {
          action: "TASK_CREATED",
          description: `created "${created.title}" in ${STATUS_LABELS[created.status]}`,
          taskId: created.id,
          actorId: ctx.user.id,
        },
      });

      if (assignee && assignee.id !== ctx.user.id) {
        await tx.notification.create({
          data: {
            title: "New Task Assigned",
            message: `${ctx.user.name} assigned you "${created.title}"`,
            type: NotificationType.TASK_ASSIGNED,
            userId: assignee.id,
            taskId: created.id,
          },
        });
      }

      return created;
    });

    realtimeBroker.publish({
      type: "task:created",
      workspaceId: ctx.workspace.id,
      actorId: ctx.user.id,
      entityId: task.id,
    });

    revalidateTaskPaths(project.id);
    return { ok: true as const, data: { id: task.id } };
  } catch (error) {
    if (error instanceof AuthorizationError) {
      return { ok: false as const, error: error.message };
    }
    return { ok: false as const, error: "Could not create task." };
  }
}

export async function updateTaskAction(input: UpdateTaskInput) {
  try {
    const ctx = await requireWorkspaceContext();
    const parsed = updateTaskSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false as const,
        error: parsed.error.issues[0]?.message ?? "Invalid task update",
      };
    }

    const existing = await assertTaskInWorkspace(
      parsed.data.id,
      ctx.workspace.id
    );

    if (parsed.data.projectId && parsed.data.projectId !== existing.projectId) {
      await assertProjectInWorkspace(parsed.data.projectId, ctx.workspace.id);
    }

    let nextAssigneeId = existing.assigneeId;
    if (parsed.data.assigneeId !== undefined) {
      const assignee = await assertAssigneeInWorkspace(
        parsed.data.assigneeId,
        ctx.workspace.id
      );
      nextAssigneeId = assignee?.id ?? null;
    }

    const activityNotes: string[] = [];
    if (parsed.data.status && parsed.data.status !== existing.status) {
      activityNotes.push(
        `moved "${existing.title}" from ${STATUS_LABELS[existing.status]} to ${STATUS_LABELS[parsed.data.status]}`
      );
    }
    if (parsed.data.priority && parsed.data.priority !== existing.priority) {
      activityNotes.push(
        `set priority of "${existing.title}" to ${parsed.data.priority}`
      );
    }
    if (
      parsed.data.assigneeId !== undefined &&
      nextAssigneeId !== existing.assigneeId
    ) {
      activityNotes.push(`updated assignee on "${existing.title}"`);
    }
    if (activityNotes.length === 0) {
      activityNotes.push(`updated "${parsed.data.title ?? existing.title}"`);
    }

    const updated = await prisma.$transaction(async (tx) => {
      const task = await tx.task.update({
        where: { id: existing.id },
        data: {
          ...(parsed.data.title !== undefined
            ? { title: parsed.data.title }
            : {}),
          ...(parsed.data.description !== undefined
            ? { description: parsed.data.description || null }
            : {}),
          ...(parsed.data.status !== undefined
            ? { status: parsed.data.status }
            : {}),
          ...(parsed.data.priority !== undefined
            ? { priority: parsed.data.priority }
            : {}),
          ...(parsed.data.dueDate !== undefined
            ? {
                dueDate: parsed.data.dueDate
                  ? new Date(parsed.data.dueDate)
                  : null,
              }
            : {}),
          ...(parsed.data.estimatedHours !== undefined
            ? { estimatedHours: parsed.data.estimatedHours }
            : {}),
          ...(parsed.data.projectId !== undefined
            ? { projectId: parsed.data.projectId }
            : {}),
          ...(parsed.data.assigneeId !== undefined
            ? { assigneeId: nextAssigneeId }
            : {}),
          ...(parsed.data.position !== undefined
            ? { position: parsed.data.position }
            : {}),
        },
      });

      await tx.taskActivity.create({
        data: {
          action: "TASK_UPDATED",
          description: activityNotes.join(" and "),
          taskId: task.id,
          actorId: ctx.user.id,
        },
      });

      if (
        nextAssigneeId &&
        nextAssigneeId !== existing.assigneeId &&
        nextAssigneeId !== ctx.user.id
      ) {
        await tx.notification.create({
          data: {
            title: "Task Assigned",
            message: `${ctx.user.name} assigned you "${task.title}"`,
            type: NotificationType.TASK_ASSIGNED,
            userId: nextAssigneeId,
            taskId: task.id,
          },
        });
      } else if (
        existing.assigneeId &&
        existing.assigneeId !== ctx.user.id &&
        parsed.data.status &&
        parsed.data.status !== existing.status
      ) {
        await tx.notification.create({
          data: {
            title: "Task Status Updated",
            message: `${ctx.user.name} moved "${task.title}" to ${STATUS_LABELS[parsed.data.status]}`,
            type: NotificationType.TASK_UPDATED,
            userId: existing.assigneeId,
            taskId: task.id,
          },
        });
      }

      return task;
    });

    realtimeBroker.publish({
      type: "task:updated",
      workspaceId: ctx.workspace.id,
      actorId: ctx.user.id,
      entityId: updated.id,
    });

    revalidateTaskPaths(updated.projectId);
    return { ok: true as const, data: { id: updated.id } };
  } catch (error) {
    if (error instanceof AuthorizationError) {
      return { ok: false as const, error: error.message };
    }
    return { ok: false as const, error: "Could not update task." };
  }
}

export async function moveTaskAction(input: MoveTaskInput) {
  try {
    const ctx = await requireWorkspaceContext();
    const parsed = moveTaskSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false as const,
        error: parsed.error.issues[0]?.message ?? "Invalid move operation",
      };
    }

    const existing = await assertTaskInWorkspace(
      parsed.data.taskId,
      ctx.workspace.id
    );

    const statusChanged = existing.status !== parsed.data.status;

    await prisma.$transaction(async (tx) => {
      await tx.task.update({
        where: { id: existing.id },
        data: {
          status: parsed.data.status,
          position: parsed.data.position,
        },
      });

      if (statusChanged) {
        await tx.taskActivity.create({
          data: {
            action: "STATUS_CHANGED",
            description: `moved "${existing.title}" from ${STATUS_LABELS[existing.status]} to ${STATUS_LABELS[parsed.data.status]}`,
            taskId: existing.id,
            actorId: ctx.user.id,
          },
        });

        if (existing.assigneeId && existing.assigneeId !== ctx.user.id) {
          await tx.notification.create({
            data: {
              title: "Task Status Changed",
              message: `${ctx.user.name} moved "${existing.title}" to ${STATUS_LABELS[parsed.data.status]}`,
              type: NotificationType.TASK_UPDATED,
              userId: existing.assigneeId,
              taskId: existing.id,
            },
          });
        }
      }
    });

    realtimeBroker.publish({
      type: "task:moved",
      workspaceId: ctx.workspace.id,
      actorId: ctx.user.id,
      entityId: existing.id,
    });

    revalidateTaskPaths(existing.projectId);
    return { ok: true as const };
  } catch (error) {
    if (error instanceof AuthorizationError) {
      return { ok: false as const, error: error.message };
    }
    return { ok: false as const, error: "Could not move task." };
  }
}

export async function deleteTaskAction(taskId: string) {
  try {
    const ctx = await requireWorkspaceContext();
    const existing = await assertTaskInWorkspace(taskId, ctx.workspace.id);

    await prisma.task.delete({
      where: { id: existing.id },
    });

    realtimeBroker.publish({
      type: "task:deleted",
      workspaceId: ctx.workspace.id,
      actorId: ctx.user.id,
      entityId: existing.id,
    });

    revalidateTaskPaths(existing.projectId);
    return { ok: true as const };
  } catch (error) {
    if (error instanceof AuthorizationError) {
      return { ok: false as const, error: error.message };
    }
    return { ok: false as const, error: "Could not delete task." };
  }
}

export async function addTaskCommentAction(input: TaskCommentInput) {
  try {
    const ctx = await requireWorkspaceContext();
    const parsed = taskCommentSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false as const,
        error: parsed.error.issues[0]?.message ?? "Invalid comment",
      };
    }

    const existing = await assertTaskInWorkspace(
      parsed.data.taskId,
      ctx.workspace.id
    );

    const comment = await prisma.$transaction(async (tx) => {
      const created = await tx.taskComment.create({
        data: {
          content: parsed.data.content,
          taskId: existing.id,
          userId: ctx.user.id,
        },
      });

      await tx.taskActivity.create({
        data: {
          action: "COMMENT_ADDED",
          description: `commented on "${existing.title}"`,
          taskId: existing.id,
          actorId: ctx.user.id,
        },
      });

      const notifyUserIds = new Set<string>();
      if (existing.assigneeId && existing.assigneeId !== ctx.user.id) {
        notifyUserIds.add(existing.assigneeId);
      }
      if (existing.createdById !== ctx.user.id) {
        notifyUserIds.add(existing.createdById);
      }

      for (const recipientId of notifyUserIds) {
        await tx.notification.create({
          data: {
            title: "New Comment",
            message: `${ctx.user.name} commented on "${existing.title}"`,
            type: NotificationType.COMMENT_ADDED,
            userId: recipientId,
            taskId: existing.id,
          },
        });
      }

      return created;
    });

    realtimeBroker.publish({
      type: "comment:created",
      workspaceId: ctx.workspace.id,
      actorId: ctx.user.id,
      entityId: existing.id,
    });

    revalidateTaskPaths(existing.projectId);
    return { ok: true as const, data: { id: comment.id } };
  } catch (error) {
    if (error instanceof AuthorizationError) {
      return { ok: false as const, error: error.message };
    }
    return { ok: false as const, error: "Could not post comment." };
  }
}
