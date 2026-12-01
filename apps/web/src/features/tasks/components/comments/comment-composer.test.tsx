import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, test, vi } from "vitest";
import type { User } from "@/api/types/users";
import { CommentComposer } from "./comment-composer";

vi.mock("@/api/client", () => ({
  assetUrl: (path: string) => path,
}));

vi.mock("@/services/collaboration.service", () => ({
  useCreateComment: () => ({
    mutate: vi.fn(),
    isPending: false,
    error: null,
  }),
}));

const member: User = {
  id: "user-1",
  email: "binh@congty.com",
  full_name: "Bình",
  avatar_url: null,
  role: "employee",
  is_active: true,
  created_at: new Date().toISOString(),
};

function renderComposer() {
  const membersById = new Map([[member.id, member]]);
  render(
    <CommentComposer
      projectId="project"
      taskId="task"
      membersById={membersById}
      replyTo={null}
      onClearReply={() => {}}
    />,
  );
  return screen.getByLabelText("Nội dung bình luận");
}

test("typing @ opens the member picker and Enter inserts the mention", async () => {
  const user = userEvent.setup();
  const textarea = renderComposer();
  await user.click(textarea);
  await user.keyboard("@");
  expect(screen.getByRole("listbox")).toBeTruthy();
  expect(screen.getByRole("option", { name: "Bình" })).toBeTruthy();
  await user.keyboard("{Enter}");
  expect((textarea as HTMLTextAreaElement).value).toBe("@[Bình](user-1) ");
  expect(screen.queryByRole("listbox")).toBeNull();
});

test("typing @ with no match shows the empty state and Escape closes", async () => {
  const user = userEvent.setup();
  const textarea = renderComposer();
  await user.click(textarea);
  await user.keyboard("@zzz");
  expect(screen.getByRole("status").textContent).toContain(
    "Không tìm thấy thành viên",
  );
  await user.keyboard("{Escape}");
  expect(screen.queryByRole("status")).toBeNull();
});

test("the @ button inserts a trigger at the caret", async () => {
  const user = userEvent.setup();
  const textarea = renderComposer();
  await user.type(textarea, "Xem ");
  await user.click(screen.getByRole("button", { name: "Nhắc đến thành viên" }));
  expect((textarea as HTMLTextAreaElement).value).toBe("Xem @");
  expect(screen.getByRole("listbox")).toBeTruthy();
});
