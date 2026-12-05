import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { WorkspaceRole } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { loginSchema } from "@/lib/validations/auth";
import { authConfig } from "@/lib/auth.config";

async function bootstrapAdminFromEnvIfEmpty(email: string, password: string) {
  const envEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const envPassword = process.env.ADMIN_PASSWORD;
  if (!envEmail || !envPassword) return null;

  const userCount = await prisma.user.count();
  if (userCount > 0) return null;

  if (email !== envEmail || password !== envPassword) {
    return null;
  }

  const adminName = process.env.ADMIN_NAME?.trim() || "Admin";
  const workspaceName =
    process.env.WORKSPACE_NAME?.trim() ||
    process.env.SEED_WORKSPACE_NAME?.trim() ||
    "TeamFlow Studio";
  const passwordHash = await bcrypt.hash(envPassword, 12);

  return prisma.$transaction(async (tx) => {
    const admin = await tx.user.create({
      data: {
        name: adminName,
        email: envEmail,
        passwordHash,
        avatar: "#6366F1",
        role: WorkspaceRole.OWNER,
        isActive: true,
      },
    });

    const workspace = await tx.workspace.create({
      data: {
        name: workspaceName,
        description: "Shared workspace for your team.",
      },
    });

    await tx.workspaceMember.create({
      data: {
        workspaceId: workspace.id,
        userId: admin.id,
        role: WorkspaceRole.OWNER,
      },
    });

    return admin;
  });
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  providers: [
    Credentials({
      name: "Credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        const parsed = loginSchema.safeParse(credentials);
        if (!parsed.success) {
          return null;
        }

        const email = parsed.data.email.toLowerCase();
        let user = await prisma.user.findUnique({
          where: { email },
        });

        if (!user) {
          user = await bootstrapAdminFromEnvIfEmpty(email, parsed.data.password);
        }

        if (!user || !user.isActive) {
          return null;
        }

        const isValid = await bcrypt.compare(
          parsed.data.password,
          user.passwordHash
        );
        if (!isValid) {
          return null;
        }

        return {
          id: user.id,
          name: user.name,
          email: user.email,
          avatar: user.avatar,
          role: user.role,
        };
      },
    }),
  ],
});
