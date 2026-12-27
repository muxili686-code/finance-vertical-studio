---
name: finance-vertical-studio
description: 将用户提供的中文财经、商业或产业口播视频、录音、字幕和素材制作成 9 比 16 竖屏 MP4。适用于自动剪辑、财报拆解、新闻与官网讲解、相关视频穿插、可复用图表、声音设计和一键导出。
---

# 竖屏财经口播

在含 `agent.mjs` 的项目根目录工作。读取根目录 `SKILL.md`，按其中的 Agent 工作流制作。可直接执行命令，也可使用已配置的 vertical-studio MCP。

1. 跑 `node agent.mjs doctor`。用户只给一个竖版口播文件时，用 `node agent.mjs inspect "输入.mp4" --out "本期.agent.json"` 得到可编辑镜表。已有 SRT 就加 `--srt "输入.srt"`。有素材库就加 `--library "materials.json"`。
2. 自行复核转写，按口播语义检索组件，优先使用照片、录屏和相关视频。保留真人原声，不添加来源条、示意标签或背景音乐。
3. 用 `node agent.mjs validate "本期.agent.json"` 检查，再用 `node agent.mjs render "本期.agent.json" --out "本期.mp4"` 直接交片。已有同名文件时换新文件名。检查输出报告和画面，交付 MP4 和可复用镜表。
