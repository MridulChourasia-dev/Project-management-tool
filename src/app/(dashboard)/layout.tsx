import { redirect } from "next/navigation";
import { getWorkspaceBootstrap } from "@/lib/queries";
import { AuthorizationError } from "@/lib/permissions";
import { AppShell } from "@/components/layout/app-shell";

export const dynamic = "force-dynamic";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  let bootstrap;
  try {
    bootstrap = await getWorkspaceBootstrap();
  } catch (error) {
    if (error instanceof AuthorizationError) {
      redirect("/login");
    }
    throw error;
  }

  return (
    <AppShell
      user={bootstrap.user}
      workspace={bootstrap.workspace}
      members={bootstrap.members}
      projects={bootstrap.projects}
      unreadCount={bootstrap.unreadCount}
    >
      {children}
    </AppShell>
  );
}
