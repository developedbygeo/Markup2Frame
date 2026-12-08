import { defineConfig } from "vitest/config";

// One root config; each package is its own project so it can add a local
// vitest.config.ts later (jsdom for the app, browser mode for the extractor).
export default defineConfig({
  test: {
    projects: ["packages/*"],
  },
});
