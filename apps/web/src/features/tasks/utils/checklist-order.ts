import type { ChecklistItem } from "@/api/types/tasks";

export function positionForMove(
  items: ChecklistItem[],
  index: number,
  direction: -1 | 1,
) {
  const target = index + direction;
  if (target < 0 || target >= items.length) return null;
  const ordered = [...items];
  const [item] = ordered.splice(index, 1);
  ordered.splice(target, 0, item);
  const before = ordered[target - 1]?.position;
  const after = ordered[target + 1]?.position;
  let position: number;
  if (before === undefined) {
    if (after === undefined) return null;
    position = after - 1;
  } else {
    position = after === undefined ? before + 1 : before / 2 + after / 2;
  }
  return Number.isFinite(position) &&
    (before === undefined || position > before) &&
    (after === undefined || position < after)
    ? position
    : null;
}
