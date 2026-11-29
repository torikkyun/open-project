import { defineConfig } from "vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { nitro } from "nitro/vite";

export default defineConfig({
  server: {
    port: 3000,
    warmup: {
      clientFiles: ["./src/router.tsx", "./src/routes/**/*.tsx"],
      ssrFiles: ["./src/router.tsx", "./src/routes/**/*.tsx"],
    },
    watch: {
      usePolling: true,
      interval: 1000,
      binaryInterval: 2000,
      ignored: [
        "**/node_modules/**",
        "**/.git/**",
        "**/.output/**",
        "**/.tanstack/**",
        "**/dist/**",
        "**/.vite/**",
      ],
    },
  },
  resolve: {
    tsconfigPaths: true,
  },
  plugins: [tanstackStart(), viteReact(), tailwindcss(), nitro()],
});
