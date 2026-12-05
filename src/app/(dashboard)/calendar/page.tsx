import { getBoardData, getWorkspaceBootstrap } from "@/lib/queries";
import { CalendarView } from "@/components/calendar/calendar-view";

export const dynamic = "force-dynamic";

export default async function CalendarPage() {
  const [tasks, bootstrap] = await Promise.all([
    getBoardData(),
    getWorkspaceBootstrap(),
  ]);

  return <CalendarView tasks={tasks} members={bootstrap.members} />;
}
