import { defineConfig } from "@playwright/test";

// A separate port from `npm run dev`, so tests never run against another checkout.
const PORT = Number(process.env.E2E_PORT ?? 5199);

export default defineConfig({
  testDir: "./tests/e2e",
  timeout: 30_000,
  use: {
    baseURL: `http://127.0.0.1:${PORT}`,
    channel: "chrome",
    headless: true,
  },
  webServer: {
    command: `npm run dev -- --host 127.0.0.1 --port ${PORT} --strictPort`,
    url: `http://127.0.0.1:${PORT}`,
    reuseExistingServer: false,
  },
  reporter: [["list"], ["json", { outputFile: "reports/qa/playwright-results.json" }]],
});
