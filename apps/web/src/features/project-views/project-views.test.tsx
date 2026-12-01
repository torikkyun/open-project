import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, test, vi } from "vitest";
import type { ProjectStatus, ProjectView } from "@/api/types/projects";
import type { Task } from "@/api/types/tasks";
import { ProjectViews } from "./project-views-page";

const mocks = vi.hoisted(() => ({
  listViews: vi.fn(),
  listStatuses: vi.fn(),
  listLabels: vi.fn(),
  listMembers: vi.fn(),
  listTasks: vi.fn(),
  listAllTasks: vi.fn(),
  createView: vi.fn(),
  updateView: vi.fn(),
  deleteView: vi.fn(),
}));
vi.mock("@/api/endpoints/views", () => ({
  listViews: mocks.listViews,
  createView: mocks.createView,
  updateView: mocks.updateView,
  deleteView: mocks.deleteView,
}));
vi.mock("@/api/endpoints/statuses", () => ({
  listStatuses: mocks.listStatuses,
}));
vi.mock("@/api/endpoints/labels", () => ({
  listLabels: mocks.listLabels,
}));
vi.mock("@/api/endpoints/members", () => ({
  listMembers: mocks.listMembers,
}));
vi.mock("@/api/endpoints/tasks", () => ({
  listTasks: mocks.listTasks,
  listAllTasks: mocks.listAllTasks,
}));
vi.mock("@/context/auth-provider", () => ({
  useAuth: () => ({ user: { id: "user" } }),
}));
vi.mock("@tanstack/react-router", () => ({
  Link: ({
    children,
    to: _to,
    params: _params,
    ...props
  }: React.ComponentProps<"a"> & { to?: string; params?: unknown }) => (
    <a {...props} href="/task">
      {children}
    </a>
  ),
}));

const now = new Date().toISOString();
const task: Task = {
  id: "task",
  project_id: "project",
  parent_task_id: null,
  task_number: 1,
  title: "Lên kế hoạch",
  description: null,
  status_id: "status",
  status: "doing",
  priority: "none",
  start_at: now,
  due_at: now,
  assignee_id: null,
  reporter_id: "user",
  position: 0,
  created_by: "user",
  archived_at: null,
  labels: [],
  created_at: now,
  updated_at: now,
};
const status: ProjectStatus = {
  id: "status",
  project_id: "project",
  key: "doing",
  name: "Đang làm",
  color: "#000000",
  category: "started",
  position: 0,
  created_at: now,
};
const view: ProjectView = {
  id: "view",
  project_id: "project",
  created_by: "user",
  name: "Việc đang làm",
  view_type: "board",
  filters: { status_ids: ["status"] },
  is_private: false,
  position: 0,
  created_at: now,
  updated_at: now,
};

beforeEach(() => {
  vi.clearAllMocks();
  mocks.listViews.mockResolvedValue([view]);
  mocks.listStatuses.mockResolvedValue([status]);
  mocks.listLabels.mockResolvedValue([]);
  mocks.listMembers.mockResolvedValue([]);
  mocks.listTasks.mockResolvedValue([task]);
  mocks.listAllTasks.mockResolvedValue([task]);
  mocks.createView.mockResolvedValue(view);
  mocks.updateView.mockResolvedValue(view);
});

function openViews() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>
      <ProjectViews projectId="project" projectKey="OP" isOwner={false} />
    </QueryClientProvider>,
  );
}

test("saved board uses its server filters and can update its layout", async () => {
  const user = userEvent.setup();
  openViews();
  await user.click(
    await screen.findByRole("combobox", { name: "Bộ lọc đã lưu" }),
  );
  await user.click(
    await screen.findByRole("option", { name: "Việc đang làm" }),
  );
  await waitFor(() =>
    expect(mocks.listAllTasks).toHaveBeenCalledWith("project", false, {
      status_ids: ["status"],
    }),
  );
  expect(
    await screen.findByRole("link", { name: "Mở OP-1: Lên kế hoạch" }),
  ).toBeTruthy();
  await user.click(screen.getByRole("radio", { name: "Dòng thời gian" }));
  expect(
    await screen.findByText(/Thời gian hiển thị theo múi giờ trình duyệt/),
  ).toBeTruthy();
  await user.click(
    screen.getByRole("button", { name: "Cập nhật bộ lọc và kiểu hiển thị" }),
  );
  await waitFor(() =>
    expect(mocks.updateView).toHaveBeenCalledWith("project", "view", {
      filters: { status_ids: ["status"] },
      view_type: "timeline",
    }),
  );
});

test("creates a calendar view with the current filters", async () => {
  const user = userEvent.setup();
  openViews();
  await screen.findByLabelText("Tên bộ lọc mới");
  await user.type(screen.getByLabelText("Tìm công việc"), "kế hoạch");
  await user.click(screen.getByRole("radio", { name: "Lịch" }));
  expect(await screen.findByRole("grid")).toBeTruthy();
  await user.type(screen.getByLabelText("Tên bộ lọc mới"), "Lịch nhóm");
  await user.click(screen.getByRole("button", { name: "Lưu bộ lọc mới" }));
  await waitFor(() =>
    expect(mocks.createView).toHaveBeenCalledWith("project", {
      name: "Lịch nhóm",
      view_type: "calendar",
      filters: { q: "kế hoạch" },
      is_private: false,
    }),
  );
});

test("deleting a saved view resets its layout and filters", async () => {
  const user = userEvent.setup();
  const confirm = vi.spyOn(window, "confirm").mockReturnValueOnce(true);
  mocks.deleteView.mockResolvedValue(undefined);
  openViews();
  await user.click(
    await screen.findByRole("combobox", { name: "Bộ lọc đã lưu" }),
  );
  await user.click(
    await screen.findByRole("option", { name: "Việc đang làm" }),
  );
  await user.click(screen.getByRole("button", { name: "Xóa bộ lọc" }));
  await waitFor(() =>
    expect(mocks.deleteView).toHaveBeenCalledWith("project", "view"),
  );
  await waitFor(() =>
    expect(
      screen
        .getByRole("radio", { name: "Danh sách" })
        .getAttribute("aria-checked"),
    ).toBe("true"),
  );
  expect(
    screen.getByRole("combobox", { name: "Bộ lọc đã lưu" }).textContent,
  ).toContain("Bộ lọc mới");
  confirm.mockRestore();
});
