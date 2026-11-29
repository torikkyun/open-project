import { expect, test } from "@playwright/test";

import { ACCESS_COOKIE, ADMIN } from "./support/env";
import { signIn, signOut, waitForHydration } from "./support/app";

const workspace = { name: "Không gian làm việc" };

test("phiên đăng nhập sống qua tải lại và tự làm mới khi mất access cookie", async ({
  page,
}) => {
  await signIn(page);
  await page.reload();
  await expect(page.getByRole("heading", workspace)).toBeVisible();

  await expect(page).toHaveURL("/");
  const cookies = await page.context().cookies();
  expect(cookies.map((cookie) => cookie.name)).toContain(ACCESS_COOKIE);

  // Mất access token nhưng còn refresh cookie: client phải gọi /auth/refresh.
  await page.context().clearCookies({ name: ACCESS_COOKIE });
  await page.reload();
  await expect(page.getByRole("heading", workspace)).toBeVisible();
});

test("đăng xuất xoá phiên và chặn vào lại", async ({ page }) => {
  await signIn(page);
  await signOut(page);

  await page.goto("/");
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.locator("#email")).toBeVisible();
});

test("sai mật khẩu hiện lỗi từ API thật", async ({ page }) => {
  await page.goto("/login");
  await waitForHydration(page);
  await page.locator("#email").fill(ADMIN.email);
  await page.locator("#password").fill("sai-mat-khau");
  await page.getByRole("button", { name: "Đăng nhập" }).click();

  await expect(page.getByRole("alert")).toHaveText(
    "Email hoặc mật khẩu không hợp lệ",
  );
  await expect(page).toHaveURL(/\/login$/);
});
