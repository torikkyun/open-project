import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { createServer } from "vite";

let server;
let activityEntries;
let positionForMove;

before(async () => {
  server = await createServer({
    configFile: false,
    server: { middlewareMode: true, hmr: false, ws: false },
    appType: "custom",
  });
  ({ activityEntries } = await server.ssrLoadModule(
    "/src/features/projects/components/task-detail/activity.ts",
  ));
  ({ positionForMove } = await server.ssrLoadModule(
    "/src/features/projects/components/task-detail/checklist-order.ts",
  ));
});

after(async () => {
  await server?.close();
});

test("activity merges all comments with feed events in chronological order", () => {
  const comments = [
    { id: "c1", created_at: "2025-01-01T00:00:00Z" },
    { id: "c2", created_at: "2025-01-03T00:00:00Z" },
  ];
  const feed = [
    {
      id: "e1",
      type: "event",
      created_at: "2025-01-02T00:00:00Z",
      event: { kind: "created" },
    },
    {
      id: "c2",
      type: "comment",
      created_at: "2025-01-03T00:00:00Z",
      comment: comments[1],
    },
  ];
  assert.deepEqual(
    activityEntries(comments, feed).map(({ id }) => id),
    ["c1", "e1", "c2"],
  );
  const sameTime = activityEntries(
    [{ id: "b", created_at: "2025-01-01T07:00:00+07:00" }],
    [{ id: "a", type: "event", created_at: "2025-01-01T00:00:00Z", event: {} }],
  );
  assert.deepEqual(
    sameTime.map(({ id }) => id),
    ["a", "b"],
  );
});

test("moving checklist items uses a position strictly between neighbors", () => {
  const items = [1, 2, 3, 4].map((position) => ({ position }));
  assert.equal(positionForMove(items, 3, 1), null);
  assert.equal(positionForMove(items, 2, -1), 1.5);
  assert.equal(positionForMove(items, 0, -1), null);
  assert.equal(positionForMove(items, 0, 1), 2.5);
  assert.equal(positionForMove(items, 1, -1), 0);
  assert.equal(positionForMove(items, 2, 1), 5);
  assert.equal(
    positionForMove([{ position: 1 }, { position: 1 }, { position: 1 }], 0, 1),
    null,
  );
});
