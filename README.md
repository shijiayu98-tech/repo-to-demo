# Repo to Demo

**Turn a real browser session into a README demo.** Give your coding agent a local app and a workflow. Get a silent MP4 and a looping GIF with a moving pointer and captions.

[简体中文](README.zh-CN.md) · [Skill instructions](skills/repo-to-demo/SKILL.md) · [MIT](LICENSE)

![Orbit task board walkthrough](demo.gif)

## Install the agent skill

```sh
npx skills add shijiayu98-tech/repo-to-demo --skill repo-to-demo
```

> Record adding a task on my local board. Reload it and show the saved task. Export the GIF for my README.

## Try the bundled board

From a checkout of this repository, use Node.js 20+ and FFmpeg with libx264 and GIF encoding. No app credentials or AI API key are needed for the sample.

```sh
cd skills/repo-to-demo
npm ci --ignore-scripts
npx playwright install chromium
npm test
npm start
```

Open `out/demo.mp4` or `out/demo.gif`. The same folder contains a cover image, editable storyboard JSON and SRT timing reference. The video includes burned-in captions at 1280 × 720 and 12 fps. Set `FFMPEG` to an absolute executable path if needed.

## Use your own local app

Save the following as `steps.json`, replacing selectors and expected text to match your app. Start your development server, then run the command from the same skill directory.

```json
[
  {"action":"fill","selector":"input","value":"Ship it","caption":"Name a task"},
  {"action":"click","selector":"#add","caption":"Add it"},
  {"action":"reload","caption":"Refresh the board"},
  {"action":"expect","selector":"li:first-child","text":"Ship it","caption":"Saved"}
]
```

```sh
node scripts/run.mjs http://127.0.0.1:3000 steps.json out/custom
```

Use `sample` in place of the URL to run the plan against the bundled board. Set `BROWSER_CHANNEL=chrome` to use installed Chrome in place of managed Chromium. Use a fresh output directory for each run.

### Scope of v0.1

The CLI records a running local web app. Your agent inspects the repository, starts the app and writes the shot list. Audio and automatic zoom are outside this version.

Use trusted projects and disposable data. Ordinary browser HTTP requests to external hosts are blocked, which may affect CDN assets. A local backend can still affect real services. Review all outputs before sharing them.

[MIT license](LICENSE)
