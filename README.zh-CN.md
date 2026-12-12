# Repo to Demo

[![Browser tests](https://github.com/shijiayu98-tech/repo-to-demo/actions/workflows/test.yml/badge.svg?branch=main)](https://github.com/shijiayu98-tech/repo-to-demo/actions/workflows/test.yml) · [English](README.md) · [SKILL.md](skills/repo-to-demo/SKILL.md) · [MIT](LICENSE)

让 Agent 把本地网页操作录成 1080p 产品演示，自动运镜、添加字幕，并按大小限制生成 README 动图。

![Orbit · Product](demo.gif)

## 安装 Skill

```sh
npx skills add shijiayu98-tech/repo-to-demo --skill repo-to-demo
```

> $repo-to-demo 把本地看板新增任务、勾选完成、刷新确认的过程录成中文字幕视频，GIF 控制在 1 MiB 内。

## 试跑 v1.0

从仓库根目录开始。需要 Node.js 20+。还需要支持 libx264 和 GIF 的 FFmpeg，可用 `FFMPEG` 指定路径。已安装 Chrome 时可设置 `BROWSER_CHANNEL=chrome`，跳过 Chromium 安装。

```sh
cd skills/repo-to-demo
npm ci --ignore-scripts
npx playwright install chromium
npm test
npm start
node scripts/run.mjs sample - out/goal --goal '新增任务“发布公告”，勾选完成并刷新验证'
```

命令行内置中英文规则支持单个新增表单、列表任务勾选、点击并检查结果、按标题浏览页面。例如 `添加“周报”并刷新验证`、`点击“保存”后显示“已保存”`、`展示页面`。复杂需求交给宿主 Agent 查看源码和界面后生成步骤。独立脚本无需 AI 密钥，无法推断时会提示使用明确的计划。

## 录制与导出

```sh
node scripts/run.mjs sample examples/launch.json out/tutorial --style tutorial --height 1080 --gif-kb 1024
node scripts/run.mjs http://localhost:3000 steps.json out/product --preflight
```

- `product` 默认使用渐变背景和圆角外框，`minimal` 保留全屏画面，`tutorial` 增加指针高亮。
- 镜头根据控件大小和距离调整缩放与移动时间，相邻操作可共用构图。每步可写 `caption`、`zoom`（1–2）和 `holdMs`（250–8000 毫秒，默认 950）。
- 示例自动预演。自己的应用需显式加 `--preflight`，仅用于可以重复执行的流程。预演会实际操作一遍，失败时写出 `preflight.json` 和现场截图并停止录制。
- 输出默认是 1920×1080、24 fps 无声 MP4。可用 `--height 720`。网页以 1280×720 CSS 像素布局，1080p 按 1.5 倍像素密度采集。浏览器约每秒采集 12 帧，运镜在采集后合成。
- GIF 默认上限 2048 KiB。超限时逐次降低尺寸、帧率和颜色数，仍无法满足则返回错误并保留 MP4。

打开 `out/demo.mp4` 或 `out/demo.gif`。同目录有 `thumbnail.png`、可重放的 `storyboard.json`、`render.json` 和 `subtitles.srt`。字幕已嵌入画面。

## 共用操作脚本

将本地应用地址、选择器和目标文字替换成自己的内容。两个项目都能重放 [launch.json](skills/repo-to-demo/examples/launch.json)。

```sh
node scripts/run.mjs sample examples/launch.json out/launch
node scripts/run.mjs http://127.0.0.1:3000 steps.json out/custom
```

脚本支持 1–50 步的 JSON 数组或 `{"version":"1.0","steps":[...]}`。

| 操作 | 字段 |
| --- | --- |
| `click`、`hover`、`scroll`、`waitFor`、`expectVisible` | `selector` 指向目标。滚动至目标或等待可见。 |
| `fill`、`press`、`select`、`drag` | `selector` 加 `value`，分别表示输入内容、按键、选项值、拖放终点选择器。 |
| `reload`、`expectURL` | 刷新无需参数。网址断言使用 `value`，支持相对路径。 |
| `expect` | `selector` 和 `text`。**v1 默认精确匹配**，合并连续空白。旧脚本要部分匹配需写 `"match":"contains"`。 |

仅在可信本地项目中使用合成数据。浏览器拦截普通外部 HTTP 请求，本地后端仍可能访问真实服务。多次回放使用独立浏览器上下文，后端状态可能共享。请使用新的输出目录，分享前检查计划、截图和日志。

[Vibe Check](https://github.com/shijiayu98-tech/vibe-check) · 可直接复用同一份 JSON。
