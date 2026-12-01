import { expect, test } from "@playwright/test";

import {
  acceptConfirm,
  createProject,
  createTask,
  signIn,
} from "./support/app";

test("bộ lọc đã lưu giữ bộ lọc và kiểu hiển thị sau khi tải lại", async ({
  page,
}) => {
  await signIn(page);
  await createProject(page, { name: "Dự án Bộ lọc", key: "OPE" });
  await createTask(page, "Việc trong bộ lọc");

  await page.getByRole("tab", { name: "Bộ lọc đã lưu" }).click();
  await page.locator("#view-search").fill("Việc trong bộ lọc");
  await page.getByRole("radio", { name: "Bảng" }).click();
  await page.getByLabel("Tên bộ lọc mới").fill("Bảng E2E");
  await page.getByRole("button", { name: "Lưu bộ lọc mới" }).click();

  const savedView = page.getByRole("combobox", { name: "Bộ lọc đã lưu" });
  await savedView.click();
  await expect(page.getByRole("option", { name: "Bảng E2E" })).toBeVisible();
  await page.keyboard.press("Escape");

  await page.reload();
  await page.getByRole("tab", { name: "Bộ lọc đã lưu" }).click();
  await savedView.click();
  await page.getByRole("option", { name: "Bảng E2E" }).click();
  await expect(
    page.getByRole("link", { name: "Mở OPE-1: Việc trong bộ lọc" }),
  ).toBeVisible();

  acceptConfirm(page);
  await page.getByRole("button", { name: "Xóa bộ lọc" }).click();
  await savedView.click();
  await expect(page.getByRole("option", { name: "Bảng E2E" })).toHaveCount(0);
});
