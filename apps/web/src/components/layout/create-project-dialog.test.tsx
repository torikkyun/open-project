import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, test, vi } from "vitest";
import type { Project } from "@/api/types/projects";
import { CreateProjectDialog } from "./create-project-dialog";

const mocks = vi.hoisted(() => ({
  createProject: vi.fn(),
  navigate: vi.fn(),
}));
vi.mock("@/api/endpoints/projects", () => ({
  createProject: mocks.createProject,
}));
vi.mock("@tanstack/react-router", () => ({
  useNavigate: () => mocks.navigate,
}));

const project: Project = {
  id: "project-1",
  name: "Sản phẩm mới",
  project_key: "SAM",
  description: "Ra mắt bản đầu",
  owner_id: "user",
  github_repo: null,
  github_webhook_enabled: false,
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString(),
};

function openDialog() {
  const onOpenChange = vi.fn();
  const client = new QueryClient({
    defaultOptions: { mutations: { retry: false } },
  });
  render(
    <QueryClientProvider client={client}>
      <CreateProjectDialog open onOpenChange={onOpenChange} />
    </QueryClientProvider>,
  );
  return onOpenChange;
}

async function fill(name = "Sản phẩm mới", key = "SAM") {
  const events = userEvent.setup();
  await events.type(await screen.findByLabelText("Tên dự án"), name);
  await events.type(screen.getByLabelText("Mã dự án"), key);
  await events.click(screen.getByRole("button", { name: "Tạo dự án" }));
}

beforeEach(() => {
  vi.clearAllMocks();
  mocks.createProject.mockResolvedValue(project);
});

test("creates the project and navigates into it", async () => {
  const onOpenChange = openDialog();
  await fill();
  await waitFor(() =>
    expect(mocks.createProject).toHaveBeenCalledWith({
      name: "Sản phẩm mới",
      project_key: "SAM",
      description: null,
    }),
  );
  await waitFor(() =>
    expect(mocks.navigate).toHaveBeenCalledWith({
      to: "/projects/$projectId",
      params: { projectId: "project-1" },
    }),
  );
  expect(onOpenChange).toHaveBeenCalledWith(false);
});

test("keeps the form and shows the API error when creation fails", async () => {
  mocks.createProject.mockRejectedValueOnce(new Error("Mã dự án đã tồn tại"));
  const onOpenChange = openDialog();
  await fill();
  expect((await screen.findByRole("alert")).textContent).toBe(
    "Mã dự án đã tồn tại",
  );
  expect(mocks.navigate).not.toHaveBeenCalled();
  expect(onOpenChange).not.toHaveBeenCalledWith(false);
  expect((screen.getByLabelText("Tên dự án") as HTMLInputElement).value).toBe(
    "Sản phẩm mới",
  );
});
