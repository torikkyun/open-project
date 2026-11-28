import { useState, type FormEvent } from "react";

import type { UUID } from "@/api/types/common";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  useCreateLabel,
  useDeleteLabel,
  useProjectLabels,
  useUpdateLabel,
} from "@/services/labels.service";

export function LabelsSection({ projectId }: { projectId: UUID }) {
  const [labelName, setLabelName] = useState("");
  const [labelColor, setLabelColor] = useState("#6b7280");
  const labels = useProjectLabels(projectId);
  const createLabel = useCreateLabel(projectId);
  const updateLabel = useUpdateLabel(projectId);
  const deleteLabel = useDeleteLabel(projectId);
  const writes = [createLabel, updateLabel, deleteLabel];
  const busy = writes.some((mutation) => mutation.isPending);
  const error = labels.error ?? writes.map((mutation) => mutation.error).find(Boolean);

  function submitName(
    event: FormEvent<HTMLFormElement>,
    apply: (name: string) => void,
  ) {
    event.preventDefault();
    const value = new FormData(event.currentTarget).get("name");
    if (typeof value === "string" && value.trim()) apply(value.trim());
  }

  return (
    <section className="flex flex-col gap-3">
      <h2 className="font-medium">Nhãn</h2>
      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error.message}</AlertDescription>
        </Alert>
      )}
      {labels.isPending && <p>Đang tải nhãn...</p>}
      {labels.data?.map((label) => (
        <div
          key={label.id}
          className="flex flex-wrap items-center gap-2 border-b py-3"
        >
          <form
            className="flex items-center gap-2"
            onSubmit={(event) =>
              submitName(event, (name) =>
                updateLabel.mutate({ id: label.id, changes: { name } }),
              )
            }
          >
            <Input
              name="name"
              aria-label={`Tên nhãn ${label.name}`}
              defaultValue={label.name}
              required
              maxLength={100}
            />
            <Button type="submit" variant="outline" disabled={busy}>
              Lưu tên
            </Button>
          </form>
          <Input
            type="color"
            aria-label={`Màu nhãn ${label.name}`}
            value={label.color}
            className="w-12"
            disabled={busy}
            onChange={(event) => {
              const color = event.target.value;
              updateLabel.mutate({ id: label.id, changes: { color } });
            }}
          />
          <Button
            variant="destructive"
            disabled={busy}
            onClick={() => {
              if (
                window.confirm(`Xóa nhãn "${label.name}" khỏi mọi công việc?`)
              )
                deleteLabel.mutate(label.id);
            }}
          >
            Xóa
          </Button>
        </div>
      ))}
      <form
        onSubmit={(event) => {
          event.preventDefault();
          if (labelName.trim())
            createLabel.mutate(
              { name: labelName.trim(), color: labelColor },
              { onSuccess: () => setLabelName("") },
            );
        }}
      >
        <FieldGroup className="flex flex-wrap flex-row items-end">
          <Field className="w-auto">
            <FieldLabel htmlFor="label-name">Tên nhãn mới</FieldLabel>
            <Input
              id="label-name"
              value={labelName}
              maxLength={100}
              required
              onChange={(event) => setLabelName(event.target.value)}
            />
          </Field>
          <Field className="w-auto">
            <FieldLabel htmlFor="label-color">Màu</FieldLabel>
            <Input
              id="label-color"
              type="color"
              value={labelColor}
              onChange={(event) => setLabelColor(event.target.value)}
            />
          </Field>
          <Button type="submit" disabled={busy || !labelName.trim()}>
            Thêm nhãn
          </Button>
        </FieldGroup>
      </form>
    </section>
  );
}
