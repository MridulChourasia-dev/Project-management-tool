import { WorkspaceRole } from "@prisma/client";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import type { SafeUser } from "@/types";

export class AuthorizationError extends Error {
  status: number;
  constructor(message: string, status = 403) {
    super(message);
    this.name = "AuthorizationError";
    this.status = status;
  }
}

export function sanitizeUser(user: {
  id: string;
  name: string;
  email: string;
  avatar: string | null;
  role: WorkspaceRole;
  isActive: boolean;
}): SafeUser {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    avatar: user.avatar,
    role: user.role,
    isActive: user.isActive,
  };
}

/**
 * Verifies the current server-side Auth.js session, checks the user is active,
 * and ensures they belong to the target workspace (or their primary workspace).
 * Never trusts client-supplied user IDs.
 */
export async function requireWorkspaceContext(requestedWorkspaceId?: string) {
  const session = await auth();
  if (!session?.user?.id) {
    throw new AuthorizationError("Authentication required", 401);
  }

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: {
      id: true,
      name: true,
      email: true,
      avatar: true,
      role: true,
      isActive: true,
    },
  });

  if (!user || !user.isActive) {
    throw new AuthorizationError("Account is inactive or unavailable", 403);
  }

  const membership = await prisma.workspaceMember.findFirst({
    where: requestedWorkspaceId
      ? { userId: user.id, workspaceId: requestedWorkspaceId }
      : { userId: user.id },
    include: {
      workspace: {
        select: {
          id: true,
          name: true,
          description: true,
        },
      },
    },
    orderBy: { joinedAt: "asc" },
  });

  if (!membership) {
    throw new AuthorizationError(
      "You do not have access to this workspace",
      403
    );
  }

  return {
    user: sanitizeUser(user),
    workspace: membership.workspace,
    membership: {
      id: membership.id,
      role: membership.role,
      workspaceId: membership.workspaceId,
      userId: membership.userId,
    },
  };
}

export function assertRole(
  role: WorkspaceRole,
  allowedRoles: WorkspaceRole[],
  message = "Insufficient workspace permissions for this action"
) {
  if (!allowedRoles.includes(role)) {
    throw new AuthorizationError(message, 403);
  }
}

export async function assertProjectInWorkspace(
  projectId: string,
  workspaceId: string
) {
  const project = await prisma.project.findFirst({
    where: {
      id: projectId,
      workspaceId,
    },
  });
  if (!project) {
    throw new AuthorizationError(
      "Project not found in your active workspace",
      404
    );
  }
  return project;
}

export async function assertTaskInWorkspace(
  taskId: string,
  workspaceId: string
) {
  const task = await prisma.task.findFirst({
    where: {
      id: taskId,
      project: {
        workspaceId,
      },
    },
    include: {
      project: true,
    },
  });
  if (!task) {
    throw new AuthorizationError(
      "Task not found in your active workspace",
      404
    );
  }
  return task;
}

export async function assertAssigneeInWorkspace(
  assigneeId: string | null | undefined,
  workspaceId: string
) {
  if (!assigneeId) return null;
  const member = await prisma.workspaceMember.findUnique({
    where: {
      workspaceId_userId: {
        workspaceId,
        userId: assigneeId,
      },
    },
    include: {
      user: {
        select: {
          id: true,
          name: true,
          email: true,
          avatar: true,
          role: true,
          isActive: true,
        },
      },
    },
  });

  if (!member || !member.user.isActive) {
    throw new AuthorizationError(
      "Selected assignee is not an active member of this workspace",
      400
    );
  }
  return sanitizeUser(member.user);
}
