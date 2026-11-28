import { useQuery } from "@tanstack/react-query";
import { Link, createFileRoute } from "@tanstack/react-router";
import { ArrowUpRight, FolderKanban, FolderPlus } from "lucide-react";

import { listProjects } from "@/api/endpoints/projects";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemMedia,
  ItemTitle,
} from "@/components/ui/item";
import { Spinner } from "@/components/ui/spinner";

export const Route = createFileRoute("/_app/")({
  component: App,
});

function App() {
  const projectsQuery = useQuery({
    queryKey: ["projects"],
    queryFn: listProjects,
  });
  const projects = projectsQuery.data ?? [];

  return (
    <main className="h-svh overflow-auto bg-muted/20 p-4 pt-14 sm:p-6 md:pt-6">
      <div className="mx-auto flex w-full max-w-4xl flex-col gap-4">
        <div className="shrink-0">
          <h1 className="text-xl font-semibold">Không gian làm việc</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Chọn dự án ở thanh bên hoặc tạo dự án mới.
          </p>
        </div>

        {projectsQuery.isPending ? (
          <div className="flex items-center gap-2 rounded-lg border bg-background p-4 text-sm text-muted-foreground">
            <Spinner />
            Đang tải dự án...
          </div>
        ) : projectsQuery.error ? (
          <Alert variant="destructive">
            <AlertDescription>{projectsQuery.error.message}</AlertDescription>
          </Alert>
        ) : projects.length ? (
          <ItemGroup>
            {projects.map((project) => (
              <Item
                key={project.id}
                render={
                  <Link
                    to="/projects/$projectId"
                    params={{ projectId: project.id }}
                  />
                }
                variant="outline"
                size="sm"
                className="bg-background"
              >
                <ItemMedia variant="icon">
                  <FolderKanban aria-hidden="true" />
                </ItemMedia>
                <ItemContent>
                  <ItemTitle>{project.name}</ItemTitle>
                  <ItemDescription>
                    {project.description ?? `Mã ${project.project_key}`}
                  </ItemDescription>
                </ItemContent>
                <ItemActions>
                  <Badge variant="secondary" className="font-mono">
                    {project.project_key}
                  </Badge>
                  <ArrowUpRight
                    className="text-muted-foreground"
                    aria-hidden="true"
                  />
                </ItemActions>
              </Item>
            ))}
          </ItemGroup>
        ) : (
          <Empty className="border bg-background">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <FolderPlus aria-hidden="true" />
              </EmptyMedia>
              <EmptyTitle>Chưa có dự án.</EmptyTitle>
              <EmptyDescription>
                Chọn dự án ở thanh bên hoặc tạo dự án mới.
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        )}
      </div>
    </main>
  );
}
