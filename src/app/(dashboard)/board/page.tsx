import { getBoardData, getWorkspaceBootstrap } from "@/lib/queries";
import { KanbanBoardView } from "@/components/board/kanban-board-view";

export const dynamic = "force-dynamic";

export default async function BoardPage() {
  const [tasks, bootstrap] = await Promise.all([
    getBoardData(),
    getWorkspaceBootstrap(),
  ]);

  return (
    <KanbanBoardView
      initialTasks={tasks}
      members={bootstrap.members}
      projects={bootstrap.projects}
    />
  );
}
