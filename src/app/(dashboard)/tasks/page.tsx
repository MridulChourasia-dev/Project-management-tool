import { getTasksList, getWorkspaceBootstrap } from "@/lib/queries";
import { TasksListView } from "@/components/tasks/tasks-list-view";

export const dynamic = "force-dynamic";

export default async function TasksPage() {
  const [initialData, bootstrap] = await Promise.all([
    getTasksList({ page: 1, pageSize: 12 }),
    getWorkspaceBootstrap(),
  ]);

  return (
    <TasksListView
      initialData={initialData}
      members={bootstrap.members}
      projects={bootstrap.projects}
    />
  );
}
