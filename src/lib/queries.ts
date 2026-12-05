import { Prisma, TaskPriority, TaskStatus } from "@prisma/client";
import { endOfWeek, isAfter, isBefore, startOfDay, startOfWeek } from "date-fns";
import { prisma } from "@/lib/prisma";
import {
  assertProjectInWorkspace,
  assertTaskInWorkspace,
  requireWorkspaceContext,
  sanitizeUser,
} from "@/lib/permissions";
import type {
  DashboardActivityItem,
  NotificationItem,
  ProjectSummary,
  SafeUser,
  TaskActivityItem,
  TaskCommentItem,
  TaskItem,
  TeamMemberStats,
} from "@/types";

const safeUserSelect = {
  id: true,
  name: true,
  email: true,
  avatar: true,
  role: true,
  isActive: true,
} satisfies Prisma.UserSelect;

function serializeTask(
  t: Prisma.TaskGetPayload<{
    include: {
      project: { select: { id: true; name: true; color: true; status: true } };
      assignee: { select: typeof safeUserSelect };
      createdBy: { select: typeof safeUserSelect };
      _count: { select: { comments: true } };
    };
  }>
): TaskItem {
  return {
    id: t.id,
    title: t.title,
    description: t.description,
    status: t.status,
    priority: t.priority,
    dueDate: t.dueDate ? t.dueDate.toISOString() : null,
    estimatedHours: t.estimatedHours,
    position: t.position,
    projectId: t.projectId,
    assigneeId: t.assigneeId,
    createdById: t.createdById,
    createdAt: t.createdAt.toISOString(),
    updatedAt: t.updatedAt.toISOString(),
    project: t.project,
    assignee: t.assignee ? sanitizeUser(t.assignee) : null,
    createdBy: sanitizeUser(t.createdBy),
    _count: t._count,
  };
}

export async function getWorkspaceBootstrap() {
  const ctx = await requireWorkspaceContext();

  const [memberships, projects, unreadCount] = await Promise.all([
    prisma.workspaceMember.findMany({
      where: { workspaceId: ctx.workspace.id },
      include: { user: { select: safeUserSelect } },
      orderBy: { joinedAt: "asc" },
    }),
    prisma.project.findMany({
      where: { workspaceId: ctx.workspace.id, isArchived: false },
      select: { id: true, name: true, color: true, status: true },
      orderBy: { createdAt: "asc" },
    }),
    prisma.notification.count({
      where: { userId: ctx.user.id, isRead: false },
    }),
  ]);

  return {
    user: ctx.user,
    workspace: {
      ...ctx.workspace,
      role: ctx.membership.role,
    },
    members: memberships
      .filter((m) => m.user.isActive)
      .map((m) => sanitizeUser(m.user)),
    projects,
    unreadCount,
  };
}

export async function getProjectsList(
  includeArchived = false
): Promise<ProjectSummary[]> {
  const ctx = await requireWorkspaceContext();

  const projects = await prisma.project.findMany({
    where: {
      workspaceId: ctx.workspace.id,
      ...(includeArchived ? {} : { isArchived: false }),
    },
    include: {
      createdBy: { select: safeUserSelect },
      tasks: {
        select: {
          id: true,
          status: true,
          dueDate: true,
          assignee: { select: safeUserSelect },
        },
      },
    },
    orderBy: [{ isArchived: "asc" }, { createdAt: "desc" }],
  });

  const todayStart = startOfDay(new Date());

  return projects.map((p) => {
    const totalTasks = p.tasks.length;
    const completedTasks = p.tasks.filter((t) => t.status === "DONE").length;
    const overdueTasks = p.tasks.filter(
      (t) =>
        t.status !== "DONE" &&
        t.dueDate !== null &&
        isBefore(startOfDay(t.dueDate), todayStart)
    ).length;
    const progress =
      totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

    const memberMap = new Map<string, SafeUser>();
    memberMap.set(p.createdBy.id, sanitizeUser(p.createdBy));
    for (const t of p.tasks) {
      if (t.assignee) {
        memberMap.set(t.assignee.id, sanitizeUser(t.assignee));
      }
    }

    return {
      id: p.id,
      name: p.name,
      description: p.description,
      color: p.color,
      status: p.status,
      isArchived: p.isArchived,
      startDate: p.startDate ? p.startDate.toISOString() : null,
      dueDate: p.dueDate ? p.dueDate.toISOString() : null,
      createdById: p.createdById,
      workspaceId: p.workspaceId,
      createdAt: p.createdAt.toISOString(),
      updatedAt: p.updatedAt.toISOString(),
      createdBy: sanitizeUser(p.createdBy),
      stats: {
        totalTasks,
        completedTasks,
        overdueTasks,
        progress,
      },
      members: Array.from(memberMap.values()),
    };
  });
}

export async function getProjectDetail(projectId: string) {
  const ctx = await requireWorkspaceContext();
  await assertProjectInWorkspace(projectId, ctx.workspace.id);

  const project = await prisma.project.findFirst({
    where: { id: projectId, workspaceId: ctx.workspace.id },
    include: {
      createdBy: { select: safeUserSelect },
      tasks: {
        include: {
          project: {
            select: { id: true, name: true, color: true, status: true },
          },
          assignee: { select: safeUserSelect },
          createdBy: { select: safeUserSelect },
          _count: { select: { comments: true } },
        },
        orderBy: [{ status: "asc" }, { position: "asc" }, { createdAt: "desc" }],
      },
    },
  });

  if (!project) return null;

  const todayStart = startOfDay(new Date());
  const totalTasks = project.tasks.length;
  const completedTasks = project.tasks.filter(
    (t) => t.status === "DONE"
  ).length;
  const overdueTasks = project.tasks.filter(
    (t) =>
      t.status !== "DONE" &&
      t.dueDate !== null &&
      isBefore(startOfDay(t.dueDate), todayStart)
  ).length;

  const memberMap = new Map<string, SafeUser>();
  memberMap.set(project.createdBy.id, sanitizeUser(project.createdBy));
  for (const t of project.tasks) {
    if (t.assignee) {
      memberMap.set(t.assignee.id, sanitizeUser(t.assignee));
    }
  }

  return {
    project: {
      id: project.id,
      name: project.name,
      description: project.description,
      color: project.color,
      status: project.status,
      isArchived: project.isArchived,
      startDate: project.startDate ? project.startDate.toISOString() : null,
      dueDate: project.dueDate ? project.dueDate.toISOString() : null,
      createdById: project.createdById,
      workspaceId: project.workspaceId,
      createdAt: project.createdAt.toISOString(),
      updatedAt: project.updatedAt.toISOString(),
      createdBy: sanitizeUser(project.createdBy),
      stats: {
        totalTasks,
        completedTasks,
        overdueTasks,
        progress:
          totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0,
      },
      members: Array.from(memberMap.values()),
    } satisfies ProjectSummary,
    tasks: project.tasks.map(serializeTask),
  };
}

export async function getBoardData() {
  const ctx = await requireWorkspaceContext();

  const tasks = await prisma.task.findMany({
    where: {
      project: {
        workspaceId: ctx.workspace.id,
        isArchived: false,
      },
    },
    include: {
      project: { select: { id: true, name: true, color: true, status: true } },
      assignee: { select: safeUserSelect },
      createdBy: { select: safeUserSelect },
      _count: { select: { comments: true } },
    },
    orderBy: [{ position: "asc" }, { createdAt: "desc" }],
  });

  return tasks.map(serializeTask);
}

export interface TaskQueryParams {
  page?: number;
  pageSize?: number;
  search?: string;
  status?: TaskStatus | "ALL";
  priority?: TaskPriority | "ALL";
  assigneeId?: string | "ALL";
  projectId?: string | "ALL";
  overdueOnly?: boolean;
}

export async function getTasksList(params: TaskQueryParams = {}) {
  const ctx = await requireWorkspaceContext();
  const page = Math.max(1, params.page ?? 1);
  const pageSize = Math.min(50, Math.max(1, params.pageSize ?? 12));
  const todayStart = startOfDay(new Date());

  const where: Prisma.TaskWhereInput = {
    project: {
      workspaceId: ctx.workspace.id,
      isArchived: false,
    },
    ...(params.status && params.status !== "ALL"
      ? { status: params.status }
      : {}),
    ...(params.priority && params.priority !== "ALL"
      ? { priority: params.priority }
      : {}),
    ...(params.assigneeId && params.assigneeId !== "ALL"
      ? params.assigneeId === "UNASSIGNED"
        ? { assigneeId: null }
        : { assigneeId: params.assigneeId }
      : {}),
    ...(params.projectId && params.projectId !== "ALL"
      ? { projectId: params.projectId }
      : {}),
    ...(params.overdueOnly
      ? {
          status: { not: "DONE" },
          dueDate: { lt: todayStart },
        }
      : {}),
    ...(params.search?.trim()
      ? {
          OR: [
            { title: { contains: params.search.trim(), mode: "insensitive" } },
            {
              description: {
                contains: params.search.trim(),
                mode: "insensitive",
              },
            },
          ],
        }
      : {}),
  };

  const [total, items] = await Promise.all([
    prisma.task.count({ where }),
    prisma.task.findMany({
      where,
      include: {
        project: {
          select: { id: true, name: true, color: true, status: true },
        },
        assignee: { select: safeUserSelect },
        createdBy: { select: safeUserSelect },
        _count: { select: { comments: true } },
      },
      orderBy: [{ dueDate: "asc" }, { updatedAt: "desc" }],
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
  ]);

  return {
    items: items.map(serializeTask),
    total,
    page,
    pageSize,
    totalPages: Math.max(1, Math.ceil(total / pageSize)),
  };
}

export async function getTaskDetail(taskId: string) {
  const ctx = await requireWorkspaceContext();
  await assertTaskInWorkspace(taskId, ctx.workspace.id);

  const task = await prisma.task.findUnique({
    where: { id: taskId },
    include: {
      project: { select: { id: true, name: true, color: true, status: true } },
      assignee: { select: safeUserSelect },
      createdBy: { select: safeUserSelect },
      _count: { select: { comments: true } },
      comments: {
        include: { user: { select: safeUserSelect } },
        orderBy: { createdAt: "asc" },
      },
      activities: {
        include: { actor: { select: safeUserSelect } },
        orderBy: { createdAt: "desc" },
        take: 30,
      },
    },
  });

  if (!task) return null;

  return {
    task: serializeTask(task),
    comments: task.comments.map(
      (c): TaskCommentItem => ({
        id: c.id,
        content: c.content,
        taskId: c.taskId,
        userId: c.userId,
        createdAt: c.createdAt.toISOString(),
        updatedAt: c.updatedAt.toISOString(),
        user: sanitizeUser(c.user),
      })
    ),
    activities: task.activities.map(
      (a): TaskActivityItem => ({
        id: a.id,
        action: a.action,
        description: a.description,
        taskId: a.taskId,
        actorId: a.actorId,
        createdAt: a.createdAt.toISOString(),
        actor: sanitizeUser(a.actor),
      })
    ),
  };
}

export async function getTeamStats(): Promise<{
  members: TeamMemberStats[];
  invites: {
    id: string;
    email: string;
    token: string;
    role: string;
    expiresAt: string;
    acceptedAt: string | null;
  }[];
}> {
  const ctx = await requireWorkspaceContext();
  const todayStart = startOfDay(new Date());

  const [memberships, tasks, invites] = await Promise.all([
    prisma.workspaceMember.findMany({
      where: { workspaceId: ctx.workspace.id },
      include: { user: { select: safeUserSelect } },
      orderBy: { joinedAt: "asc" },
    }),
    prisma.task.findMany({
      where: {
        project: { workspaceId: ctx.workspace.id, isArchived: false },
        assigneeId: { not: null },
      },
      select: {
        id: true,
        status: true,
        dueDate: true,
        estimatedHours: true,
        assigneeId: true,
      },
    }),
    prisma.workspaceInvite.findMany({
      where: { workspaceId: ctx.workspace.id, acceptedAt: null },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  const maxWeeklyHours = 40;

  const members: TeamMemberStats[] = memberships.map((m) => {
    const memberTasks = tasks.filter((t) => t.assigneeId === m.userId);
    const completedTasks = memberTasks.filter(
      (t) => t.status === "DONE"
    ).length;
    const pendingTasks = memberTasks.filter((t) => t.status !== "DONE").length;
    const overdueTasks = memberTasks.filter(
      (t) =>
        t.status !== "DONE" &&
        t.dueDate !== null &&
        isBefore(startOfDay(t.dueDate), todayStart)
    ).length;
    const estimatedHoursRemaining = memberTasks
      .filter((t) => t.status !== "DONE")
      .reduce((sum, t) => sum + (t.estimatedHours ?? 0), 0);

    const workloadPercent = Math.min(
      100,
      Math.round((estimatedHoursRemaining / maxWeeklyHours) * 100)
    );

    return {
      memberId: m.id,
      role: m.role,
      joinedAt: m.joinedAt.toISOString(),
      user: sanitizeUser(m.user),
      assignedTasks: memberTasks.length,
      completedTasks,
      pendingTasks,
      overdueTasks,
      estimatedHoursRemaining,
      workloadPercent,
    };
  });

  return {
    members,
    invites:
      ctx.membership.role === "OWNER" || ctx.membership.role === "ADMIN"
        ? invites.map((inv) => ({
            id: inv.id,
            email: inv.email,
            token: inv.token,
            role: inv.role,
            expiresAt: inv.expiresAt.toISOString(),
            acceptedAt: inv.acceptedAt ? inv.acceptedAt.toISOString() : null,
          }))
        : [],
  };
}

export async function getDashboardData() {
  const ctx = await requireWorkspaceContext();
  const todayStart = startOfDay(new Date());
  const weekStart = startOfWeek(todayStart, { weekStartsOn: 1 });
  const weekEnd = endOfWeek(todayStart, { weekStartsOn: 1 });

  const [projects, tasks, teamData, recentActivities] = await Promise.all([
    getProjectsList(false),
    getBoardData(),
    getTeamStats(),
    prisma.taskActivity.findMany({
      where: {
        task: {
          project: { workspaceId: ctx.workspace.id },
        },
      },
      include: {
        actor: { select: safeUserSelect },
        task: {
          select: {
            id: true,
            title: true,
            project: { select: { id: true, name: true, color: true } },
          },
        },
      },
      orderBy: { createdAt: "desc" },
      take: 12,
    }),
  ]);

  const totalProjects = projects.length;
  const totalTasks = tasks.length;
  const overdueTasks = tasks.filter(
    (t) =>
      t.status !== "DONE" &&
      t.dueDate !== null &&
      isBefore(startOfDay(new Date(t.dueDate)), todayStart)
  ).length;
  const dueThisWeekTasks = tasks.filter((t) => {
    if (t.status === "DONE" || !t.dueDate) return false;
    const d = new Date(t.dueDate);
    return !isBefore(d, todayStart) && !isAfter(d, weekEnd) && !isBefore(d, weekStart);
  }).length;
  const openTasks = tasks.filter((t) => t.status !== "DONE").length;
  const completedTasks = tasks.filter((t) => t.status === "DONE").length;

  const upcomingDeadlines = tasks
    .filter((t) => t.status !== "DONE" && t.dueDate !== null)
    .sort(
      (a, b) =>
        new Date(a.dueDate!).getTime() - new Date(b.dueDate!).getTime()
    )
    .slice(0, 8);

  return {
    stats: {
      totalProjects,
      totalTasks,
      overdueTasks,
      dueThisWeekTasks,
      openTasks,
      completedTasks,
    },
    projects,
    tasks,
    teamWorkload: teamData.members,
    upcomingDeadlines,
    recentActivities: recentActivities.map(
      (a): DashboardActivityItem => ({
        id: a.id,
        action: a.action,
        description: a.description,
        createdAt: a.createdAt.toISOString(),
        actor: sanitizeUser(a.actor),
        task: a.task,
      })
    ),
  };
}

export async function getNotifications(limit = 30): Promise<{
  items: NotificationItem[];
  unreadCount: number;
}> {
  const ctx = await requireWorkspaceContext();

  const [items, unreadCount] = await Promise.all([
    prisma.notification.findMany({
      where: { userId: ctx.user.id },
      orderBy: { createdAt: "desc" },
      take: limit,
    }),
    prisma.notification.count({
      where: { userId: ctx.user.id, isRead: false },
    }),
  ]);

  return {
    items: items.map((n) => ({
      id: n.id,
      title: n.title,
      message: n.message,
      type: n.type,
      userId: n.userId,
      taskId: n.taskId,
      isRead: n.isRead,
      createdAt: n.createdAt.toISOString(),
    })),
    unreadCount,
  };
}
