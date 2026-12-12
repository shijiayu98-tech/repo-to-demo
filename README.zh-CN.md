# Repo to Demo

把本机网页上的一次真实操作录成带字幕和鼠标指示的 MP4 与循环 GIF，可用于 README 和版本发布。

[English](README.md) · [使用说明](skills/repo-to-demo/SKILL.md) · [MIT](LICENSE)

![Orbit task board walkthrough](demo.gif)

## 安装 Skill

```sh
npx skills add shijiayu98-tech/repo-to-demo --skill repo-to-demo
```

> 请录制在本地看板添加任务的过程，刷新后展示保存结果，并导出 README 动图。

## 运行自带示例

在仓库根目录使用 Node.js 20+，另需支持 libx264 和 GIF 编码的 FFmpeg，可用环境变量 `FFMPEG` 指定程序绝对路径。示例无需账号和额外的 AI API 密钥。

```sh
cd skills/repo-to-demo
npm ci --ignore-scripts
npx playwright install chromium
npm test
npm start
```

在 `out` 目录查看 MP4、GIF、封面、JSON 分镜和 SRT 时间轴。视频为 1280 × 720，每秒 12 帧，字幕已嵌入画面。

## 测试自己的项目

启动本地开发服务器。将下列内容存为 `steps.json`，按实际页面修改选择器、输入值、字幕和预期文字。在上述 Skill 目录执行命令。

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

也可以将网址换成 `sample`，对自带看板执行自定义步骤。设置环境变量 `BROWSER_CHANNEL` 为 `chrome` 即可使用已安装的 Chrome。每次运行请使用新的输出目录。

## 首版范围

由编程助手阅读仓库、启动项目和编写分镜。录制程序接受已运行的本地网页，当前输出无声视频，暂未实现自动变焦。

仅对可信项目使用虚构数据。浏览器会拦截普通外部 HTTP 请求，远程资源可能无法加载。本地后端仍可能连接真实服务。分享前请检查录制和报告内容。
