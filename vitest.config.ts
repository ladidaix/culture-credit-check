import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import path from "node:path";

export default defineConfig({
  plugins: [react()],
  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: ["./src/test/setup.ts"],
    include: ["src/**/*.{test,spec}.{ts,tsx}"],
    // No test imports the full corpus anymore (scripts/verify-corpus.mjs
    // reconciles it in plain Node after Vitest). Two workers keep jsdom
    // environments from crowding each other on small machines.
    testTimeout: 30_000,
    maxWorkers: 2,
  },
  resolve: {
    alias: { "@": path.resolve(__dirname, "./src") },
  },
});
