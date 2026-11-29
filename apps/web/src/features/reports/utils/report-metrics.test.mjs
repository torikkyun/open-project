import assert from "node:assert/strict";
import { test } from "node:test";

import {
  createdPerWeek,
  daysOverdue,
  overdueTasks,
  statusDistribution,
  summary,
  workload,
} from "./report-metrics.ts";

const statuses = [
  { id: "s1", name: "Cần làm", category: "unstarted", color: "#888", project_id: "p", key: "todo", position: 0, created_at: "" },
  { id: "s2", name: "Đang làm", category: "started", color: "#00f", project_id: "p", key: "doing", position: 1, created_at: "" },
  { id: "s3", name: "Hoàn thành", category: "completed", color: "#0a0", project_id: "p", key: "done", position: 2, created_at: "" },
];

function task(overrides) {
  return {
    id: overrides.id ?? "t",
    project_id: "p",
    parent_task_id: null,
    task_number: 1,
    title: "Việc",
    description: null,
    status_id: "s1",
    status: "todo",
    priority: "none",
    start_at: null,
    due_at: null,
    assignee_id: null,
    reporter_id: "u1",
    position: 0,
    created_by: "u1",
    archived_at: null,
    labels: [],
    created_at: "2026-11-02T09:00:00Z",
    updated_at: "2026-11-02T09:00:00Z",
    ...overrides,
  };
}

const now = new Date("2026-11-28T10:00:00Z");

test("summary đếm đúng theo category và quá hạn", () => {
  const tasks = [
    task({ id: "a", status_id: "s1", due_at: "2026-11-20T00:00:00Z" }),
    task({ id: "b", status_id: "s2", due_at: "2026-12-05T00:00:00Z" }),
    task({ id: "c", status_id: "s3", due_at: "2026-11-01T00:00:00Z" }),
  ];
  assert.deepEqual(summary(tasks, statuses, now), {
    total: 3,
    doing: 1,
    done: 1,
    overdue: 1,
  });
});

test("statusDistribution bỏ trạng thái rỗng và sắp theo số lượng", () => {
  const tasks = [
    task({ id: "a", status_id: "s1" }),
    task({ id: "b", status_id: "s2" }),
    task({ id: "c", status_id: "s2" }),
  ];
  const rows = statusDistribution(tasks, statuses);
  assert.equal(rows.length, 2);
  assert.equal(rows[0].id, "s2");
  assert.equal(rows[0].count, 2);
});

test("workload chỉ tính việc đang mở và thêm dòng chưa phân công", () => {
  const tasks = [
    task({ id: "a", status_id: "s2", assignee_id: "u1" }),
    task({ id: "b", status_id: "s3", assignee_id: "u1" }),
    task({ id: "c", status_id: "s1", assignee_id: null }),
  ];
  const rows = workload(tasks, statuses, [
    { id: "u1", full_name: "Nguyễn Đức" },
    { id: "u2", full_name: "Trần Mai" },
  ]);
  assert.deepEqual(
    rows.map((row) => [row.name, row.open]),
    [
      ["Nguyễn Đức", 1],
      ["Chưa phân công", 1],
    ],
  );
});

test("createdPerWeek gom đúng tuần và bỏ việc ngoài khoảng", () => {
  const tasks = [
    task({ id: "a", created_at: "2026-11-24T08:00:00Z" }),
    task({ id: "b", created_at: "2026-11-25T08:00:00Z" }),
    task({ id: "c", created_at: "2026-09-01T08:00:00Z" }),
  ];
  const weeks = createdPerWeek(tasks, now, 4);
  assert.equal(weeks.length, 4);
  assert.equal(weeks[3].key, "2026-11-23");
  assert.equal(weeks[3].count, 2);
  assert.equal(weeks.reduce((sum, week) => sum + week.count, 0), 2);
});

test("overdueTasks sắp theo hạn và bỏ việc đã xong", () => {
  const tasks = [
    task({ id: "a", due_at: "2026-11-20T00:00:00Z" }),
    task({ id: "b", due_at: "2026-11-10T00:00:00Z" }),
    task({ id: "c", status_id: "s3", due_at: "2026-11-01T00:00:00Z" }),
  ];
  assert.deepEqual(
    overdueTasks(tasks, statuses, now).map((item) => item.id),
    ["b", "a"],
  );
  assert.equal(daysOverdue("2026-11-20T00:00:00Z", now), 8);
});
