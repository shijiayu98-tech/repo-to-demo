# Repo to Demo

[![Browser tests](https://github.com/shijiayu98-tech/repo-to-demo/actions/workflows/test.yml/badge.svg?branch=main)](https://github.com/shijiayu98-tech/repo-to-demo/actions/workflows/test.yml) · [简体中文](README.zh-CN.md) · [SKILL.md](skills/repo-to-demo/SKILL.md) · [MIT](LICENSE)

**Record a feature in action.** The camera follows your clicks, zooms in on the active control, then pulls back to show the result. Export a silent MP4 and a looping README GIF.

![Orbit board with a moving camera and captions](demo.gif)

The bundled board records a real flow. Add a task, mark it complete, then reload to prove the change persisted.

## Install the agent skill

```sh
npx skills add shijiayu98-tech/repo-to-demo --skill repo-to-demo
```

> Record adding a task to my local board. Zoom in on the Add button, refresh to verify the task, then export a README GIF.

## Try the bundled board

Start in a checkout of this repository with Node.js 20+ and FFmpeg with libx264 and GIF encoding. Set `FFMPEG` to the executable path if needed. The sample needs no account or AI API key.

```sh
cd skills/repo-to-demo
npm ci --ignore-scripts
npx playwright install chromium
npm test
npm start
```

Open `out/demo.mp4` or `out/demo.gif`. The output folder also contains `thumbnail.png`, reusable `storyboard.json` and `subtitles.srt`. Captions are burned into the video.

## Adapt the flow to your app

The first command replays the included example. For the second, start your local web server, copy [examples/launch.json](skills/repo-to-demo/examples/launch.json) to `steps.json` and adapt the selectors, text and port.

```sh
node scripts/run.mjs sample examples/launch.json out/launch
node scripts/run.mjs http://127.0.0.1:3000 steps.json out/custom
```

| Shot option | Effect |
| --- | --- |
| `zoom` | Use 1 for a wide shot or up to 2 for detail. The default is 1.48, capped to fit the target. |
| `holdMs` | Hold for 250–8000 ms after the action. Default 950. |
| `caption` | A short line of text. Moves to the top when the pointer is near the bottom. |

The 1280 × 720 MP4 uses 24 fps for camera movement over browser frames captured at roughly 12 fps. GIF output is 12 fps. Rendering happens after capture.

Set `BROWSER_CHANNEL=chrome` to use an installed Chrome. Use a fresh output folder for each run. Work with trusted local apps and synthetic data. Ordinary external HTTP requests are blocked in the browser. Local backends can still affect real services. Review outputs before sharing.

---

Reuse the same JSON with [Vibe Check](https://github.com/shijiayu98-tech/vibe-check) to check the recorded flow at two widths.
