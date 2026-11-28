import type { ProjectView } from "@/api/types/projects";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

export function SavedViewActions({
  selected,
  canEdit,
  busy,
  selectedName,
  onSelectedNameChange,
  name,
  onNameChange,
  isPrivate,
  onPrivateChange,
  onRename,
  onCreate,
  onUpdate,
  onDelete,
}: {
  selected: ProjectView | undefined;
  canEdit: boolean;
  busy: boolean;
  selectedName: string;
  onSelectedNameChange: (value: string) => void;
  name: string;
  onNameChange: (value: string) => void;
  isPrivate: boolean;
  onPrivateChange: (value: boolean) => void;
  onRename: () => void;
  onCreate: () => void;
  onUpdate: () => void;
  onDelete: () => void;
}) {
  return (
    <>
      {canEdit && selected && (
        <form
          onSubmit={(event) => {
            event.preventDefault();
            onRename();
          }}
        >
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="saved-view-name">
                Đổi tên bộ lọc đã lưu
              </FieldLabel>
              <Input
                id="saved-view-name"
                maxLength={80}
                value={selectedName}
                onChange={(event) => onSelectedNameChange(event.target.value)}
              />
            </Field>
            <Button
              className="self-start"
              type="submit"
              variant="outline"
              disabled={
                busy ||
                !selectedName.trim() ||
                selectedName.trim() === selected.name
              }
            >
              Đổi tên
            </Button>
          </FieldGroup>
        </form>
      )}
      <div className="flex flex-wrap items-end gap-3">
        <Field className="w-auto">
          <FieldLabel htmlFor="view-name">Tên bộ lọc mới</FieldLabel>
          <Input
            id="view-name"
            maxLength={80}
            value={name}
            onChange={(event) => onNameChange(event.target.value)}
          />
        </Field>
        <label className="flex items-center gap-2">
          <Checkbox checked={isPrivate} onCheckedChange={onPrivateChange} />
          Riêng tư
        </label>
        <Button disabled={!name.trim() || busy} onClick={onCreate}>
          Lưu bộ lọc mới
        </Button>
        {canEdit && selected && (
          <Button variant="outline" disabled={busy} onClick={onUpdate}>
            Cập nhật bộ lọc và kiểu hiển thị
          </Button>
        )}
        {canEdit && selected && (
          <Button variant="destructive" disabled={busy} onClick={onDelete}>
            Xóa bộ lọc
          </Button>
        )}
      </div>
    </>
  );
}
