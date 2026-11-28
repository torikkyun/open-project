import { useQuery } from "@tanstack/react-query";
import { Link, createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import {
  CalendarDays,
  Archive,
  Columns3,
  List,
  Settings2,
  UsersRound,
  SlidersHorizontal,
} from "lucide-react";

import { api } from "@/api";
import { useAuth } from "@/components/auth-provider";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { GithubIntegrationDialog } from "@/features/projects/components/github-integration-dialog";
import { ProjectMembers } from "@/features/projects/components/project-members";
import { ProjectTaskBoard } from "@/features/projects/components/project-task-board";
import { ProjectTaskList } from "@/features/projects/components/project-task-list";
import { ProjectTimeline } from "@/features/projects/components/project-timeline";
import { ProjectFocus } from "@/features/projects/components/project-focus";
import { ProjectArchive } from "@/features/projects/components/project-archive";
import { ProjectSettings } from "@/features/projects/components/project-settings";
import { ProjectViews } from "@/features/projects/components/project-views";

export const Route = createFileRoute("/_app/projects/$projectId")({
  component: ProjectPage,
});

const projectTabs = [
  { value: "timeline", label: "Dòng thời gian", icon: CalendarDays },
  { value: "list", label: "Danh sách", icon: List },
  { value: "board", label: "Bảng", icon: Columns3 },
  { value: "members", label: "Thành viên", icon: UsersRound },
  { value: "archive", label: "Lưu trữ", icon: Archive },
  { value: "settings", label: "Trạng thái và nhãn", icon: Settings2 },
  { value: "views", label: "Bộ lọc đã lưu", icon: SlidersHorizontal },
] as const;

function ProjectPage() {
  const { projectId } = Route.useParams();
  const { user } = useAuth();
  const [githubOpen, setGithubOpen] = useState(false);
  const projectsQuery = useQuery({
    queryKey: ["projects"],
    queryFn: api.listProjects,
    enabled: typeof window !== "undefined",
  });
  const project = projectsQuery.data?.find((item) => item.id === projectId);
  const isOwner = !!project && user?.id === project.owner_id;

  if (projectsQuery.isPending) {
    return (
      <main className="flex h-svh items-center justify-center gap-2 text-sm text-muted-foreground">
        <Spinner />
        Đang tải dự án...
      </main>
    );
  }
  if (projectsQuery.error) {
    return (
      <main className="flex h-svh items-center justify-center p-6">
        <Alert variant="destructive" className="max-w-md">
          <AlertDescription>{projectsQuery.error.message}</AlertDescription>
        </Alert>
      </main>
    );
  }
  if (!project) {
    return (
      <main className="flex h-svh items-center justify-center p-6 text-sm text-muted-foreground">
        Không tìm thấy dự án.
      </main>
    );
  }

  return (
    <main className="flex h-svh min-h-0 flex-col gap-4 overflow-hidden bg-muted/20 p-4 pt-14 sm:p-5 sm:pt-14 md:pt-5">
      <header className="flex shrink-0 items-start justify-between gap-3 px-1">
        <div className="min-w-0">
          <Breadcrumb>
            <BreadcrumbList>
              <BreadcrumbItem>
                <BreadcrumbLink render={<Link to="/" />}>
                  Tổng quan
                </BreadcrumbLink>
              </BreadcrumbItem>
              <BreadcrumbSeparator />
              <BreadcrumbItem className="min-w-0">
                <BreadcrumbPage className="truncate font-medium">
                  {project.name}
                </BreadcrumbPage>
                <Badge variant="outline" className="font-mono">
                  {project.project_key}
                </Badge>
              </BreadcrumbItem>
            </BreadcrumbList>
          </Breadcrumb>
          {project.description && (
            <p className="mt-1 line-clamp-1 text-xs text-muted-foreground">
              {project.description}
            </p>
          )}
        </div>
        {isOwner && (
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label="Tích hợp GitHub"
            title="Tích hợp GitHub"
            onClick={() => setGithubOpen(true)}
          >
            <Settings2 aria-hidden="true" />
          </Button>
        )}
      </header>

      <ProjectFocus projectId={project.id} />

      <Tabs defaultValue="list" className="min-h-0 min-w-0 flex-1 gap-2">
        <TabsList
          variant="line"
          className="max-w-full shrink-0 flex-wrap px-1 max-md:h-auto max-md:justify-start"
        >
          {projectTabs.map(({ value, label, icon: Icon }) => (
            <TabsTrigger key={value} value={value}>
              <Icon aria-hidden="true" />
              {label}
            </TabsTrigger>
          ))}
        </TabsList>
        {projectTabs.map(({ value }) => (
          <TabsContent
            key={value}
            value={value}
            className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden"
          >
            {value === "list" && (
              <ProjectTaskList
                projectId={project.id}
                projectKey={project.project_key}
              />
            )}
            {value === "timeline" && (
              <ProjectTimeline
                projectId={project.id}
                projectKey={project.project_key}
              />
            )}
            {value === "board" && (
              <ProjectTaskBoard
                projectId={project.id}
                projectKey={project.project_key}
              />
            )}
            {value === "members" && <ProjectMembers project={project} />}
            {value === "archive" && <ProjectArchive projectId={project.id} projectKey={project.project_key} />}
            {value === "settings" && <ProjectSettings projectId={project.id} isOwner={isOwner} />}
            {value === "views" && <ProjectViews projectId={project.id} projectKey={project.project_key} isOwner={isOwner} />}
          </TabsContent>
        ))}
      </Tabs>

      {isOwner && (
        <GithubIntegrationDialog
          project={project}
          open={githubOpen}
          onOpenChange={setGithubOpen}
        />
      )}
    </main>
  );
}
