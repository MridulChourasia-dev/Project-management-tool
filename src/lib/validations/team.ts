import { z } from "zod";
import { WorkspaceRole } from "@prisma/client";

export const inviteMemberSchema = z.object({
  email: z.string().trim().email("Please enter a valid email address"),
  role: z.nativeEnum(WorkspaceRole).default(WorkspaceRole.MEMBER),
});

export const updateMemberRoleSchema = z.object({
  memberId: z.string().min(1),
  role: z.nativeEnum(WorkspaceRole),
});

export const updateWorkspaceSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Workspace name must be at least 2 characters")
    .max(60, "Workspace name cannot exceed 60 characters"),
  description: z
    .string()
    .trim()
    .max(300, "Description cannot exceed 300 characters")
    .optional()
    .nullable(),
});

export const updateProfileSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Name must be at least 2 characters")
    .max(50, "Name cannot exceed 50 characters"),
  avatar: z
    .string()
    .regex(/^#[0-9A-Fa-f]{6}$/, "Avatar color must be a valid hex color")
    .optional(),
});
