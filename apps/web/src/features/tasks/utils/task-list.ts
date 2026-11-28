export function moveTask<T>(
  items: T[],
  sourceIndex: number,
  targetIndex: number,
) {
  const next = [...items];
  const [moved] = next.splice(sourceIndex, 1);
  if (moved !== undefined) next.splice(targetIndex, 0, moved);
  return next;
}
