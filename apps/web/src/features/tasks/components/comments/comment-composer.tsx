import { useState } from "react";

import type { UUID } from "@/api/types/common";
import type { Comment } from "@/api/types/tasks";
import type { User } from "@/api/types/users";
import { Button } from "@/components/ui/button";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import {
  NativeSelect,
  NativeSelectOption,
} from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";
import { useCreateComment } from "@/services/collaboration.service";

export function CommentComposer({
  projectId,
  taskId,
  membersById,
  replyTo,
  onClearReply,
}: {
  projectId: UUID;
  taskId: UUID;
  membersById: Map<UUID, User>;
  replyTo: Comment | null;
  onClearReply: () => void;
}) {
  const [body, setBody] = useState("");
  const createMutation = useCreateComment(projectId, taskId);

  function submit() {
    const text = body.trim();
    if (!text || createMutation.isPending) return;
    createMutation.mutate(
      { body: text, replyToId: replyTo?.id ?? null },
      {
        onSuccess: () => {
          setBody("");
          onClearReply();
        },
      },
    );
  }

  return (
    <FieldGroup className="gap-2">
      {replyTo && (
        <p className="text-sm">
          Trả lời{" "}
          {membersById.get(replyTo.author_id)?.full_name ?? "bình luận"}{" "}
          <Button variant="ghost" size="sm" onClick={onClearReply}>
            Hủy
          </Button>
        </p>
      )}
      <Field>
        <FieldLabel htmlFor="mention-member">Nhắc đến thành viên</FieldLabel>
        <NativeSelect
          id="mention-member"
          value=""
          onChange={(event) => {
            const member = membersById.get(event.target.value);
            if (member)
              setBody(
                (current) =>
                  `${current}${current && !current.endsWith(" ") ? " " : ""}@[${member.full_name}](${member.id}) `,
              );
          }}
        >
          <NativeSelectOption value="">Chọn thành viên</NativeSelectOption>
          {[...membersById.values()].map((member) => (
            <NativeSelectOption key={member.id} value={member.id}>
              {member.full_name}
            </NativeSelectOption>
          ))}
        </NativeSelect>
      </Field>
      <Field>
        <FieldLabel htmlFor="task-comment-body" className="sr-only">
          Nội dung bình luận
        </FieldLabel>
        <Textarea
          id="task-comment-body"
          value={body}
          aria-label="Nội dung bình luận"
          placeholder="Viết bình luận, nhấn Enter để gửi"
          maxLength={10_000}
          onChange={(event) => setBody(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey) {
              event.preventDefault();
              submit();
            }
          }}
        />
      </Field>
      {createMutation.error && (
        <p role="alert" className="text-sm text-destructive">
          {createMutation.error.message}
        </p>
      )}
      <Button
        type="button"
        size="sm"
        className="self-end"
        disabled={!body.trim() || createMutation.isPending}
        onClick={submit}
      >
        {createMutation.isPending ? "Đang gửi..." : "Gửi bình luận"}
      </Button>
    </FieldGroup>
  );
}
