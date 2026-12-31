# Finance Vertical Studio ｜ 竖屏财经口播工作室

把一条 9∶16 口播交给 Agent，直接在本机导出带原声、字幕、动效和音效的 1080 × 1920 MP4。适合财报、商业模式、宏观传导、门店生意和产业链解读。科技公司的订单、定价、成本和现金流可以复用同一套图解。

![门店拆账中使用的相关视频、双片对照、保本线与结论](docs/vertical.jpg)

[按口播找素材](docs/sourcing.md) · [多素材与实拍拆数](docs/composition.md) · [自动剪辑与逐镜复盘](docs/editing.md) · [交付清单](docs/delivery.md) · [联动选题](docs/linked.md) · [真人模板索引](Finance-Templates/presenter-index.csv) · [全部可调用模板](Finance-Templates/index.json) · [65 个音效](docs/vertical-index.md#sounds)

## 真人口播

2.2 可以用 `node agent.mjs scout 口播.mp4` 获取检索清单。`render` 加 `--find-media local` 查本地素材池，加 `--find-media web` 允许用预设主题词补充公开素材。`capture` 把已核对的公开网页原话做成可直接匹配的原件图。具体事件和金额要回到对应材料。见[自动找素材](docs/sourcing.md)。

2.1 增加 30 个真人镜头、15 个四镜组合、10 套联动选题。给 Agent 一段原片和一批资料，就能按原话把两三份素材放到同一镜。数字和原件的落点由已核对的信息决定。没有可用材料时保留真人。

```powershell
.\studio.cmd render "口播.mp4" --library "本期资料" --out "本期.mp4"
```

可从工作台跳到[一主两辅](vertical.html#scene=rv-h-mosaic)、[现场叠原文](vertical.html#scene=rv-h-tear)或[两条渠道怎么算](vertical.html#format=h-cupday)。用 `node agent.mjs catalog scenes 实拍拆数 10` 查看实拍算账组件。模板包中的样例金额只供试排。

粗剪配同版字幕时，先用 `node agent.mjs inspect "口播.mp4" --srt "同版.srt" --outline "本期.private.md"` 查看[逐句排镜表](docs/editing.md)。表里能查到每镜的原话、组件、出字时刻和需要核对的条件。只给字幕也可运行 `node agent.mjs inspect "同版.srt" --outline "练习.private.md"`。排镜表含原文，请在本机保存。

只有主片时可运行 `node agent.mjs render "口播.mp4" --out "本期.mp4"`。有本期图片或视频可加 `--library "资料"`。在 `projects` 中打开 `direction.html`，逐句检查画面、计算结果和音效落点。没有主片时可用 `node agent.mjs inspect docs/direction.json` 查看[一段完整的口播排练](docs/editing.md)。

想调节节奏可选 `--pace calm`、`--pace balanced` 或 `--pace brisk`。加 `--pace classic` 对照旧版。同一讲者的录音与时间轴保持连续，固定镜表、原有模板和联动选题仍可直接使用。

[合同分期与订阅](docs/contract.md) · [门店算账与财报原件](docs/desk.md) · [H 系列用法](docs/presenter.md) · [从真人推入实拍](docs/push.json) · [直接切入](docs/parcel.json) · [真人同框](docs/field.json) · [真人工作台](vertical.html#presenter)

有主讲视频时，自动编排优先让人讲完整句话。提到具体动作可切到整屏实拍，说到金额和账期时再叠加图解。76 个 H 组件和 3 个 F 插片版式可以在工作台里换片试放。正式出片仍由 Agent 一步渲染。

讲合同、交付和收款，可以直接改 [仓库四镜](docs/contract.json)。用 [合同](Finance-Templates/formats/h-contract.json) 区分计划金额和实际日期，或用 [订阅](Finance-Templates/formats/h-cohort.json) 分开新签和续约。工作台支持三点移动批注和同一原件的两行框选。

想从实拍过渡到一笔账，可以从 [咖啡门店四镜](docs/store.json) 开始。读财报原文可用 [报告四镜](docs/report.json)。按期数换数据时，优先用 [订单](Finance-Templates/formats/h-order.json)、[门店](Finance-Templates/formats/h-store.json)、[两期财报](Finance-Templates/formats/h-report.json) 和 [AI 调用费用](Finance-Templates/formats/h-tokens.json)。

## 一组数据更新整段

在本机打开 [工作台](vertical.html#format=h-store)，点击「联动选题」。35 套任务都可以改数、换素材、逐镜检查，直接复制给 Agent 或另存为联动 JSON。比如把现价从 16 元改为 18 元，保持每杯变动成本 8 元、每日固定成本 2,400 元不变，保本量会从 300 杯变成 240 杯。见 [用一家咖啡店试一次](docs/linked.md)。

## 一条口播直接出片

在 Codex、WorkBuddy 或 Antigravity 中打开这个项目，附上成片所需的原始文件。可以直接对 Agent 说

> 把这条竖屏口播做成 1080p 成片。保留我的声音，自己复核字幕和金额。讲到具体动作就切到我给的照片或相关视频，重点数字用图解，讲结论时切回我。不加来源条或示意标签，直接交付 MP4 和可复用镜表。

本地调用需要 Node.js 20+、FFmpeg、FFprobe 和 Chromium 或 Edge。安装完整步骤见 [Agent 手册](docs/agent.md)。首次没有字幕时，命令行会下载转写模型，此后可以离线工作。

```sh
npm ci --include=optional
npm run setup
node agent.mjs doctor
node agent.mjs render "口播.mp4" --out "成片.mp4"
```

已有字幕可加 `--srt "口播.srt"`。有照片、录屏或相关视频时，加 `--library "素材目录"` 就能按文件名中的关键词插片。比如 `【回切】生产线_工厂.mp4` 会在提到生产线或工厂时切到视频，再回到讲者。文件名前缀与多段素材组接见 [图视频手册](docs/media.md)。

试用财报拆解可运行 `node agent.mjs render examples/cash-bridge.json --out "财报.mp4"`。真人视频使用原声，没有口播的样例仅演示画面与音效。脚本不会合成配音、自动抓取网上的视频或发布到平台。

## 复用方式

| 任务 | 入口 |
|---|---|
| 让 Agent 直接操作 | [项目指令](AGENTS.md) · [技能](SKILL.md) · [CLI、Node 和 MCP](docs/agent.md) |
| 换一组数据复用整段 | `node agent.mjs catalog formats` 查看 35 套参数化选题，`node agent.mjs example cashflow --out 新一期.json` 导出可改数据 |
| 找一个具体场景 | [完整索引](docs/vertical-index.md) 覆盖 285 个场景、40 个叠加图层、70 个多镜组合和 65 个音效 |
| 放图片、官网、新闻、录屏或相关视频 | [图视频手册](docs/media.md) 介绍 81 个专用组件和素材目录自动匹配。运行 `npm run demo:press` 可重建滚动网页与新闻讲解样片 |
| 可视化挑选与编辑 | 打开 [vertical.html](vertical.html)，或运行 `npm run vertical` 生成可双击的 `out/vertical-studio.html`。支持本地视频、逐镜编辑、字幕切点、挂件拖放、音效试听和导出 Agent 任务 |
| 单独整理声音 | `npm run sounds` 生成 WAV、MP3、本地试听页、CSV 和机器可读清单 |
| 一次导出所有模板 | 仓库包含 [430 份 JSON](Finance-Templates/)。`npm run templates` 另外导出 430 份可调用 JSON 和 CSV、JSON 两种索引。单镜、图层、组合和联动选题都可以直接导入工作台 |

[F 系列竖屏实战](docs/focus.md) 收录 24 个可单独调用的镜头，涵盖连续底表、资金传导、讲者小窗、资料划线和按句连剪。

本版含 220 个 `rv-` 场景，其中包括上述 81 个图视频场景。Agent 同时可以调用 35 个 `fx-` 图解和 30 个 `xy-` 动效。基础库另有 49 个历史场景，仍由旧命令行调用，未重复统计。画面按时间求值，能逐帧重现。每次导出自动新建工程并保留字幕、镜表、按镜头分页的抽帧图和质检信息。

自动编排依靠本地转写和文本规则。涉及人名、金额、百分比和前提条件，请让 Agent 对照声音和原文复核。默认不额外绘制来源和“示意画面”字样，原素材里的文字、商标和水印保持原样。

## 旧工程和版本资料

下文保留原有 `studio.mjs` 手工预览和分版导出流程。新版 `agent.mjs render` 会自行执行检查和 1080p 导出，不需要预览审批。

### v1.2.0 动效和声音

![年均成本对照与同步试听](docs/xy/studio.jpg)

[下载本版](https://github.com/muxili686-code/finance-vertical-studio/releases/tag/v1.2.0) 后，双击 **xy-gallery.html**。选择一个场景，改价格、文案或图片，点击播放即可查看动画并同步试听。离线画廊不需要安装依赖。原来的 **gallery.html** 保留 31 个图解和三种配色。

- [动效与声音使用指南](docs/xy/README.md) 包含 30 个动效、22 类声音和 55 个独立 WAV 的用法。声音随每镜时长移动，支持单独导出、静音和调节增益。
- [57 镜编排样例](docs/xy/series.json) 可用于研究画面与声音的配合。安装 Node.js 20 或更新版本后即可运行下方命令，从样例生成约 3 分 46 秒的独立音效轨。
- [跨镜头剪辑](docs/series.md) 介绍 1.1 版的六项图解，从提问、逐步讲解到回顾。

```sh
node studio.mjs xy-demo example
```

制作自己的视频时，先按下文安装依赖并创建工程。把新画廊的 JSON 放进镜表，再执行 `node studio.mjs xy-sfx episode01 --mix` 导出音效与混音，或执行 `node studio.mjs preview episode01 v1 --xy` 检查带音效的预览。默认预览保留原声。每次重新输出请改版本号。

![图片、透明商品、价格标签、票据和曲线示例](docs/story.jpg)

双击 [gallery.html](gallery.html) 即可预览。前六项支持分步查看，其余包含七项图像场景和十八项数据、推演与章节工具。可切主题、重播、拖进度、替换本地图片和复制 JSON。画廊只显示内容区。浏览器字体可能与渲染字体不同。

示例图像为 AI 生成的场景与透明物件。价格、经营数据和文档均为虚构示例。仓库不包含创作者原片、肖像、音频、第三方视频截图或账号信息。

新增 6 个场景的用法见 [跨镜头剪辑指南](docs/series.md)。安装后运行 `node studio.mjs series freight` 新建九镜物流示例，再用 `node studio.mjs preview freight v1` 导出 36.8 秒无声预览。

### 五分钟跑通一个短样例

使用 Node.js 20+、npm、FFmpeg 和 FFprobe。确保命令行可调用 ffmpeg、ffprobe，FFmpeg 需带 libx264 和 AAC。Windows PowerShell 如果禁止 npm.ps1，改用 npm.cmd。

```sh
npm ci
npm run setup
npm test
node studio.mjs story coffee
node studio.mjs preview coffee v1
```

安装依赖及 Chromium 需要网络。已安装 Edge 的 Windows 机器可尝试跳过 setup，渲染器会回退到 Edge。样片为 24.5 秒无声演示，检查图在 `projects/coffee/out/sheet.png`，视频在 `projects/coffee/out/coffee-v1-720p.mp4`。

`npm run demo` 新建完整 31 镜工程并输出联系表。再运行 `node studio.mjs preview demo v1` 可导出整套示例。重复检查旧示例不会重置镜表，更新模板后请换个工程名。

### 制作真人口播

```sh
node studio.mjs init episode01 "rough.mp4" "speech.srt"
node studio.mjs check episode01
node studio.mjs still episode01 1,5
node studio.mjs preview episode01 v1
```

1. 用已经剪好的竖屏口播和对应的 UTF-8 SRT。自动完成抽帧、提取音轨、时间轴和单个真人起始镜头。仅传视频时需自行装好可从命令行运行的开源 Whisper，首用需下载模型，校对生成的 SRT。默认中文 small，环境变量 `WHISPER_MODEL` 可改模型。
2. 打开 `projects/episode01/out/face-grid.jpg`，用每格 100 px 的网格测量脸中心。在 `config.json` 设置 host.cx、host.faceY 和栏目名。默认不附带任何个人品牌。
3. 阅读 `timeline.json`，在 `shots.json` 里逐镜安排人物、证据和结论。画廊中的配置可直接复制。工具不会自动编造选题数据、购买素材或代替人工编导。
4. 用 check 查看各镜初、中、末帧。看完 720p 后有改动就用 v2、v3。保留旧版。
5. 预览得到明确认可后，才运行下列命令。若预览使用了 `--xy`，正式输出时也要附加 `--xy`。正式版检查对应版本的预览记录、配置、时间轴及镜表是否一致。音效计划可在确认后补充。

```sh
node studio.mjs final episode01 v1 --approved
```

如有改动，另出新版预览。该开关是本地流程提醒，不是权限控制系统。底层脚本提供渲染接口。

### 一个可以放进 shots.json 的例子

假设有至少 5 条字幕。第二镜从 b03 开口开始，在 b05 开口前结束。请替换为自己时间轴里的编号。单镜建议 2–7 秒。

```json
[
  {"scene":"v-host","zoom":1.25,"says":"提出问题","until":"@b03"},
  {"scene":"fx-cost","title":"单件成本","summary":"剩余金额还要覆盖未列费用。","base":100,"unit":"元","labels":["售价","余额"],"data":[["原料",32],["物流",10],["渠道",21]],"source":"假设示例 · 每件","says":"按统一口径扣除三笔成本","until":"@b05"},
  {"scene":"v-host","zoom":1.4,"says":"解释适用范围"}
]
```

### 文档与再开发

- [31 个原有图解与 49 个基础场景](docs/components.md)
- 另见 [新增 4 个组件：网页取证、整页荧光笔、地图航线、股权穿透](docs/geo-doc-scenes.md)（`fx-` 场景共 35 个，配色仍用 gold/jade/blue）
- [从收片到交付的流程、音效与检查](docs/production.md)
- [给制作助手的项目指引](SKILL.md)
- 修改 `template/lib/finance-fx.js` 或 `scripts/gallery.html` 后运行 `node scripts/gallery.mjs`，再运行 `npm test`。镜表只使用可信本地输入，旧场景允许 HTML，勿直接运行来路不明的工程或镜表。
- 公开版默认从依赖加载 Noto Sans SC 和 Montserrat，工程生成后字体在本地。代码沿用 [MIT 许可及原署名](LICENSE)，基础竖屏代码来自 wallstreet-explainer 的本地适配版。字体按各自的授权文件使用。`template/assets/kit` 仅含原库程序化生成的两种纹理，`template/assets/studio` 内的 AI 示例图随项目提供，可替换。使用自己的图像和音效时，请先确认使用范围。无须上传源视频。
