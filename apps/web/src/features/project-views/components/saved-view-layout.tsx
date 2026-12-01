import type { ProjectStatus } from "@/api/types/projects";
import type { Task } from "@/api/types/tasks";
import type { UUID } from "@/api/types/common";
import type { ViewType } from "./view-type-control";
import { Board } from "./saved-board";
import { SavedCalendar } from "./saved-calendar";
import { Timeline } from "./saved-timeline";

type Props = {
  tasks: Task[];
  statuses: ProjectStatus[];
  projectId: UUID;
  projectKey: string;
  codes?: Map<UUID, string>;
};

export function SavedViewLayout(
  props: Props & { type: Exclude<ViewType, "list"> },
) {
  if (props.type === "board") return <Board {...props} />;
  if (props.type === "timeline") return <Timeline {...props} />;
  return <SavedCalendar {...props} />;
}

