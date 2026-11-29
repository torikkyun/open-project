// Thông tin chung của e2e trình duyệt: chạy frontend và API trên cổng riêng để
// không đụng dev server hay database dev đang mở.
export const WEB_URL = "http://localhost:3210";
export const API_URL = "http://localhost:8210";

export const WEB_PORT = new URL(WEB_URL).port;
export const API_PORT = new URL(API_URL).port;

export const TEST_DATABASE_URL =
  process.env.E2E_DATABASE_URL ??
  "postgresql+asyncpg://postgres:thisisapassword@localhost:4225/open_project_test";

export const ACCESS_COOKIE = "open-project-access";

export const ADMIN = {
  email: "e2e@example.com",
  password: "E2e@12345678",
};

export const MEMBER = {
  email: "e2e-member@example.com",
  password: "E2e@12345678",
};

// Nhân viên không thuộc dự án nào, dùng cho kiểm tra phân quyền.
export const OUTSIDER = {
  email: "e2e-outsider@example.com",
  password: "E2e@12345678",
};
