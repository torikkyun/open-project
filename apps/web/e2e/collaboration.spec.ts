import { expect, test } from "@playwright/test";

import { MEMBER } from "./support/env";
import {
  addMember,
  closeTaskDetail,
  createProject,
  createTask,
  openTaskDetail,
  signIn,
  signOut,
  taskKey,
} from "./support/app";

test("bình luận được lưu vào DB và còn sau khi tải lại", async ({ page }) => {
  await signIn(page);
  await createProject(page, { name: "Dự án Bình luận", key: "OPC" });
  await createTask(page, "Việc bình luận");

  const sheet = await openTaskDetail(page, taskKey("OPC"));
  await sheet.getByLabel("Nội dung bình luận").fill("Bình luận E2E");
  await sheet.getByRole("button", { name: "Gửi bình luận" }).click();
  await expect(sheet.getByText("Bình luận E2E")).toBeVisible();
  await closeTaskDetail(page);

  await page.reload();
  const reopened = await openTaskDetail(page, taskKey("OPC"));
  await expect(reopened.getByText("Bình luận E2E")).toBeVisible();
});

test("giao việc cho thành viên tạo thông báo trong hộp thư của họ", async ({
  page,
}) => {
  await signIn(page);
  await createProject(page, { name: "Dự án Thông báo", key: "OPD" });
  await createTask(page, "Việc giao cho thành viên");

  await addMember(page, "E2E Member");
  await expect(page.getByText(MEMBER.email)).toBeVisible();

  await page.getByRole("tab", { name: "Danh sách" }).click();
  const sheet = await openTaskDetail(page, taskKey("OPD"));
  const assignee = sheet.getByRole("combobox", {
    name: `Người thực hiện ${taskKey("OPD")}`,
  });
  await assignee.click();
  await page.getByLabel("Tìm thành viên").fill("E2E Member");
  await page.getByRole("option", { name: /E2E Member/ }).click();
  await expect(assignee).toContainText("E2E Member");
  await closeTaskDetail(page);

  await signOut(page);
  await signIn(page, MEMBER);
  await page
    .getByRole("navigation", { name: "Điều hướng chính" })
    .getByRole("button", { name: /Hộp thư/ })
    .click();

  const item = page
    .getByRole("listitem")
    .filter({ hasText: "Việc giao cho thành viên" });
  await expect(item).toBeVisible();
  await expect(item).toContainText("đã giao công việc cho bạn");
  await item.getByRole("button", { name: "Đánh dấu đã đọc" }).click();
  await expect(item.getByText("Chưa đọc")).toHaveCount(0);
});

test("nhắc đến thành viên tạo thông báo và đánh dấu tất cả đã đọc", async ({
  page,
}) => {
  await signIn(page);
  await createProject(page, { name: "Dự án Nhắc", key: "OPN" });
  await createTask(page, "Việc được nhắc");

  await addMember(page, "E2E Member");

  await page.getByRole("tab", { name: "Danh sách" }).click();
  const sheet = await openTaskDetail(page, taskKey("OPN"));
  await sheet.getByLabel("Nội dung bình luận").fill("@");
  await sheet.getByRole("option", { name: "E2E Member" }).click();
  await sheet.getByRole("button", { name: "Gửi bình luận" }).click();
  await expect(sheet.getByText("@E2E Member")).toBeVisible();
  await closeTaskDetail(page);

  await signOut(page);
  await signIn(page, MEMBER);
  await page
    .getByRole("navigation", { name: "Điều hướng chính" })
    .getByRole("button", { name: /Hộp thư/ })
    .click();
  const item = page.getByRole("listitem").filter({ hasText: "Việc được nhắc" });
  await expect(item).toContainText("đã nhắc đến bạn");

  await page.getByRole("button", { name: "Đánh dấu tất cả đã đọc" }).click();
  await expect(page.getByRole("listitem").getByText("Chưa đọc")).toHaveCount(0);
});

test("sửa bình luận cập nhật nội dung", async ({ page }) => {
  await signIn(page);
  await createProject(page, { name: "Dự án Sửa bình luận", key: "OPO" });
  await createTask(page, "Việc sửa bình luận");

  const sheet = await openTaskDetail(page, taskKey("OPO"));
  await sheet.getByLabel("Nội dung bình luận").fill("Bình luận gốc");
  await sheet.getByRole("button", { name: "Gửi bình luận" }).click();
  await expect(sheet.getByText("Bình luận gốc")).toBeVisible();

  const comment = sheet
    .getByRole("listitem")
    .filter({ hasText: "Bình luận gốc" });
  await comment.getByRole("button", { name: "Sửa", exact: true }).click();
  await sheet.getByLabel("Sửa bình luận").fill("Bình luận đã sửa");
  await sheet.getByRole("button", { name: "Lưu", exact: true }).click();
  await expect(sheet.getByText("Bình luận đã sửa")).toBeVisible();
  await expect(sheet.getByText("Bình luận gốc")).toHaveCount(0);
});
