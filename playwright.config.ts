import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "./e2e", fullyParallel: true,
  use: { baseURL: "http://localhost:3017", browserName: "chromium", headless: true },
  webServer: { command: "npm run start -- --port 3017", url: "http://localhost:3017", reuseExistingServer: false, timeout: 120000 },
});
