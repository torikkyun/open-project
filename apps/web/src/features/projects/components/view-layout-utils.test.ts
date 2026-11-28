import { expect, test } from "vitest";
import { localDate, shiftMonth, timelineRange } from "./view-layout-utils";

test("timeline clips a task to the selected month and includes one-sided dates", () => {
  const date = (year: number, month: number, day: number) =>
    new Date(year, month - 1, day, 12).toISOString();
  const spanning = { start_at: date(2026, 1, 20), due_at: date(2026, 3, 5) };
  expect(timelineRange(spanning, "2026-02")).toEqual({ left: 0, width: 100 });
  expect(timelineRange({ ...spanning, start_at: null }, "2026-03")).toEqual({
    left: (4 / 31) * 100,
    width: (1 / 31) * 100,
  });
  expect(timelineRange(spanning, "2026-04")).toBeNull();
  expect(shiftMonth("2026-01", -1)).toBe("2025-12");
  expect(localDate(date(2026, 2, 1))).toBe("2026-02-01");
});
