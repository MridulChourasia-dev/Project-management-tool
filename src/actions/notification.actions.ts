"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { AuthorizationError, requireWorkspaceContext } from "@/lib/permissions";

export async function markNotificationReadAction(notificationId: string) {
  try {
    const ctx = await requireWorkspaceContext();
    await prisma.notification.updateMany({
      where: { id: notificationId, userId: ctx.user.id },
      data: { isRead: true },
    });
    revalidatePath("/dashboard");
    return { ok: true as const };
  } catch (error) {
    if (error instanceof AuthorizationError) {
      return { ok: false as const, error: error.message };
    }
    return { ok: false as const, error: "Could not mark notification read." };
  }
}

export async function markAllNotificationsReadAction() {
  try {
    const ctx = await requireWorkspaceContext();
    await prisma.notification.updateMany({
      where: { userId: ctx.user.id, isRead: false },
      data: { isRead: true },
    });
    revalidatePath("/dashboard");
    return { ok: true as const };
  } catch (error) {
    if (error instanceof AuthorizationError) {
      return { ok: false as const, error: error.message };
    }
    return { ok: false as const, error: "Could not clear notifications." };
  }
}
