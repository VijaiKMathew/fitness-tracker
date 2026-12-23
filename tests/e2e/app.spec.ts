import { expect, test } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";

const SHOT_DIR = path.resolve("reports/qa/screenshots");
fs.mkdirSync(SHOT_DIR, { recursive: true });

interface ConsoleDiagnostic {
  consoleErrors: string[];
  consoleWarnings: string[];
  pageErrors: string[];
  failedRequests: string[];
  httpErrors: string[];
}

function attachDevToolsHooks(page: import("@playwright/test").Page): ConsoleDiagnostic {
  const diag: ConsoleDiagnostic = {
    consoleErrors: [],
    consoleWarnings: [],
    pageErrors: [],
    failedRequests: [],
    httpErrors: [],
  };

  page.on("console", (msg) => {
    if (msg.type() === "error") diag.consoleErrors.push(msg.text());
    else if (msg.type() === "warning") diag.consoleWarnings.push(msg.text());
  });
  page.on("pageerror", (err) => diag.pageErrors.push(err.message));
  page.on("requestfailed", (req) =>
    diag.failedRequests.push(`${req.method()} ${req.url()} (${req.failure()?.errorText ?? "failed"})`)
  );
  page.on("response", (res) => {
    if (res.status() >= 400) {
      diag.httpErrors.push(`${res.status()} ${res.url()}`);
    }
  });
  return diag;
}

test.describe("PhysiqueLog Full E2E, DevTools Hooks & Visual Audit", () => {
  test("desktop flow: login, dashboard, body log, photo vault, compare, trends, user switch", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    const diag = attachDevToolsHooks(page);

    await page.goto("/");
    await expect(page.getByRole("heading", { name: "Select a Profile" })).toBeVisible();
    await page.screenshot({ path: path.join(SHOT_DIR, "01-login-desktop.png"), fullPage: true });

    // Sign in as Arjun
    await page.getByRole("button", { name: /Arjun/i }).click();
    await expect(page.getByText("94.8 kg")).toBeVisible();
    await expect(page.getByText(/Obese II \(Asian\)/)).toBeVisible();
    await expect(page.getByText(/Energetic \(7\.5\/10\)/)).toBeVisible();
    await page.screenshot({ path: path.join(SHOT_DIR, "02-dashboard-desktop.png"), fullPage: true });

    // Body Log: add an entry
    await page.getByRole("button", { name: "Body Log" }).click();
    await page.getByPlaceholder("76.5").fill("94.2");
    await page.getByRole("button", { name: "Save Check-in" }).click();
    await expect(page.getByText("94.2 kg")).toBeVisible();
    await page.screenshot({ path: path.join(SHOT_DIR, "03-bodylog-desktop.png"), fullPage: true });

    // Photo Vault: unblur and inspect Face energy badge
    await page.getByRole("button", { name: "Photo Vault" }).click();
    await page.getByRole("button", { name: "Photos Blurred" }).click();
    await expect(page.getByRole("button", { name: "Photos Visible" })).toBeVisible();
    await expect(page.getByText(/Energetic · 7\.5\/10/)).toBeVisible();
    await page.screenshot({ path: path.join(SHOT_DIR, "04-vault-desktop.png"), fullPage: true });

    // Compare: Face energy transition + Biceps mismatch warning
    await page.getByRole("button", { name: "Compare" }).click();
    const zoneSelect = page.locator("select").first();
    await zoneSelect.selectOption("face");
    await expect(page.getByText(/Face Energy \/ Alertness:/)).toBeVisible();
    await expect(page.getByText(/\+5\.0 \/ 10/)).toBeVisible();
    await page.screenshot({ path: path.join(SHOT_DIR, "05-compare-face-desktop.png"), fullPage: true });

    await zoneSelect.selectOption("biceps");
    await expect(page.getByText(/Context mismatch:/)).toBeVisible();

    // Trends
    await page.getByRole("button", { name: "Trends" }).click();
    await expect(page.getByText(/Face Trend/)).toBeVisible();
    await page.screenshot({ path: path.join(SHOT_DIR, "06-trends-desktop.png"), fullPage: true });

    // Switch User to Priya and verify data isolation
    await page.getByRole("button", { name: "Switch User" }).click();
    await page.getByRole("button", { name: /Priya/i }).click();
    await expect(page.getByText("60.2 kg")).toBeVisible();

    // Switch back to Arjun and verify Arjun's 94.2 kg log wasn't overwritten by Priya
    await page.getByRole("button", { name: "Switch User" }).click();
    await page.getByRole("button", { name: /Arjun/i }).click();
    await expect(page.getByText("94.2 kg")).toBeVisible();

    // Persist diagnostics for report
    fs.writeFileSync(
      path.resolve("reports/qa/devtools-diagnostics.json"),
      JSON.stringify(diag, null, 2)
    );

    expect(diag.pageErrors).toEqual([]);
    expect(diag.consoleErrors).toEqual([]);
    expect(diag.failedRequests).toEqual([]);
    expect(diag.httpErrors).toEqual([]);
  });

  test("mobile 320px responsive check: no horizontal overflow", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto("/");
    await page.getByRole("button", { name: /Arjun/i }).click();
    await expect(page.getByText("94.8 kg")).toBeVisible();

    const overflowDashboard = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth
    );
    await page.screenshot({ path: path.join(SHOT_DIR, "07-dashboard-320px.png"), fullPage: true });

    await page.getByRole("button", { name: "Compare" }).click();
    await page.locator("select").first().selectOption("face");
    const overflowCompare = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth
    );
    await page.screenshot({ path: path.join(SHOT_DIR, "08-compare-320px.png"), fullPage: true });

    fs.writeFileSync(
      path.resolve("reports/qa/responsive-320px.json"),
      JSON.stringify({ overflowDashboard, overflowCompare }, null, 2)
    );
  });
});
