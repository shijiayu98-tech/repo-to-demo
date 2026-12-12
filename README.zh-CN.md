# Repo to Demo

[![Browser tests](https://github.com/shijiayu98-tech/repo-to-demo/actions/workflows/test.yml/badge.svg?branch=main)](https://github.com/shijiayu98-tech/repo-to-demo/actions/workflows/test.yml) · [English](README.md) · [SKILL.md](skills/repo-to-demo/SKILL.md) · [MIT](LICENSE)

让镜头跟着操作走。把本地网页上的一次真实操作录成带字幕、点击提示和自动变焦的 MP4 与 GIF。

![Orbit board with a moving camera and captions](demo.gif)

示例从真实看板录制。输入任务，点击添加，标记完成，再刷新确认进度。

## 安装 Skill

```sh
npx skills add shijiayu98-tech/repo-to-demo --skill repo-to-demo
```

> 录制本地看板的添加任务流程。添加按钮处放大，刷新后展示保存结果，导出 README 动图。

## 试跑内置看板

在仓库根目录开始。需要 Node.js 20+ 和支持 libx264、GIF 编码的 FFmpeg。可用 `FFMPEG` 指定可执行文件路径。 示例不需要账号或额外的 AI API 密钥。

```sh
cd skills/repo-to-demo
npm ci --ignore-scripts
npx playwright install chromium
npm test
npm start
```

打开 `out/demo.mp4` 或 `out/demo.gif`。同目录还包含封面、可重放的 `storyboard.json` 和 SRT 时间轴。字幕已嵌入画面。

## 为自己的项目编写步骤

第一条命令重放内置示例。要使用第二条命令，先启动本地项目，把 [examples/launch.json](skills/repo-to-demo/examples/launch.json) 复制为 `steps.json`，按实际页面修改选择器、文字和端口。

```sh
node scripts/run.mjs sample examples/launch.json out/launch
node scripts/run.mjs http://127.0.0.1:3000 steps.json out/custom
```

| 分镜选项 | 效果 |
| --- | --- |
| `zoom` | 1 保留全景，最高 2 倍。默认 1.48 倍，宽控件会自动降低倍率。 |
| `holdMs` | 操作后停留 250 到 8000 毫秒，默认 950。 |
| `caption` | 单行字幕。操作目标靠近底部时，字幕移到顶部。 |

输出为 1280 × 720 的 24 fps 无声 MP4，GIF 为 12 fps。运镜在录制后合成，网页按约每秒 12 张截图采集。

可设置环境变量 `BROWSER_CHANNEL=chrome` 使用已安装的 Chrome。每次使用新的输出目录。只在可信的本地项目中使用虚构数据。浏览器会拦截普通外部 HTTP 请求，本地后端仍可能访问真实服务。分享前请检查截图、文字和输出文件。

---

同一份 JSON 可以交给 [Vibe Check](https://github.com/shijiayu98-tech/vibe-check) 在两种视口下验证录制的流程。
