import { expect, test, type Page } from "@playwright/test";

import { ADMIN, MEMBER } from "./support/env";
import {
  acceptInvite,
  addMember,
  createProject,
  inviteUser,
  signIn,
  signOut,
  waitForHydration,
} from "./support/app";

const NEW_PASSWORD = "E2e@87654321";

async function requestReset(page: Page, email: string) {
  await page.goto("/login");
  await page.getByRole("link", { name: "Quên mật khẩu?" }).click();
  await waitForHydration(page, "#reset-email");
  await page.getByLabel("Email").fill(email);
  await page.getByRole("button", { name: "Gửi liên kết đặt lại" }).click();
  await expect(page.getByText(/Nếu email tồn tại/)).toBeVisible();
}

test("nhân viên không vào được trang quản lý tài khoản", async ({ page }) => {
  await signIn(page, MEMBER);
  await page.goto("/admin/users");
  await expect(page).toHaveURL("/");
  await expect(
    page.getByRole("heading", { name: "Không gian làm việc" }),
  ).toBeVisible();
});

test("link mời đặt mật khẩu một lần rồi đăng nhập được", async ({ page }) => {
  const invited = {
    fullName: "E2E Invited",
    email: "e2e-invited@example.com",
  };
  await signIn(page);
  const resetUrl = await inviteUser(page, invited);
  expect(resetUrl).toContain("/reset?token=");

  await acceptInvite(page, resetUrl, NEW_PASSWORD);
  await signIn(page, { email: invited.email, password: NEW_PASSWORD });
  await expect(page.getByText("E2E Invited")).toBeVisible();
  await signOut(page);

  await page.goto(resetUrl);
  await waitForHydration(page, "#reset-password");
  await page.locator("#reset-password").fill("E2e@11111111");
  await page.locator("#reset-confirm").fill("E2e@11111111");
  await page.getByRole("button", { name: "Đặt lại mật khẩu" }).click();
  await expect(page.getByRole("alert")).toHaveText(
    "Liên kết đặt lại mật khẩu không hợp lệ hoặc đã hết hạn",
  );
});

test("yêu cầu đặt lại mật khẩu trả lời giống nhau cho email lạ và email thật", async ({
  page,
}) => {
  await requestReset(page, "nobody@example.com");
  await requestReset(page, ADMIN.email);
});

test("quản trị viên đổi vai trò và hạ quyền lại được", async ({ page }) => {
  const account = { fullName: "E2E Role", email: "e2e-role@example.com" };
  await signIn(page);
  await inviteUser(page, account);

  await page.getByRole("button", { name: `Sửa ${account.fullName}` }).click();
  const editDialog = page.getByRole("dialog");
  await editDialog.getByLabel("Vai trò").selectOption("admin");
  await editDialog.getByRole("button", { name: "Lưu" }).click();
  await expect(
    page.getByRole("row").filter({ hasText: account.email }),
  ).toContainText("Quản trị viên");

  await page.getByRole("button", { name: `Sửa ${account.fullName}` }).click();
  await page.getByRole("dialog").getByLabel("Vai trò").selectOption("employee");
  await page.getByRole("dialog").getByRole("button", { name: "Lưu" }).click();
  await expect(
    page.getByRole("row").filter({ hasText: account.email }),
  ).toContainText("Nhân viên");
});

test("quản trị viên hoạt động cuối cùng không bị hạ quyền", async ({
  page,
}) => {
  await signIn(page);
  await page.getByRole("button", { name: "Quản lý tài khoản" }).click();
  await page.getByRole("button", { name: "Sửa E2E Admin" }).click();
  const dialog = page.getByRole("dialog");
  await expect(
    dialog.getByLabel("Vai trò").locator('option[value="employee"]'),
  ).toBeDisabled();
  await dialog.getByRole("button", { name: "Hủy" }).click();
});

test("không xoá được tài khoản có dữ liệu dự án, xoá được lời mời sạch", async ({
  page,
}) => {
  const withData = { fullName: "E2E Has Data", email: "e2e-data@example.com" };
  const fresh = { fullName: "E2E No Data", email: "e2e-clean@example.com" };
  await signIn(page);
  await inviteUser(page, withData);
  await inviteUser(page, fresh);

  await createProject(page, { name: "Dự án Xoá", key: "OPG" });
  await addMember(page, withData.fullName);

  await page.getByRole("button", { name: "Quản lý tài khoản" }).click();
  await page.getByRole("button", { name: `Xóa ${withData.fullName}` }).click();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Xóa tài khoản" })
    .click();
  await expect(page.getByRole("dialog").getByRole("alert")).toHaveText(
    "Tài khoản đã có lịch sử dự án hoặc công việc nên không thể xóa",
  );
  await page.getByRole("dialog").getByRole("button", { name: "Hủy" }).click();

  await page.getByRole("button", { name: `Xóa ${fresh.fullName}` }).click();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Xóa tài khoản" })
    .click();
  await expect(
    page.getByRole("row").filter({ hasText: fresh.email }),
  ).toHaveCount(0);

  await expect(
    page.getByRole("button", { name: "Xóa E2E Admin" }),
  ).toBeDisabled();
});

test("link mời từ chối mật khẩu nhập lại không khớp", async ({ page }) => {
  const invited = { fullName: "E2E Short", email: "e2e-short@example.com" };
  await signIn(page);
  const resetUrl = await inviteUser(page, invited);
  await page.goto(resetUrl);
  await waitForHydration(page, "#reset-password");
  await page.locator("#reset-password").fill("E2e@11111111");
  await page.locator("#reset-confirm").fill("E2e@22222222");
  await page.getByRole("button", { name: "Đặt lại mật khẩu" }).click();
  await expect(page.getByRole("alert")).toHaveText(
    "Mật khẩu nhập lại không khớp.",
  );
});
