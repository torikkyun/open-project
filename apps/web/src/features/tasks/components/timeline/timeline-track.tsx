import { Fragment, type CSSProperties, type ReactNode } from "react";
import { cn } from "cn";

import type { ProjectStatus } from "@/api/types/projects";
import type { Task } from "@/api/types/tasks";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { TaskDraft } from "../task-list-types";
import { DAY_MS, barClass, dateText, dayLabel, getTimelineDays, monthSegments, taskDate, type TimelineScale } from "./timeline-scale";

type Timeline = ReturnType<typeof getTimelineDays>;
type Segment = ReturnType<typeof monthSegments>[number];

export function TimelineTrack({
  scrollRef,
  timeline,
  segments,
  scale,
  dayWidth,
  timelineWidth,
  gridStyle,
  todayOffset,
  displayedRows,
  statuses,
  newTask,
  newTaskBarRow,
}: {
  scrollRef: React.RefObject<HTMLDivElement | null>;
  timeline: Timeline;
  segments: Segment[];
  scale: TimelineScale;
  dayWidth: number;
  timelineWidth: number;
  gridStyle: CSSProperties;
  todayOffset: number;
  displayedRows: Task[];
  statuses: ProjectStatus[];
  newTask: TaskDraft | null;
  newTaskBarRow: ReactNode;
}) {
  return (
            <div
              ref={scrollRef}
              className="flex min-h-0 min-w-0 flex-1 flex-col border-l"
            >
              <Table
                containerClassName="min-h-0 flex-1 overflow-auto"
                className="w-max min-w-full table-fixed border-collapse"
              >
                <colgroup>
                  <col style={{ width: timelineWidth }} />
                </colgroup>
                <TableHeader>
                  <TableRow>
                    <TableHead className="sticky top-0 z-10 h-10 bg-background p-0">
                      <div
                        className="relative min-h-10"
                        style={{ width: timelineWidth, ...gridStyle }}
                      >
                        <div
                          className="grid h-5"
                          style={{
                            gridTemplateColumns: `repeat(${timeline.days.length}, ${dayWidth}px)`,
                          }}
                        >
                          {segments.map((segment) => (
                            <div
                              key={segment.key}
                              className="truncate border-r border-b bg-muted/40 px-2 text-xs font-medium text-muted-foreground"
                              style={{ gridColumn: `span ${segment.count}` }}
                            >
                              {segment.label}
                            </div>
                          ))}
                        </div>
                        <div
                          className="grid h-5"
                          style={{
                            gridTemplateColumns: `repeat(${timeline.days.length}, ${dayWidth}px)`,
                          }}
                        >
                          {timeline.days.map((day) => {
                            const isToday =
                              day.getTime() === timeline.today.getTime();
                            const label = dayLabel(day, scale);
                            return (
                              <div
                                key={day.toISOString()}
                                className="flex flex-col items-center justify-center text-xs"
                                title={dateText(day)}
                              >
                                {isToday ? (
                                  <span className="flex size-5 items-center justify-center rounded-sm bg-primary font-medium text-primary-foreground">
                                    {label ?? day.getUTCDate()}
                                  </span>
                                ) : (
                                  <span className="text-muted-foreground">
                                    {label}
                                  </span>
                                )}
                              </div>
                            );
                          })}
                        </div>
                        {todayOffset >= 0 &&
                          todayOffset < timeline.days.length && (
                            <span
                              aria-hidden="true"
                              className="pointer-events-none absolute bottom-0 z-10 size-0 -translate-x-1/2 border-x-4 border-t-4 border-x-transparent border-t-primary"
                              style={{ left: (todayOffset + 0.5) * dayWidth }}
                            />
                          )}
                      </div>
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {displayedRows.map((task) => {
                    const start = taskDate(task.start_at);
                    const due = taskDate(task.due_at);
                    const hasBar =
                      start !== null && due !== null && due >= start;
                    const clippedStart =
                      start && start < timeline.first ? timeline.first : start;
                    const clippedDue =
                      due && due >= timeline.end
                        ? new Date(timeline.end.getTime() - DAY_MS)
                        : due;
                    const barLeft = clippedStart
                      ? Math.max(
                          0,
                          (clippedStart.getTime() - timeline.first.getTime()) /
                            DAY_MS,
                        ) * dayWidth
                      : 0;
                    const barWidth =
                      clippedStart && clippedDue
                        ? Math.max(
                            dayWidth,
                            ((clippedDue.getTime() - clippedStart.getTime()) /
                              DAY_MS +
                              1) *
                              dayWidth,
                          )
                        : 0;

                    return (
                      <Fragment key={task.id}>
                        {newTask?.insertBeforeTaskId === task.id &&
                          newTaskBarRow}
                        <TableRow>
                          <TableCell
                            className="relative px-0 py-2"
                            style={{ width: timelineWidth, ...gridStyle }}
                          >
                            <div
                              className="relative h-8"
                              style={{ width: timelineWidth }}
                            >
                              {todayOffset >= 0 &&
                                todayOffset < timeline.days.length && (
                                  <span
                                    aria-hidden="true"
                                    className="absolute -inset-y-2 w-px bg-primary"
                                    style={{
                                      left: (todayOffset + 0.5) * dayWidth,
                                    }}
                                  />
                                )}
                              {hasBar &&
                                start &&
                                due &&
                                clippedStart &&
                                clippedDue &&
                                clippedDue >= timeline.first &&
                                clippedStart < timeline.end && (
                                  <span
                                    role="img"
                                    aria-label={`${task.title}: ${dateText(start)} - ${dateText(due)}`}
                                    title={`${dateText(start)} - ${dateText(due)}`}
                                    className={cn(
                                      "absolute top-1/2 h-5 -translate-y-1/2 rounded-sm ring-1 ring-foreground/10 ring-inset",
                                      barClass(statuses.find((status) => status.id === task.status_id)?.category),
                                    )}
                                    style={{ left: barLeft, width: barWidth }}
                                  />
                                )}
                            </div>
                          </TableCell>
                        </TableRow>
                      </Fragment>
                    );
                  })}
                  {newTask &&
                    (!newTask.insertBeforeTaskId ||
                      !displayedRows.some(
                        (task) =>
                          task.id === newTask?.insertBeforeTaskId,
                      )) &&
                    newTaskBarRow}
                  {displayedRows.length === 0 && !newTask && (
                    <TableRow className="h-16">
                      <TableCell className="p-0">
                        <div
                          className="h-16"
                          style={{ width: timelineWidth, ...gridStyle }}
                        />
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </div>
  );
}
