import { expect, test } from "@playwright/test";

import {
  addMember,
  closeTaskDetail,
  createProject,
  createTask,
  openTaskDetail,
  signIn,
  waitForHydration,
} from "./support/app";

test("mã công việc con, tự hoàn thành con và phân cấp trên bảng", async ({
  page,
}) => {
  await signIn(page);
  await createProject(page, { name: "Dự án Mã con", key: "OPY" });
  await createTask(page, "Việc cha");

  for (const title of ["Việc con 1", "Việc con 2"]) {
    await page
      .getByRole("button", { name: "Tạo công việc con cho Việc cha" })
      .click();
    await page.getByLabel("Tiêu đề công việc mới").fill(title);
    await page.getByRole("button", { name: "Tạo", exact: true }).click();
    await expect(page.getByLabel(`Tiêu đề ${title}`)).toBeVisible();
  }

  await expect(
    page.getByRole("button", { name: "OPY-1-1", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "OPY-1-2", exact: true }),
  ).toBeVisible();

  const sheet = await openTaskDetail(page, "OPY-1");
  await sheet.getByRole("combobox", { name: "Trạng thái OPY-1" }).click();
  await page.getByRole("option", { name: "Hoàn thành" }).click();
  await closeTaskDetail(page);

  await expect(
    page.getByRole("button", { name: "Trạng thái Việc con 1" }),
  ).toHaveAttribute("title", "Hoàn thành");
  await expect(
    page.getByRole("button", { name: "Trạng thái Việc con 2" }),
  ).toHaveAttribute("title", "Hoàn thành");

  await page.getByRole("tab", { name: "Bảng" }).click();
  const done = page.getByRole("group", { name: "Hoàn thành" });
  await expect(done.getByText(/Con của OPY-1/).first()).toBeVisible();
  await expect(done.getByText("OPY-1-1")).toBeVisible();
  await expect(done.getByText("2 việc con")).toBeVisible();
});

test("bảng kéo được task sang cột ngắn và các cột cao bằng nhau", async ({
  page,
}) => {
  await signIn(page);
  await createProject(page, { name: "Dự án Bảng kéo", key: "OPZ" });
  await createTask(page, "Việc kéo");

  const sheet = await openTaskDetail(page, "OPZ-1");
  await sheet.getByRole("combobox", { name: "Trạng thái OPZ-1" }).click();
  await page.getByRole("option", { name: "Đang làm" }).click();
  await closeTaskDetail(page);

  await page.getByRole("tab", { name: "Bảng" }).click();
  const todo = page.getByRole("group", { name: "Cần làm" });
  const doing = page.getByRole("group", { name: "Đang làm" });
  await expect(doing.getByText("Việc kéo")).toBeVisible();

  const todoBox = await todo.boundingBox();
  const doingBox = await doing.boundingBox();
  expect(todoBox).not.toBeNull();
  expect(doingBox).not.toBeNull();
  expect(Math.abs(todoBox!.height - doingBox!.height)).toBeLessThanOrEqual(2);

  const card = doing.locator('[draggable="true"]').filter({ hasText: "Việc kéo" });
  const dataTransfer = await page.evaluateHandle(() => new DataTransfer());
  await card.dispatchEvent("dragstart", { dataTransfer });
  await todo.dispatchEvent("dragover", { dataTransfer });
  await todo.dispatchEvent("drop", { dataTransfer });

  await expect(todo.getByText("Việc kéo")).toBeVisible();
});

test("đổi theme cập nhật color-scheme, theme-color và còn sau reload", async ({
  page,
}) => {
  await signIn(page);
  await page.goto("/settings");
  await waitForHydration(page, '[aria-label="Giao diện"]');
  const theme = page.getByRole("combobox", { name: "Giao diện" });
  await theme.click();
  await page.getByRole("option", { name: "Tối" }).click();

  await expect(page.locator("html")).toHaveClass(/dark/);
  expect(
    await page.evaluate(() => getComputedStyle(document.documentElement).colorScheme),
  ).toBe("dark");
  await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute(
    "content",
    "#141417",
  );

  await page.reload();
  await waitForHydration(page, '[aria-label="Giao diện"]');
  await expect(page.locator("html")).toHaveClass(/dark/);
  await page.getByRole("combobox", { name: "Giao diện" }).click();
  await page.getByRole("option", { name: "Sáng" }).click();
  await expect(page.locator("html")).not.toHaveClass(/dark/);
});

test("danh sách phân công vẫn mở khi lăn chuột", async ({ page }) => {
  await signIn(page);
  await createProject(page, { name: "Dự án Chọn người", key: "OPV2" });
  await createTask(page, "Việc chọn người");
  await addMember(page, "E2E Member");
  await page.getByRole("tab", { name: "Danh sách" }).click();

  const sheet = await openTaskDetail(page, "OPV2-1");
  const assignee = sheet.getByRole("combobox", {
    name: "Người thực hiện OPV2-1",
  });
  await assignee.click();
  await page.getByLabel("Tìm thành viên").fill("E2E Member");
  const listbox = page.getByRole("listbox");
  await listbox.hover();
  await page.mouse.wheel(0, 300);
  await expect(listbox).toBeVisible();
  await page.getByRole("option", { name: "E2E Member" }).click();
  await expect(assignee).toContainText("E2E Member");
});
