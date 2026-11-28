import { useState, type FormEvent } from "react";
import type { LinkKind, Task } from "@/api/types/tasks";
import type { UUID } from "@/api/types/common";
import { useProjectLabels } from "@/services/labels.service";
import {
  useChecklists,
  useCollaborationTasks,
  useCreateChecklist,
  useCreateChecklistItem,
  useCreateTaskLink,
  useDeleteChecklist,
  useDeleteChecklistItem,
  useDeleteTaskLink,
  useTaskLabelsMutation,
  useTaskLinks,
  useTaskWatchers,
  useUpdateChecklist,
  useUpdateChecklistItem,
  useUpdateTaskWatcher,
} from "@/services/collaboration.service";
import { useAuth } from "@/context/auth-provider";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  NativeSelect,
  NativeSelectOption,
} from "@/components/ui/native-select";
import { positionForMove } from "../utils/checklist-order";

export function TaskCollaboration({
  projectId,
  task,
}: {
  projectId: UUID;
  task: Task;
}) {
  const { user } = useAuth();
  const [checklistTitle, setChecklistTitle] = useState("");
  const [itemText, setItemText] = useState<Record<string, string>>({});
  const [target, setTarget] = useState("");
  const [kind, setKind] = useState<LinkKind>("relates");
  const [editing, setEditing] = useState<{
    listId: UUID;
    itemId?: UUID;
    text: string;
  } | null>(null);
  const [orderError, setOrderError] = useState<string | null>(null);
  const labels = useProjectLabels(projectId);
  const checklists = useChecklists(projectId, task.id);
  const links = useTaskLinks(projectId, task.id);
  const watchers = useTaskWatchers(projectId, task.id);
  const tasks = useCollaborationTasks(projectId);
  const createChecklist = useCreateChecklist(projectId, task.id);
  const updateChecklist = useUpdateChecklist(projectId, task.id);
  const deleteChecklist = useDeleteChecklist(projectId, task.id);
  const createChecklistItem = useCreateChecklistItem(projectId, task.id);
  const updateChecklistItem = useUpdateChecklistItem(projectId, task.id);
  const deleteChecklistItem = useDeleteChecklistItem(projectId, task.id);
  const createLink = useCreateTaskLink(projectId, task.id);
  const deleteLink = useDeleteTaskLink(projectId, task.id);
  const updateWatcher = useUpdateTaskWatcher(projectId, task.id);
  const labelMutation = useTaskLabelsMutation(projectId, task.id);
  const writes = [
    createChecklist,
    updateChecklist,
    deleteChecklist,
    createChecklistItem,
    updateChecklistItem,
    deleteChecklistItem,
    createLink,
    deleteLink,
    updateWatcher,
    labelMutation,
  ];
  const busy = writes.some((mutation) => mutation.isPending);
  const error =
    labels.error ??
    checklists.error ??
    links.error ??
    watchers.error ??
    tasks.error ??
    writes.map((mutation) => mutation.error).find(Boolean);
  const subscribed =
    watchers.data?.find((watcher) => watcher.user.id === user?.id)
      ?.subscribed ?? false;

  function submitChecklist(event: FormEvent) {
    event.preventDefault();
    const title = checklistTitle.trim();
    if (!title) return;
    createChecklist.mutate(title, { onSuccess: () => setChecklistTitle("") });
  }

  return (
    <div className="flex flex-col gap-6 p-4">
      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error.message}</AlertDescription>
        </Alert>
      )}
      {orderError && (
        <Alert variant="destructive">
          <AlertDescription>{orderError}</AlertDescription>
        </Alert>
      )}
      <section className="flex flex-col gap-3">
        <h3 className="font-medium">Nhãn</h3>
        {labels.isPending ? (
          <p>Đang tải nhãn...</p>
        ) : labels.data?.length === 0 ? (
          <p className="text-sm text-muted-foreground">Chưa có nhãn.</p>
        ) : (
          <div className="flex flex-wrap gap-4">
            {labels.data?.map((label) => (
              <label key={label.id} className="flex items-center gap-2 text-sm">
                <Checkbox
                  checked={task.labels.some((item) => item.id === label.id)}
                  disabled={labelMutation.isPending}
                  onCheckedChange={(checked) =>
                    labelMutation.mutate(
                      checked
                        ? [...task.labels.map((item) => item.id), label.id]
                        : task.labels
                            .filter((item) => item.id !== label.id)
                            .map((item) => item.id),
                    )
                  }
                />
                {label.name}
              </label>
            ))}
          </div>
        )}
      </section>
      <section className="flex flex-col gap-3">
        <h3 className="font-medium">Checklist</h3>
        {checklists.isPending && <p>Đang tải checklist...</p>}
        {checklists.data?.map((list) => (
          <div
            key={list.id}
            className="flex flex-col gap-3 rounded-lg bg-muted/40 p-3"
          >
            <div className="flex items-center justify-between gap-2">
              <strong className="text-sm">{list.title}</strong>
              <Button
                variant="ghost"
                size="sm"
                disabled={busy}
                onClick={() =>
                  setEditing({ listId: list.id, text: list.title })
                }
              >
                Sửa tên
              </Button>
              <Button
                variant="ghost"
                size="sm"
                disabled={busy}
                onClick={() => {
                  if (
                    window.confirm(`Xóa checklist "${list.title}" và các mục?`)
                  )
                    deleteChecklist.mutate(list.id);
                }}
              >
                Xóa checklist
              </Button>
            </div>
            {editing?.listId === list.id && !editing.itemId && (
              <form
                onSubmit={(event) => {
                  event.preventDefault();
                  const title = editing.text.trim();
                  if (title && title !== list.title)
                    updateChecklist.mutate(
                      { id: list.id, title },
                      { onSuccess: () => setEditing(null) },
                    );
                }}
              >
                <FieldGroup>
                  <Field>
                    <FieldLabel htmlFor={`checklist-${list.id}`}>
                      Tên checklist
                    </FieldLabel>
                    <Input
                      id={`checklist-${list.id}`}
                      maxLength={200}
                      value={editing.text}
                      onChange={(event) =>
                        setEditing({ ...editing, text: event.target.value })
                      }
                    />
                  </Field>
                  <div className="flex gap-2">
                    <Button
                      type="submit"
                      disabled={
                        busy ||
                        !editing.text.trim() ||
                        editing.text.trim() === list.title
                      }
                    >
                      Lưu
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      disabled={busy}
                      onClick={() => setEditing(null)}
                    >
                      Hủy
                    </Button>
                  </div>
                </FieldGroup>
              </form>
            )}
            {list.items.map((item, index) => (
              <div key={item.id} className="flex flex-wrap items-center gap-3">
                <label className="flex flex-1 items-center gap-2 text-sm">
                  <Checkbox
                    checked={item.done}
                    disabled={busy}
                    onCheckedChange={(done) =>
                      updateChecklistItem.mutate({
                        checklistId: list.id,
                        itemId: item.id,
                        changes: { done },
                      })
                    }
                  />
                  {item.content}
                </label>
                <Button
                  variant="ghost"
                  size="sm"
                  disabled={busy}
                  aria-label={`Sửa ${item.content}`}
                  onClick={() =>
                    setEditing({
                      listId: list.id,
                      itemId: item.id,
                      text: item.content,
                    })
                  }
                >
                  Sửa
                </Button>
                {([-1, 1] as const).map((direction) => (
                  <Button
                    key={direction}
                    variant="ghost"
                    size="sm"
                    disabled={
                      busy ||
                      (direction === -1
                        ? index === 0
                        : index === list.items.length - 1)
                    }
                    aria-label={`${direction === -1 ? "Chuyển lên" : "Chuyển xuống"} ${item.content}`}
                    onClick={() => {
                      const position = positionForMove(
                        list.items,
                        index,
                        direction,
                      );
                      if (position === null) {
                        setOrderError(
                          "Không thể sắp xếp mục vì vị trí bị trùng hoặc không đủ khoảng cách.",
                        );
                        return;
                      }
                      setOrderError(null);
                      updateChecklistItem.mutate({
                        checklistId: list.id,
                        itemId: item.id,
                        changes: { position },
                      });
                    }}
                  >
                    {direction === -1 ? "Lên" : "Xuống"}
                  </Button>
                ))}
                <Button
                  variant="ghost"
                  size="sm"
                  aria-label={`Xóa ${item.content}`}
                  disabled={busy}
                  onClick={() => {
                    if (window.confirm(`Xóa mục "${item.content}"?`))
                      deleteChecklistItem.mutate({
                        checklistId: list.id,
                        itemId: item.id,
                      });
                  }}
                >
                  Xóa
                </Button>
                {editing?.listId === list.id && editing.itemId === item.id && (
                  <form
                    className="w-full"
                    onSubmit={(event) => {
                      event.preventDefault();
                      const content = editing.text.trim();
                      if (content && content !== item.content)
                        updateChecklistItem.mutate(
                          {
                            checklistId: list.id,
                            itemId: item.id,
                            changes: { content },
                          },
                          { onSuccess: () => setEditing(null) },
                        );
                    }}
                  >
                    <FieldGroup>
                      <Field>
                        <FieldLabel htmlFor={`checklist-item-${item.id}`}>
                          Nội dung mục
                        </FieldLabel>
                        <Input
                          id={`checklist-item-${item.id}`}
                          maxLength={500}
                          value={editing.text}
                          onChange={(event) =>
                            setEditing({ ...editing, text: event.target.value })
                          }
                        />
                      </Field>
                      <div className="flex gap-2">
                        <Button
                          type="submit"
                          disabled={
                            busy ||
                            !editing.text.trim() ||
                            editing.text.trim() === item.content
                          }
                        >
                          Lưu
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          disabled={busy}
                          onClick={() => setEditing(null)}
                        >
                          Hủy
                        </Button>
                      </div>
                    </FieldGroup>
                  </form>
                )}
              </div>
            ))}
            <form
              className="flex gap-2"
              onSubmit={(event) => {
                event.preventDefault();
                const content = (itemText[list.id] ?? "").trim();
                if (content)
                  createChecklistItem.mutate(
                    { checklistId: list.id, content },
                    {
                      onSuccess: () =>
                        setItemText((current) => ({
                          ...current,
                          [list.id]: "",
                        })),
                    },
                  );
              }}
            >
              <Input
                aria-label={`Mục mới trong ${list.title}`}
                maxLength={500}
                value={itemText[list.id] ?? ""}
                onChange={(event) =>
                  setItemText((current) => ({
                    ...current,
                    [list.id]: event.target.value,
                  }))
                }
              />
              <Button
                type="submit"
                disabled={
                  busy || !(itemText[list.id] ?? "").trim()
                }
              >
                Thêm mục
              </Button>
            </form>
          </div>
        ))}
        <form onSubmit={submitChecklist} className="flex gap-2">
          <Input
            aria-label="Tên checklist mới"
            maxLength={200}
            value={checklistTitle}
            onChange={(event) => setChecklistTitle(event.target.value)}
          />
          <Button
            type="submit"
            variant="outline"
            disabled={busy || !checklistTitle.trim()}
          >
            Thêm checklist
          </Button>
        </form>
      </section>
      <section className="flex flex-col gap-3">
        <h3 className="font-medium">Liên kết công việc</h3>
        {links.isPending && <p>Đang tải liên kết...</p>}
        {links.data?.map((link) => (
          <div key={link.id} className="flex items-center gap-2 text-sm">
            <span className="flex-1">
              {link.kind === "blocks"
                ? link.direction === "outgoing"
                  ? "Chặn"
                  : "Bị chặn bởi"
                : link.kind === "relates"
                  ? "Liên quan"
                  : "Trùng lặp"}
              : {link.task.task_number} · {link.task.title}
            </span>
            <Button
              variant="ghost"
              size="sm"
              disabled={busy}
              onClick={() => {
                if (window.confirm(`Xóa liên kết với "${link.task.title}"?`))
                  deleteLink.mutate(link.id);
              }}
            >
              Xóa
            </Button>
          </div>
        ))}
        <form
          onSubmit={(event) => {
            event.preventDefault();
            if (target)
              createLink.mutate(
                { targetTaskId: target, kind },
                { onSuccess: () => setTarget("") },
              );
          }}
        >
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="link-target">Công việc liên kết</FieldLabel>
              <NativeSelect
                id="link-target"
                value={target}
                onChange={(event) => setTarget(event.target.value)}
              >
                <NativeSelectOption value="">Chọn công việc</NativeSelectOption>
                {tasks.data
                  ?.filter((item) => item.id !== task.id)
                  .map((item) => (
                    <NativeSelectOption key={item.id} value={item.id}>
                      {item.task_number} · {item.title}
                    </NativeSelectOption>
                  ))}
              </NativeSelect>
            </Field>
            <Field>
              <FieldLabel htmlFor="link-kind">Loại liên kết</FieldLabel>
              <NativeSelect
                id="link-kind"
                value={kind}
                onChange={(event) => setKind(event.target.value as LinkKind)}
              >
                <NativeSelectOption value="relates">
                  Liên quan
                </NativeSelectOption>
                <NativeSelectOption value="blocks">Chặn</NativeSelectOption>
                <NativeSelectOption value="duplicates">
                  Trùng lặp
                </NativeSelectOption>
              </NativeSelect>
            </Field>
            <Button
              type="submit"
              variant="outline"
              disabled={!target || busy}
            >
              Thêm liên kết
            </Button>
          </FieldGroup>
        </form>
      </section>
      <section className="flex flex-col gap-3">
        <h3 className="font-medium">Theo dõi</h3>
        <p className="text-sm text-muted-foreground">
          {watchers.data
            ?.filter((item) => item.subscribed)
            .map((item) => item.user.full_name)
            .join(", ") || "Chưa có người theo dõi."}
        </p>
        <Button
          variant="outline"
          className="self-start"
          disabled={
            busy || watchers.isPending || !!watchers.error
          }
          onClick={() =>
            updateWatcher.mutate(!subscribed)
          }
        >
          {subscribed ? "Ngừng theo dõi" : "Theo dõi"}
        </Button>
      </section>
    </div>
  );
}
