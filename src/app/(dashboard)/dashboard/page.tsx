import { getDashboardData, getWorkspaceBootstrap } from "@/lib/queries";
import { DashboardView } from "@/components/dashboard/dashboard-view";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const [dashboard, bootstrap] = await Promise.all([
    getDashboardData(),
    getWorkspaceBootstrap(),
  ]);

  return (
    <DashboardView
      stats={dashboard.stats}
      projects={dashboard.projects}
      tasks={dashboard.tasks}
      members={bootstrap.members}
      teamWorkload={dashboard.teamWorkload}
      upcomingDeadlines={dashboard.upcomingDeadlines}
      recentActivities={dashboard.recentActivities}
    />
  );
}
