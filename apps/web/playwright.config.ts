import { defineConfig, devices } from "@playwright/test";

const url = "http://127.0.0.1:3100";

export default defineConfig({
  testDir: "./tests/e2e",
  use: { baseURL: url },
  webServer: {
    command: "pnpm start --hostname 127.0.0.1 --port 3100",
    url: `${url}/health`,
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
});
