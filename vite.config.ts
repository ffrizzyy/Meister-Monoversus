import { defineConfig } from "vitest/config";
import { fileURLToPath, URL } from "node:url";

export default defineConfig({
  base: "./",
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
  build: {
    target: "es2022",
    assetsInlineLimit: 0,
    chunkSizeWarningLimit: 1500,
  },
  test: {
    environment: "node",
    include: ["tests/**/*.test.ts"],
    coverage: {
      provider: "v8",
      reporter: ["text", "json-summary"],
      include: ["src/core/**/*.ts", "src/combat/**/*.ts", "src/roster/**/*.ts", "src/enemies/**/*.ts", "src/progression/**/*.ts", "src/bosses/**/*.ts", "src/campaign/**/*.ts"],
      exclude: ["src/**/phaser/**", "src/**/*.types.ts"],
    },
  },
});
