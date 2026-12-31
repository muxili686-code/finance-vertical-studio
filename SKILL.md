---
name: finance-vertical-studio
description: Create and export Chinese 9:16 financial explainers from speaker videos, local voice recordings, subtitles, data, website captures, photos and cutaway footage. Use for agent-led assembly, scene selection, effects and delivery of a finished MP4.
---

# 财经口播直接出片

从含 `agent.mjs` 的根目录运行。输入文件由用户指定。未知的素材不要擅自替换或上传。保持原声和时间线，不剪掉可能改变原意的停顿。用户只要成片时，自己完成检查和返修，直接交新的 1080 × 1920 MP4。

Windows 下文中的 `node agent.mjs` 可全部替换为 `.\studio.cmd`。启动器优先选择项目内的 `.runtime\node.exe`。先运行 doctor，环境已就绪时直接工作。

## 1. 建立镜表

需要素材时读 [检索与原件](docs/sourcing.md)。自动真人任务优先使用当期资料，再加 `--find-media local` 检查本机素材池。允许联网找补充素材时，命令行可用 `--find-media web`。先用 `scout` 区分通用实拍和必须核对的原件，涉及公司、人物、新闻或行情时用可用的搜索工具核对对应的公开材料，静态网页可用 `capture` 定位原文。只发送必要的公开检索词。工程的素材记录留在本机，缺失或不确定时保留真人。

自动真人任务先读 [剪辑规则与复盘](docs/editing.md)。收到粗剪和同版字幕时，先用 `inspect --outline 本期.private.md` 或 `vertical_plan` 通读全稿，逐句检查提问、案例、条件、数字和揭晓。看 `direction.log[].sentences`、`editing.review` 和 `editing.revisit`，结合原话和本期资料决定每一镜。需要保住某句时用 `direction.marks` 标记 `hold`。保留自动任务和提示一起渲染。需要手改时另存固定镜表并校验。

- `node agent.mjs doctor` 检查本机。缺环境时读 [安装与接口](docs/agent.md)。有字幕可跳过模型下载。仅无字幕视频需要本机识别。找不到 SRT 时先尝试本地识别。
- 只有主片时可用 `node agent.mjs render "口播.mp4" --out "成片.mp4"`。有附加材料时直接带上对应参数。需要核对字幕、标记转折或调整选镜时先用 inspect，阅读 direction.log。
- `node agent.mjs inspect "口播.mp4" --out "本期.agent.json"`。可带 `--srt "同版.srt"`、`--library "资料"` 或 `--library "materials.json"`。用户给出相关素材目录时直接指定即可。若需自定匹配词和选段，先运行 `node agent.mjs library "资料" --out "materials.json"`。只索引用户指定的资料目录，排除主片。
- 保存输出中的 `uncertain`，回听争议位置。核对专有名词、时间、金额、币种、单位、正负号、同比和百分点。草稿的 `srtText` 与镜头中的文字、数字要一起改，播讲原意优先。画面已烧字幕时设 `captions:false`。实在听不清的金额不做放大或推算，交付时说明时间点。

## 2. 按这句话的作用挑组件

- 有资料时先读 [多素材与实拍拆数](docs/composition.md)。保留主讲表情、口型和语气。两份素材可按关系用主图叠特写或两肩对照，三份可用一主两辅或工序接力。资料不够就让人继续讲。相同素材的别名只用一次。用 `direction.mediaMode` 选择自然组合或单份模式。
- 在 `Finance-Templates/presenter-index.json` 中按场景选 `rv-h-`，按故事选 `h-`。用联动数据生成算式前核对实收、币种、期间与口径。原件高亮只对齐已确认的一行。不要用样例媒体充当实际证据。
- 导出后查看 `compositions`、`warnings` 和抽帧。优先看左右边缘、转头和手势、原文限定词、揭晓时间与字幕。前后分层缺少蒙版或脸的位置不稳定时，确认备用构图。必要时用经核实的 `host` 数据复算。

用 `node agent.mjs catalog scenes 现金流 6`、`node agent.mjs show rv-cash` 获取结构。查看 [完整索引](docs/vertical-index.md) 或 [图视频手册](docs/media.md)。拿到的示例值只用于理解数据形状。

- 真人口播优先参考 [H 系列](docs/presenter.md)。项目附带模板时可先检索 `Finance-Templates/presenter-index.json` 的 124 个真人模板，再按其中的 `file` 读取配置。没有预设镜表时带视频的任务默认启用。开头让观众看懂物件或表情，动作按原话连切，结论切回真人。整屏实拍用 `rv-h-cut`，真人与一张图或一段视频同框用 `rv-h-inset`。有固定平面才用 `rv-h-label`，逐帧核对贴合。想从讲者胸前的一小段实拍连续推入全屏时，给 `rv-h-label` 或 `rv-h-inset` 设 `expand:true`，见 [四镜推近版](docs/push.json)。`rv-h-receipt` 和 `rv-h-interval` 只适用于同日起算的两个期限，第三个落点 `resultAt` 留给差额。资料不足时用 `rv-h-pause`。
- 看 [原件与单笔生意](docs/desk.md)。两张图随人讲用 `rv-h-contact`，三道工序接力用 `rv-h-strip`，同一帧局部放大用 `rv-h-loupe`。财报原件用 `rv-h-proof`、`rv-h-quote` 或 `rv-h-filepair`。用全文核实摘录，不能截掉否定和条件词。门店、订单、财报、AI 计价可分别从 `h-store`、`h-order`、`h-report`、`h-tokens` 的 `values` 修改。自动推算仅用口播里已明确的数。扣除比例佣金后再分项拆账要从原价算，保本销量向上取整。
- 需要跨镜表格和资料布局时参考 [F 系列](docs/focus.md)。找跨镜底表用 `rv-f-ledger`、`rv-f-trend`、`rv-f-matrix`，资金用 `rv-f-flow`、`rv-f-lock`、`rv-f-term`。相关素材用 `rv-f-reel` 按句连剪，官网原件用 `rv-f-doc` 和 `rv-f-brief`。先确认原文位置和真实数据，缺资料时回讲者。普通 F 资料镜头的字幕在 y=1163 附近。插片字幕随构图变化，图层避开字幕与讲者。
- 开头让讲者说清冲突。用 `rv-hook`、`rv-ask` 或一个短插片。没有需要强调的内容时使用 `rv-rest`。
- 用户给出「联动选题」文件时读 [联动选题](docs/linked.md)。核实 `values`、金额与统计期间，补充主片、可选字幕、素材映射后验证。不要让 `shots` 与 `format` 同时出现。交付时同时保留参数文件和逐镜工程。
- 合同或订阅节目参考 [交付与续约](docs/contract.md)。`rv-h-track` 在最终 9∶16 画幅上给出三个定位点，`rv-h-clause` 在同一张原件上圈选两处。计划金额与实际到账分开讲，`rv-h-milestones` 只填经过核实的日期，`rv-h-renewal` 只按同一批到期客户计算。改 `h-contract` 和 `h-cohort` 的 values 可联动多镜。
- 讲实体和动作时用同类视频、照片或屏幕录制。对齐动词，讲完切回讲者。用 `rv-hostcut` 做一镜内的真人往返，用 `rv-dissolve` 连接两个动作，用 `rv-dualscreen` 对照两个对象。确认资料与原话一致，普通关联画面只能说明概念。不要把无关公司的镜头说成当事公司的现场。
- 讲公告时先看全文位置，再用 `rv-webfocus` 或 `rv-pagepan` 定位关键条款。图片和录屏在本地使用，避免出现私人标签页、账号或通知。成片不另加来源条、水印、网址和“示意画面”字样。保留底片原有内容。
- 数字齐全再上 `rv-price`、`rv-even`、`rv-cash`、`rv-surprise` 等图解。确保分母、期间和单位一致，区分情景假设与已经发生的结果。信息不足时先用原声、原文和短词。给全片最关键的一镜写 `hero:true`。
- 自动镜表可编辑 `until`，最后一镜省略。用 `@b03:毛利率` 对齐强调动作。已生成的 `_audio` 是固定音效表。换镜时删除它以重算，或用 `sfx:[]` 静音。已有 `_audio` 和 `sfx` 不能同时填。真人留白和铺叙通常不放音效。

## 3. 渲染、检查、交付

```sh
node agent.mjs validate "本期.agent.json"
node agent.mjs render "本期.agent.json" --out "成片.mp4"
```

检查 JSON 的 `ok`、`mp4`、`qc`、`warnings` 和全部 `sheet`。看首尾、换景、口型、小窗取景、单位和字幕，听人声与音效落点。若出现明显遮挡、黑帧、重复语音或错误数字，修改后导出新文件。保留原片和已有版本。向用户交付 MP4 路径、字幕、工程里的 `edit.agent.json` 以及仍有疑点的时间点。工程外的原始素材也应保留。只在用户另有要求时对外发布。

有自动复盘记录时，检查 `editing.review` 中的镜头，确认数字和揭晓时间，交付 `reviewPage` 与 `directionFile`。自动任务可按原始 JSON 调整节奏后重跑。显式 `shots` 会固定镜表。

使用 MCP 时，通过 `vertical_plan` 读转写和 `chosen`，通过 `vertical_render` 启动渲染，再用同一连接的 `vertical_status` 查询到结束。不要只交任务号。
