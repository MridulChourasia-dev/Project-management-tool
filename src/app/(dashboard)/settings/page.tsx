import { getWorkspaceBootstrap } from "@/lib/queries";
import { SettingsView } from "@/components/settings/settings-view";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const bootstrap = await getWorkspaceBootstrap();

  return (
    <SettingsView user={bootstrap.user} workspace={bootstrap.workspace} />
  );
}
