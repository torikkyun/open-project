import { execFileSync } from "node:child_process";

import { apiDir, apiEnv } from "./support/server";

export default function globalSetup() {
  try {
    execFileSync("uv", ["run", "python", "-m", "tests.support.e2e_web"], {
      cwd: apiDir,
      env: apiEnv,
      stdio: "inherit",
    });
  } catch (error) {
    throw new Error(
      "Không dựng được database test. Chạy trước: " +
        "docker compose -f docker/compose.test.yml up -d",
      { cause: error },
    );
  }
}
