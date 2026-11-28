import type { UUID } from "@/api/types/common";
import { LabelsSection } from "./components/labels-section";
import { StatusesSection } from "./components/statuses-section";

export function ProjectSettings({
  projectId,
  isOwner,
}: {
  projectId: UUID;
  isOwner: boolean;
}) {
  return (
    <div className="flex flex-col gap-8 overflow-auto p-4">
      <StatusesSection projectId={projectId} isOwner={isOwner} />
      <LabelsSection projectId={projectId} />
    </div>
  );
}
