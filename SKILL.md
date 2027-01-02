---
name: finance-vertical-studio
description: 在本地为中文竖屏财经口播读稿排镜、挑选图表与实拍、生成逐镜联系表、对比修改并导出带原声的 MP4。适用于提供粗剪、字幕、录音、数据或已有镜表的制作和审片任务。
---

# 财经口播制作

从含 `agent.mjs` 的项目根目录运行。第一步看用户这次要**分析、看图、修订还是成片**。已有成片只做反馈时无需重渲染。Windows 可用 `.\studio.cmd` 代替 `node agent.mjs`。

## 专业导演

B 型工作流按[栏目预设](docs/director.md)执行。CLI、JSON、Node 和 MCP 的自动主片任务默认启用专业导演。先读[八类题材导演手册](docs/directing.md)，通读全稿后再排镜。核对 [115 个高级财经图解](docs/analysis.md)的口径。素材不足用纯图解或回到讲者。保留完整口播，默认关闭新增音效。按用户交付范围处理。

按编号取单镜或图层用 [example](docs/agent.md#数据与镜头复用)，例如 `node agent.mjs example rv-h-report-gross --surface type`。MCP 从 `vertical_describe` 取 `job`。只把结构复用到本期，替换示例读数、画面和落点。

只改选定镜头用 `revise`，再用 `compare` 复核 `review.changes`。交片时查 `ready`、`audit.findings`、`warnings` 和 `qc`。有问题先改受影响镜头再检查。用户确认的长期偏好才写入本地栏目配置。

## 1. 接手与读稿

1. 检查素材版本、授权范围和已有输出。换 Agent 时读[交接模板](docs/handoff.md)。运行 `node agent.mjs doctor`，需要安装或使用 MCP 时看[安装与接口](docs/agent.md)。同版 SRT 可跳过语音模型。
2. 默认保留主机位完整原声和时间轴。主片需含音轨并为 9∶16。若横屏、有侧机位、无声或已烧字幕，先判断输入是否适用，不擅自裁切、混入其他机位或叠两层字幕。
3. 通读整份讲稿，用 `node agent.mjs inspect "粗剪.mp4" --srt "同版.srt" --outline "本期.private.md"` 或 `vertical_plan` 读[逐句排镜](docs/editing.md)。先找到问题和结论，再看案例、条件、证据和落数时间。检查 `uncertain`、`warnings`、`editing.review` 和 `editing.revisit`。SRT 行内时间是估计值。
4. 一句跨多条字幕时保住主体、期间和单位。区分累计与单期、百分点与百分比、利润与现金。对照原声核实专名和数字。没有依据的差额、曲线和配图都不补。

## 2. 决定每镜要表达什么

- 先核对 `direction.story.brief` 的题材与重点，再沿 `links` 回听提问和接续。看 `materials` 的缺口及 `direction.log` 的候选和取舍。主动检查原件、数字和条件。用户点名某句时可指定 `direction.focus`，需要原声留白时标 `hold`。结论停留过短时复看入场和退场。

- [按文案选镜](docs/shot-guide.md)按表达任务列出组件和常见误用。`node agent.mjs catalog scenes 回款 6` 找候选，`node agent.mjs show rv-h-receipt` 看字段。示例数值和道具不带入本期。
- [精剪规范](docs/house-style.md)用于图文复合、栏目黑底和标识、单人像、字幕、字体、滚数、素材去重和声音要求。区分栏目目标与程序默认。指定纯口播时在读稿、出图和渲染中保持 `--sound off`。
- [按画面查实拍](docs/retrieval.md)先看 `doctor` 的 `vision.ready`。优先在用户指定的 `--media-dir` 或 `inbox/实拍素材` 里找画面和切点。不依赖文件名。用 `find` 或 `vertical_find_media` 单独查，`mediaHints` 只用于本地。`sourcingBoard` 结合 `used`、`shots`、`context.review`、`checks` 和 `gaps` 复核剪入点。固定工程再打开时不重新检索。
- 优先用当期资料。指定 `--library "资料"`，按需用 `scout` 和 `--find-media local`。联网仅在允许时使用。人名、公司、事件和行情要核实原件，见[找素材](docs/sourcing.md)。一镜多份素材、人物避让和降级读[多素材构图](docs/composition.md)。
- 自动任务用 `direction.marks` 改语义、`hold` 留真人。精调指定组件用 `inspect --out 本期.agent.json`，逐镜改 `shots`，再 `validate`。固定镜表和联动任务不加 `direction`。按期换数据保留 [`format` 与 `values`](docs/linked.md)。

## 3. 交付到用户指定阶段

| 用户要什么 | 执行与检查 |
| --- | --- |
| 只看排镜 | 交付 `inspect --outline` 的原话、时间、构图理由与待核项 |
| 先看图 | `node agent.mjs sheet 本期.json`。打开 `brief`、全部 `sheet` 页和 `manifest`，交付项目概况与联系表。尚未生成成片 |
| 继续改 | 另存新版本，保留上一轮。`node agent.mjs compare projects/上轮 projects/本轮` 对齐两轮切点，看拆镜和调整 |
| 确认后出片 | 取确认版本返回的 `manifest`，执行 `node agent.mjs render "镜表路径" --size 1080 --out "新版本.mp4"`。不要套用会重新排镜的参数 |
| 直接出片 | 按原任务保留字幕、节奏、声音与素材选项，自行核对后直接渲染 1080p。无需先生成 720p |

MCP 的 `vertical_find_media`、`vertical_sheet` 和 `vertical_render` 都返回任务标识。用同一连接的 `vertical_status` 查到 `done` 或 `failed`。检查 `result.kind` 和实际文件，不能只报任务号。

按[审片与交付清单](docs/delivery.md)查全部页、数字揭晓、字幕、人像、品牌和音轨。需要完整回看且有视频理解工具时逐段覆盖全长，记录覆盖范围。只有抽帧时如实说明。保留旧版和私有素材，交付不包含自动发布。
