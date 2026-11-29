import path from "node:path";

import {
  ADMIN,
  API_URL,
  MEMBER,
  OUTSIDER,
  TEST_DATABASE_URL,
  WEB_URL,
} from "./env";

// Playwright chạy config và globalSetup với cwd là apps/web.
export const apiDir = path.resolve(process.cwd(), "../api");

// DB test dùng chung với pytest của apps/api, không bao giờ là database dev.
export const apiEnv = {
  ...process.env,
  DATABASE_URL: TEST_DATABASE_URL,
  AUTH_SECRET_KEY: "e2e-secret-key-that-has-32-characters",
  COOKIE_SECURE: "false",
  COOKIE_SAMESITE: "lax",
  CORS_ORIGINS: JSON.stringify([WEB_URL]),
  SITE_URL: WEB_URL,
  SMTP_HOST: "",
  UPLOAD_DIR: path.resolve(apiDir, ".test-media"),
  E2E_ADMIN_EMAIL: ADMIN.email,
  E2E_ADMIN_PASSWORD: ADMIN.password,
  E2E_MEMBER_EMAIL: MEMBER.email,
  E2E_MEMBER_PASSWORD: MEMBER.password,
  E2E_OUTSIDER_EMAIL: OUTSIDER.email,
  E2E_OUTSIDER_PASSWORD: OUTSIDER.password,
};

export const webEnv = {
  ...process.env,
  // import.meta.env.PROD bám NODE_ENV: shell CI đặt production sẽ kích guard
  // production trên chính dev server. Test luôn chạy dev server ở development.
  NODE_ENV: "development",
  VITE_API_BASE_URL: `${API_URL}/api/v1`,
};
