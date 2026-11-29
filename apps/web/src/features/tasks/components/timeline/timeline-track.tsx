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
  timeline,
  segments,
  scale,
  dayWidth,
  timelineWidth,
  gridStyle,
  rowGridStyle,
  todayOffset,
  displayedRows,
  statuses,
  newTask,
  newTaskBarRow,
}: {
  timeline: Timeline;
  segments: Segment[];
  scale: TimelineScale;
  dayWidth: number;
  timelineWidth: number;
  gridStyle: CSSProperties;
  rowGridStyle: CSSProperties;
  todayOffset: number;
  displayedRows: Task[];
  statuses: ProjectStatus[];
  newTask: TaskDraft | null;
  newTaskBarRow: ReactNode;
}) {
  return (
            <div className="shrink-0 grow" style={{ width: timelineWidth }}>
              <Table
                containerClassName="overflow-visible"
                className="w-full table-fixed border-collapse"
              >
                <colgroup>
                  <col style={{ width: timelineWidth }} />
                </colgroup>
                <TableHeader>
                  <TableRow>
                    <TableHead className="sticky top-0 z-20 h-task-row-head bg-background p-0">
                      <div
                        className="relative min-h-10 h-full"
                        style={{
                          width: timelineWidth,
                          backgroundImage: gridStyle.backgroundImage,
                          backgroundSize: gridStyle.backgroundSize,
                          backgroundPositionX: gridStyle.backgroundPositionX,
                        }}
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
                              className="truncate border-r border-l border-border/30 px-1.5 text-meta text-muted-foreground first:border-l-0"
                              style={{ gridColumn: `span ${segment.count}` }}
                            >
                              {segment.label}
                            </div>
                          ))}
                        </div>
                        <div
                          className="grid h-5 border-t border-border/30"
                          style={{
                            gridTemplateColumns: `repeat(${timeline.days.length}, ${dayWidth}px)`,
                          }}
                        >
                          {timeline.days.map((day) => {
                            const isToday =
                              day.getTime() === timeline.today.getTime();
                            const weekend =
                              day.getUTCDay() === 0 || day.getUTCDay() === 6;
                            const label = dayLabel(day, scale);
                            return (
                              <div
                                key={day.toISOString()}
                                className={cn(
                                  "flex items-center justify-center border-l border-border/20 text-meta tabular-nums first:border-l-0",
                                  isToday
                                    ? "font-semibold text-primary"
                                    : weekend
                                      ? "bg-muted/40 text-muted-foreground/70"
                                      : "text-muted-foreground",
                                )}
                                title={dateText(day)}
                              >
                                {label}
                              </div>
                            );
                          })}
                        </div>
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
                    const category = statuses.find(
                      (status) => status.id === task.status_id,
                    )?.category;
                    const labelInside = barWidth >= 200;

                    return (
                      <Fragment key={task.id}>
                        {newTask?.insertBeforeTaskId === task.id &&
                          newTaskBarRow}
                        <TableRow className="h-task-row">
                          <TableCell
                            className="relative px-0 py-2"
                            style={{
                              width: timelineWidth,
                              backgroundImage: rowGridStyle.backgroundImage,
                              backgroundSize: rowGridStyle.backgroundSize,
                              backgroundPositionX:
                                rowGridStyle.backgroundPositionX,
                            }}
                          >
                            <div
                              className="relative h-8"
                              style={{ width: timelineWidth }}
                            >
                              {todayOffset >= 0 &&
                                todayOffset < timeline.days.length && (
                                  <span
                                    aria-hidden="true"
                                    className="absolute -inset-y-2 z-10 w-px bg-primary/35"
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
                                  <>
                                    <span
                                      role="img"
                                      aria-label={`${task.title}: ${dateText(start)} - ${dateText(due)}`}
                                      title={`${dateText(start)} - ${dateText(due)}`}
                                      className={cn(
                                        "absolute top-1/2 flex h-6 -translate-y-1/2 items-center overflow-hidden rounded-md px-2 text-meta font-medium shadow-card ring-1",
                                        category === "started"
                                          ? "text-primary-foreground"
                                          : "text-foreground/75",
                                        barClass(category),
                                      )}
                                      style={{ left: barLeft, width: barWidth }}
                                    >
                                      {labelInside ? (
                                        <span className="truncate">
                                          {task.title}
                                        </span>
                                      ) : null}
                                    </span>
                                    {!labelInside ? (
                                      <span
                                        aria-hidden="true"
                                        className="pointer-events-none absolute top-1/2 max-w-56 -translate-y-1/2 truncate text-meta text-foreground/65"
                                        style={{ left: barLeft + barWidth + 8 }}
                                      >
                                        {task.title}
                                      </span>
                                    ) : null}
                                  </>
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
                          style={{
                            width: timelineWidth,
                            backgroundImage: gridStyle.backgroundImage,
                            backgroundSize: gridStyle.backgroundSize,
                            backgroundPositionX: gridStyle.backgroundPositionX,
                          }}
                        />
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </div>
  );
}
