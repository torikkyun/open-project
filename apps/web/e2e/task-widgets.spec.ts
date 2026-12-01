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

test("checklist tạo, tick và xoá", async ({ page }) => {
  await signIn(page);
  await createProject(page, { name: "Dự án Checklist", key: "OPQ" });
  await createTask(page, "Việc checklist");

  const sheet = await openTaskDetail(page, taskKey("OPQ"));
  await sheet.getByLabel("Tên checklist mới").fill("Checklist E2E");
  await sheet.getByRole("button", { name: "Thêm checklist" }).click();
  await expect(sheet.getByText("Checklist E2E")).toBeVisible();

  await sheet.getByLabel("Mục mới trong Checklist E2E").fill("Mục 1");
  await sheet.getByRole("button", { name: "Thêm mục" }).click();
  const item = sheet.getByRole("checkbox", { name: "Mục 1" });
  await expect(item).toBeVisible();
  await item.click();
  await expect(item).toBeChecked();

  acceptConfirm(page);
  await sheet.getByRole("button", { name: "Xóa checklist" }).click();
  await expect(sheet.getByText("Checklist E2E")).toHaveCount(0);
});

test("liên kết công việc tạo và xoá", async ({ page }) => {
  await signIn(page);
  await createProject(page, { name: "Dự án Liên kết", key: "OPR" });
  await createTask(page, "Việc liên kết một");
  await createTask(page, "Việc liên kết hai");

  const sheet = await openTaskDetail(page, taskKey("OPR"));
  await sheet
    .getByRole("combobox", { name: "Công việc liên kết" })
    .click();
  await sheet
    .getByLabel("Tìm công việc theo mã hoặc tên")
    .fill("OPR-2");
  await sheet
    .getByRole("option", { name: /OPR-2 · Việc liên kết hai/ })
    .click();
  await sheet.getByRole("button", { name: "Thêm liên kết" }).click();
  const links = page
    .locator("section")
    .filter({ has: page.getByRole("heading", { name: "Liên kết công việc" }) });
  await expect(links.getByText(/^Liên quan: OPR-2/)).toBeVisible();

  acceptConfirm(page);
  await links.getByRole("button", { name: "Xóa" }).click();
  await expect(links.getByText(/^Liên quan: OPR-2/)).toHaveCount(0);
});

test("theo dõi công việc còn sau khi mở lại", async ({ page }) => {
  await signIn(page);
  await createProject(page, { name: "Dự án Theo dõi", key: "OPS" });
  await createTask(page, "Việc theo dõi");

  const sheet = await openTaskDetail(page, taskKey("OPS"));
  const watch = sheet.getByRole("button", { name: /theo dõi/i });
  const updated = page.waitForResponse(
    (response) =>
      response.request().method() === "PUT" &&
      response.url().endsWith("/watchers/me"),
  );
  await watch.click();
  const subscribed = Boolean((await (await updated).json()).subscribed);
  const expectedText = subscribed ? "Ngừng theo dõi" : "Theo dõi";
  await expect(watch).toHaveText(expectedText);
  await closeTaskDetail(page);

  const reopened = await openTaskDetail(page, taskKey("OPS"));
  await expect(reopened.getByRole("button", { name: /theo dõi/i })).toHaveText(
    expectedText,
  );
});

test("tệp đính kèm tải lên, tải về và xoá", async ({ page }) => {
  await signIn(page);
  await createProject(page, { name: "Dự án Tệp", key: "OPT" });
  await createTask(page, "Việc đính kèm");

  const sheet = await openTaskDetail(page, taskKey("OPT"));
  await sheet.getByLabel("Chọn tệp đính kèm").setInputFiles({
    name: "tep.pdf",
    mimeType: "application/pdf",
    buffer: Buffer.from("%PDF-1.4 e2e"),
  });
  const link = sheet.getByRole("link", { name: "tep.pdf" });
  await expect(link).toBeVisible();

  const href = await link.getAttribute("href");
  expect(href).toBeTruthy();
  const download = await page.request.get(href!);
  expect(download.status()).toBe(200);

  await sheet.getByRole("button", { name: "Xóa tệp tep.pdf" }).click();
  await expect(link).toHaveCount(0);
});
