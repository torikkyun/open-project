import assert from "node:assert/strict";
import { test } from "node:test";
import { buildTaskCodes, taskCodeFor } from "./task-code.ts";

const task = (id, task_number, parent_task_id = null, created_at = "") => ({
  id,
  task_number,
  parent_task_id,
  created_at,
});

test("root tasks keep project-key-number and children number from 1", () => {
  const codes = buildTaskCodes(
    [
      task("root-1", 1),
      task("root-2", 2),
      task("root-2-child-1", 10, "root-2"),
      task("root-2-child-2", 11, "root-2"),
      task("root-1-child-1", 12, "root-1"),
    ],
    "COREWORKFL",
  );
  assert.equal(codes.get("root-1"), "COR-1");
  assert.equal(codes.get("root-2"), "COR-2");
  assert.equal(codes.get("root-2-child-1"), "COR-2-1");
  assert.equal(codes.get("root-2-child-2"), "COR-2-2");
  assert.equal(codes.get("root-1-child-1"), "COR-1-1");
});

test("children use creation order, not position", () => {
  const codes = buildTaskCodes(
    [
      task("root", 1),
      task("child-late", 9, "root"),
      task("child-early", 2, "root"),
    ],
    "OP",
  );
  assert.equal(codes.get("child-early"), "OP-1-1");
  assert.equal(codes.get("child-late"), "OP-1-2");
});

test("orphans and cycles fall back to base codes", () => {
  const codes = buildTaskCodes(
    [
      task("orphan", 7, "missing"),
      task("a", 1, "b"),
      task("b", 2, "a"),
    ],
    "OP",
  );
  assert.equal(codes.get("orphan"), "OP-7");
  assert.equal(codes.get("a"), "OP-1");
  assert.equal(codes.get("b"), "OP-2");
});

test("taskCodeFor falls back when a code is missing", () => {
  const codes = new Map([["known", "OP-1-1"]]);
  assert.equal(taskCodeFor(codes, { id: "known", task_number: 4 }, "OP"), "OP-1-1");
  assert.equal(taskCodeFor(codes, { id: "unknown", task_number: 4 }, "OP"), "OP-4");
});
