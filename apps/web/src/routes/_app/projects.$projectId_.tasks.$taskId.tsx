import { createFileRoute } from "@tanstack/react-router";
import { TaskPage } from "@/features/projects/task-page";

export const Route = createFileRoute(
  "/_app/projects/$projectId_/tasks/$taskId",
)({
  component: RouteComponent,
});

function RouteComponent() {
  const { projectId, taskId } = Route.useParams();
  return <TaskPage projectId={projectId} taskId={taskId} />;
}
