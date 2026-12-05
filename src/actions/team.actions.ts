"use server";

import crypto from "crypto";
import { revalidatePath } from "next/cache";
import { addDays } from "date-fns";
import { WorkspaceRole } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import {
  AuthorizationError,
  assertRole,
  requireWorkspaceContext,
} from "@/lib/permissions";
import {
  inviteMemberSchema,
  updateMemberRoleSchema,
  updateProfileSchema,
  updateWorkspaceSchema,
} from "@/lib/validations/team";
import { realtimeBroker } from "@/lib/realtime";

export async function inviteMemberAction(input: {
  email: string;
  role: WorkspaceRole;
}) {
  try {
    const ctx = await requireWorkspaceContext();
    assertRole(
      ctx.membership.role,
      [WorkspaceRole.OWNER, WorkspaceRole.ADMIN],
      "Only workspace owners and admins can invite new team members."
    );

    const parsed = inviteMemberSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false as const,
        error: parsed.error.issues[0]?.message ?? "Invalid invite details",
      };
    }

    const email = parsed.data.email.toLowerCase();
    const existingMember = await prisma.workspaceMember.findFirst({
      where: {
        workspaceId: ctx.workspace.id,
        user: { email },
      },
    });
    if (existingMember) {
      return {
        ok: false as const,
        error: "This user is already a member of the workspace.",
      };
    }

    const token = `TF-${crypto.randomBytes(4).toString("hex").toUpperCase()}`;

    const invite = await prisma.workspaceInvite.create({
      data: {
        email,
        role: parsed.data.role,
        token,
        workspaceId: ctx.workspace.id,
        invitedById: ctx.user.id,
        expiresAt: addDays(new Date(), 14),
      },
    });

    revalidatePath("/team");
    return {
      ok: true as const,
      data: { id: invite.id, token: invite.token, email: invite.email },
    };
  } catch (error) {
    if (error instanceof AuthorizationError) {
      return { ok: false as const, error: error.message };
    }
    return { ok: false as const, error: "Could not create team invite." };
  }
}

export async function revokeInviteAction(inviteId: string) {
  try {
    const ctx = await requireWorkspaceContext();
    assertRole(ctx.membership.role, [WorkspaceRole.OWNER, WorkspaceRole.ADMIN]);

    await prisma.workspaceInvite.deleteMany({
      where: { id: inviteId, workspaceId: ctx.workspace.id },
    });

    revalidatePath("/team");
    return { ok: true as const };
  } catch (error) {
    if (error instanceof AuthorizationError) {
      return { ok: false as const, error: error.message };
    }
    return { ok: false as const, error: "Could not revoke invite." };
  }
}

export async function updateMemberRoleAction(input: {
  memberId: string;
  role: WorkspaceRole;
}) {
  try {
    const ctx = await requireWorkspaceContext();
    assertRole(
      ctx.membership.role,
      [WorkspaceRole.OWNER],
      "Only the workspace owner can change member roles."
    );

    const parsed = updateMemberRoleSchema.safeParse(input);
    if (!parsed.success) {
      return { ok: false as const, error: "Invalid role update" };
    }

    const target = await prisma.workspaceMember.findFirst({
      where: { id: parsed.data.memberId, workspaceId: ctx.workspace.id },
    });
    if (!target) {
      return { ok: false as const, error: "Workspace member not found." };
    }
    if (target.userId === ctx.user.id && parsed.data.role !== "OWNER") {
      return {
        ok: false as const,
        error: "You cannot demote yourself as the workspace owner.",
      };
    }

    await prisma.$transaction([
      prisma.workspaceMember.update({
        where: { id: target.id },
        data: { role: parsed.data.role },
      }),
      prisma.user.update({
        where: { id: target.userId },
        data: { role: parsed.data.role },
      }),
    ]);

    realtimeBroker.publish({
      type: "team:updated",
      workspaceId: ctx.workspace.id,
      actorId: ctx.user.id,
    });

    revalidatePath("/team");
    return { ok: true as const };
  } catch (error) {
    if (error instanceof AuthorizationError) {
      return { ok: false as const, error: error.message };
    }
    return { ok: false as const, error: "Could not update member role." };
  }
}

export async function updateWorkspaceAction(input: {
  name: string;
  description?: string | null;
}) {
  try {
    const ctx = await requireWorkspaceContext();
    assertRole(
      ctx.membership.role,
      [WorkspaceRole.OWNER, WorkspaceRole.ADMIN],
      "Only owners or admins can update workspace settings."
    );

    const parsed = updateWorkspaceSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false as const,
        error: parsed.error.issues[0]?.message ?? "Invalid workspace settings",
      };
    }

    await prisma.workspace.update({
      where: { id: ctx.workspace.id },
      data: {
        name: parsed.data.name,
        description: parsed.data.description || null,
      },
    });

    revalidatePath("/settings");
    revalidatePath("/dashboard");
    return { ok: true as const };
  } catch (error) {
    if (error instanceof AuthorizationError) {
      return { ok: false as const, error: error.message };
    }
    return { ok: false as const, error: "Could not update workspace." };
  }
}

export async function updateProfileAction(input: {
  name: string;
  avatar?: string;
}) {
  try {
    const ctx = await requireWorkspaceContext();
    const parsed = updateProfileSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false as const,
        error: parsed.error.issues[0]?.message ?? "Invalid profile input",
      };
    }

    await prisma.user.update({
      where: { id: ctx.user.id },
      data: {
        name: parsed.data.name,
        ...(parsed.data.avatar ? { avatar: parsed.data.avatar } : {}),
      },
    });

    realtimeBroker.publish({
      type: "team:updated",
      workspaceId: ctx.workspace.id,
      actorId: ctx.user.id,
    });

    revalidatePath("/settings");
    revalidatePath("/team");
    revalidatePath("/dashboard");
    return { ok: true as const };
  } catch (error) {
    if (error instanceof AuthorizationError) {
      return { ok: false as const, error: error.message };
    }
    return { ok: false as const, error: "Could not update profile." };
  }
}
