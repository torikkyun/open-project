import { defineConfig, devices } from "@playwright/test";

import { API_PORT, API_URL, WEB_PORT, WEB_URL } from "./e2e/support/env";
import { apiDir, apiEnv, webEnv } from "./e2e/support/server";

// e2e chạy thật: PostgreSQL test + uvicorn + vite dev trên cổng riêng.
// Cần DB test đang chạy: docker compose -f docker/compose.test.yml up -d
// DB test chỉ reset một lần mỗi lượt (globalSetup), nên không bật retries:
// retry sẽ tạo lại dự án đã có và nhận 409 thay vì chạy lại sạch.
export default defineConfig({
  testDir: "./e2e",
  globalSetup: "./e2e/global-setup.ts",
  fullyParallel: false,
  workers: 1,
  forbidOnly: !!process.env.CI,
  reporter: process.env.CI ? "github" : "list",
  timeout: 60_000,
  expect: { timeout: 15_000 },
  use: {
    baseURL: WEB_URL,
    trace: "on-first-retry",
    locale: "vi-VN",
    timezoneId: "Asia/Ho_Chi_Minh",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: [
    {
      command: `uv run uvicorn src.main:app --host 127.0.0.1 --port ${API_PORT} --log-level warning`,
      cwd: apiDir,
      url: `${API_URL}/openapi.json`,
      env: apiEnv,
      reuseExistingServer: false,
      timeout: 120_000,
    },
    {
      command: `pnpm exec vite dev --port ${WEB_PORT} --strictPort`,
      url: `${WEB_URL}/login`,
      env: webEnv,
      reuseExistingServer: false,
      timeout: 180_000,
    },
  ],
});
