import { ArrowDown, ArrowUp, Trash2 } from "lucide-react";
import type { ProjectStatus } from "@/api/types/projects";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  NativeSelect,
  NativeSelectOption,
} from "@/components/ui/native-select";
import { InlineName } from "./inline-name";
import { categories } from "./status-categories";

export function StatusRow({
  status,
  count,
  usageReady,
  canEdit,
  busy,
  index,
  total,
  onMove,
  onDelete,
  onUpdate,
}: {
  status: ProjectStatus;
  count: number;
  usageReady: boolean;
  canEdit: boolean;
  busy: boolean;
  index: number;
  total: number;
  onMove: (step: number) => void;
  onDelete: () => void;
  onUpdate: (
    changes: Partial<Pick<ProjectStatus, "name" | "color" | "category">>,
  ) => Promise<boolean>;
}) {
  return (
    <div className="grid gap-3 border-b p-3 last:border-b-0 sm:grid-cols-[minmax(190px,1.4fr)_minmax(150px,1fr)_112px_144px] sm:items-center sm:px-4">
      <div className="flex min-w-0 items-center gap-2">
        <Input
          type="color"
          aria-label={`Màu trạng thái ${status.name}`}
          value={status.color}
          disabled={!canEdit || busy}
          className="w-12"
          onChange={(event) => void onUpdate({ color: event.target.value })}
        />
        <InlineName
          name={status.name}
          label={`Tên trạng thái ${status.name}`}
          disabled={!canEdit || busy}
          onSave={(name) => onUpdate({ name })}
        />
      </div>
      <NativeSelect
        aria-label={`Nhóm trạng thái ${status.name}`}
        value={status.category}
        disabled={!canEdit || busy}
        onChange={(event) =>
          void onUpdate({
            category: event.target.value as ProjectStatus["category"],
          })
        }
      >
        {categories.map((item) => (
          <NativeSelectOption key={item.value} value={item.value}>
            {item.label}
          </NativeSelectOption>
        ))}
      </NativeSelect>
      <span className="text-sm text-muted-foreground">
        {usageReady ? `${count} công việc` : "Chưa rõ"}
      </span>
      <div className="flex items-center justify-end">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label={`Đưa ${status.name} lên`}
          disabled={!canEdit || busy || index === 0}
          onClick={() => onMove(-1)}
        >
          <ArrowUp />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label={`Đưa ${status.name} xuống`}
          disabled={!canEdit || busy || index === total - 1}
          onClick={() => onMove(1)}
        >
          <ArrowDown />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label={`Xóa ${status.name}`}
          title={count ? "Đang có công việc sử dụng" : "Xóa trạng thái"}
          disabled={!canEdit || busy || !usageReady || count > 0}
          onClick={onDelete}
        >
          <Trash2 />
        </Button>
      </div>
    </div>
  );
}
