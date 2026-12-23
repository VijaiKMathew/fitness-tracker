import { defineConfig } from "@playwright/test";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const port = Number(process.env.E2E_PORT ?? 5199);
const apiPort = Number(process.env.E2E_API_PORT ?? 8799);
// Tests never touch real data: a fresh folder for every run.
const dataDir = process.env.E2E_DATA_DIR ?? fs.mkdtempSync(path.join(os.tmpdir(), "physiquelog-e2e-"));
process.env.E2E_DATA_DIR = dataDir;

export default defineConfig({
  testDir: "./tests/e2e",
  workers: 1,
  reporter: [["list"]],
  use: {
    baseURL: `http://127.0.0.1:${port}`,
    channel: "chrome",
    // A synthetic camera, so capture can be tested without hardware.
    launchOptions: { args: ["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream"] },
  },
  webServer: [
    {
      command: `uv run --python 3.12 --with-requirements requirements.txt uvicorn app.main:app --port ${apiPort}`,
      cwd: "apps/api",
      url: `http://127.0.0.1:${apiPort}/api/health`,
      // Nothing listens on the model port, which is the "AI is off" case.
      env: { DATA_DIR: dataDir, ML_URL: "http://127.0.0.1:9" },
      reuseExistingServer: false,
    },
    {
      command: `npm run dev -- --host 127.0.0.1 --port ${port} --strictPort`,
      url: `http://127.0.0.1:${port}`,
      env: { API_PORT: String(apiPort) },
      reuseExistingServer: false,
    },
  ],
});
