import { TaskLink } from "./saved-task-link";




import type { ProjectStatus } from "@/api/types/projects";
import type { Task } from "@/api/types/tasks";
import type { UUID } from "@/api/types/common";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { groupByStatus } from "../utils/view-layout";


type Props = {
  tasks: Task[];
  statuses: ProjectStatus[];
  projectId: UUID;
  projectKey: string;
  codes?: Map<UUID, string>;
};


export function Board({
  tasks,
  statuses,
  projectId,
  projectKey,
  codes,
}: Props) {
  return (
    <div className="flex items-start gap-3 overflow-x-auto pb-2">
      {groupByStatus(tasks, statuses).map((group) => (
        <Card key={group.id} className="w-72 shrink-0 gap-3">
          <CardHeader className="flex flex-row items-center justify-between gap-2">
            <CardTitle>{group.name}</CardTitle>
            <Badge variant="secondary">{group.tasks.length}</Badge>
          </CardHeader>
          <CardContent className="flex flex-col gap-1">
            {group.tasks.length ? (
              group.tasks.map((task) => (
                <TaskLink
                  key={task.id}
                  task={task}
                  projectId={projectId}
                  projectKey={projectKey}
                  codes={codes}
                />
              ))
            ) : (
              <p className="text-sm text-muted-foreground">
                Không có công việc.
              </p>
            )}
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

