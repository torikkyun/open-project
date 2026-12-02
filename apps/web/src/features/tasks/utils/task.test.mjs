import assert from "node:assert/strict";
import { test } from "node:test";
import { groupTasks } from "./task.ts";
import { boardSiblingOrder } from "./task-list.ts";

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

test("groupTasks exposes orphan children as top-level rows", () => {
  const groups = groupTasks([
    task("orphan-b", 1, "archived-parent"),
    task("orphan-a", 0, "archived-parent"),
    task("root-a", 0),
    task("root-child", 1, "root-a"),
    task("root-b", 1),
  ]);
  assert.deepEqual(
    groups.topLevels.map((item) => item.id),
    ["root-a", "root-b", "orphan-a", "orphan-b"],
  );
  assert.deepEqual(
    groups.orphans.map((item) => item.id),
    ["orphan-a", "orphan-b"],
  );
  assert.deepEqual(
    groups.roots.map((item) => item.id),
    ["root-a", "root-b"],
  );
  assert.deepEqual(
    groups.children.get("root-a").map((item) => item.id),
    ["root-child"],
  );
});

test("board reorder keeps hidden and other-status siblings in the complete order", () => {
  const a = task("a", 0);
  const hidden = task("hidden", 1);
  const b = task("b", 2);
  const child = task("child", 0, "a");
  assert.deepEqual(boardSiblingOrder([b, child, hidden, a], a, b), ["hidden", "b", "a"]);
  assert.equal(boardSiblingOrder([a, child], a, child), null);
});
