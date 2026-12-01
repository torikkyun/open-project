import assert from "node:assert/strict";
import { test } from "node:test";
import {
  filterMentionMembers,
  findMentionAt,
  insertMention,
  nextMentionIndex,
} from "./mention.ts";

test("findMentionAt finds an @ token at the caret", () => {
  assert.deepEqual(findMentionAt("Xin chào @bi", 12), {
    start: 9,
    end: 12,
    query: "bi",
  });
  assert.deepEqual(findMentionAt("@an", 3), {
    start: 0,
    end: 3,
    query: "an",
  });
  assert.deepEqual(findMentionAt("(@an", 4), {
    start: 1,
    end: 4,
    query: "an",
  });
});

test("findMentionAt ignores emails and completed tokens", () => {
  assert.equal(findMentionAt("mail@congty.com", 15), null);
  assert.equal(findMentionAt("@an xong", 9), null);
});

test("insertMention replaces the token and leaves the caret after it", () => {
  const text = "Nhờ @bi xem";
  const trigger = findMentionAt(text, 7);
  assert.ok(trigger);
  const result = insertMention(text, trigger, {
    id: "user-1",
    full_name: "Bình",
  });
  assert.equal(result.value, "Nhờ @[Bình](user-1)  xem");
  assert.equal(result.caret, "Nhờ @[Bình](user-1) ".length);
});

test("filterMentionMembers matches accents and empty queries", () => {
  const members = [
    { id: "1", full_name: "Bình" },
    { id: "2", full_name: "An" },
  ];
  assert.equal(filterMentionMembers(members, "").length, 2);
  assert.deepEqual(
    filterMentionMembers(members, "binh").map((member) => member.id),
    ["1"],
  );
});

test("nextMentionIndex wraps around", () => {
  assert.equal(nextMentionIndex(-1, 1, 3), 0);
  assert.equal(nextMentionIndex(2, 1, 3), 0);
  assert.equal(nextMentionIndex(0, -1, 3), 2);
  assert.equal(nextMentionIndex(0, 1, 0), -1);
});
