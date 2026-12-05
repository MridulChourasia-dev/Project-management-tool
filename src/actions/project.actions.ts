"use server";

import { revalidatePath } from "next/cache";
import { WorkspaceRole } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import {
  AuthorizationError,
  assertProjectInWorkspace,
  assertRole,
  requireWorkspaceContext,
} from "@/lib/permissions";
import {
  projectSchema,
  updateProjectSchema,
  type ProjectInput,
  type UpdateProjectInput,
} from "@/lib/validations/project";
import { realtimeBroker } from "@/lib/realtime";

function revalidateProjectPaths(projectId?: string) {
  revalidatePath("/dashboard");
  revalidatePath("/projects");
  revalidatePath("/board");
  revalidatePath("/tasks");
  revalidatePath("/calendar");
  if (projectId) {
    revalidatePath(`/projects/${projectId}`);
  }
}

export async function createProjectAction(input: ProjectInput) {
  try {
    const ctx = await requireWorkspaceContext();
    const parsed = projectSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false as const,
        error: parsed.error.issues[0]?.message ?? "Invalid project data",
      };
    }

    const project = await prisma.project.create({
      data: {
        name: parsed.data.name,
        description: parsed.data.description || null,
        color: parsed.data.color,
        status: parsed.data.status,
        startDate: parsed.data.startDate
          ? new Date(parsed.data.startDate)
          : null,
        dueDate: parsed.data.dueDate ? new Date(parsed.data.dueDate) : null,
        createdById: ctx.user.id,
        workspaceId: ctx.workspace.id,
      },
    });

    realtimeBroker.publish({
      type: "project:created",
      workspaceId: ctx.workspace.id,
      actorId: ctx.user.id,
      entityId: project.id,
    });

    revalidateProjectPaths(project.id);
    return { ok: true as const, data: { id: project.id } };
  } catch (error) {
    if (error instanceof AuthorizationError) {
      return { ok: false as const, error: error.message };
    }
    return { ok: false as const, error: "Could not create project." };
  }
}

export async function updateProjectAction(input: UpdateProjectInput) {
  try {
    const ctx = await requireWorkspaceContext();
    const parsed = updateProjectSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false as const,
        error: parsed.error.issues[0]?.message ?? "Invalid project update",
      };
    }

    await assertProjectInWorkspace(parsed.data.id, ctx.workspace.id);

    const updated = await prisma.project.update({
      where: { id: parsed.data.id },
      data: {
        ...(parsed.data.name !== undefined ? { name: parsed.data.name } : {}),
        ...(parsed.data.description !== undefined
          ? { description: parsed.data.description || null }
          : {}),
        ...(parsed.data.color !== undefined ? { color: parsed.data.color } : {}),
        ...(parsed.data.status !== undefined
          ? { status: parsed.data.status }
          : {}),
        ...(parsed.data.isArchived !== undefined
          ? { isArchived: parsed.data.isArchived }
          : {}),
        ...(parsed.data.startDate !== undefined
          ? {
              startDate: parsed.data.startDate
                ? new Date(parsed.data.startDate)
                : null,
            }
          : {}),
        ...(parsed.data.dueDate !== undefined
          ? {
              dueDate: parsed.data.dueDate
                ? new Date(parsed.data.dueDate)
                : null,
            }
          : {}),
      },
    });

    realtimeBroker.publish({
      type: "project:updated",
      workspaceId: ctx.workspace.id,
      actorId: ctx.user.id,
      entityId: updated.id,
    });

    revalidateProjectPaths(updated.id);
    return { ok: true as const, data: { id: updated.id } };
  } catch (error) {
    if (error instanceof AuthorizationError) {
      return { ok: false as const, error: error.message };
    }
    return { ok: false as const, error: "Could not update project." };
  }
}

export async function archiveProjectAction(
  projectId: string,
  isArchived: boolean
) {
  try {
    const ctx = await requireWorkspaceContext();
    const existing = await assertProjectInWorkspace(projectId, ctx.workspace.id);

    if (
      existing.createdById !== ctx.user.id &&
      ctx.membership.role === WorkspaceRole.MEMBER
    ) {
      assertRole(
        ctx.membership.role,
        [WorkspaceRole.OWNER, WorkspaceRole.ADMIN],
        "Only workspace admins or the project creator can archive this project."
      );
    }

    await prisma.project.update({
      where: { id: projectId },
      data: { isArchived },
    });

    realtimeBroker.publish({
      type: "project:updated",
      workspaceId: ctx.workspace.id,
      actorId: ctx.user.id,
      entityId: projectId,
    });

    revalidateProjectPaths(projectId);
    return { ok: true as const };
  } catch (error) {
    if (error instanceof AuthorizationError) {
      return { ok: false as const, error: error.message };
    }
    return { ok: false as const, error: "Could not update archive status." };
  }
}

export async function deleteProjectAction(projectId: string) {
  try {
    const ctx = await requireWorkspaceContext();
    const existing = await assertProjectInWorkspace(projectId, ctx.workspace.id);

    if (
      existing.createdById !== ctx.user.id &&
      ctx.membership.role === WorkspaceRole.MEMBER
    ) {
      assertRole(
        ctx.membership.role,
        [WorkspaceRole.OWNER, WorkspaceRole.ADMIN],
        "Only workspace owners, admins, or the project creator can delete projects."
      );
    }

    await prisma.project.delete({
      where: { id: projectId },
    });

    realtimeBroker.publish({
      type: "project:deleted",
      workspaceId: ctx.workspace.id,
      actorId: ctx.user.id,
      entityId: projectId,
    });

    revalidateProjectPaths();
    return { ok: true as const };
  } catch (error) {
    if (error instanceof AuthorizationError) {
      return { ok: false as const, error: error.message };
    }
    return { ok: false as const, error: "Could not delete project." };
  }
}
