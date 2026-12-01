import { useId, useMemo, useRef, useState } from "react";
import { AtSign } from "lucide-react";

import type { UUID } from "@/api/types/common";
import type { Comment } from "@/api/types/tasks";
import type { User } from "@/api/types/users";
import { Button } from "@/components/ui/button";
import { Field, FieldGroup } from "@/components/ui/field";
import { Textarea } from "@/components/ui/textarea";
import { useCreateComment } from "@/services/collaboration.service";
import {
  filterMentionMembers,
  findMentionAt,
  insertMention,
  nextMentionIndex,
  type MentionTrigger,
} from "../../utils/mention";
import { MentionPicker } from "./mention-picker";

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
  const [mention, setMention] = useState<MentionTrigger | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const mentionId = useId();
  const createMutation = useCreateComment(projectId, taskId);
  const members = useMemo(
    () => [...membersById.values()],
    [membersById],
  );
  const candidates = useMemo(
    () =>
      mention
        ? filterMentionMembers(members, mention.query)
        : [],
    [members, mention],
  );
  const activeMember = candidates[activeIndex] ?? candidates[0];

  function submit() {
    const text = body.trim();
    if (!text || createMutation.isPending) return;
    createMutation.mutate(
      { body: text, replyToId: replyTo?.id ?? null },
      {
        onSuccess: () => {
          setBody("");
          setMention(null);
          onClearReply();
        },
      },
    );
  }

  function pick(member: User) {
    if (!mention) return;
    const result = insertMention(body, mention, member);
    setBody(result.value);
    setMention(null);
    setActiveIndex(0);
    requestAnimationFrame(() => {
      const textarea = textareaRef.current;
      textarea?.focus();
      textarea?.setSelectionRange(result.caret, result.caret);
    });
  }

  function openMentionAtCaret() {
    const textarea = textareaRef.current;
    const start = textarea?.selectionStart ?? body.length;
    const end = textarea?.selectionEnd ?? start;
    setBody(`${body.slice(0, start)}@${body.slice(end)}`);
    setMention({ start, end: start + 1, query: "" });
    setActiveIndex(0);
    requestAnimationFrame(() => {
      textarea?.focus();
      textarea?.setSelectionRange(start + 1, start + 1);
    });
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
      <div className="flex items-center gap-1">
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label="Nhắc đến thành viên"
          title="Nhắc đến thành viên"
          onClick={openMentionAtCaret}
        >
          <AtSign />
        </Button>
        <span className="text-xs text-muted-foreground">
          Gõ @ để nhắc thành viên
        </span>
      </div>
      <Field>
        <div className="relative">
          {mention && (
            <div className="absolute inset-x-0 bottom-full z-20 mb-1">
              <MentionPicker
                id={mentionId}
                label="Chọn thành viên để nhắc đến"
                members={candidates}
                activeIndex={activeIndex}
                emptyLabel="Không tìm thấy thành viên phù hợp."
                onPick={pick}
              />
            </div>
          )}
          <Textarea
            ref={textareaRef}
            id="task-comment-body"
            value={body}
            aria-label="Nội dung bình luận"
            aria-autocomplete="list"
            aria-expanded={mention !== null}
            aria-controls={mention ? mentionId : undefined}
            aria-activedescendant={
              mention && activeMember
                ? `${mentionId}-option-${activeMember.id}`
                : undefined
            }
            placeholder="Viết bình luận, nhấn Enter để gửi"
            maxLength={10_000}
            onChange={(event) => {
              const next = event.target.value;
              setBody(next);
              const caret = event.target.selectionStart ?? next.length;
              const trigger = findMentionAt(next, caret);
              setMention(trigger);
              setActiveIndex(0);
            }}
            onKeyDown={(event) => {
              if (event.nativeEvent.isComposing) return;
              if (mention) {
                if (event.key === "Escape") {
                  event.preventDefault();
                  setMention(null);
                  return;
                }
                if (candidates.length) {
                  if (event.key === "ArrowDown") {
                    event.preventDefault();
                    setActiveIndex((index) =>
                      nextMentionIndex(index, 1, candidates.length),
                    );
                    return;
                  }
                  if (event.key === "ArrowUp") {
                    event.preventDefault();
                    setActiveIndex((index) =>
                      nextMentionIndex(index, -1, candidates.length),
                    );
                    return;
                  }
                  if (event.key === "Enter" || event.key === "Tab") {
                    event.preventDefault();
                    if (activeMember) pick(activeMember);
                    return;
                  }
                } else if (event.key === "Enter" || event.key === "Tab") {
                  event.preventDefault();
                  setMention(null);
                  return;
                }
              }
              if (event.key === "Enter" && !event.shiftKey) {
                event.preventDefault();
                submit();
              }
            }}
            onBlur={() => setMention(null)}
          />
        </div>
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
