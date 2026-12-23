// Records a captioned tour of PhysiqueLog with the built-in demo profile.
//   node scripts/record-demo.mjs   ->  demo/physiquelog-demo.mp4
// Needs Google Chrome and ffmpeg. No API, account or real data is used.
import { chromium } from "@playwright/test";
import { execFileSync, spawn } from "node:child_process";
import fs from "node:fs";

const PORT = 5310;
const URL = `http://127.0.0.1:${PORT}`;
const SIZE = { width: 1280, height: 720 };
const WEBM = "demo/physiquelog-demo.webm";
const MP4 = "demo/physiquelog-demo.mp4";
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

const server = spawn(
  "node_modules/.bin/vite",
  ["--host", "127.0.0.1", "--port", String(PORT), "--strictPort"],
  { stdio: "ignore" }
);

async function ready() {
  for (let i = 0; i < 50; i++) {
    await wait(200);
    if (server.exitCode !== null) throw new Error(`Port ${PORT} is busy.`);
    if (await fetch(URL).then((r) => r.ok, () => false)) return;
  }
  throw new Error("The dev server did not start.");
}

let browser;
try {
  await ready();
  fs.mkdirSync("demo", { recursive: true });
  browser = await chromium.launch({ channel: "chrome" });
  const page = await browser.newPage({ viewport: SIZE });
  page.setDefaultTimeout(8000);
  await page.goto(URL);
  await page.getByRole("button", { name: /Arjun/ }).waitFor();

  let overlay;
  const caption = async (text, hold = 2500) => {
    await overlay?.dispose();
    overlay = await page.screencast.showOverlay(
      `<div style="position:fixed;left:0;right:0;bottom:28px;display:flex;justify-content:center">
         <div style="background:#1a1a18;color:#fff;padding:14px 24px;border-radius:10px;
                     font:600 24px system-ui">${text}</div>
       </div>`
    );
    await wait(hold);
  };
  const nav = async (name) => {
    await overlay?.dispose(); // never carry a caption over to the next screen
    overlay = undefined;
    await page.getByRole("navigation", { name: "Primary navigation" }).getByRole("button", { name }).click();
    await page.evaluate(() => window.scrollTo(0, 0));
    await wait(700);
  };
  // Click highlighting also delays wheel and slider steps, so it is off for those.
  const highlightClicks = () =>
    page.screencast.showActions({
      duration: 500,
      style: { title: "display:none", highlight: "outline:3px solid #9a3412" },
    });
  const scroll = async (distance, steps = 30) => {
    await page.screencast.hideActions();
    for (let i = 0; i < steps; i++) {
      await page.mouse.wheel(0, distance / steps);
      await wait(45);
    }
    await highlightClicks();
    await wait(1200);
  };
  const slide = async (from, to) => {
    const step = from < to ? 3 : -3;
    for (let v = from; step > 0 ? v <= to : v >= to; v += step) {
      await page.locator("#cmp-slider").fill(String(v));
      await wait(90);
    }
  };

  // Show a moving pointer and an outline on clicks, without Playwright's action titles.
  await page.screencast.start({ path: WEBM, size: SIZE });
  await highlightClicks();

  await caption("PhysiqueLog: private progress tracking on your own computer", 3500);
  await page.getByRole("button", { name: /Arjun/ }).click();
  await caption("Today: one small next step, no guilt", 2500);
  await page.getByRole("button", { name: "Walked 10 min" }).click();
  await caption("Tick any tiny win. Rest days count too.", 2500);
  await scroll(550);

  await nav("Log");
  await caption("Log weight, measurements and context in seconds", 1500);
  await page.getByLabel("Weight (kg) *").fill("");
  await page.getByLabel("Weight (kg) *").pressSequentially("94.2", { delay: 180 });
  await page.getByLabel("Waist (cm)").pressSequentially("101.5", { delay: 180 });
  await page.getByRole("button", { name: "Low Sleep" }).click();
  await page.getByRole("button", { name: "Save Check-in" }).click();
  await wait(2000);

  await nav("Trends");
  await caption("A smoothed trend, not daily noise", 3500);
  await scroll(650);
  await caption("Photo scores per zone. Estimates, not medical results.", 2000);
  await scroll(650);

  await nav("Compare");
  await page.getByLabel("Zone").selectOption("face");
  await page.getByRole("button", { name: "Photos Blurred" }).click();
  await caption("Before and after. Photos stay blurred until you reveal them.", 1500);
  // Zoom out so the whole photo and its slider fit above the caption.
  await page.evaluate(() => (document.documentElement.style.zoom = "0.65"));
  await scroll(140);
  await page.screencast.hideActions();
  await slide(50, 92);
  await slide(92, 8);
  await slide(8, 50);
  await wait(800);
  await highlightClicks();
  await page.getByLabel("Mode").selectOption("side_by_side");
  await caption("Side by side, with date and body numbers (demo placeholder images)", 4000);

  await page.evaluate(() => (document.documentElement.style.zoom = ""));

  await nav("Capture");
  await caption("Line up each photo the same way: camera overlay or upload", 2500);
  await scroll(500);

  await page.evaluate(() => window.scrollTo(0, 0));
  await page.getByRole("button", { name: "Settings" }).click();
  await caption("Calm modes and a backup file: your data stays with you", 3000);
  await scroll(400);
  await page.getByRole("button", { name: "Close" }).click();
  await caption("PhysiqueLog: small steps, honest progress", 3000);

  await page.screencast.stop();
  await browser.close();
  execFileSync("ffmpeg", [
    "-y", "-loglevel", "error", "-i", WEBM,
    "-c:v", "libx264", "-crf", "24", "-pix_fmt", "yuv420p", "-movflags", "+faststart",
    MP4,
  ]);
  fs.rmSync(WEBM);
  console.log(`Saved ${MP4}`);
} catch (error) {
  const page = browser?.contexts()[0]?.pages()[0];
  await page?.screenshot({ path: "demo/failure.png" }).catch(() => {});
  throw error;
} finally {
  await browser?.close();
  server.kill();
}
