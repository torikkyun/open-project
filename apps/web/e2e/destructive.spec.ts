import { expect, test } from "@playwright/test";

import {
  acceptConfirm,
  closeTaskDetail,
  createProject,
  createTask,
  openTaskDetail,
  signIn,
  taskKey,
} from "./support/app";

test("xoá bình luận sau khi xác nhận", async ({ page }) => {
  await signIn(page);
  await createProject(page, { name: "Dự án Xoá bình luận", key: "OPJ" });
  await createTask(page, "Việc bình luận xoá");

  const sheet = await openTaskDetail(page, taskKey("OPJ"));
  await sheet.getByLabel("Nội dung bình luận").fill("Bình luận sẽ xoá");
  await sheet.getByRole("button", { name: "Gửi bình luận" }).click();
  await expect(sheet.getByText("Bình luận sẽ xoá")).toBeVisible();

  acceptConfirm(page);
  await sheet.getByRole("button", { name: "Xóa bình luận" }).click();
  await expect(sheet.getByText("Bình luận sẽ xoá")).toHaveCount(0);
});

test("xoá nhãn gỡ nhãn khỏi công việc", async ({ page }) => {
  await signIn(page);
  await createProject(page, { name: "Dự án Xoá nhãn", key: "OPK" });
  await createTask(page, "Việc gắn nhãn");

  await page.getByRole("tab", { name: "Trạng thái và nhãn" }).click();
  const labelsSection = page
    .locator("section")
    .filter({ has: page.getByRole("heading", { name: "Nhãn", exact: true }) });
  await page.getByLabel("Tên nhãn mới").fill("nhãn xoá");
  await labelsSection.getByRole("button", { name: "Thêm nhãn" }).click();
  await expect(page.getByLabel("Tên nhãn nhãn xoá")).toBeVisible();

  await page.getByRole("tab", { name: "Danh sách" }).click();
  const sheet = await openTaskDetail(page, taskKey("OPK"));
  const label = sheet.getByRole("checkbox", { name: "nhãn xoá" });
  await label.click();
  await expect(label).toBeChecked();
  await closeTaskDetail(page);

  await page.getByRole("tab", { name: "Trạng thái và nhãn" }).click();
  acceptConfirm(page);
  await labelsSection.getByRole("button", { name: "Xóa" }).click();
  await expect(page.getByLabel("Tên nhãn nhãn xoá")).toHaveCount(0);

  await page.getByRole("tab", { name: "Danh sách" }).click();
  const reopened = await openTaskDetail(page, taskKey("OPK"));
  await expect(reopened.getByText("Chưa có nhãn.")).toBeVisible();
});

test("xoá trạng thái phải chuyển công việc sang trạng thái khác", async ({
  page,
}) => {
  await signIn(page);
  await createProject(page, { name: "Dự án Xoá trạng thái", key: "OPL" });
  await createTask(page, "Việc đổi trạng thái");

  await page.getByRole("tab", { name: "Trạng thái và nhãn" }).click();
  const statusesSection = page
    .locator("section")
    .filter({ has: page.getByLabel("Tên trạng thái mới") });
  await page.getByLabel("Tên trạng thái mới").fill("Đang xét");
  await statusesSection
    .getByRole("button", { name: "Thêm trạng thái" })
    .click();
  await expect(page.getByLabel("Tên trạng thái Đang xét")).toBeVisible();

  await page.getByRole("tab", { name: "Danh sách" }).click();
  const sheet = await openTaskDetail(page, taskKey("OPL"));
  await sheet.getByRole("combobox", { name: "Trạng thái OPL-1" }).click();
  await page.getByRole("option", { name: "Đang xét" }).click();
  await closeTaskDetail(page);

  await page.getByRole("tab", { name: "Trạng thái và nhãn" }).click();
  await page
    .getByLabel("Chuyển công việc của Đang xét sang")
    .selectOption({ label: "Cần làm" });
  acceptConfirm(page);
  await statusesSection.getByRole("button", { name: "Xóa" }).last().click();
  await expect(page.getByLabel("Tên trạng thái Đang xét")).toHaveCount(0);

  await page.getByRole("tab", { name: "Danh sách" }).click();
  await expect(
    page.getByRole("button", { name: "Trạng thái Việc đổi trạng thái" }),
  ).toHaveAttribute("title", "Cần làm");
});
