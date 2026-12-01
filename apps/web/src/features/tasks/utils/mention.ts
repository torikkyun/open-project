export type MentionTrigger = {
  start: number;
  end: number;
  query: string;
};

export type MentionMember = {
  id: string;
  full_name: string;
};

const triggerPattern = /(^|[\s([{])@([^\s@]*)$/;

export function findMentionAt(
  text: string,
  caret: number,
): MentionTrigger | null {
  const before = text.slice(0, Math.max(0, caret));
  const match = triggerPattern.exec(before);
  if (!match) return null;
  const query = match[2];
  return {
    start: before.length - query.length - 1,
    end: before.length,
    query,
  };
}

export function insertMention(
  text: string,
  trigger: Pick<MentionTrigger, "start" | "end">,
  member: MentionMember,
) {
  const inserted = `@[${member.full_name}](${member.id}) `;
  return {
    value: text.slice(0, trigger.start) + inserted + text.slice(trigger.end),
    caret: trigger.start + inserted.length,
  };
}

export function normalizeMentionText(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase();
}

export function filterMentionMembers<T extends { full_name: string }>(
  members: T[],
  query: string,
) {
  const needle = normalizeMentionText(query.trim());
  if (!needle) return members;
  return members.filter((member) =>
    normalizeMentionText(member.full_name).includes(needle),
  );
}

export function nextMentionIndex(current: number, delta: number, count: number) {
  if (count <= 0) return -1;
  return (current + delta + count) % count;
}
