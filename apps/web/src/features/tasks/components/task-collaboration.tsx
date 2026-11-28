import { useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { LinkKind, Task } from "@/api/types/tasks";
import type { UUID } from "@/api/types/common";
import { listLabels } from "@/api/endpoints/labels";
import { createChecklist, createChecklistItem, deleteChecklist, deleteChecklistItem, listChecklists, updateChecklist, updateChecklistItem } from "@/api/endpoints/checklists";
import { createLink, deleteLink, listLinks } from "@/api/endpoints/task-links";
import { listWatchers, updateWatcher } from "@/api/endpoints/watchers";
import { listAllTasks, updateTask } from "@/api/endpoints/tasks";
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
  const client = useQueryClient();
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
  const prefix = ["task-collaboration", projectId, task.id];
  const labels = useQuery({
    queryKey: ["project-labels", projectId],
    queryFn: () => listLabels(projectId),
  });
  const checklists = useQuery({
    queryKey: [...prefix, "checklists"],
    queryFn: () => listChecklists(projectId, task.id),
  });
  const links = useQuery({
    queryKey: [...prefix, "links"],
    queryFn: () => listLinks(projectId, task.id),
  });
  const watchers = useQuery({
    queryKey: [...prefix, "watchers"],
    queryFn: () => listWatchers(projectId, task.id),
  });
  const tasks = useQuery({
    queryKey: ["project-tasks", projectId],
    queryFn: () => listAllTasks(projectId),
  });
  const mutation = useMutation({
    mutationFn: (action: () => Promise<unknown>) => action(),
    onSuccess: () =>
      Promise.all([
        client.invalidateQueries({ queryKey: prefix }),
        client.invalidateQueries({ queryKey: ["project-tasks", projectId] }),
      ]),
  });
  const labelMutation = useMutation({
    mutationFn: (label_ids: UUID[]) =>
      updateTask(projectId, task.id, { label_ids }),
    onSuccess: async (updated) => {
      client.setQueryData<Task[]>(["project-tasks", projectId], (tasks) =>
        tasks?.map((item) =>
          item.id === task.id ? { ...item, labels: updated.labels } : item,
        ),
      );
      client.setQueryData<Task>(["task", projectId, task.id], (item) =>
        item ? { ...item, labels: updated.labels } : item,
      );
      await Promise.all([
        client.invalidateQueries({ queryKey: ["project-tasks", projectId] }),
        client.invalidateQueries({ queryKey: ["task", projectId, task.id] }),
        client.invalidateQueries({
          queryKey: ["project-filtered-tasks", projectId],
        }),
        client.invalidateQueries({ queryKey: ["my-tasks"] }),
        client.invalidateQueries({ queryKey: prefix }),
      ]);
    },
  });
  const error =
    labels.error ??
    checklists.error ??
    links.error ??
    watchers.error ??
    tasks.error ??
    mutation.error ??
    labelMutation.error;
  const subscribed =
    watchers.data?.find((watcher) => watcher.user.id === user?.id)
      ?.subscribed ?? false;

  function submitChecklist(event: FormEvent) {
    event.preventDefault();
    const title = checklistTitle.trim();
    if (!title) return;
    mutation.mutate(() => createChecklist(projectId, task.id, title), {
      onSuccess: () => setChecklistTitle(""),
    });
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
                disabled={mutation.isPending}
                onClick={() =>
                  setEditing({ listId: list.id, text: list.title })
                }
              >
                Sửa tên
              </Button>
              <Button
                variant="ghost"
                size="sm"
                disabled={mutation.isPending}
                onClick={() => {
                  if (
                    window.confirm(`Xóa checklist "${list.title}" và các mục?`)
                  )
                    mutation.mutate(() =>
                      deleteChecklist(projectId, task.id, list.id),
                    );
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
                    mutation.mutate(
                      () =>
                        updateChecklist(projectId, task.id, list.id, title),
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
                        mutation.isPending ||
                        !editing.text.trim() ||
                        editing.text.trim() === list.title
                      }
                    >
                      Lưu
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      disabled={mutation.isPending}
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
                    disabled={mutation.isPending}
                    onCheckedChange={(done) =>
                      mutation.mutate(() =>
                        updateChecklistItem(
                          projectId,
                          task.id,
                          list.id,
                          item.id,
                          { done },
                        ),
                      )
                    }
                  />
                  {item.content}
                </label>
                <Button
                  variant="ghost"
                  size="sm"
                  disabled={mutation.isPending}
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
                      mutation.isPending ||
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
                      mutation.mutate(() =>
                        updateChecklistItem(
                          projectId,
                          task.id,
                          list.id,
                          item.id,
                          { position },
                        ),
                      );
                    }}
                  >
                    {direction === -1 ? "Lên" : "Xuống"}
                  </Button>
                ))}
                <Button
                  variant="ghost"
                  size="sm"
                  aria-label={`Xóa ${item.content}`}
                  disabled={mutation.isPending}
                  onClick={() => {
                    if (window.confirm(`Xóa mục "${item.content}"?`))
                      mutation.mutate(() =>
                        deleteChecklistItem(
                          projectId,
                          task.id,
                          list.id,
                          item.id,
                        ),
                      );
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
                        mutation.mutate(
                          () =>
                            updateChecklistItem(
                              projectId,
                              task.id,
                              list.id,
                              item.id,
                              { content },
                            ),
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
                            mutation.isPending ||
                            !editing.text.trim() ||
                            editing.text.trim() === item.content
                          }
                        >
                          Lưu
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          disabled={mutation.isPending}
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
                  mutation.mutate(
                    () =>
                      createChecklistItem(
                        projectId,
                        task.id,
                        list.id,
                        content,
                      ),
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
                  mutation.isPending || !(itemText[list.id] ?? "").trim()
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
            disabled={mutation.isPending || !checklistTitle.trim()}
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
              disabled={mutation.isPending}
              onClick={() => {
                if (window.confirm(`Xóa liên kết với "${link.task.title}"?`))
                  mutation.mutate(() =>
                    deleteLink(projectId, task.id, link.id),
                  );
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
              mutation.mutate(
                () => createLink(projectId, task.id, target, kind),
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
              disabled={!target || mutation.isPending}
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
            mutation.isPending || watchers.isPending || !!watchers.error
          }
          onClick={() =>
            mutation.mutate(() =>
              updateWatcher(projectId, task.id, !subscribed),
            )
          }
        >
          {subscribed ? "Ngừng theo dõi" : "Theo dõi"}
        </Button>
      </section>
    </div>
  );
}
