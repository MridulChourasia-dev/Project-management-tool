import { getTeamStats, getWorkspaceBootstrap } from "@/lib/queries";
import { TeamView } from "@/components/team/team-view";

export const dynamic = "force-dynamic";

export default async function TeamPage() {
  const [team, bootstrap] = await Promise.all([
    getTeamStats(),
    getWorkspaceBootstrap(),
  ]);

  return (
    <TeamView
      currentUser={bootstrap.user}
      currentRole={bootstrap.workspace.role}
      members={team.members}
      invites={team.invites}
    />
  );
}
