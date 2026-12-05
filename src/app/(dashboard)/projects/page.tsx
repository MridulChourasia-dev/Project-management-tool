import { getProjectsList } from "@/lib/queries";
import { ProjectsView } from "@/components/projects/projects-view";

export const dynamic = "force-dynamic";

export default async function ProjectsPage() {
  const projects = await getProjectsList(true);
  return <ProjectsView projects={projects} />;
}
