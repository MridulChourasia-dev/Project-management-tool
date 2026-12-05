import { notFound } from "next/navigation";
import { getProjectDetail } from "@/lib/queries";
import { ProjectDetailView } from "@/components/projects/project-detail-view";

export const dynamic = "force-dynamic";

export default async function ProjectDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const detail = await getProjectDetail(id);
  if (!detail) {
    notFound();
  }

  return <ProjectDetailView project={detail.project} tasks={detail.tasks} />;
}
