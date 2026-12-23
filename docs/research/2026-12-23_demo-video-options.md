# How to make a PhysiqueLog demo video

**Date:** 2026-12-23  
**Status:** Recorded on 2026-12-23 with the Playwright script below: about 70 seconds, 1280 × 720, 1.7 MB, captions, no sound.

## Recommendation

**Script the recording with Playwright**, which the project already uses.

- Free, and nothing new to install.
- Repeatable: run it again after the UI changes.
- Uses only the built-in demo profiles, so no real data appears.

If you want a more polished look with automatic zoom, record by hand with Screen Studio or Cap instead, using the same storyboard.

## Options

| Option | Cost (check before buying) | Good for | Weak point |
|---|---|---|---|
| Playwright script | Free | Repeatable, exact, private | Plain look; you write the captions in code |
| macOS `Shift + Command + 5` | Free | Fastest one-off | No zoom, basic trim only |
| [OBS Studio](https://obsproject.com/) | Free, open source | Voice and webcam | Zooms and edits are manual |
| [Cap](https://cap.so/) | Free for personal use; paid for commercial use | Zooms and backgrounds, open source | Licence limits on the free tier |
| [Screen Studio](https://screen.studio/) | About $9/month billed yearly, or $29 monthly | Polished automatic zoom | Paid to export; macOS only |

Sources for the prices and trade-offs: [Screen Studio](https://screen.studio/), [Screen Studio vs Cap](https://cursorclip.com/blog/screen-studio-vs-cap/), [open-source recorders](https://www.klipkap.pro/blog/open-source-screen-recorder). These are vendor and blog pages.

## What a good demo looks like

- **60 to 90 seconds.**
- Say what the app does within the first 10 seconds. No logo intro.
- Tell one story instead of touring every screen.
- Add captions, so it works with the sound off.

Sources: [Gartner Digital Markets](https://gcom.pdo.aws.gartner.com/en/digital-markets/insights/best-practices-for-software-demo-videos), [Supademo](https://supademo.com/blog/sales/demo-video/), [Descript](https://www.descript.com/blog/article/software-demo-videos). Advice varies; treat the numbers as rough.

## Storyboard (about 75 seconds)

Profile: **Arjun** (demo). Window: 1280 × 720.

| # | Screen | Action | Caption | Seconds |
|---|---|---|---|---|
| 1 | Sign-in, then Today | Open Arjun | "Private progress tracking on your own computer" | 8 |
| 2 | Today | Tick "Walked 10 min"; show the next milestone | "One small step a day. Rest days count." | 12 |
| 3 | Log | Enter a weight and one context chip, save | "Log in seconds" | 10 |
| 4 | Trends | Scroll the weight trend and zone charts | "A smoothed trend, not daily noise" | 15 |
| 5 | Compare | Zone "Face"; drag the wipe slider, then side by side | "See the change side by side" | 18 |
| 6 | Capture | Show the camera and upload choices | "Line up each photo the same way" | 7 |
| 7 | Settings | Show calm mode and backup | "Your data stays with you" | 5 |

Photos are blurred by default. Press **Photos Blurred** before scene 5.

## Steps: Playwright script

```bash
node scripts/record-demo.mjs
```

It starts its own dev server on port 5310, records the demo profile and writes `demo/physiquelog-demo.mp4`. It needs Google Chrome and `ffmpeg`. The `demo/` folder is ignored by Git.

- Change captions and scenes in [`scripts/record-demo.mjs`](../../scripts/record-demo.mjs).
- Playwright's click highlighting also delays every scroll and slider step, so the script turns it off for those.
- If a step fails, it saves `demo/failure.png`.
- The Capture scene shows the camera and upload buttons, not the ghost overlay itself.

## Steps: recording by hand

1. Run `npm run dev` and open the address it prints in a clean browser window.
2. Set the window to about 1280 × 720. Hide bookmarks and turn on Do Not Disturb.
3. Start the recorder, follow the storyboard, pause about 2 seconds on each screen.
4. Trim, add captions, export as MP4.

## Things to watch on this Mac and project

- **Captions:** the installed `ffmpeg` has no `drawtext` or `subtitles` filter. Put captions in the page with Playwright, or use a video editor.
- **Demo photos are drawn placeholders**, not real photographs. The comparison scene will look plain.
- **Camera scene:** an automated browser only has a test pattern. Record the ghost overlay by hand, or give Chrome a prepared clip with `--use-file-for-fake-video-capture`.
- **Account screens** need `npm run api`. Start it with a temporary `DATA_DIR` so no real data appears.
- **AI suggestions:** leave them out. The current prompt has no recorded test against a real model.

## Privacy and sharing

- Never use real body photos or a real account. The repository is public.
- Do not commit the video to Git or upload it to GitHub, including by dragging it into an issue or the README editor. Keep it local.

## Choices used, and open for change

- Plain Playwright recording. A hand recording would add automatic zoom.
- Captions only. A voiceover can be added later.
- Drawn placeholder photos. Swap in other images only if you may publish them.
- Kept on this computer only. Not uploaded anywhere.
