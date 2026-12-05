import { NextRequest, NextResponse } from "next/server";
import { NotificationType } from "@prisma/client";
import { endOfDay, subHours } from "date-fns";
import { prisma } from "@/lib/prisma";
import { AuthorizationError, requireWorkspaceContext } from "@/lib/permissions";
import { getNotifications } from "@/lib/queries";
import {
  markAllNotificationsReadAction,
  markNotificationReadAction,
} from "@/actions/notification.actions";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const ctx = await requireWorkspaceContext();

    // Generate daily deadline reminders for tasks assigned to the user due today or overdue
    const todayEnd = endOfDay(new Date());
    const recentCutoff = subHours(new Date(), 24);

    const dueTasks = await prisma.task.findMany({
      where: {
        assigneeId: ctx.user.id,
        status: { not: "DONE" },
        dueDate: { lte: todayEnd },
        project: { workspaceId: ctx.workspace.id, isArchived: false },
      },
      select: { id: true, title: true, dueDate: true },
      take: 5,
    });

    for (const task of dueTasks) {
      const existing = await prisma.notification.findFirst({
        where: {
          userId: ctx.user.id,
          taskId: task.id,
          type: NotificationType.DEADLINE_REMINDER,
          createdAt: { gte: recentCutoff },
        },
        select: { id: true },
      });

      if (!existing) {
        const isPast = task.dueDate && task.dueDate < new Date();
        await prisma.notification.create({
          data: {
            title: "Deadline Reminder",
            message: isPast
              ? `"${task.title}" is past its due date`
              : `"${task.title}" is due today`,
            type: NotificationType.DEADLINE_REMINDER,
            userId: ctx.user.id,
            taskId: task.id,
          },
        });
      }
    }

    const data = await getNotifications(30);
    return NextResponse.json(data);
  } catch (error) {
    if (error instanceof AuthorizationError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.status }
      );
    }
    return NextResponse.json(
      { error: "Failed to load notifications" },
      { status: 500 }
    );
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const body = await request.json();
    if (body?.markAll) {
      const res = await markAllNotificationsReadAction();
      return NextResponse.json(res);
    }
    if (body?.id) {
      const res = await markNotificationReadAction(String(body.id));
      return NextResponse.json(res);
    }
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  } catch {
    return NextResponse.json(
      { error: "Failed to update notifications" },
      { status: 400 }
    );
  }
}
