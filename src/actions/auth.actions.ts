"use server";

import bcrypt from "bcryptjs";
import { AuthError } from "next-auth";
import { signIn, signOut } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  loginSchema,
  registerSchema,
  type LoginInput,
  type RegisterInput,
} from "@/lib/validations/auth";
import { realtimeBroker } from "@/lib/realtime";

export async function loginAction(input: LoginInput) {
  const parsed = loginSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false as const,
      error: parsed.error.issues[0]?.message ?? "Invalid login credentials",
    };
  }

  try {
    await signIn("credentials", {
      email: parsed.data.email.toLowerCase(),
      password: parsed.data.password,
      redirect: false,
    });
    return { ok: true as const };
  } catch (error) {
    if (error instanceof AuthError) {
      return {
        ok: false as const,
        error: "Invalid email or password, or account is inactive.",
      };
    }
    return { ok: false as const, error: "Unable to sign in right now." };
  }
}

export async function logoutAction() {
  await signOut({ redirectTo: "/login" });
}

export async function registerInvitedUserAction(input: RegisterInput) {
  const parsed = registerSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false as const,
      error: parsed.error.issues[0]?.message ?? "Invalid registration details",
    };
  }

  const email = parsed.data.email.toLowerCase();

  try {
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return {
        ok: false as const,
        error: "An account with this email already exists.",
      };
    }

    const invite = await prisma.workspaceInvite.findFirst({
      where: {
        token: parsed.data.inviteToken,
        email,
        acceptedAt: null,
        expiresAt: { gt: new Date() },
      },
    });

    if (!invite) {
      return {
        ok: false as const,
        error:
          "Registration is restricted to invited team members. Check your email and invite token.",
      };
    }

    const passwordHash = await bcrypt.hash(parsed.data.password, 12);
    const palette = ["#6366F1", "#EC4899", "#10B981", "#F59E0B", "#3B82F6"];
    const avatar = palette[Math.floor(Math.random() * palette.length)];

    const createdUser = await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          name: parsed.data.name,
          email,
          passwordHash,
          avatar,
          role: invite.role,
          isActive: true,
        },
      });

      await tx.workspaceMember.create({
        data: {
          workspaceId: invite.workspaceId,
          userId: user.id,
          role: invite.role,
        },
      });

      await tx.workspaceInvite.update({
        where: { id: invite.id },
        data: { acceptedAt: new Date() },
      });

      return user;
    });

    realtimeBroker.publish({
      type: "team:updated",
      workspaceId: invite.workspaceId,
      actorId: createdUser.id,
    });

    return { ok: true as const };
  } catch {
    return {
      ok: false as const,
      error: "Failed to complete registration. Please try again.",
    };
  }
}
