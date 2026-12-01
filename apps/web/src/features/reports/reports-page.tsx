import type { CSSProperties, ReactNode } from "react";
import { Bar, BarChart, Cell, Pie, PieChart, XAxis, YAxis } from "recharts";
import { TriangleAlert } from "lucide-react";

import type { UUID } from "@/api/types/common";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Spinner } from "@/components/ui/spinner";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import { buildTaskCodes, taskCodeFor } from "@/utils/task-code";
import { useProjectTaskData } from "@/services/tasks.service";
import {
  createdPerWeek,
  daysOverdue,
  overdueTasks,
  statusDistribution,
  summary,
  workload,
} from "./utils/report-metrics";

const workloadConfig = {
  open: { label: "Việc đang mở", color: "var(--color-chart-1)" },
} satisfies ChartConfig;

const createdConfig = {
  count: { label: "Việc tạo mới", color: "var(--color-chart-2)" },
} satisfies ChartConfig;

export function ProjectReports({
  projectId,
  projectKey,
}: {
  projectId: UUID;
  projectKey: string;
}) {
  const data = useProjectTaskData(projectId);

  if (data.isPending) {
    return (
      <div className="flex h-full items-center justify-center gap-2 text-sm text-muted-foreground">
        <Spinner />
        Đang tính báo cáo...
      </div>
    );
  }
  if (data.error) {
    return (
      <Alert variant="destructive">
        <AlertDescription>{data.error.message}</AlertDescription>
      </Alert>
    );
  }

  const tasks = data.tasks;
  const statuses = data.statuses;
  const codes = buildTaskCodes(tasks, projectKey);
  const stats = summary(tasks, statuses);
  const distribution = statusDistribution(tasks, statuses);
  const load = workload(tasks, statuses, data.members);
  const weeks = createdPerWeek(tasks);
  const overdue = overdueTasks(tasks, statuses).slice(0, 6);

  return (
    <section className="flex h-full min-h-0 flex-col gap-3 overflow-auto">
      <div className="flex flex-wrap items-center gap-1.5">
        {[
          { label: "công việc", value: stats.total },
          { label: "đang làm", value: stats.doing },
          { label: "hoàn thành", value: stats.done },
          { label: "quá hạn", value: stats.overdue, danger: true },
        ].map((item) => (
          <span
            key={item.label}
            className="inline-flex items-baseline gap-1 rounded-lg bg-muted/60 px-2 py-1 text-meta text-muted-foreground"
          >
            <span
              className={`text-sm font-semibold tabular-nums tracking-tightest ${
                item.danger && item.value > 0
                  ? "text-destructive"
                  : "text-foreground"
              }`}
            >
              {item.value}
            </span>
            {item.label}
          </span>
        ))}
      </div>

      <div className="grid gap-3 lg:grid-cols-2">
        <Panel title="Phân bố trạng thái" hint={`${stats.total} công việc`}>
          {distribution.length ? (
            <div className="flex min-w-0 flex-col items-start gap-3 sm:flex-row sm:items-center sm:gap-4">
              <ChartContainer
                config={{}}
                className="aspect-square h-40 w-40 shrink-0 sm:h-45 sm:w-45"
              >
                <PieChart>
                  <ChartTooltip
                    content={<ChartTooltipContent nameKey="name" hideLabel />}
                  />
                  <Pie
                    data={distribution}
                    dataKey="count"
                    nameKey="name"
                    innerRadius={48}
                    outerRadius={78}
                    paddingAngle={2}
                    strokeWidth={0}
                  >
                    {distribution.map((row) => (
                      <Cell
                        key={row.id}
                        fill={row.color || "var(--color-chart-1)"}
                      />
                    ))}
                  </Pie>
                </PieChart>
              </ChartContainer>
              <ul className="flex min-w-0 flex-col gap-1.5">
                {distribution.map((row) => (
                  <li
                    key={row.id}
                    className="flex items-center gap-2 text-xs text-muted-foreground"
                  >
                    <span
                      aria-hidden="true"
                      className="size-2 shrink-0 rounded-full bg-(--status-color)"
                      style={{ "--status-color": row.color } as CSSProperties}
                    />
                    <span className="truncate">{row.name}</span>
                    <span className="ml-auto tabular-nums text-foreground">
                      {row.count}
                    </span>
                    <span className="w-9 shrink-0 text-right tabular-nums text-muted-foreground/70">
                      {Math.round((row.count / Math.max(1, stats.total)) * 100)}%
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <Empty>Chưa có công việc nào.</Empty>
          )}
        </Panel>

        <Panel title="Việc đang mở theo người">
          {load.length ? (
            <ChartContainer
              config={workloadConfig}
              className="h-45 w-full"
            >
              <BarChart
                data={load}
                layout="vertical"
                margin={{ left: 0, right: 16, top: 4, bottom: 4 }}
              >
                <XAxis type="number" hide />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={132}
                  tickLine={false}
                  axisLine={false}
                  fontSize={11}
                  stroke="var(--muted-foreground)"
                  tickFormatter={(value: string) =>
                    value.length > 16 ? `${value.slice(0, 15)}…` : value
                  }
                />
                <ChartTooltip
                  content={<ChartTooltipContent hideLabel />}
                  cursor={{ fill: "var(--muted)", opacity: 0.4 }}
                />
                <Bar
                  dataKey="open"
                  fill="var(--color-open)"
                  radius={4}
                  barSize={14}
                />
              </BarChart>
            </ChartContainer>
          ) : (
            <Empty>Không còn việc nào đang mở.</Empty>
          )}
        </Panel>
      </div>

      <Panel title="Việc tạo mới theo tuần" hint="8 tuần gần nhất">
        <ChartContainer config={createdConfig} className="h-45 w-full">
          <BarChart
            data={weeks}
            margin={{ left: 0, right: 8, top: 4, bottom: 4 }}
          >
            <XAxis
              dataKey="label"
              tickLine={false}
              axisLine={false}
              fontSize={11}
              stroke="var(--muted-foreground)"
            />
            <YAxis hide allowDecimals={false} />
            <ChartTooltip content={<ChartTooltipContent hideLabel />} />
            <Bar
              dataKey="count"
              fill="var(--color-count)"
              radius={4}
              barSize={20}
            />
          </BarChart>
        </ChartContainer>
      </Panel>

      <Panel title="Quá hạn" hint={stats.overdue ? `${stats.overdue} việc` : "Không có"}>
        {overdue.length ? (
          <ul className="divide-y divide-border/50">
            {overdue.map((task) => (
              <li
                key={task.id}
                className="flex items-center gap-2 py-2 text-compact"
              >
                <TriangleAlert
                  className="size-3.5 shrink-0 text-destructive"
                  aria-hidden="true"
                />
                <span className="shrink-0 font-mono text-meta text-muted-foreground">
                  {taskCodeFor(codes, task, projectKey)}
                </span>
                <span className="min-w-0 flex-1 truncate">{task.title}</span>
                <span className="shrink-0 text-meta font-medium text-destructive tabular-nums">
                  {daysOverdue(task.due_at)} ngày
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <Empty>Không có công việc quá hạn.</Empty>
        )}
      </Panel>
    </section>
  );
}

function Panel({
  title,
  hint,
  children,
}: {
  title: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <section className="flex min-w-0 flex-col gap-3 rounded-lg bg-muted/50 p-4">
      <header className="flex items-baseline justify-between gap-2">
        <h2 className="text-meta font-medium tracking-caps text-muted-foreground uppercase">
          {title}
        </h2>
        {hint ? (
          <span className="text-meta tabular-nums text-muted-foreground/70">
            {hint}
          </span>
        ) : null}
      </header>
      {children}
    </section>
  );
}

function Empty({ children }: { children: ReactNode }) {
  return (
    <p className="py-6 text-center text-xs text-muted-foreground">
      {children}
    </p>
  );
}
