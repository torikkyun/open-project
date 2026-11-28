import assert from "node:assert/strict";
import { test } from "node:test";
import { focusSummary } from "./focus-summary.ts";

test("counts active started and upcoming tasks using status categories", () => {
  const now = Date.parse("2026-01-01T00:00:00Z");
  const statuses = [
    { id: "working", category: "started" },
    { id: "finished", category: "completed" },
    { id: "canceled", category: "canceled" },
  ];
  const task = (status_id, due_at, archived_at = null) => ({
    status_id,
    due_at,
    archived_at,
  });
  const tasks = [
    task("working", "2026-01-08T00:00:00Z"),
    task("working", "2025-12-31T23:59:59Z"),
    task("finished", "2026-01-02T00:00:00Z"),
    task("canceled", "2026-01-02T00:00:00Z"),
    task("working", "2026-01-02T00:00:00Z", "2026-01-01T00:00:00Z"),
    task("working", "2026-01-08T00:00:01Z"),
  ];
  assert.deepEqual(focusSummary(tasks, statuses, now), {
    started: 3,
    dueSoon: 1,
  });
});
