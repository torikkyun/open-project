import { expect, type Page } from "@playwright/test";

import { projectKeyPrefix } from "../../src/utils/project-key";
import { ADMIN } from "./env";

// Trang login được server render trước khi React hydrate. Gõ hoặc submit sớm
// sẽ thành form submit native (đẩy email/mật khẩu lên URL), nên đợi input có
// props nội bộ của React trước khi thao tác.
export async function waitForHydration(page: Page, selector = "#email") {
  await page.waitForFunction((target) => {
    const input = document.querySelector(target);
    return (
      !!input && Object.keys(input).some((key) => key.startsWith("__react"))
    );
  }, selector);
}

export async function signIn(
  page: Page,
  user: { email: string; password: string } = ADMIN,
) {
  await page.goto("/login");
  await waitForHydration(page);
  await page.locator("#email").fill(user.email);
  await page.locator("#password").fill(user.password);
  await page.getByRole("button", { name: "Đăng nhập" }).click();
  await expect(
    page.getByRole("heading", { name: "Không gian làm việc" }),
  ).toBeVisible();
}

export async function signOut(page: Page) {
  await page.getByRole("button", { name: "Tài khoản", exact: true }).click();
  await page.getByRole("menuitem", { name: "Đăng xuất" }).click();
  await expect(page).toHaveURL(/\/login$/);
}

export function taskKey(projectKey: string) {
  return `${projectKeyPrefix(projectKey).toUpperCase()}-1`;
}

export async function createProject(
  page: Page,
  { name, key }: { name: string; key: string },
) {
  await page.getByRole("button", { name: "Dự án mới" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Tên dự án").fill(name);
  await dialog.getByLabel("Mã dự án").fill(key);
  await dialog.getByRole("button", { name: "Tạo dự án" }).click();
  await expect(page.getByRole("heading", { name })).toBeVisible();
  return page.url().split("/").pop() ?? "";
}

export async function openProject(page: Page, name: string) {
  await page
    .getByRole("navigation", { name: "Dự án" })
    .getByRole("button", { name: new RegExp(name) })
    .click();
  await expect(page.getByRole("heading", { name })).toBeVisible();
}

// window.confirm của xoá: đăng ký trước khi bấm, nếu không Playwright tự huỷ.
export function acceptConfirm(page: Page) {
  page.once("dialog", (dialog) => dialog.accept());
}

export async function inviteUser(
  page: Page,
  { fullName, email }: { fullName: string; email: string },
) {
  await page.getByRole("button", { name: "Quản lý tài khoản" }).click();
  await expect(
    page.getByRole("heading", { name: "Quản lý tài khoản" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Tạo tài khoản" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Họ và tên").fill(fullName);
  await dialog.getByLabel("Email").fill(email);
  await dialog.getByRole("button", { name: "Lưu" }).click();
  const resetUrl = await dialog.locator("#account-reset-link").inputValue();
  await dialog.getByRole("button", { name: "Đóng" }).click();
  return resetUrl;
}

export async function acceptInvite(
  page: Page,
  resetUrl: string,
  password: string,
) {
  await page.goto(resetUrl);
  await waitForHydration(page, "#reset-password");
  await page.locator("#reset-password").fill(password);
  await page.locator("#reset-confirm").fill(password);
  await page.getByRole("button", { name: "Đặt lại mật khẩu" }).click();
  await expect(page.getByText(/Đã đặt mật khẩu mới/)).toBeVisible();
}

export async function addMember(page: Page, memberName: string) {
  await page.getByRole("tab", { name: "Thành viên" }).click();
  await page
    .getByRole("combobox", { name: "Thêm thành viên vào dự án" })
    .click();
  const search = page.getByLabel("Tìm thành viên");
  await search.fill(memberName);
  await page.getByRole("option", { name: new RegExp(memberName) }).click();
  await expect(
    page.getByRole("listitem").filter({ hasText: memberName }),
  ).toBeVisible();
}

export async function createTask(page: Page, title: string) {
  await page
    .getByRole("button", { name: "Tạo công việc", exact: true })
    .click();
  await page.getByLabel("Tiêu đề công việc mới").fill(title);
  await page.getByRole("button", { name: "Tạo", exact: true }).click();
  await expect(page.getByLabel(`Tiêu đề ${title}`)).toBeVisible();
}

export async function createChildTask(
  page: Page,
  parentTitle: string,
  childTitle: string,
) {
  await page
    .getByRole("button", { name: `Tạo công việc con cho ${parentTitle}` })
    .click();
  await page.getByLabel("Tiêu đề công việc mới").fill(childTitle);
  await page.getByRole("button", { name: "Tạo", exact: true }).click();
  await expect(page.getByLabel(`Tiêu đề ${childTitle}`)).toBeVisible();
}

export async function openTaskDetail(page: Page, key: string) {
  await page.getByRole("button", { name: key, exact: true }).click();
  const sheet = page
    .getByRole("dialog")
    .filter({ has: page.getByLabel(`Tiêu đề ${key}`) });
  await expect(sheet).toBeVisible();
  return sheet;
}

export async function closeTaskDetail(page: Page) {
  await page.getByRole("dialog").getByRole("button", { name: "Close" }).click();
  await expect(page.getByRole("dialog")).toBeHidden();
}
