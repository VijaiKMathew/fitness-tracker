import { expect, test, type Page } from "@playwright/test";
import fs from "node:fs";

const nav = (page: Page, name: string) =>
  page.getByRole("navigation", { name: "Primary navigation" }).getByRole("button", { name }).click();
const signIn = async (page: Page, name: RegExp) => {
  await page.goto("/");
  await page.getByRole("button", { name }).click();
  await expect(page.getByRole("heading", { name: "Non-Zero Day Check-in" })).toBeVisible();
};
const settings = async (page: Page) => page.getByRole("button", { name: "Settings" }).click();
const closeSettings = (page: Page) => page.getByRole("button", { name: "Close", exact: true }).click();
const loadedImages = (page: Page) =>
  page
    .locator("img.photo-thumb")
    .evaluateAll((imgs) => imgs.filter((i) => (i as HTMLImageElement).naturalWidth > 0).length);

/** A real photo-sized PNG drawn in the page. */
async function png(page: Page) {
  const url = await page.evaluate(() => {
    const c = document.createElement("canvas");
    c.width = 400;
    c.height = 500;
    const g = c.getContext("2d")!;
    for (let i = 0; i < 40; i++) {
      g.fillStyle = `hsl(${i * 40},60%,${30 + (i % 5) * 10}%)`;
      g.fillRect((i * 37) % 360, (i * 53) % 460, 60, 60);
    }
    return c.toDataURL("image/png");
  });
  return { name: "a.png", mimeType: "image/png", buffer: Buffer.from(url.split(",")[1], "base64") };
}

async function addPhoto(page: Page, date: string) {
  await nav(page, "Capture");
  await page.getByLabel("Date", { exact: true }).first().fill(date);
  await page.getByLabel("Photo file").setInputFiles(await png(page));
  await page.getByRole("button", { name: "Save Photo Check-in" }).click();
  await expect(page.getByText("Saved your Abs check-in.")).toBeVisible();
}

function watch(page: Page) {
  const problems: string[] = [];
  page.on("pageerror", (e) => problems.push(e.message));
  page.on("console", (m) => m.type() === "error" && problems.push(m.text()));
  page.on("response", (r) => r.status() >= 400 && problems.push(`${r.status()} ${r.url()}`));
  return problems;
}

const overflow = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);

test.describe("demo mode", () => {
  test("every section works and profiles stay separate", async ({ page }) => {
    const problems = watch(page);
    await signIn(page, /Arjun/);
    await expect(page.getByText(/1 of 8 reached/)).toBeVisible();
    await nav(page, "Trends");
    await expect(page.getByText("94.8 kg", { exact: true })).toBeVisible();
    await expect(page.getByText(/Obese II \(Asian\)/)).toBeVisible();
    await expect(page.getByText(/Energetic \(7\.5\/10\)/)).toBeVisible();
    await expect(page.getByText(/Face Trend/)).toBeVisible();

    await nav(page, "Log");
    await page.getByLabel("Weight (kg) *").fill("94.2");
    await page.getByRole("button", { name: "Bloated" }).click();
    await page.getByRole("button", { name: "Save Check-in" }).click();
    await expect(page.getByText("94.2 kg", { exact: true })).toBeVisible();
    await page.getByRole("button", { name: /^Edit entry/ }).first().click();
    await page.getByLabel("Weight (kg) *").fill("94.1");
    await page.getByRole("button", { name: "Save changes" }).click();
    await expect(page.getByText("94.1 kg", { exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Delete entry" }).first().click(); // dismissed by default
    await expect(page.getByRole("heading", { name: "History (6)" })).toBeVisible();

    await nav(page, "Vault");
    await expect(page.getByRole("heading", { name: "Saved Check-ins (6)" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Suggest score" })).toHaveCount(0);

    await nav(page, "Compare");
    await page.getByLabel("Zone").selectOption("face");
    await expect(page.getByText(/\+5\.0 \/ 10/)).toBeVisible();
    await page.getByLabel("Mode").selectOption("side_by_side");
    await expect(page.getByText(/After · .* kg/)).toBeVisible();
    await page.getByLabel("Zone").selectOption("biceps");
    await expect(page.getByText(/Context mismatch:/)).toBeVisible();

    await page.getByRole("button", { name: "Switch User" }).click();
    await page.getByRole("button", { name: /Priya/ }).click();
    await nav(page, "Trends");
    await expect(page.getByText("60.2 kg", { exact: true })).toBeVisible();
    expect(problems).toEqual([]);
  });

  test("a backup restores every photo in a clean browser", async ({ page, browser }, info) => {
    await signIn(page, /Arjun/);
    await settings(page);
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
    await settings(fresh);
    await fresh.getByLabel(/Import a backup file/).setInputFiles(backup);
    await closeSettings(fresh);
    await nav(fresh, "Vault");
    await expect(fresh.getByRole("heading", { name: "Saved Check-ins (6)" })).toBeVisible();
    await expect.poll(() => loadedImages(fresh)).toBe(6);
    await context.close();
  });

  test("a bad file changes nothing", async ({ page }) => {
    await signIn(page, /Arjun/);
    let message = "";
    page.on("dialog", (d) => {
      message = d.message();
      return d.accept();
    });
    await settings(page);
    await page.getByLabel(/Import a backup file/).setInputFiles({
      name: "bad.json",
      mimeType: "application/json",
      buffer: Buffer.from(JSON.stringify({ version: 1, bodyEntries: [{ junk: true }] })),
    });
    await expect.poll(() => message).toContain("Nothing was changed");
  });

  test("an old backup over existing data keeps photos and habits", async ({ page }) => {
    await signIn(page, /Arjun/);
    await page.getByRole("button", { name: "Drank Water" }).click();
    await expect(page.getByRole("button", { name: "Drank Water", pressed: true })).toBeVisible();
    await settings(page);
    const [download] = await Promise.all([
      page.waitForEvent("download"),
      page.getByRole("button", { name: "Export JSON" }).click(),
    ]);
    const bundle = JSON.parse(fs.readFileSync(await download.path(), "utf8"));
    bundle.version = 1;
    delete bundle.images;
    delete bundle.habits;
    page.on("dialog", (d) => d.accept());
    await page.getByLabel(/Import a backup file/).setInputFiles({
      name: "old.json",
      mimeType: "application/json",
      buffer: Buffer.from(JSON.stringify(bundle)),
    });
    await page.waitForTimeout(500);
    await page.reload();
    await expect(page.getByRole("button", { name: "Drank Water", pressed: true })).toBeVisible();
    await nav(page, "Vault");
    await expect.poll(() => loadedImages(page)).toBe(6);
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

  test("unrated by default, ratings by keyboard, calm modes and timelapse", async ({ page }) => {
    await signIn(page, /Arjun/);
    await addPhoto(page, "2026-12-23");
    await nav(page, "Vault");
    await expect(page.locator(".badge", { hasText: /^Not rated$/ })).toBeVisible();
    await page.getByRole("button", { name: "Rate", exact: true }).first().click();
    await page.getByRole("button", { name: "Rate Six-Pack Definition as 5" }).press("Enter");
    await expect(page.getByRole("button", { name: "Clear Six-Pack Definition rating" })).toBeVisible();

    await nav(page, "Compare");
    await page.getByLabel("Seconds per photo").selectOption("0.3");
    await page.getByRole("button", { name: "Create timelapse" }).click();
    await expect(page.getByRole("link", { name: "Download WebM" })).toBeVisible();

    await settings(page);
    await page.getByLabel(/Photo-only mode/).check();
    await page.getByLabel("Hide weight and BMI").check();
    await page.getByRole("button", { name: "Save settings" }).click();
    await expect(page.getByText("Saved.", { exact: true })).toBeVisible();
    await page.keyboard.press("Escape");
    await nav(page, "Today");
    await expect(page.getByText("Trend weight")).toHaveCount(0);
    await nav(page, "Trends");
    await expect(page.getByText(/Photo-only mode is on/)).toBeVisible();
    await expect(page.getByText("Latest Weight")).toHaveCount(0);
  });

  test("camera denied falls back to file upload", async ({ page }) => {
    await page.addInitScript(() => {
      navigator.mediaDevices.getUserMedia = () => Promise.reject(new DOMException("no", "NotAllowedError"));
    });
    await signIn(page, /Arjun/);
    await nav(page, "Capture");
    await page.getByRole("button", { name: "Use camera" }).click();
    await expect(page.getByText(/permission denied/)).toBeVisible();
    await expect(page.getByLabel("Photo file")).toBeVisible();
  });

  test("no horizontal overflow at 320px in any section", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto("/");
    expect(await overflow(page), "sign-in").toBeLessThanOrEqual(0);
    await signIn(page, /Arjun/);
    for (const section of ["Today", "Capture", "Compare", "Vault", "Log", "Trends"]) {
      await nav(page, section);
      await expect(page.locator("main .card").first()).toBeVisible();
      expect(await overflow(page), section).toBeLessThanOrEqual(0);
    }
    await settings(page);
    const drawer = page.getByRole("dialog");
    expect(await drawer.evaluate((d) => d.scrollWidth - d.clientWidth), "settings").toBeLessThanOrEqual(0);
  });
});

test.describe("account mode", () => {
  const password = "test-pass-123";
  const register = async (page: Page, email: string) => {
    await page.goto("/");
    await page.getByRole("button", { name: /New here/ }).click();
    await page.getByLabel("Email").fill(email);
    await page.getByLabel(/^Password/).fill(password);
    await page.getByRole("button", { name: "Create account", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Non-Zero Day Check-in" })).toBeVisible();
  };

  test("data lives on the server, survives reload and works with the AI off", async ({ page }) => {
    await register(page, "one@example.test");
    await addPhoto(page, "2026-12-01");
    await page.getByRole("button", { name: "Walked 10 min" }).count();
    await nav(page, "Log");
    await page.getByLabel("Weight (kg) *").fill("81.5");
    await page.getByRole("button", { name: "Save Check-in" }).click();
    await expect(page.getByText("81.5 kg", { exact: true })).toBeVisible();
    await page.reload();
    await nav(page, "Log");
    await expect(page.getByText("81.5 kg", { exact: true })).toBeVisible();
    await nav(page, "Vault");
    await expect.poll(() => loadedImages(page)).toBe(1);
    await page.getByRole("button", { name: "Suggest score" }).click();
    await expect(page.getByText("The local AI is not available right now.")).toBeVisible();
    expect(await page.evaluate(() => Object.keys(localStorage).filter((k) => k.includes("body")).join())).not.toContain("81.5");

    // A second account sees none of it.
    await page.getByRole("button", { name: "Sign out" }).click();
    await register(page, "two@example.test");
    await nav(page, "Vault");
    await expect(page.getByRole("heading", { name: "Saved Check-ins (0)" })).toBeVisible();
  });

  test("a browser profile imports twice without duplicates, then the account can be deleted", async ({ page }) => {
    await page.goto("/");
    await page.getByLabel("Display Name").fill("Old data");
    await page.getByRole("button", { name: /Create & Sign In/ }).click();
    await addPhoto(page, "2026-11-01");
    await addPhoto(page, "2026-11-15");
    await nav(page, "Log");
    await page.getByLabel("Weight (kg) *").fill("90");
    await page.getByRole("button", { name: "Save Check-in" }).click();
    await expect(page.getByRole("heading", { name: "History (1)" })).toBeVisible();
    await page.getByRole("button", { name: "Switch User" }).click();

    await register(page, "three@example.test");
    await settings(page);
    await page.getByRole("button", { name: "Import into account" }).click();
    await expect(page.getByText(/Added 1 body entries and 2 photos/)).toBeVisible();
    await page.getByRole("button", { name: "Import into account" }).click();
    await expect(page.getByText(/Added 0 body entries and 0 photos/)).toBeVisible();
    await closeSettings(page);
    await page.reload();
    await nav(page, "Vault");
    await expect(page.getByRole("heading", { name: "Saved Check-ins (2)" })).toBeVisible();
    await expect.poll(() => loadedImages(page)).toBe(2);

    page.on("dialog", (d) => d.accept());
    await settings(page);
    await page.getByLabel("Password", { exact: true }).fill(password);
    await page.getByRole("button", { name: "Delete my account" }).click();
    await expect(page.getByRole("heading", { name: "Sign in" })).toBeVisible();
  });
});

test.describe("capture studio", () => {
  test.use({ permissions: ["camera"] });

  test("camera photo with self-timer, then bulk import with crop", async ({ page }) => {
    await page.goto("/");
    await page.getByLabel("Display Name").fill("Studio");
    await page.getByRole("button", { name: /Create & Sign In/ }).click();
    await nav(page, "Capture");
    await page.getByRole("button", { name: "Use camera" }).click();
    await page.getByRole("button", { name: "Take photo" }).click();
    await expect(page.getByAltText("Selected photo preview")).toBeVisible({ timeout: 10_000 });
    await page.getByRole("button", { name: "Save Photo Check-in" }).click();
    await expect(page.getByText("Saved your Abs check-in.")).toBeVisible();

    await page.getByText("Bulk import older photos").click();
    const file = await png(page);
    await page.getByLabel("Choose several photos").setInputFiles([file, { ...file, name: "b.png" }]);
    await expect(page.getByLabel(/Baseline overlay/)).toBeVisible();
    await page.getByLabel("Zoom").fill("1.5");
    await page.getByRole("button", { name: "Save and next" }).click();
    await expect(page.getByText(/1 to go/)).toBeVisible();
    await page.getByRole("button", { name: "Skip" }).click();
    await nav(page, "Vault");
    await expect(page.getByRole("heading", { name: "Saved Check-ins (2)" })).toBeVisible();
    await expect.poll(() => loadedImages(page)).toBe(2);
  });

  test("an AI suggestion is shown beside yours and saved only on request", async ({ page }) => {
    await page.route("**/api/photos/*/suggest", (route) =>
      route.fulfill({
        json: { photoId: "x", model: "test-model", scores: { leanness: 8, bloating: 2, definition: 7, tightness: 6 } },
      })
    );
    await page.goto("/");
    await page.getByRole("button", { name: /New here/ }).click();
    await page.getByLabel("Email").fill("four@example.test");
    await page.getByLabel(/^Password/).fill("test-pass-123");
    await page.getByRole("button", { name: "Create account", exact: true }).click();
    await addPhoto(page, "2026-12-01");
    await nav(page, "Vault");
    await page.getByRole("button", { name: "Suggest score" }).click();
    await expect(page.getByText(/AI 8 · yours not rated/)).toBeVisible();
    await page.reload();
    await nav(page, "Vault");
    await expect(page.locator(".badge", { hasText: /^Not rated$/ })).toBeVisible();
    await page.getByRole("button", { name: "Suggest score" }).click();
    await page.getByRole("button", { name: "Use AI scores" }).click();
    await expect(page.getByText(/AI scores accepted/)).toBeVisible();
  });
});
