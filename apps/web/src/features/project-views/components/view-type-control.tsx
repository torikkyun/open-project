import {
  SegmentedControl,
  SegmentedControlIndicator,
  SegmentedControlItem,
} from "@ui-sdk/react/segmented-control";
import type { ProjectView } from "@/api/types/projects";

export type ViewType = ProjectView["view_type"];

const viewTypes: { value: ViewType; label: string }[] = [
  { value: "list", label: "Danh sách" },
  { value: "board", label: "Bảng" },
  { value: "timeline", label: "Dòng thời gian" },
  { value: "calendar", label: "Lịch" },
];

export function ViewTypeControl({
  value,
  onChange,
}: {
  value: ViewType;
  onChange: (value: ViewType) => void;
}) {
  return (
    <SegmentedControl
      aria-label="Kiểu hiển thị"
      value={value}
      onValueChange={(next) => {
        const selected = viewTypes.find((item) => item.value === next);
        if (selected) onChange(selected.value);
      }}
      className="relative isolate inline-flex max-w-full flex-wrap gap-1 rounded-lg bg-muted p-1"
    >
      <SegmentedControlIndicator className="pointer-events-none absolute -z-10 rounded-md bg-background shadow-sm [height:var(--segmented-control-indicator-height)] [left:var(--segmented-control-indicator-left)] [top:var(--segmented-control-indicator-top)] [width:var(--segmented-control-indicator-width)] motion-safe:transition-[left,top,width,height] motion-safe:duration-200 data-[activation-direction=none]:transition-none" />
      {viewTypes.map((item) => (
        <SegmentedControlItem
          key={item.value}
          value={item.value}
          className="min-h-10 rounded-md px-3 text-sm text-muted-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring data-[checked]:text-foreground"
        >
          {item.label}
        </SegmentedControlItem>
      ))}
    </SegmentedControl>
  );
}
