import { expect, test } from "@playwright/test";

import {
  createChildTask,
  createProject,
  createTask,
  openTaskDetail,
  signIn,
} from "./support/app";

test("thêm việc sau con cuối cùng tạo con cùng cấp", async ({ page }) => {
  await signIn(page);
  await createProject(page, { name: "Dự án Cấp con", key: "QAC" });
  await createTask(page, "Việc cha");
  await createChildTask(page, "Việc cha", "Việc con 1");
  await createChildTask(page, "Việc cha", "Việc con 2");
  await createTask(page, "Việc gốc cuối");

  await page
    .getByRole("button", { name: "Thêm công việc sau Việc con 2" })
    .click();

  const draft = page.getByLabel("Tiêu đề công việc mới");
  await expect(draft).toBeFocused();
  const childBox = await page.getByLabel("Tiêu đề Việc con 2").boundingBox();
  const draftBox = await draft.boundingBox();
  const rootBox = await page.getByLabel("Tiêu đề Việc gốc cuối").boundingBox();
  expect(childBox).not.toBeNull();
  expect(draftBox).not.toBeNull();
  expect(rootBox).not.toBeNull();
  expect(draftBox!.y).toBeGreaterThan(childBox!.y);
  expect(draftBox!.y).toBeLessThan(rootBox!.y);

  await draft.fill("Việc con 3");
  await draft.press("Enter");

  await expect(
    page.getByRole("button", { name: "QAC-1-3", exact: true }),
  ).toBeVisible();
});

test("công việc con vẫn hiện khi cha bị lưu trữ", async ({ page }) => {
  await signIn(page);
  await createProject(page, { name: "Dự án Mồ côi", key: "QAD" });
  await createTask(page, "Việc cha");
  await createChildTask(page, "Việc cha", "Việc con");

  const sheet = await openTaskDetail(page, "QAD-1");
  await sheet.getByRole("button", { name: "Lưu trữ công việc" }).click();
  await expect(page.getByRole("dialog")).toBeHidden();

  await expect(page.getByLabel("Tiêu đề Việc con")).toBeVisible();
  await expect(page.getByText("1 / 1 công việc")).toBeVisible();

  await page.getByRole("tab", { name: "Dòng thời gian" }).click();
  await expect(page.getByLabel("Tiêu đề Việc con")).toBeVisible();
  await expect(page.getByText("1 / 1 công việc")).toBeVisible();

  await page.getByRole("tab", { name: "Bảng" }).click();
  await expect(page.getByText("Việc con", { exact: true })).toBeVisible();

  await page.reload();
  await page.getByRole("tab", { name: "Danh sách" }).click();
  await expect(page.getByLabel("Tiêu đề Việc con")).toBeVisible();
});
