import assert from "node:assert/strict";
import { test } from "node:test";
import { groupTasks } from "./task.ts";

const task = (id, position, parent_task_id = null) => ({
  id,
  position,
  parent_task_id,
});

test("groupTasks nests children under their parent and orders by position", () => {
  const groups = groupTasks([
    task("child-b", 1, "root-a"),
    task("root-b", 2),
    task("root-a", 1),
    task("child-a", 2, "root-a"),
  ]);
  assert.deepEqual(
    groups.ordered.map((item) => item.id),
    ["root-a", "child-b", "child-a", "root-b"],
  );
  assert.deepEqual(
    groups.roots.map((item) => item.id),
    ["root-a", "root-b"],
  );
  assert.deepEqual(
    groups.children.get("root-a").map((item) => item.id),
    ["child-b", "child-a"],
  );
  assert.equal(groups.byId.get("child-a").parent_task_id, "root-a");
});

test("groupTasks keeps orphans visible after the grouped tree", () => {
  const groups = groupTasks([
    task("orphan-1", 1, "missing-parent"),
    task("orphan-2", 0, "missing-parent"),
    task("root", 0),
  ]);
  assert.deepEqual(
    groups.ordered.map((item) => item.id),
    ["root", "orphan-2", "orphan-1"],
  );
  assert.deepEqual(
    groups.roots.map((item) => item.id),
    ["root"],
  );
  assert.equal(groups.ordered.length, 3);
});
