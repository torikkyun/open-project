import { expect, test } from "@playwright/test";

import { MEMBER, OUTSIDER } from "./support/env";
import {
  addMember,
  createProject,
  openProject,
  signIn,
  signOut,
} from "./support/app";

test("người ngoài dự án không thấy và không mở được dự án", async ({
  page,
}) => {
  await signIn(page);
  const projectId = await createProject(page, {
    name: "Dự án Quyền",
    key: "OPH",
  });
  await signOut(page);

  await signIn(page, OUTSIDER);
  await expect(
    page
      .getByRole("navigation", { name: "Dự án" })
      .getByRole("button", { name: /Dự án Quyền/ }),
  ).toHaveCount(0);

  await page.goto(`/projects/${projectId}`);
  await expect(page.getByText("Không tìm thấy dự án.")).toBeVisible();
});

test("thành viên mở được dự án nhưng chỉ chủ sở hữu quản trị", async ({
  page,
}) => {
  await signIn(page);
  await createProject(page, { name: "Dự án Thành viên", key: "OPI" });
  await addMember(page, MEMBER.email);
  await signOut(page);

  await signIn(page, MEMBER);
  await openProject(page, "Dự án Thành viên");

  await page.getByRole("tab", { name: "Trạng thái và nhãn" }).click();
  await expect(
    page.getByText("Chỉ chủ dự án có thể thay đổi trạng thái."),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Tích hợp GitHub" }),
  ).toHaveCount(0);

  await page.getByRole("tab", { name: "Thành viên" }).click();
  await expect(page.getByText("Chủ sở hữu", { exact: true })).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Xóa E2E Member khỏi dự án" }),
  ).toBeDisabled();
});
