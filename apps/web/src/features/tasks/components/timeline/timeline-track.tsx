import { Fragment, type CSSProperties, type ReactNode } from "react";
import { cn } from "cn";

import type { ProjectStatus } from "@/api/types/projects";
import type { Task } from "@/api/types/tasks";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { TaskDraft } from "../task-list-types";
import { getTimelineDays, dayLabel, dateText, monthSegments, type TimelineScale } from "./timeline-scale";
import { TimelineBar } from "./timeline-bar";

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
  onOpenTask,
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
  onOpenTask: (taskId: Task["id"]) => void;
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
                              className="border-r border-l border-border/30 text-meta text-muted-foreground first:border-l-0"
                              style={{ gridColumn: `span ${segment.count}` }}
                            >
                              <span className="sticky left-56 inline-block max-w-full truncate px-1.5 sm:left-80">
                                {segment.label}
                              </span>
                            </div>
                          ))}
                        </div>
                        <div
                          className="grid h-5 border-t border-border/30"
                          style={{
                            gridTemplateColumns: `repeat(${timeline.days.length}, ${dayWidth}px)`,
                          }}
                        >
                          {scale === "quarters" ? monthSegments(timeline.days).map((segment) => (
                            <div
                              key={segment.key}
                              className="border-l border-border/20 text-meta text-muted-foreground first:border-l-0"
                              style={{ gridColumn: `span ${segment.count}` }}
                            >
                              <span className="sticky left-56 inline-block max-w-full truncate px-1.5 sm:left-80">
                                {segment.label.replace(/\s+\d{4}$/, "")}
                              </span>
                            </div>
                          )) : timeline.days.map((day) => {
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
                    const category = statuses.find(
                      (status) => status.id === task.status_id,
                    )?.category;

                    return (
                      <Fragment key={task.id}>
                        {newTask?.displayBeforeTaskId === task.id &&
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
                                    className="pointer-events-none absolute -inset-y-2 z-10 w-px bg-primary/35"
                                    style={{
                                      left: (todayOffset + 0.5) * dayWidth,
                                    }}
                                  />
                                )}
                              <TimelineBar
                                task={task}
                                first={timeline.first}
                                end={timeline.end}
                                dayWidth={dayWidth}
                                category={category}
                                onOpen={() => onOpenTask(task.id)}
                              />
                            </div>
                          </TableCell>
                        </TableRow>
                      </Fragment>
                    );
                  })}
                  {newTask &&
                    (!newTask.displayBeforeTaskId ||
                      !displayedRows.some(
                        (task) =>
                          task.id === newTask?.displayBeforeTaskId,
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
