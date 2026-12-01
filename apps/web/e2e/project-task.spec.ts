import { expect, test } from "@playwright/test";

import {
  closeTaskDetail,
  createProject,
  createTask,
  openTaskDetail,
  signIn,
  taskKey,
} from "./support/app";
test("tạo dự án, tạo công việc, đổi trạng thái và ưu tiên; dữ liệu còn sau reload", async ({
  page,
}) => {
  await signIn(page);
  await createProject(page, { name: "Dự án E2E", key: "OPA" });
  await expect(page).toHaveURL(/\/projects\/[0-9a-f-]{36}$/);
  await createTask(page, "Việc E2E");

  const sheet = await openTaskDetail(page, taskKey("OPA"));
  await sheet.getByRole("combobox", { name: "Trạng thái OPA-1" }).click();
  await page.getByRole("option", { name: "Đang làm" }).click();
  await sheet.getByRole("combobox", { name: "Độ ưu tiên OPA-1" }).click();
  await page.getByRole("option", { name: "Cao" }).click();
  await closeTaskDetail(page);

  const status = page.getByRole("button", { name: "Trạng thái Việc E2E" });
  const priority = page.getByRole("button", { name: "Độ ưu tiên Việc E2E" });
  await expect(status).toHaveAttribute("title", "Đang làm");
  await expect(priority).toHaveAttribute("title", "Cao");

  await page.reload();
  await expect(status).toHaveAttribute("title", "Đang làm");
  await expect(priority).toHaveAttribute("title", "Cao");
});

test("lưu trữ công việc rồi khôi phục từ tab Lưu trữ", async ({ page }) => {
  await signIn(page);
  await createProject(page, { name: "Dự án Lưu trữ", key: "OPB" });
  await createTask(page, "Việc lưu trữ");

  const sheet = await openTaskDetail(page, taskKey("OPB"));
  await sheet.getByRole("button", { name: "Lưu trữ công việc" }).click();
  await expect(page.getByRole("dialog")).toBeHidden();

  await page.getByRole("tab", { name: "Lưu trữ" }).click();
  await expect(page.getByText("OPB-1 · Việc lưu trữ")).toBeVisible();
  await page.getByRole("button", { name: "Khôi phục" }).click();
  await expect(page.getByText("Chưa có công việc lưu trữ.")).toBeVisible();

  await page.getByRole("tab", { name: "Danh sách" }).click();
  await expect(page.getByLabel("Tiêu đề Việc lưu trữ")).toBeVisible();
});

test("sửa tiêu đề, mô tả, người thực hiện và ngày rồi còn sau reload", async ({
  page,
}) => {
  await signIn(page);
  await createProject(page, { name: "Dự án Chỉnh sửa", key: "OPU" });
  await createTask(page, "Việc chỉnh sửa");

  const sheet = await openTaskDetail(page, taskKey("OPU"));
  const title = sheet.getByLabel("Tiêu đề OPU-1");
  await title.fill("Việc đã đổi tên");
  await title.press("Enter");

  const description = sheet.getByLabel("Mô tả OPU-1");
  await description.fill("Mô tả mới");
  await description.blur();

  const assignee = sheet.getByRole("combobox", {
    name: "Người thực hiện OPU-1",
  });
  await assignee.click();
  await page.getByLabel("Tìm thành viên").fill("E2E Admin");
  await page.getByRole("option", { name: "E2E Admin" }).click();
  await expect(assignee).toContainText("E2E Admin");

  const start = sheet.getByRole("textbox", { name: "Ngày bắt đầu OPU-1" });
  const due = sheet.getByRole("textbox", { name: "Hạn chót OPU-1" });
  await start.fill("2026-12-01");
  await start.press("Enter");
  await due.fill("2026-12-10");
  await due.press("Enter");
  await closeTaskDetail(page);

  await page.reload();
  const reopened = await openTaskDetail(page, taskKey("OPU"));
  await expect(reopened.getByLabel("Tiêu đề OPU-1")).toHaveValue(
    "Việc đã đổi tên",
  );
  await expect(reopened.getByLabel("Mô tả OPU-1")).toHaveValue("Mô tả mới");
  await expect(
    reopened.getByRole("combobox", { name: "Người thực hiện OPU-1" }),
  ).toContainText("E2E Admin");
  await expect(
    reopened.getByRole("textbox", { name: "Ngày bắt đầu OPU-1" }),
  ).toHaveValue("01/12/2026");
  await expect(
    reopened.getByRole("textbox", { name: "Hạn chót OPU-1" }),
  ).toHaveValue("10/12/2026");
});

test("tìm công việc thu hẹp danh sách rồi trả lại đủ", async ({ page }) => {
  await signIn(page);
  await createProject(page, { name: "Dự án Tìm kiếm", key: "OPV" });
  await createTask(page, "Việc màu đỏ");
  await createTask(page, "Việc màu xanh");

  const search = page.getByLabel("Tìm công việc");
  await search.fill("đỏ");
  await expect(page.getByLabel("Tiêu đề Việc màu đỏ")).toBeVisible();
  await expect(page.getByLabel("Tiêu đề Việc màu xanh")).toHaveCount(0);

  await search.fill("");
  await expect(page.getByLabel("Tiêu đề Việc màu xanh")).toBeVisible();
});

test("tạo công việc con rồi thu gọn và mở rộng", async ({ page }) => {
  await signIn(page);
  await createProject(page, { name: "Dự án Việc con", key: "OPW" });
  await createTask(page, "Việc cha");

  await page
    .getByRole("button", { name: "Tạo công việc con cho Việc cha" })
    .click();
  await page.getByLabel("Tiêu đề công việc mới").fill("Việc con");
  await page.getByRole("button", { name: "Tạo", exact: true }).click();
  await expect(page.getByLabel("Tiêu đề Việc con")).toBeVisible();

  await page
    .getByRole("button", { name: "Thu gọn công việc con của Việc cha" })
    .click();
  await expect(page.getByLabel("Tiêu đề Việc con")).toHaveCount(0);
  await page
    .getByRole("button", { name: "Mở rộng công việc con của Việc cha" })
    .click();
  await expect(page.getByLabel("Tiêu đề Việc con")).toBeVisible();
});

test("bảng hiển thị thẻ theo trạng thái và còn sau reload", async ({
  page,
}) => {
  await signIn(page);
  await createProject(page, { name: "Dự án Bảng", key: "OPX" });
  await createTask(page, "Việc kéo thả");

  const sheet = await openTaskDetail(page, taskKey("OPX"));
  await sheet.getByRole("combobox", { name: "Trạng thái OPX-1" }).click();
  await page.getByRole("option", { name: "Đang làm" }).click();
  await closeTaskDetail(page);

  const projectColumn = (name: string) =>
    page.getByRole("group", { name }).getByText("Việc kéo thả");
  await page.getByRole("tab", { name: "Bảng" }).click();
  await expect(projectColumn("Đang làm")).toBeVisible();
  await expect(projectColumn("Cần làm")).toHaveCount(0);

  await page.reload();
  await page.getByRole("tab", { name: "Bảng" }).click();
  await expect(projectColumn("Đang làm")).toBeVisible();
});
