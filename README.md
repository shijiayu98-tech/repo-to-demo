# Repo to Demo

[![Browser tests](https://github.com/shijiayu98-tech/repo-to-demo/actions/workflows/test.yml/badge.svg?branch=main)](https://github.com/shijiayu98-tech/repo-to-demo/actions/workflows/test.yml) · [简体中文](README.zh-CN.md) · [SKILL.md](skills/repo-to-demo/SKILL.md) · [MIT](LICENSE)

Turn a local browser flow into a captioned 1080p product demo and a size-limited README GIF. The camera follows controls and holds the frame for nearby actions.

![Orbit · Product](demo.gif)

## Install the skill

```sh
npx skills add shijiayu98-tech/repo-to-demo --skill repo-to-demo
```

> $repo-to-demo Record adding a task, marking it done and checking it after reload. Keep the GIF under 1 MiB.

## Try v1.0

Start in the repository root with Node.js 20+. Install FFmpeg with libx264 and GIF support or set `FFMPEG` to its path. Set `BROWSER_CHANNEL=chrome` to use installed Chrome instead of downloading Chromium.

```sh
cd skills/repo-to-demo
npm ci --ignore-scripts
npx playwright install chromium
npm test
npm start
node scripts/run.mjs sample - out/goal --goal 'Add "Ship notes", mark it done and refresh'
```

The built-in English and Chinese planner supports a single add form, task completion in a list, a named click with an expected result and a heading tour. Try `Add "Notes" and refresh`, `Click "Save" and expect "Saved"` or `Tour the page`. For complex requests the host agent reads the app and writes the plan. The standalone runner uses no AI key and rejects unsupported goals.

## Record and export

```sh
node scripts/run.mjs sample examples/launch.json out/tutorial --style tutorial --height 1080 --gif-kb 1024
node scripts/run.mjs http://localhost:3000 steps.json out/product --preflight
```

- The default `product` style frames footage against a gradient. Use `minimal` for full-screen footage or `tutorial` for a highlighted pointer.
- The camera adapts to control size and travel distance. Nearby actions can share framing. Set `caption`, `zoom` (1–2) and `holdMs` (250–8000, default 950) per shot.
- The sample rehearses automatically. Use `--preflight` on repeatable local flows only. It performs every action once before filming. Failures stop capture and produce `preflight.json` and a failure screenshot.
- Silent MP4 defaults to 1920×1080 at 24 fps. Use `--height 720` for 720p. The 1280×720 CSS layout is captured at 1.5× density for 1080p. Camera movement is rendered over browser frames captured at roughly 12 fps.
- GIF defaults to 2048 KiB maximum. Encoding retries with lower dimensions, frame rate and palette size. If the budget is still too tight, the command fails and keeps the MP4.

Open `out/demo.mp4` or `out/demo.gif`. Find `thumbnail.png`, reusable `storyboard.json`, `render.json` and `subtitles.srt` alongside them. Captions are burned in.

## Shared plans

Replace the loopback URL, selectors and expected text for your app. Both projects replay [launch.json](skills/repo-to-demo/examples/launch.json).

```sh
node scripts/run.mjs sample examples/launch.json out/launch
node scripts/run.mjs http://127.0.0.1:3000 steps.json out/custom
```

Supply a JSON array of 1–50 steps or `{"version":"1.0","steps":[...]}`.

| Action | Fields |
| --- | --- |
| `click`, `hover`, `scroll`, `waitFor`, `expectVisible` | Use `selector` to target the control. Scroll brings it into view. Wait checks visibility. |
| `fill`, `press`, `select`, `drag` | Use `selector` plus `value` for text, key, option value or drop selector. |
| `reload`, `expectURL` | Reload takes no arguments. Supply a path or local URL in `value` for URL assertions. |
| `expect` | Use `selector` and `text`. **v1 defaults to exact text** after whitespace normalization. Set `"match":"contains"` for legacy substring behavior. |

Use trusted loopback apps and synthetic data. Ordinary external HTTP requests are blocked in the browser. Local servers can still call real services. Each run uses fresh browser storage but may share backend state. Use new output directories and review plans, screenshots and logs before sharing.

[Vibe Check](https://github.com/shijiayu98-tech/vibe-check) · Replay the same JSON in the companion skill.
