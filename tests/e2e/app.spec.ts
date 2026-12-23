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
    await expect(page.getByText("94.8 kg", { exact: true })).toBeVisible();
    await expect(page.getByText(/Obese II \(Asian\)/)).toBeVisible();
    await expect(page.getByText(/Energetic \(7\.5\/10\)/)).toBeVisible();
    await page.screenshot({ path: path.join(SHOT_DIR, "02-dashboard-desktop.png"), fullPage: true });

    // Body Log: add an entry
    await page.getByRole("button", { name: "Body Log" }).click();
    await page.getByPlaceholder("76.5").fill("94.2");
    await page.getByRole("button", { name: "Save Check-in" }).click();
    await expect(page.getByText("94.2 kg", { exact: true })).toBeVisible();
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
    await expect(page.getByText("60.2 kg", { exact: true })).toBeVisible();

    // Switch back to Arjun and verify Arjun's 94.2 kg log wasn't overwritten by Priya
    await page.getByRole("button", { name: "Switch User" }).click();
    await page.getByRole("button", { name: /Arjun/i }).click();
    await expect(page.getByText("94.2 kg", { exact: true })).toBeVisible();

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
    await expect(page.getByText("94.8 kg", { exact: true })).toBeVisible();

    const overflowDashboard = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth
    );
    await page.screenshot({ path: path.join(SHOT_DIR, "07-dashboard-320px.png"), fullPage: true });

    for (const tab of ["Body Log", "Photo Vault", "Trends"]) {
      await page.getByRole("button", { name: tab }).click();
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth),
        `${tab} overflows at 320px`
      ).toBe(false);
    }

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
    expect({ overflowDashboard, overflowCompare }).toEqual({
      overflowDashboard: false,
      overflowCompare: false,
    });
  });
});

test.describe("P1.1 data safety", () => {
  const signIn = async (page: import("@playwright/test").Page, name: RegExp) => {
    await page.goto("/");
    await page.getByRole("button", { name }).click();
  };
  const importFile = (page: import("@playwright/test").Page, file: string | Buffer) =>
    page.locator('input[accept="application/json"]').setInputFiles(
      typeof file === "string"
        ? file
        : { name: "backup.json", mimeType: "application/json", buffer: file }
    );

  test("a backup restores every photo in a clean browser", async ({ page, browser }, info) => {
    await signIn(page, /Arjun/i);
    const [download] = await Promise.all([
      page.waitForEvent("download"),
      page.getByRole("button", { name: "Export JSON" }).click(),
    ]);
    const backup = info.outputPath("backup.json");
    await download.saveAs(backup);

    const context = await browser.newContext();
    const fresh = await context.newPage();
    await fresh.goto(page.url());
    await fresh.getByLabel("Display Name").fill("Restore");
    await fresh.getByRole("button", { name: /Create & Sign In/ }).click();
    fresh.on("dialog", (d) => d.accept());
    await importFile(fresh, backup);
    await fresh.getByRole("button", { name: "Photo Vault" }).click();
    await expect(fresh.getByRole("heading", { name: "Saved Check-ins (6)" })).toBeVisible();
    await expect
      .poll(() =>
        fresh.locator("img.photo-thumb").evaluateAll(
          (imgs) => imgs.filter((i) => (i as HTMLImageElement).naturalWidth > 0).length
        )
      )
      .toBe(6);

    // Restored photos have their own ids, so deleting one keeps the demo profile intact.
    await fresh.getByRole("button", { name: "Delete photo" }).first().click();
    await expect(fresh.getByRole("heading", { name: "Saved Check-ins (5)" })).toBeVisible();
    await context.close();
  });

  test("a bad file changes nothing", async ({ page }) => {
    await signIn(page, /Arjun/i);
    let message = "";
    page.on("dialog", (d) => {
      message = d.message();
      return d.accept();
    });
    await importFile(
      page,
      Buffer.from(JSON.stringify({ version: 1, bodyEntries: [{ junk: true }] }))
    );
    await expect.poll(() => message).toContain("Nothing was changed");
    await expect(page.getByText("94.8 kg", { exact: true })).toBeVisible();
  });

  test("cancelling a delete keeps the entry", async ({ page }) => {
    await signIn(page, /Arjun/i);
    await page.getByRole("button", { name: "Body Log" }).click();
    await page.getByRole("button", { name: "Delete entry" }).first().click(); // dismissed by default
    await expect(page.getByRole("heading", { name: "History (5)" })).toBeVisible();
  });

  test("untouched sliders save as not rated; 5 can be chosen by keyboard", async ({ page }) => {
    await signIn(page, /Arjun/i);
    await page.getByRole("button", { name: "Photo Vault" }).click();
    const png = Buffer.from(
      "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
      "base64"
    );
    await page
      .locator('input[accept="image/*"]')
      .setInputFiles({ name: "a.png", mimeType: "image/png", buffer: png });
    await page.getByRole("button", { name: "Save Photo Check-in" }).click();
    await expect(page.locator(".badge", { hasText: /^Not rated$/ })).toBeVisible();

    await page.getByRole("button", { name: "Rate Six-Pack Definition as 5" }).press("Enter");
    await expect(page.getByRole("button", { name: "Clear Six-Pack Definition rating" })).toBeVisible();
  });

  test("retrying the demo seed keeps the user's own profile", async ({ page }) => {
    await page.goto("/");
    await page.getByLabel("Display Name").fill("Mine");
    await page.getByRole("button", { name: /Create & Sign In/ }).click();
    await page.getByRole("button", { name: "Switch User" }).click();
    await page.evaluate(() => localStorage.removeItem("physiquelog_seeded_v1"));
    await page.reload();
    await expect(page.getByRole("button", { name: /Mine/ })).toBeVisible();
  });

  test("importing an old backup over existing data keeps its photos and habits", async ({ page }) => {
    await signIn(page, /Arjun/i);
    await page.getByRole("button", { name: "Drank Water" }).click();
    const [download] = await Promise.all([
      page.waitForEvent("download"),
      page.getByRole("button", { name: "Export JSON" }).click(),
    ]);
    const bundle = JSON.parse(fs.readFileSync(await download.path(), "utf8"));
    bundle.version = 1;
    delete bundle.images;
    delete bundle.habits;

    let asked = "";
    page.on("dialog", (d) => {
      asked = d.message();
      return d.accept();
    });
    await importFile(page, Buffer.from(JSON.stringify(bundle)));
    await expect.poll(() => asked).toContain("Replace this profile");
    await page.reload();
    await expect(page.getByRole("button", { name: /✓ Drank Water/ })).toBeVisible();
    await page.getByRole("button", { name: "Photo Vault" }).click();
    await expect
      .poll(() =>
        page.locator("img.photo-thumb").evaluateAll(
          (imgs) => imgs.filter((i) => (i as HTMLImageElement).naturalWidth > 0).length
        )
      )
      .toBe(6);
  });
});
