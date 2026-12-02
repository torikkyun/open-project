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

export type TaskDateSpan = {
  start: Date;
  end: Date;
  milestone: boolean;
};

// Khoảng ngày hiển thị của một công việc. Công việc chỉ có một mốc (chỉ hạn
// chót hoặc chỉ ngày bắt đầu) vẫn có khoảng một ngày: trước đây chúng bị coi là
// "không có ngày" nên biến mất khỏi Dòng thời gian dù vẫn có hạn chót.
export function taskDateSpan(
  task: Pick<Task, "start_at" | "due_at">,
): TaskDateSpan | null {
  const start = taskDate(task.start_at);
  const due = taskDate(task.due_at);
  if (start && due) {
    // Ngày ngược thứ tự được Bộ lọc đã lưu cảnh báo riêng; giữ nguyên hành vi
    // không vẽ thanh cho trường hợp này ở Dòng thời gian.
    if (due < start) return null;
    return { start, end: due, milestone: start.getTime() === due.getTime() };
  }
  const only = start ?? due;
  return only ? { start: only, end: only, milestone: true } : null;
}

export function getTimelineDays(tasks: Task[], scale: TimelineScale) {
  const today = utcToday();
  const datedTasks = tasks.flatMap((task) =>
    [taskDate(task.start_at), taskDate(task.due_at)].filter(
      (date): date is Date => date !== null,
    ),
  );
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

export type TaskBar = {
  left: number;
  width: number;
  milestone: boolean;
};

// Hình học thanh công việc trong khung ngày của Dòng thời gian. Tách khỏi
// component để test được và để track không phải tự tính từng mốc.
export function barForTask(
  span: TaskDateSpan,
  first: Date,
  end: Date,
  dayWidth: number,
): TaskBar | null {
  if (span.end < first || span.start >= end) return null;
  const lastDay = new Date(end.getTime() - DAY_MS);
  const from = span.start < first ? first : span.start;
  const to = span.end > lastDay ? lastDay : span.end;
  if (to < from) return null;
  const left =
    Math.round((from.getTime() - first.getTime()) / DAY_MS) * dayWidth;
  const width = Math.max(
    dayWidth,
    (Math.round((to.getTime() - from.getTime()) / DAY_MS) + 1) * dayWidth,
  );
  return { left, width, milestone: span.milestone };
}

// Lưới ngày: vạch tuần và nền cuối tuần vẽ bằng nền lặp 7 ngày thay vì một
// phần tử cho mỗi ngày — ít node hơn nhiều nên lăn chuột nhẹ hơn.
export function timelineGrid(days: Date[], dayWidth: number) {
  const firstWeekOffset = Math.max(
    0,
    days.findIndex((day) => day.getUTCDay() === 1),
  );
  const gridStyle = {
    backgroundImage:
      "linear-gradient(to right, var(--border) 1px, transparent 1px)",
    backgroundSize: `${dayWidth * 7}px 100%`,
    backgroundPositionX: `${firstWeekOffset * dayWidth}px`,
  };
  const firstWeekendOffset = days.findIndex((day) => day.getUTCDay() === 6);
  if (firstWeekendOffset < 0) return { gridStyle, rowGridStyle: gridStyle };
  const weekendTint = "color-mix(in oklab, var(--muted) 40%, transparent)";
  const rowGridStyle = {
    backgroundImage: `${gridStyle.backgroundImage}, repeating-linear-gradient(to right, ${weekendTint} 0, ${weekendTint} ${dayWidth * 2}px, transparent ${dayWidth * 2}px, transparent ${dayWidth * 7}px)`,
    backgroundSize: `${dayWidth * 7}px 100%, ${dayWidth * 7}px 100%`,
    backgroundPositionX: `${firstWeekOffset * dayWidth}px, ${firstWeekendOffset * dayWidth}px`,
  };
  return { gridStyle, rowGridStyle };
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

export function quarterSegments(days: Date[]) {
  const segments: { key: string; label: string; count: number }[] = [];
  for (const day of days) {
    const year = day.getUTCFullYear();
    const quarter = Math.floor(day.getUTCMonth() / 3) + 1;
    const key = `${year}-Q${quarter}`;
    const previous = segments[segments.length - 1];
    if (previous?.key === key) previous.count += 1;
    else segments.push({ key, label: `Q${quarter} ${year}`, count: 1 });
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
  if (scale === "months" && day.getUTCDate() !== 1) {
    if (day.getUTCDay() !== 1) return null;
    const sunday = new Date(day.getTime() + 6 * DAY_MS);
    if (sunday.getUTCMonth() !== day.getUTCMonth()) return null;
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
