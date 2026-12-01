import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, test, vi } from "vitest";
import type { Notification } from "@/api/types/notifications";
import { InboxPage } from "./inbox-page";

const mocks = vi.hoisted(() => ({
  listNotifications: vi.fn(),
  unreadNotificationCount: vi.fn(),
  markNotificationRead: vi.fn(),
  markAllNotificationsRead: vi.fn(),
}));
vi.mock("@/api/endpoints/notifications", () => ({
  listNotifications: mocks.listNotifications,
  unreadNotificationCount: mocks.unreadNotificationCount,
  markNotificationRead: mocks.markNotificationRead,
  markAllNotificationsRead: mocks.markAllNotificationsRead,
}));
vi.mock("@/services/tasks.service", () => ({
  useTaskCodes: () => new Map(),
}));
vi.mock("@/context/auth-provider", () => ({
  useAuth: () => ({ user: { id: "user" } }),
}));
vi.mock("@tanstack/react-router", () => ({
  Link: ({ children, ...props }: React.ComponentProps<"a">) => (
    <a {...props} href="/task">
      {children}
    </a>
  ),
}));

const now = new Date().toISOString();
const actor = {
  id: "actor",
  email: "binh@congty.com",
  full_name: "Bình",
  avatar_url: null,
  role: "employee" as const,
  is_active: true,
  created_at: now,
};
const notification: Notification = {
  id: "notice-1",
  type: "assigned",
  project_id: "project",
  task_id: "task",
  comment_id: null,
  event_id: null,
  actor,
  read_at: null,
  created_at: now,
  task: {
    id: "task",
    task_number: 1,
    title: "Lên kế hoạch",
    status_id: "status",
    status: "doing",
    priority: "none",
    assignee_id: null,
    due_at: null,
  },
  project: { id: "project", name: "Mẫu", project_key: "OP" },
};

function openInbox() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>
      <InboxPage />
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  mocks.listNotifications.mockResolvedValue([notification]);
  mocks.unreadNotificationCount.mockResolvedValue({ count: 1 });
  mocks.markNotificationRead.mockResolvedValue(undefined);
  mocks.markAllNotificationsRead.mockResolvedValue(undefined);
});

test("lists notifications and marks a single one read", async () => {
  const events = userEvent.setup();
  openInbox();
  const item = await screen.findByRole("listitem");
  expect(item.textContent).toContain("Lên kế hoạch");
  expect(within(item).getByText("Chưa đọc")).toBeTruthy();
  expect(mocks.listNotifications).toHaveBeenCalledWith(0, false);

  await events.click(screen.getByRole("button", { name: "Đánh dấu đã đọc" }));
  await waitFor(() =>
    expect(mocks.markNotificationRead).toHaveBeenCalledWith("notice-1"),
  );
  await waitFor(() =>
    expect(mocks.listNotifications.mock.calls.length).toBeGreaterThan(1),
  );
});

test("marks every notification read without picking one", async () => {
  const events = userEvent.setup();
  openInbox();
  await events.click(
    screen.getByRole("button", { name: "Đánh dấu tất cả đã đọc" }),
  );
  await waitFor(() =>
    expect(mocks.markAllNotificationsRead).toHaveBeenCalledTimes(1),
  );
  expect(mocks.markNotificationRead).not.toHaveBeenCalled();
});

test("the unread filter asks the API for unread notifications only", async () => {
  const events = userEvent.setup();
  openInbox();
  await screen.findByRole("listitem");
  await events.click(screen.getByRole("button", { name: "Chưa đọc" }));
  await waitFor(() =>
    expect(mocks.listNotifications).toHaveBeenCalledWith(0, true),
  );
});

test("shows the empty state when nothing is assigned", async () => {
  mocks.listNotifications.mockResolvedValue([]);
  openInbox();
  expect(await screen.findByText("Không có thông báo.")).toBeTruthy();
});
