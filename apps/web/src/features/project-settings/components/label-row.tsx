import { Trash2 } from "lucide-react";
import type { Label } from "@/api/types/projects";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { InlineName } from "./inline-name";

export function LabelRow({
  label,
  count,
  usageReady,
  busy,
  onDelete,
  onUpdate,
}: {
  label: Label;
  count: number;
  usageReady: boolean;
  busy: boolean;
  onDelete: () => void;
  onUpdate: (
    changes: Partial<Pick<Label, "name" | "color">>,
  ) => Promise<boolean>;
}) {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)_auto_auto_auto] items-center gap-2 border-b p-3 last:border-b-0 sm:grid-cols-[minmax(220px,1fr)_112px_80px_44px] sm:gap-3 sm:px-4">
      <InlineName
        name={label.name}
        label={`Tên nhãn ${label.name}`}
        disabled={busy}
        onSave={(name) => onUpdate({ name })}
      />
      <span className="text-sm text-muted-foreground">
        {usageReady ? `${count} việc` : "Chưa rõ"}
      </span>
      <Input
        type="color"
        aria-label={`Màu nhãn ${label.name}`}
        value={label.color}
        disabled={busy}
        className="w-12"
        onChange={(event) => void onUpdate({ color: event.target.value })}
      />
      <Button
        type="button"
        variant="ghost"
        size="icon"
        aria-label={`Xóa ${label.name}`}
        title={count ? "Đang có công việc sử dụng" : "Xóa nhãn"}
        disabled={busy || !usageReady || count > 0}
        onClick={onDelete}
      >
        <Trash2 />
      </Button>
    </div>
  );
}
