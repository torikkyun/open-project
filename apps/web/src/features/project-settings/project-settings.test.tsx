import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, test, vi } from "vitest";

import { ProjectSettings } from "./project-settings-page";

const mocks = vi.hoisted(() => ({
  listStatuses: vi.fn(),
  createStatus: vi.fn(),
  updateStatus: vi.fn(),
  deleteStatus: vi.fn(),
  reorderStatuses: vi.fn(),
  listLabels: vi.fn(),
  createLabel: vi.fn(),
  updateLabel: vi.fn(),
  deleteLabel: vi.fn(),
  listAllTasks: vi.fn(),
}));
vi.mock("@/api/endpoints/statuses", () => ({
  listStatuses: mocks.listStatuses,
  createStatus: mocks.createStatus,
  updateStatus: mocks.updateStatus,
  deleteStatus: mocks.deleteStatus,
  reorderStatuses: mocks.reorderStatuses,
}));
vi.mock("@/api/endpoints/labels", () => ({
  listLabels: mocks.listLabels,
  createLabel: mocks.createLabel,
  updateLabel: mocks.updateLabel,
  deleteLabel: mocks.deleteLabel,
}));
vi.mock("@/api/endpoints/tasks", () => ({
  listAllTasks: mocks.listAllTasks,
}));

const statuses = [
  { id: "s1", name: "Cần làm", category: "unstarted", color: "#64748b" },
  { id: "s2", name: "Đang làm", category: "started", color: "#3b82f6" },
];
const labels = [
  { id: "l1", name: "Thiết kế", color: "#8b5cf6" },
  { id: "l2", name: "Mới", color: "#64748b" },
];
const archivedTask = {
  id: "t1",
  status_id: "s1",
  labels: [labels[0]],
  archived_at: "2026-01-01",
};

beforeEach(() => {
  vi.resetAllMocks();
  mocks.listStatuses.mockResolvedValue(statuses);
  mocks.listLabels.mockResolvedValue(labels);
  mocks.listAllTasks.mockImplementation((_project, includeArchived) =>
    Promise.resolve(includeArchived ? [archivedTask] : []),
  );
  mocks.updateStatus.mockResolvedValue({});
  mocks.updateLabel.mockResolvedValue({});
  mocks.reorderStatuses.mockResolvedValue(undefined);
  mocks.deleteLabel.mockResolvedValue(undefined);
  mocks.deleteStatus.mockResolvedValue(undefined);
});

function openSettings(isOwner = true) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>
      <ProjectSettings projectId="p1" isOwner={isOwner} />
    </QueryClientProvider>,
  );
}

test("counts archived usage and prevents deleting used statuses and labels", async () => {
  openSettings();
  expect(await screen.findByText("1 công việc")).toBeTruthy();
  expect(screen.getByText("1 việc")).toBeTruthy();
  expect(
    (screen.getByRole("button", { name: "Xóa Cần làm" }) as HTMLButtonElement)
      .disabled,
  ).toBe(true);
  expect(
    (screen.getByRole("button", { name: "Xóa Thiết kế" }) as HTMLButtonElement)
      .disabled,
  ).toBe(true);
});

test("reorders statuses and saves an inline name with Enter", async () => {
  const user = userEvent.setup();
  openSettings();
  await user.click(
    await screen.findByRole("button", { name: "Đưa Đang làm lên" }),
  );
  await waitFor(() =>
    expect(mocks.reorderStatuses).toHaveBeenCalledWith("p1", ["s2", "s1"]),
  );
  const name = screen.getByLabelText("Tên nhãn Mới");
  await user.clear(name);
  await user.type(name, "Mới hơn{Enter}");
  await waitFor(() =>
    expect(mocks.updateLabel).toHaveBeenCalledWith("p1", "l2", {
      name: "Mới hơn",
    }),
  );
});

test("rechecks usage after confirmation before deleting a label", async () => {
  const user = userEvent.setup();
  vi.spyOn(window, "confirm").mockReturnValue(true);
  openSettings();
  const button = await screen.findByRole("button", { name: "Xóa Mới" });
  await waitFor(() =>
    expect((button as HTMLButtonElement).disabled).toBe(false),
  );
  mocks.listAllTasks.mockResolvedValue([
    { ...archivedTask, labels: [labels[1]] },
  ]);
  await user.click(button);
  await waitFor(() => expect(mocks.listAllTasks).toHaveBeenCalledTimes(4));
  expect(mocks.deleteLabel).not.toHaveBeenCalled();
  vi.restoreAllMocks();
});

test("non-owners cannot edit statuses but retain member label access", async () => {
  openSettings(false);
  expect(
    (
      (await screen.findByLabelText(
        "Tên trạng thái Cần làm",
      )) as HTMLInputElement
    ).disabled,
  ).toBe(true);
  expect(
    (screen.getByLabelText("Tên nhãn Mới") as HTMLInputElement).disabled,
  ).toBe(false);
});

test("restores the previous name and shows an error when saving fails", async () => {
  const user = userEvent.setup();
  mocks.updateLabel.mockRejectedValue(new Error("Tên đã tồn tại"));
  openSettings();
  const name = (await screen.findByLabelText(
    "Tên nhãn Mới",
  )) as HTMLInputElement;
  await user.clear(name);
  await user.type(name, "Trùng tên{Enter}");
  await waitFor(() => expect(name.value).toBe("Mới"));
  expect(await screen.findByText("Tên đã tồn tại")).toBeTruthy();
});
