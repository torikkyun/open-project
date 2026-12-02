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

test("quarter segments group months across year boundaries", () => {
  const days = Array.from({ length: 92 }, (_, index) => new Date(Date.UTC(2026, 9, 1 + index)));
  assert.deepEqual(scale.quarterSegments(days), [
    { key: "2026-Q4", label: "Q4 2026", count: 92 },
  ]);
  const next = new Date(Date.UTC(2027, 0, 1));
  assert.equal(scale.quarterSegments([...days, next])[1].label, "Q1 2027");
});

test("month labels prefer the first over a nearby Monday", () => {
  assert.equal(scale.dayLabel(new Date("2026-11-30T00:00:00Z"), "months"), null);
  assert.equal(scale.dayLabel(new Date("2026-12-01T00:00:00Z"), "months"), 1);
  assert.equal(scale.dayLabel(new Date("2026-06-01T00:00:00Z"), "months"), 1);
  assert.equal(scale.dayLabel(new Date("2026-06-08T00:00:00Z"), "months"), 8);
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

test("task spans treat a single date as a one-day milestone", () => {
  const dueOnly = scale.taskDateSpan({
    start_at: null,
    due_at: "2026-12-15",
  });
  assert.equal(dueOnly.milestone, true);
  assert.equal(dueOnly.start.toISOString(), "2026-12-15T00:00:00.000Z");
  assert.equal(dueOnly.end.getTime(), dueOnly.start.getTime());

  const startOnly = scale.taskDateSpan({
    start_at: "2026-12-10",
    due_at: null,
  });
  assert.equal(startOnly.milestone, true);
  assert.equal(startOnly.start.toISOString(), "2026-12-10T00:00:00.000Z");

  const range = scale.taskDateSpan({
    start_at: "2026-12-10",
    due_at: "2026-12-15",
  });
  assert.equal(range.milestone, false);
  assert.equal(range.end.toISOString(), "2026-12-15T00:00:00.000Z");

  const sameDay = scale.taskDateSpan({
    start_at: "2026-12-10",
    due_at: "2026-12-10",
  });
  assert.equal(sameDay.milestone, true);

  assert.equal(scale.taskDateSpan({ start_at: null, due_at: null }), null);
  assert.equal(
    scale.taskDateSpan({ start_at: "2026-12-15", due_at: "2026-12-10" }),
    null,
  );
  assert.equal(
    scale.taskDateSpan({ start_at: "không-phải-ngày", due_at: null }),
    null,
  );
});

test("timeline range covers tasks with only one date", () => {
  const today = scale.utcToday();
  const due = new Date(today.getTime() + 200 * 86_400_000)
    .toISOString()
    .slice(0, 10);
  const aroundDue = scale.getTimelineDays(
    [{ start_at: null, due_at: due }],
    "weeks",
  );
  assert.ok(
    aroundDue.end.getTime() > new Date(`${due}T00:00:00.000Z`).getTime(),
  );

  const start = new Date(today.getTime() - 200 * 86_400_000)
    .toISOString()
    .slice(0, 10);
  const aroundStart = scale.getTimelineDays(
    [{ start_at: start, due_at: null }],
    "months",
  );
  assert.ok(
    aroundStart.first.getTime() <=
      new Date(`${start}T00:00:00.000Z`).getTime(),
  );
  const reversed = scale.getTimelineDays(
    [{ start_at: due, due_at: start }],
    "quarters",
  );
  assert.ok(reversed.first <= new Date(`${start}T00:00:00.000Z`));
  assert.ok(reversed.end > new Date(`${due}T00:00:00.000Z`));
});

test("timeline grid aligns weekly lines and tints weekends", () => {
  const week = Array.from({ length: 7 }, (_, index) => {
    return new Date(Date.UTC(2026, 11, 7 + index));
  });
  const grid = scale.timelineGrid(week, 18);
  assert.equal(grid.gridStyle.backgroundSize, "126px 100%");
  assert.equal(grid.gridStyle.backgroundPositionX, "0px");
  assert.match(grid.rowGridStyle.backgroundImage, /repeating-linear-gradient/);
  assert.equal(grid.rowGridStyle.backgroundPositionX, "0px, 90px");

  const weekdays = week.slice(0, 5);
  const withoutWeekend = scale.timelineGrid(weekdays, 18);
  assert.equal(withoutWeekend.rowGridStyle, withoutWeekend.gridStyle);
});

test("barForTask draws one-day milestones and clips to the range", () => {
  const first = new Date("2026-12-01T00:00:00.000Z");
  const end = new Date("2027-01-01T00:00:00.000Z");
  const dayWidth = 18;

  const dueOnly = scale.barForTask(
    scale.taskDateSpan({ start_at: null, due_at: "2026-12-15" }),
    first,
    end,
    dayWidth,
  );
  assert.equal(dueOnly.milestone, true);
  assert.equal(dueOnly.left, 14 * dayWidth);
  assert.equal(dueOnly.width, dayWidth);
  assert.equal(
    scale.barForTask(
      scale.taskDateSpan({ start_at: null, due_at: "2026-12-15" }),
      first,
      end,
      7,
    ).width,
    7,
  );

  const twoDays = scale.barForTask(
    scale.taskDateSpan({ start_at: "2026-12-15", due_at: "2026-12-16" }),
    first,
    end,
    dayWidth,
  );
  assert.equal(twoDays.milestone, false);
  assert.equal(twoDays.left, 14 * dayWidth);
  assert.equal(twoDays.width, 2 * dayWidth);

  const clippedStart = scale.barForTask(
    scale.taskDateSpan({ start_at: "2026-11-20", due_at: "2026-12-02" }),
    first,
    end,
    dayWidth,
  );
  assert.equal(clippedStart.left, 0);
  assert.equal(clippedStart.width, 2 * dayWidth);

  assert.equal(
    scale.barForTask(
      scale.taskDateSpan({ start_at: "2027-02-01", due_at: null }),
      first,
      end,
      dayWidth,
    ),
    null,
  );
});
