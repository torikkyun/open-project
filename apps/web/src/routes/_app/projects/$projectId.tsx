import { createFileRoute } from "@tanstack/react-router";

import { ProjectPage } from "@/features/projects/project-page";

export const Route = createFileRoute("/_app/projects/$projectId")({
  component: ProjectPageRoute,
});

function ProjectPageRoute() {
  const { projectId } = Route.useParams();
  return <ProjectPage projectId={projectId} />;
}
