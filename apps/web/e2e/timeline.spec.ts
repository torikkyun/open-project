import { expect, test } from "@playwright/test";

import {
  closeTaskDetail,
  createChildTask,
  createProject,
  createTask,
  openTaskDetail,
  signIn,
} from "./support/app";

test("công việc chỉ có một mốc ngày vẫn có thanh trên Dòng thời gian", async ({
  page,
}) => {
  await signIn(page);
  await createProject(page, { name: "Dự án Mốc ngày", key: "QAA" });
  await createTask(page, "Việc chỉ hạn chót");
  await createTask(page, "Việc chỉ ngày bắt đầu");
  await createTask(page, "Việc không ngày");

  let sheet = await openTaskDetail(page, "QAA-1");
  const due = sheet.getByRole("textbox", { name: "Hạn chót QAA-1" });
  await due.fill("2027-06-15");
  await due.press("Enter");
  await closeTaskDetail(page);

  sheet = await openTaskDetail(page, "QAA-2");
  const start = sheet.getByRole("textbox", { name: "Ngày bắt đầu QAA-2" });
  await start.fill("2027-06-20");
  await start.press("Enter");
  await closeTaskDetail(page);

  await page.getByRole("tab", { name: "Dòng thời gian" }).click();

  const dueBar = page.getByRole("img", { name: /Việc chỉ hạn chót/ });
  await expect(dueBar).toBeVisible();
  await expect(dueBar).toHaveAttribute("title", /2027/);
  await expect(
    page.getByRole("img", { name: /Việc chỉ ngày bắt đầu/ }),
  ).toBeVisible();
  await expect(
    page.getByRole("img", { name: /Việc không ngày/ }),
  ).toHaveCount(0);
});

test("kéo hàng không làm lệch hàng giữa bảng trái và vùng thanh", async ({
  page,
}) => {
  await signIn(page);
  await createProject(page, { name: "Dự án Lệch hàng", key: "QAB" });
  await createTask(page, "Việc cha 1");
  await createChildTask(page, "Việc cha 1", "Việc con 1");
  await createTask(page, "Việc cha 2");
  await createChildTask(page, "Việc cha 2", "Việc con 2");

  await page.getByRole("tab", { name: "Dòng thời gian" }).click();

  const list = page.getByRole("table").nth(0);
  const track = page.getByRole("table").nth(1);
  await expect(list.locator("tbody tr")).toHaveCount(4);

  // Space trên tay kéo để bắt đầu kéo bằng bàn phím; Escape để huỷ.
  await page.getByRole("button", { name: "Di chuyển Việc cha 1" }).focus();
  await page.keyboard.press("Space");

  await expect(
    list.locator('tbody tr[data-hidden-child="true"]'),
  ).toHaveCount(1);
  const listRows = list.locator('tbody tr:not([data-hidden-child="true"])');
  const trackRows = track.locator("tbody tr");
  await expect(listRows).toHaveCount(3);
  await expect(trackRows).toHaveCount(3);

  await page.keyboard.press("Escape");
  await expect(
    list.locator('tbody tr[data-hidden-child="true"]'),
  ).toHaveCount(0);
});
