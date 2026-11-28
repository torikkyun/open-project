import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { createServer } from "vite";

let server;
let scale;

before(async () => {
  server = await createServer({
    configFile: false,
    server: { middlewareMode: true, hmr: false, ws: false },
    appType: "custom",
  });
  scale = await server.ssrLoadModule(
    "/src/features/tasks/components/timeline/timeline-scale.ts",
  );
});

after(async () => {
  await server?.close();
});

test("week segments label a week crossing two months with both", () => {
  const days = Array.from({ length: 7 }, (_, index) => {
    return new Date(
      Date.UTC(2026, 0, 26 + index),
    );
  });
  const segments = scale.weekSegments(days);
  assert.equal(segments.length, 1);
  assert.match(segments[0].label, / \/ /);
  assert.equal(segments[0].count, 7);
});

test("day labels only mark period starts for month and quarter scales", () => {
  assert.equal(scale.dayLabel(new Date("2026-02-02T00:00:00Z"), "weeks"), 2);
  assert.equal(
    scale.dayLabel(new Date("2026-02-03T00:00:00Z"), "months"),
    null,
  );
  assert.equal(scale.dayLabel(new Date("2026-02-01T00:00:00Z"), "months"), 1);
  assert.equal(
    scale.dayLabel(new Date("2026-02-02T00:00:00Z"), "quarters"),
    null,
  );
});

test("timeline range pads around today even without dated tasks", () => {
  const range = scale.getTimelineDays([], "weeks");
  assert.ok(range.days.length > 0);
  assert.ok(range.first <= range.today);
  assert.ok(range.end > range.today);
  assert.equal(
    scale.startOfPeriod(new Date("2026-02-11T00:00:00Z"), "months").getUTCDate(),
    1,
  );
});
