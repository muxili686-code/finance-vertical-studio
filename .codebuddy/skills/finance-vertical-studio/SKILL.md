---
name: finance-vertical-studio
description: 将用户提供的中文财经、商业或产业口播视频、录音、字幕和素材制作成 9 比 16 竖屏 MP4。适用于自动剪辑、财报拆解、新闻与官网讲解、相关视频穿插、可复用图表、声音设计和一键导出。
---

# 竖屏财经口播

需要素材时读 根目录的 `docs/sourcing.md`。自动真人任务优先使用当期资料，再加 `--find-media local` 检查本机素材池。允许联网找补充素材时，命令行可用 `--find-media web`。先用 `scout` 区分通用实拍和必须核对的原件，涉及公司、人物、新闻或行情时用可用的搜索工具核对对应的公开材料，静态网页可用 `capture` 定位原文。只发送必要的公开检索词。工程的素材记录留在本机，缺失或不确定时保留真人。

在含 `agent.mjs` 的项目根目录工作。读取根目录 `SKILL.md`，按其中的 Agent 工作流制作。可直接执行命令，也可使用已配置的 vertical-studio MCP。

1. 在根目录运行 `node agent.mjs doctor`，查看根目录的 `docs/editing.md`。有主片和同版字幕时，先运行 `node agent.mjs inspect "输入.mp4" --srt "同版.srt" --outline "本期.private.md"` 或 `vertical_plan`。有本期素材就加 `--library "本期资料"`。只传实际具备的文件。
2. 通读全稿和 `direction.log[].sentences`，检查 `uncertain`、`warnings`、`editing.review` 和 `editing.revisit`。逐镜核对问题、条件和揭晓顺序，再用原任务与对应参数执行 `render`。按稿件用自动任务的 `direction.marks` 指定转折、揭晓和只留真人。主体、金额、单位、时间与算式都要核对。沿用原声，不加来源条、示意标签、背景音乐或配音。
3. 组合多份素材时先读根目录的 `docs/composition.md`，可按原话匹配文件名或指定布局。按已确认的单价、折扣、单位和期间使用实拍算账选题。核对 `compositions` 中每镜的实际摆放和起点。
4. 需要锁定某个具体组件时才导出 `inspect --out "本期.agent.json"`，校验并渲染固定镜表。保留旧版本，检查图解、安全区、时间点和音效，交付 MP4、字幕和可复用镜表。自动任务同时交付 `reviewPage` 和 `directionFile`。用 MCP 导出时，同一连接持续检查 `vertical_status` 直到结束。
