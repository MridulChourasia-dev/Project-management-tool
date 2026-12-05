import {
  NotificationType,
  PrismaClient,
  ProjectStatus,
  TaskPriority,
  TaskStatus,
  WorkspaceRole,
} from "@prisma/client";
import bcrypt from "bcryptjs";
import { addDays, subDays } from "date-fns";

const prisma = new PrismaClient();

async function main() {
  const password = process.env.SEED_USER_PASSWORD || "TeamFlow123!";
  const workspaceName = process.env.SEED_WORKSPACE_NAME || "TeamFlow Studio";
  const passwordHash = await bcrypt.hash(password, 12);

  console.log("Seeding TeamFlow database...");

  // 1. Upsert the 3 initial team members (Alex, Maya, Liam)
  const alex = await prisma.user.upsert({
    where: { email: "alex@teamflow.dev" },
    update: { name: "Alex", isActive: true, role: WorkspaceRole.OWNER },
    create: {
      name: "Alex",
      email: "alex@teamflow.dev",
      passwordHash,
      avatar: "#6366F1",
      role: WorkspaceRole.OWNER,
      isActive: true,
    },
  });

  const maya = await prisma.user.upsert({
    where: { email: "maya@teamflow.dev" },
    update: { name: "Maya", isActive: true, role: WorkspaceRole.ADMIN },
    create: {
      name: "Maya",
      email: "maya@teamflow.dev",
      passwordHash,
      avatar: "#EC4899",
      role: WorkspaceRole.ADMIN,
      isActive: true,
    },
  });

  const liam = await prisma.user.upsert({
    where: { email: "liam@teamflow.dev" },
    update: { name: "Liam", isActive: true, role: WorkspaceRole.MEMBER },
    create: {
      name: "Liam",
      email: "liam@teamflow.dev",
      passwordHash,
      avatar: "#10B981",
      role: WorkspaceRole.MEMBER,
      isActive: true,
    },
  });

  // 2. Ensure shared workspace exists
  let workspace = await prisma.workspace.findFirst({
    where: { name: workspaceName },
  });

  if (!workspace) {
    workspace = await prisma.workspace.create({
      data: {
        name: workspaceName,
        description:
          "Shared workspace for our three-person product engineering and design team.",
      },
    });
  }

  // 3. Ensure workspace memberships
  await prisma.workspaceMember.upsert({
    where: {
      workspaceId_userId: { workspaceId: workspace.id, userId: alex.id },
    },
    update: { role: WorkspaceRole.OWNER },
    create: {
      workspaceId: workspace.id,
      userId: alex.id,
      role: WorkspaceRole.OWNER,
    },
  });

  await prisma.workspaceMember.upsert({
    where: {
      workspaceId_userId: { workspaceId: workspace.id, userId: maya.id },
    },
    update: { role: WorkspaceRole.ADMIN },
    create: {
      workspaceId: workspace.id,
      userId: maya.id,
      role: WorkspaceRole.ADMIN,
    },
  });

  await prisma.workspaceMember.upsert({
    where: {
      workspaceId_userId: { workspaceId: workspace.id, userId: liam.id },
    },
    update: { role: WorkspaceRole.MEMBER },
    create: {
      workspaceId: workspace.id,
      userId: liam.id,
      role: WorkspaceRole.MEMBER,
    },
  });

  // 4. Create a sample pending invite for registration testing
  await prisma.workspaceInvite.upsert({
    where: { token: "TEAMFLOW-DEMO-INVITE" },
    update: {},
    create: {
      email: "sam@teamflow.dev",
      token: "TEAMFLOW-DEMO-INVITE",
      role: WorkspaceRole.MEMBER,
      workspaceId: workspace.id,
      invitedById: alex.id,
      expiresAt: addDays(new Date(), 30),
    },
  });

  // 5. Seed projects & tasks idempotently
  const existingProjects = await prisma.project.count({
    where: { workspaceId: workspace.id },
  });

  if (existingProjects === 0) {
    const now = new Date();

    const launchProject = await prisma.project.create({
      data: {
        name: "Q4 Product Launch",
        description:
          "End-to-end launch readiness, onboarding sequence, and checkout reliability.",
        color: "#6366F1",
        status: ProjectStatus.ACTIVE,
        startDate: subDays(now, 14),
        dueDate: addDays(now, 14),
        createdById: alex.id,
        workspaceId: workspace.id,
      },
    });

    const brandProject = await prisma.project.create({
      data: {
        name: "Brand & Pricing Refresh",
        description:
          "Updated visual identity, hero exploration, and changelog communications.",
        color: "#EC4899",
        status: ProjectStatus.ACTIVE,
        startDate: subDays(now, 10),
        dueDate: addDays(now, 10),
        createdById: maya.id,
        workspaceId: workspace.id,
      },
    });

    const infraProject = await prisma.project.create({
      data: {
        name: "Analytics & Platform Ops",
        description:
          "Staging database migration, telemetry pipelines, and weekly executive metrics.",
        color: "#10B981",
        status: ProjectStatus.PLANNING,
        startDate: subDays(now, 21),
        dueDate: addDays(now, 21),
        createdById: liam.id,
        workspaceId: workspace.id,
      },
    });

    const seedTasks = [
      {
        title: "Draft the launch checklist",
        description:
          "List every step from the final test to the launch note.",
        status: TaskStatus.TODO,
        priority: TaskPriority.HIGH,
        dueDate: subDays(now, 2),
        estimatedHours: 3,
        position: 0,
        projectId: launchProject.id,
        assigneeId: alex.id,
        createdById: alex.id,
      },
      {
        title: "Write the onboarding email sequence",
        description:
          "Draft 4-part activation sequence for newly invited workspace teams.",
        status: TaskStatus.TODO,
        priority: TaskPriority.MEDIUM,
        dueDate: addDays(now, 2),
        estimatedHours: 4,
        position: 1,
        projectId: launchProject.id,
        assigneeId: maya.id,
        createdById: alex.id,
      },
      {
        title: "Design the pricing page hero",
        description: "Two options for the team to pick from.",
        status: TaskStatus.IN_PROGRESS,
        priority: TaskPriority.HIGH,
        dueDate: subDays(now, 1),
        estimatedHours: 5,
        position: 0,
        projectId: brandProject.id,
        assigneeId: maya.id,
        createdById: maya.id,
      },
      {
        title: "Fix the checkout timeout bug",
        description:
          "Investigate webhook retry race condition on slow payment confirmations.",
        status: TaskStatus.IN_PROGRESS,
        priority: TaskPriority.URGENT,
        dueDate: addDays(now, 1),
        estimatedHours: 2,
        position: 1,
        projectId: launchProject.id,
        assigneeId: liam.id,
        createdById: alex.id,
      },
      {
        title: "Review the new logo options",
        description:
          "Final pass on SVG mark weights for light and dark surfaces.",
        status: TaskStatus.REVIEW,
        priority: TaskPriority.MEDIUM,
        dueDate: addDays(now, 3),
        estimatedHours: 1,
        position: 0,
        projectId: brandProject.id,
        assigneeId: alex.id,
        createdById: maya.id,
      },
      {
        title: "Set up the weekly analytics report",
        description: "One page: visits, sign-ups and tasks done.",
        status: TaskStatus.REVIEW,
        priority: TaskPriority.LOW,
        dueDate: addDays(now, 9),
        estimatedHours: 2,
        position: 1,
        projectId: infraProject.id,
        assigneeId: liam.id,
        createdById: liam.id,
      },
      {
        title: "Move the staging database",
        description:
          "Migrate staging cluster to managed PostgreSQL 16 volume.",
        status: TaskStatus.DONE,
        priority: TaskPriority.MEDIUM,
        dueDate: subDays(now, 5),
        estimatedHours: 6,
        position: 0,
        projectId: infraProject.id,
        assigneeId: liam.id,
        createdById: liam.id,
      },
      {
        title: "Publish the monthly changelog",
        description:
          "Summarize November performance improvements and UI polish.",
        status: TaskStatus.DONE,
        priority: TaskPriority.LOW,
        dueDate: subDays(now, 3),
        estimatedHours: 1,
        position: 1,
        projectId: brandProject.id,
        assigneeId: alex.id,
        createdById: alex.id,
      },
    ];

    const createdTasks = [];
    for (const item of seedTasks) {
      const task = await prisma.task.create({ data: item });
      createdTasks.push(task);

      await prisma.taskActivity.create({
        data: {
          action: "TASK_CREATED",
          description: `created "${task.title}" in ${task.status.replace("_", " ")}`,
          taskId: task.id,
          actorId: task.createdById,
        },
      });
    }

    // Add initial comments & activity on key tasks
    await prisma.taskComment.createMany({
      data: [
        {
          taskId: createdTasks[2].id,
          userId: maya.id,
          content:
            "Uploaded both hero variants — Option A keeps the KPI strip above the fold, Option B emphasizes the interactive board preview.",
        },
        {
          taskId: createdTasks[2].id,
          userId: alex.id,
          content:
            "Option A feels much closer to our minimal Linear/Raycast direction. Let's refine the contrast on light mode.",
        },
        {
          taskId: createdTasks[3].id,
          userId: liam.id,
          content:
            "Isolated the timeout to connection pooling under burst retries. Patch is in testing now.",
        },
      ],
    });

    await prisma.taskActivity.createMany({
      data: [
        {
          action: "COMMENT_ADDED",
          description: `commented on "${createdTasks[2].title}"`,
          taskId: createdTasks[2].id,
          actorId: alex.id,
        },
        {
          action: "STATUS_CHANGED",
          description: `moved "${createdTasks[4].title}" to Review`,
          taskId: createdTasks[4].id,
          actorId: maya.id,
        },
      ],
    });

    await prisma.notification.createMany({
      data: [
        {
          title: "Task Assigned",
          message: 'Alex assigned you "Fix the checkout timeout bug"',
          type: NotificationType.TASK_ASSIGNED,
          userId: liam.id,
          taskId: createdTasks[3].id,
          isRead: false,
        },
        {
          title: "New Comment",
          message: 'Alex commented on "Design the pricing page hero"',
          type: NotificationType.COMMENT_ADDED,
          userId: maya.id,
          taskId: createdTasks[2].id,
          isRead: false,
        },
        {
          title: "Deadline Reminder",
          message: '"Draft the launch checklist" is overdue by 2 days',
          type: NotificationType.DEADLINE_REMINDER,
          userId: alex.id,
          taskId: createdTasks[0].id,
          isRead: false,
        },
      ],
    });
  }

  console.log("TeamFlow seed completed successfully.");
}

main()
  .catch((e) => {
    console.error("Seed error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
