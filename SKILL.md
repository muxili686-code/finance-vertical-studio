---
name: finance-vertical-studio
description: Build 9:16 finance explainers from a speaker video and subtitles with image-led motion graphics, financial charts and reproducible local rendering.
---

# 竖屏财经口播制作

从仓库根目录工作。先读 README.md、docs/components.md 和 docs/production.md。可用本地 Node、Playwright 和 FFmpeg。输入粗剪及字幕留在本地。不要将真实工程、原片、音频和未授权内容提交到仓库。

1. 确认片名与素材版本。执行 `node studio.mjs init 工程名 文件.mp4 字幕.srt`。没有字幕时可用已安装的本地 Whisper 转写，先校对再编排。
2. 根据字幕和原声提取问题、事实、演示假设、结论。核对网格与脸中心，写 config.json。在 shots.json 按信息点写镜表，尽可能让照片或实拍参与推导。先保证字幕、证据、原文和数字准确，再考虑动效。
3. 运行 `node studio.mjs check 工程名`，自己查看联系表并抽帧。先交带原声的 720p 版本，未确认时不要执行正式导出。每次修改另存新版。
4. 预览确认后再做音效与 1080p 正式导出。以实际检测结果、画面与听感验收，附上文件名、改动、自检、标题、简介和标签。默认不代发。



## 动效与音效复用

读取 [动效与声音使用指南](docs/xy/README.md)。用 xy-gallery.html 选择场景和试听。需要带音效的预览时追加 `--xy`，确认版导出时沿用同一选项。独立音效轨导入剪辑软件时，从 0 秒对齐。

## 新增 4 个组件（本地预览版）

先读 [docs/geo-doc-scenes.md](docs/geo-doc-scenes.md)。新增 `fx-webshot` 网页取证、`fx-docpage` 整页荧光笔、`fx-worldmap` 地图航线（底图用 `scripts/mapshot.mjs` 从天地图生成，Key 只从环境变量 `TIANDITU_TK` 读，不内置）、`fx-graph` 股权穿透。配色沿用工程原有 `theme`（gold/jade/blue），不做额外主题。网页截图与高亮框可用 `scripts/webshot.mjs` 生成；旧工程不自动更新 `lib/` 模板，需在新建工程或同步 `lib/` 后使用。
