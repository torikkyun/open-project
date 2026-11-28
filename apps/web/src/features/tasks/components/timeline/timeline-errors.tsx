import type { ProjectTasksState } from "../../hooks/use-project-tasks";

export function TimelineErrors({ tasks }: { tasks: ProjectTasksState }) {
  if (!(tasks.updateError || tasks.reorderError || tasks.createError)) {
    return null;
  }
  return (
    <p className="text-sm text-destructive" role="alert">
      {tasks.updateError?.message ??
        tasks.reorderError?.message ??
        tasks.createError?.message}
    </p>
  );
}
