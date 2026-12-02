import assert from "node:assert/strict";
import { test } from "node:test";

import { groupTasks } from "./task.ts";
import { moveSelectedTasks } from "./task-list.ts";
import {
  collapsibleTaskIds,
  displayedRowsFor,
  draftPositionFor,
  hiddenChildIdFor,
  isHiddenChild,
  isOrphanTask,
  matchesTaskSearch,
  visibleTaskRows,
} from "./task-view.ts";

const task = (id, position, parent_task_id = null) => ({
  id,
  position,
  parent_task_id,
  title: id,
});

const byIdOf = (items) =>
  new Map(items.map((item) => [item.id, item]));

test("search matches title and description with Vietnamese normalization", () => {
  const item = { title: "Đường dẫn", description: "Hướng dẫn cài đặt" };
  assert.equal(matchesTaskSearch(item, "DUONG"), true);
  assert.equal(matchesTaskSearch(item, "CAI DAT"), true);
  assert.equal(matchesTaskSearch(item, "khác"), false);
  assert.equal(matchesTaskSearch({ title: "Việc", description: null }, "viec"), true);
});

test("moving a selected group preserves its order and leaves other siblings ordered", () => {
  const items = ["a", "b", "c", "d", "e"].map((id) => ({ id }));
  const selected = new Set(["b", "d"]);
  assert.deepEqual(moveSelectedTasks(items, selected, 1, 4).map((item) => item.id), ["a", "c", "e", "b", "d"]);
  assert.deepEqual(moveSelectedTasks(items, selected, 3, 0).map((item) => item.id), ["b", "d", "a", "c", "e"]);
});

test("hiddenChildIdFor only hides children of the dragged root", () => {
  assert.equal(hiddenChildIdFor(null), null);
  assert.equal(hiddenChildIdFor(task("root", 0)), "root");
  assert.equal(hiddenChildIdFor(task("child", 0, "root")), null);
});

test("hidden and displayed rows are exact complements", () => {
  const rows = [
    task("root", 0),
    task("child-a", 0, "root"),
    task("child-b", 1, "root"),
    task("other-root", 1),
  ];
  const hiddenChildId = hiddenChildIdFor(rows[0]);
  const hidden = rows.filter((row) => isHiddenChild(row, hiddenChildId));
  const displayed = displayedRowsFor(rows, hiddenChildId);
  assert.deepEqual(
    hidden.map((row) => row.id),
    ["child-a", "child-b"],
  );
  assert.deepEqual(
    displayed.map((row) => row.id),
    ["root", "other-root"],
  );
  assert.equal(hidden.length + displayed.length, rows.length);
  assert.deepEqual(displayedRowsFor(rows, null), rows);
});

test("draft after a child keeps the parent when a root follows", () => {
  const parent = task("parent", 0);
  const child = task("child", 0, "parent");
  const nextRoot = task("next-root", 1);
  const position = draftPositionFor(
    child,
    nextRoot,
    byIdOf([parent, child, nextRoot]),
  );
  assert.deepEqual(position, {
    parentTaskId: "parent",
    insertBeforeTaskId: "next-root",
  });
});

test("draft between siblings keeps parent and sibling anchor", () => {
  const parent = task("parent", 0);
  const first = task("child-a", 0, "parent");
  const second = task("child-b", 1, "parent");
  const position = draftPositionFor(
    first,
    second,
    byIdOf([parent, first, second]),
  );
  assert.deepEqual(position, {
    parentTaskId: "parent",
    insertBeforeTaskId: "child-b",
  });
});

test("draft on a root before its first child stays at root level", () => {
  const root = task("root", 0);
  const child = task("child", 0, "root");
  const position = draftPositionFor(
    root,
    child,
    byIdOf([root, child]),
  );
  assert.deepEqual(position, {
    parentTaskId: null,
    insertBeforeTaskId: undefined,
  });
});

test("draft on a root before another root stays at root level", () => {
  const first = task("root-a", 0);
  const second = task("root-b", 1);
  const position = draftPositionFor(
    first,
    second,
    byIdOf([first, second]),
  );
  assert.deepEqual(position, {
    parentTaskId: null,
    insertBeforeTaskId: "root-b",
  });
});

test("draft on an orphan is created at root level", () => {
  const orphan = task("orphan", 0, "archived-parent");
  const nextOrphan = task("orphan-2", 1, "archived-parent");
  const position = draftPositionFor(
    orphan,
    nextOrphan,
    byIdOf([orphan, nextOrphan]),
  );
  assert.deepEqual(position, { parentTaskId: null, insertBeforeTaskId: undefined });
  assert.equal(isOrphanTask(orphan, byIdOf([orphan])), true);
});

test("visibleTaskRows renders orphan children as top-level rows", () => {
  const groups = groupTasks([
    task("root", 0),
    task("root-child", 0, "root"),
    task("orphan", 1, "archived-parent"),
  ]);
  const rows = visibleTaskRows(groups, () => true, {});
  assert.deepEqual(
    rows.map((row) => row.id),
    ["root", "root-child", "orphan"],
  );
  assert.deepEqual(collapsibleTaskIds(groups), ["root"]);
});

test("visibleTaskRows keeps collapsed and filtered behavior", () => {
  const groups = groupTasks([
    task("root", 0),
    task("child-a", 0, "root"),
    task("child-b", 1, "root"),
  ]);
  const collapsed = visibleTaskRows(groups, () => true, { root: true });
  assert.deepEqual(
    collapsed.map((row) => row.id),
    ["root"],
  );

  const matchingChild = visibleTaskRows(
    groups,
    (row) => row.id === "child-b",
    {},
  );
  assert.deepEqual(
    matchingChild.map((row) => row.id),
    ["root", "child-b"],
  );
});
