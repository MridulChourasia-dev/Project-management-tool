import type {
  NotificationType,
  ProjectStatus,
  TaskPriority,
  TaskStatus,
  WorkspaceRole,
} from "@prisma/client";

export interface SafeUser {
  id: string;
  name: string;
  email: string;
  avatar: string | null;
  role: WorkspaceRole;
  isActive: boolean;
}

export interface WorkspaceSummary {
  id: string;
  name: string;
  description: string | null;
  role: WorkspaceRole;
}

export interface TaskCommentItem {
  id: string;
  content: string;
  taskId: string;
  userId: string;
  createdAt: string;
  updatedAt: string;
  user: SafeUser;
}

export interface TaskActivityItem {
  id: string;
  action: string;
  description: string;
  taskId: string;
  actorId: string;
  createdAt: string;
  actor: SafeUser;
}

export interface TaskItem {
  id: string;
  title: string;
  description: string | null;
  status: TaskStatus;
  priority: TaskPriority;
  dueDate: string | null;
  estimatedHours: number | null;
  position: number;
  projectId: string;
  assigneeId: string | null;
  createdById: string;
  createdAt: string;
  updatedAt: string;
  project: {
    id: string;
    name: string;
    color: string;
    status: ProjectStatus;
  };
  assignee: SafeUser | null;
  createdBy: SafeUser;
  _count?: {
    comments: number;
  };
}

export interface ProjectSummary {
  id: string;
  name: string;
  description: string | null;
  color: string;
  status: ProjectStatus;
  isArchived: boolean;
  startDate: string | null;
  dueDate: string | null;
  createdById: string;
  workspaceId: string;
  createdAt: string;
  updatedAt: string;
  createdBy: SafeUser;
  stats: {
    totalTasks: number;
    completedTasks: number;
    overdueTasks: number;
    progress: number;
  };
  members: SafeUser[];
}

export interface TeamMemberStats {
  memberId: string;
  role: WorkspaceRole;
  joinedAt: string;
  user: SafeUser;
  assignedTasks: number;
  completedTasks: number;
  pendingTasks: number;
  overdueTasks: number;
  estimatedHoursRemaining: number;
  workloadPercent: number;
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  type: NotificationType;
  userId: string;
  taskId: string | null;
  isRead: boolean;
  createdAt: string;
}

export interface DashboardActivityItem {
  id: string;
  action: string;
  description: string;
  createdAt: string;
  actor: SafeUser;
  task: {
    id: string;
    title: string;
    project: {
      id: string;
      name: string;
      color: string;
    };
  };
}
