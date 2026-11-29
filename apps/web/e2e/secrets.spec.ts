import { expect, test } from "@playwright/test";

import { createProject, signIn } from "./support/app";

const PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+ip1sAAAAASUVORK5CYII=",
  "base64",
);

test("mã bí mật webhook chỉ gửi một lần và không hiện lại", async ({
  page,
}) => {
  await signIn(page);
  await createProject(page, { name: "Dự án GitHub", key: "OPM" });

  await page.getByRole("button", { name: "Tích hợp GitHub" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.locator("#github-repo").fill("owner/repo");
  await dialog.getByRole("button", { name: "Tạo mã" }).click();
  const secret = await dialog.locator("#github-secret").inputValue();
  expect(secret.length).toBeGreaterThanOrEqual(32);

  await dialog.getByRole("button", { name: "Lưu thay đổi" }).click();
  await expect(page.getByRole("dialog")).toBeHidden();
  expect(await page.content()).not.toContain(secret);

  await page.reload();
  await page.getByRole("button", { name: "Tích hợp GitHub" }).click();
  const reopened = page.getByRole("dialog");
  await expect(reopened.locator("#github-repo")).toHaveValue("owner/repo");
  await expect(reopened.locator("#github-secret")).toHaveValue("");
  await expect(reopened.getByText("owner/repo", { exact: true })).toBeVisible();
  await expect(reopened.locator("#github-webhook-url")).toHaveValue(
    /\/integrations\/github\/webhook$/,
  );
  expect(await page.content()).not.toContain(secret);
});

test("API token chỉ hiện một lần và thu hồi được", async ({ page }) => {
  await signIn(page);
  await page.goto("/settings");
  await page.getByRole("button", { name: "Tạo token" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Tên token").fill("CI e2e");
  await dialog.getByRole("button", { name: "Tạo token" }).click();

  const token = await page.locator("#created-api-token").inputValue();
  expect(token.length).toBeGreaterThan(10);
  await page.getByRole("button", { name: "Đóng" }).click();
  await expect(page.locator("#created-api-token")).toHaveCount(0);
  expect(await page.content()).not.toContain(token);

  const revoke = page.getByRole("button", { name: "Thu hồi CI e2e" });
  await expect(revoke).toBeVisible();
  await revoke.click();
  await expect(revoke).toHaveCount(0);
});

test("đổi tên hiển thị và từ chối ảnh đại diện sai định dạng", async ({
  page,
}) => {
  await signIn(page);
  await page.goto("/settings");

  await page.locator("#full-name").fill("E2E Admin Renamed");
  await page.getByRole("button", { name: "Lưu thay đổi" }).click();
  await expect(page.getByText("Đã lưu thông tin cá nhân.")).toBeVisible();
  const accountButton = page.getByRole("button", {
    name: "Tài khoản",
    exact: true,
  });
  await expect(accountButton).toContainText("E2E Admin Renamed");

  await page.locator("#avatar-file").setInputFiles({
    name: "avatar.txt",
    mimeType: "text/plain",
    buffer: Buffer.from("not an image"),
  });
  await expect(page.getByRole("alert")).toHaveText(
    "Vui lòng chọn ảnh JPEG, PNG, WebP hoặc GIF.",
  );

  await page.locator("#avatar-file").setInputFiles({
    name: "avatar.png",
    mimeType: "image/png",
    buffer: PNG,
  });
  await page.getByRole("button", { name: "Lưu thay đổi" }).click();
  await expect(page.getByText("Đã lưu thông tin cá nhân.")).toBeVisible();

  await page.locator("#full-name").fill("E2E Admin");
  await page.getByRole("button", { name: "Lưu thay đổi" }).click();
  await expect(accountButton).toContainText("E2E Admin");
});
