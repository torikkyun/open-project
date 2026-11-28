import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  resolve: { tsconfigPaths: true },
  test: {
    include: ["src/**/*.test.{ts,tsx}"],
    environment: "jsdom",
    setupFiles: ["./src/test/setup.ts"],
    // React chỉ có `act` trong bản development. Nếu shell đang đặt
    // NODE_ENV=production (CI/harness), Testing Library sẽ chết với
    // "React.act is not a function". Ép môi trường test về development.
    env: { NODE_ENV: "development" },
  },
});
