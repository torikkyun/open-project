import { createFileRoute } from "@tanstack/react-router";
import { MyTasksPage } from "@/features/my-tasks/my-tasks-page";

export const Route = createFileRoute("/_app/my-tasks")({
  component: MyTasksPage,
});
