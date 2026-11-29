import type { ProjectStatus } from "@/api/types/projects";
import type { Task } from "@/api/types/tasks";

export type TimelineScale = "weeks" | "months" | "quarters";

export const DAY_MS = 24 * 60 * 60 * 1000;

export const scaleOptions: {
  value: TimelineScale;
  label: string;
  dayWidth: number;
}[] = [
  { value: "weeks", label: "Tuần", dayWidth: 32 },
  { value: "months", label: "Tháng", dayWidth: 18 },
  { value: "quarters", label: "Quý", dayWidth: 7 },
];

export function utcToday() {
  const now = new Date();
  return new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
}

export function taskDate(value: string | null) {
  if (!value) return null;
  const day = value.slice(0, 10);
  const date = new Date(`${day}T00:00:00.000Z`);
  return Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== day
    ? null
    : date;
}

export function startOfPeriod(date: Date, scale: TimelineScale) {
  const start = new Date(date);
  if (scale === "weeks") {
    start.setUTCDate(start.getUTCDate() - ((start.getUTCDay() + 6) % 7));
  } else if (scale === "months") {
    start.setUTCDate(1);
  } else {
    start.setUTCDate(1);
    start.setUTCMonth(Math.floor(start.getUTCMonth() / 3) * 3);
  }
  return start;
}

export function addPeriods(date: Date, scale: TimelineScale, count: number) {
  const result = new Date(date);
  if (scale === "weeks") {
    result.setUTCDate(result.getUTCDate() + count * 7);
  } else {
    result.setUTCMonth(
      result.getUTCMonth() + count * (scale === "months" ? 1 : 3),
    );
  }
  return result;
}

export function getTimelineDays(tasks: Task[], scale: TimelineScale) {
  const today = utcToday();
  const datedTasks = tasks.flatMap((task) => {
    const start = taskDate(task.start_at);
    const due = taskDate(task.due_at);
    return start && due && due >= start ? [start, due] : [];
  });
  const earliest = datedTasks.reduce(
    (date, next) => (next < date ? next : date),
    today,
  );
  const latest = datedTasks.reduce(
    (date, next) => (next > date ? next : date),
    today,
  );
  const first = addPeriods(startOfPeriod(earliest, scale), scale, -1);
  const end = addPeriods(startOfPeriod(latest, scale), scale, 2);
  const days: Date[] = [];
  for (let time = first.getTime(); time < end.getTime(); time += DAY_MS) {
    days.push(new Date(time));
  }
  return { first, end, days, today };
}

function monthName(day: Date) {
  return day.toLocaleDateString("vi-VN", {
    month: "short",
    timeZone: "UTC",
  });
}

export function monthSegments(days: Date[]) {
  const segments: { key: string; label: string; count: number }[] = [];
  for (const day of days) {
    const key = `${day.getUTCFullYear()}-${day.getUTCMonth()}`;
    const previous = segments[segments.length - 1];
    if (previous?.key === key) {
      previous.count += 1;
    } else {
      segments.push({
        key,
        label: day.toLocaleDateString("vi-VN", {
          month: "short",
          year: "numeric",
          timeZone: "UTC",
        }),
        count: 1,
      });
    }
  }
  return segments;
}

// Nhãn theo tuần kiểu Jira: tuần vắt qua hai tháng hiện "thg 9 / thg 10", các
// tuần còn lại chỉ hiện tên tháng.
export function weekSegments(days: Date[]) {
  const segments: { key: string; label: string; count: number }[] = [];
  for (let index = 0; index < days.length; index += 7) {
    const week = days.slice(index, index + 7);
    const start = monthName(week[0]);
    const end = monthName(week[week.length - 1]);
    segments.push({
      key: week[0].toISOString(),
      label: start === end ? start : `${start} / ${end}`,
      count: week.length,
    });
  }
  return segments;
}

export function dayLabel(day: Date, scale: TimelineScale) {
  if (scale === "months" && day.getUTCDay() !== 1 && day.getUTCDate() !== 1) {
    return null;
  }
  if (scale === "quarters" && day.getUTCDate() !== 1) return null;
  return scale === "quarters" ? monthName(day) : day.getUTCDate();
}

export function dateText(date: Date) {
  return date.toLocaleDateString("vi-VN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

export function barClass(category: ProjectStatus["category"] | undefined) {
  if (category === "started") return "bg-primary ring-primary/30";
  if (category === "completed") return "bg-primary/25 ring-primary/20";
  return "bg-muted-foreground/25 ring-muted-foreground/20";
}
