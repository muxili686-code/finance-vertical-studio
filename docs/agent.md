# 安装、命令行与 Agent 接口

[制作手册](README.md) · [任务文件示例](handoff.md) · [逐句排镜](editing.md) · [审片与交付](delivery.md)

默认 9∶16，1080 × 1920，30 fps，H.264 MP4。主讲人用原始音轨，插片只取画面。用户无需操作剪辑软件。若要看不同组件的视觉效果，双击单文件版或从根目录打开 `vertical.html`。

[真人工作流](presenter.md) 包含 191 个 H 组件，其中 164 个可换图片和视频。另有 43 套 H 组合、23 套真人参数化选题、3 个 F 插片版式和 6 份四镜任务。见 [原件、实拍与单笔生意](desk.md) 和 [交付、收款与订阅](contract.md)。自动编排在主讲视频上默认启用。显式给出 shots 或组合时，镜头以传入的配置为准。

## 本机准备

需要 Node.js 20 或更高版本、npm、带 libx264 和 AAC 的 FFmpeg、FFprobe。可把后两者置于 PATH 或项目的 `.runtime/`。Windows 使用 `ffmpeg.exe` 和 `ffprobe.exe`。在仓库根目录执行

```sh
npm ci --include=optional
npm run setup
node agent.mjs doctor
node agent.mjs setup-asr
```

- Windows 下可用 `.\studio.cmd` 代替 `node agent.mjs`。例如 `.\studio.cmd render "inbox/口播.mp4" --library "inbox/资料"`。启动器优先加载项目内 `.runtime/node.exe`，没有时用 PATH 里的 Node。源码包不含运行时。
- 如果本机 Edge 可用且 doctor 报告 `ready:true`，可以跳过 Chromium 安装。PowerShell 禁止 npm 脚本时可使用 `npm.cmd`。
- 使用同版 UTF-8 SRT 时，转写模型可省略。离线无字幕出片先确保 `canTranscribe:true`。命令行初次自动转写会下载 [SenseVoice INT8 模型](https://huggingface.co/csukuangfj/sherpa-onnx-sense-voice-zh-en-ja-ko-yue-2024-07-17/blob/main/model.int8.onnx) 和词表并校验摘要，约 240 MB。可通过 `STUDIO_ASR_DIR` 指向已准备好的 `model.int8.onnx` 与 `tokens.txt` 所在文件夹。推理由 [sherpa-onnx](https://k2-fsa.github.io/sherpa/onnx/sense-voice/export.html) 在本地执行。可选原生依赖安装失败时可改用本地 SRT。
- 真人位置在本地用多张抽帧估计。若未检测到稳定的单个讲者，只使用默认构图。无需录入身份。没有使用云端人脸或转写接口。
- 工程保留抽帧，用于精确定位和重放。长视频要预留数 GB 到数十 GB 空间。默认按可用内存选 1 或 2 个渲染进程，环境变量 `STUDIO_WORKERS` 可设 1–4。默认 `STUDIO_CRF=18`，接受 12–26，数值越小体积通常越大。
- `projects/`、`inbox/`、`.runtime/`、`.models/`、`*.agent.json` 与本地 MCP 配置应留在本机。源代码包不带二进制运行时、识别模型或用户素材。

## 选择命令

**专业导演**　CLI、JSON、Node 和 MCP 对自动真人主片统一默认开启。旧自动任务需要复现时传 `director:"standard"` 或 `--director standard`。固定镜表、组合、格式和 classic 保留原入口。专业模式默认关闭新增音效，支持[选择题材与重点](directing.md)、[115 个财经图解](analysis.md)、[栏目偏好和改镜](director.md)。

| 任务 | 工具 |
| --- | --- |
| 找实拍 | `vertical_find_media` 用 `mediaDir` 和 `query` 创建本地检索任务，`vertical_status` 查询结果。见[检索手册](retrieval.md) |
| 编排或审片 | `vertical_plan`、`vertical_sheet`、`vertical_render` 共用 `job`，可传 `finance`、`profile` 和 `characterStarts`。用 `vertical_status` 跟进后两项 |
| 只改一镜 | `vertical_revise` 传固定 `job` 和 `notes`，返回可再次提交的任务。所有素材路径相对已授权根目录 |
| 文件修订 | `node agent.mjs revise 原镜表.json 修改表.json --out 新镜表.private.json`，详见 [修改表](retake.json) |


| 命令 | 是否新建工程 | 结果 |
| --- | --- | --- |
| `setup-vision` | 否 | 安装独立的本地图文检索模型，也可用 `npm run setup:vision` |
| `index-media 目录` / `find 目录 "画面描述"` | 否 | 场景清单或按相似度选取的片段。`find` 加 `--board 候选.private.html` 生成离线审片页 |
| `scout` | 否 | 按原话列清单。加 `--media-dir 目录` 按实际画面选片，`--board 整片.private.html` 看缩略图 |
| `inspect` | 否 | 转写与选镜 JSON。自动任务加 `--outline 本期.private.md` 输出逐句表，`--out 本期.agent.json` 固定镜表 |
| `validate` | 否 | 编译校验和摘要，包含警告。没有静帧或成片 |
| `sheet` | 是 | 项目概况、全部三帧联系表和固定镜表。只生成审片材料，不接受 `--out` |
| `compare 上轮目录 本轮目录` | 否 | 在本轮工程下另存两轮对照。详见[时间对齐与分页](delivery.md) |
| `render` | 是 | MP4、质检、联系表、项目概况、可修改镜表和字幕。自动任务还有逐镜复盘 |

```sh
node agent.mjs inspect examples/reading.json --outline "初读.private.md"
node agent.mjs sheet examples/reading.json --name 练习_v1
node agent.mjs sheet examples/reading.json --name 练习_v2 --pace calm
node agent.mjs compare projects/练习_v1 projects/练习_v2
```

重复运行后工程名可能带数字后缀，请以各次返回的 `dir` 为准。已有 SRT 加 `--srt "同版.srt"`。纯音轨要求不加音效时统一加 `--sound off`。

## 使用本期输入

用[检索与原件](sourcing.md) 为自动真人任务准备素材。`scout` 先列出检索清单，`render` 搭配 `--find-media local` 读本机素材池。外部检索需在 CLI 中明确使用 `--find-media web`。`vertical_plan`、`vertical_sheet` 与 `vertical_render` 均支持 `findMedia` 的 `plan` 和 `local` 模式及素材根目录内的 `pool`。

同一镜可按原话组合多份素材。配合 [构图与实拍拆数](composition.md) 查看命名、换片、计算和入场时间。默认启用[真人自动剪辑](editing.md)。需要自动复盘时将原片或自动任务直接传给 `render` / `vertical_render`。`inspect` 和 `vertical_plan` 可以预读 `direction.log`。带 `shots` 的固定镜表不再进行自动调度。

主片配同版字幕时，先用 `node agent.mjs inspect "inbox/口播.mp4" --srt "inbox/口播.srt" --outline "inbox/本期.private.md"` 通读[逐句排镜表](editing.md)，检查每镜的条件和出字时刻。下面是不同输入对应的渲染命令。主片需为带原声的 9∶16 视频，支持 MP4、MOV、M4V、MKV、WebM。支持横屏插片。只给 WAV、MP3、M4A、AAC、FLAC、OGG、Opus 时使用声音配图的模式。

```sh
node agent.mjs render "inbox/口播.mp4" --out "out/口播成片.mp4"
node agent.mjs render "inbox/本期.mp4" --library "inbox/资料" --out "out/本期成片.mp4"
node agent.mjs render "inbox/口播.mov" --srt "inbox/口播.srt" --out "out/第二期.mp4"
node agent.mjs render "inbox/讲稿.wav" --library "inbox/materials.json" --size 1080
```

对金额密集、需核查原文或多素材的节目，先让 Agent 自己检查可编辑稿。用户依然只需交一次素材。

```sh
node agent.mjs inspect "inbox/本期.mp4" --out "inbox/本期.agent.json"
node agent.mjs catalog scenes 利润 6
node agent.mjs show rv-cash scenes
node agent.mjs validate "inbox/本期.agent.json"
node agent.mjs render "inbox/本期.agent.json" --out "out/本期成片.mp4"
```

`inspect` 仅转写和编排，返回 `transcript`、逐句候选、`chosen`、`uncertain`、`insertions` 和 `warnings`，不渲染整片。Agent 可以调整草稿里的 `srtText` 和 `shots`，再执行一次完整渲染。工程和最终文件分别写入，已有输出文件不会被覆盖。进度发到 stderr，结果 JSON 发到 stdout。失败时退出码非零。自动转写与数字提取都有局限，必须复核关键事实和音轨。未命中的财务表达只使用原文强调或保留主讲，程序不会主动查询市场数据。

## 数据与镜头复用

用 `example` 按编号取出可运行任务。400 个单镜、40 个图层、84 套组合、42 套联动选题都可直接调用。示例里没有本期视频。以下命令中 `inbox` 需先建好，`--out` 使用新文件名。

```sh
node agent.mjs example rv-h-report-gross --surface type --out "inbox/毛利率.private.json"
node agent.mjs sheet "inbox/毛利率.private.json"
node agent.mjs example compare layers --out "inbox/对照图层.private.json"
```

单镜和图层返回带 `shots` 的专业模式任务，默认不加音效。图层预先放在一镜上，可取出 `_layers` 叠到本期镜头。115 个高级图解的 `data` 使用中文字段。`--surface type` 将素材位设成空值，只保留图解。省略时用内置素材。选 `paper`、`ink`、`open`、`auto` 会保留素材位，便于替换图片和视频。输入真实原片时先换掉示例内容和出字点。长片只取需要的镜头，并为后续镜头设置切点，避免全片只有一个示例画面。

同一编号在多个库出现时，第二个参数可指定 `scenes`、`layers`、`recipes` 或 `formats`。不指定沿用原有顺序，例如 `example compare` 是组合，`example compare layers` 是图层。Node 调用 `taskExample(id, type, surface)` 可得到相同任务，原有 `example(id)` 仍返回单镜原始字段。

要让另一个 Agent 直接浏览文件和挑选组件，运行 `npm run templates`。默认输出到 `out/Finance-Templates`。已有同名目录时，用 `node scripts/export-templates.mjs "out/下一版模板"` 另存。所有文件均使用工作室本身的渲染代码。无需导出副本也可以直接查询内置注册表。

在本机 [联动选题工作台](../vertical.html#format=h-store) 填过的数据可作为 `format` 与 `values` 任务接入。关联主片与字幕后直接验证和渲染。改过逐镜设置时保留两份文件，见 [编辑与导出](linked.md)。

读模板包的 `index.json`，按 `type`、`use`、`media` 查到文件，再将 `file` 与模板目录拼接。400 个单镜可以直接放入任务的 `shots`。40 个图层文件各自带一个留白画面，只需抽取其中的 `_layers`。84 个组合使用 `reel/1` 格式，42 个参数化选题修改 `values` 即可。先核对任务里的示例话术和数值再渲染。

```sh
node agent.mjs catalog formats
node agent.mjs show cashflow formats
node agent.mjs example cashflow --out "inbox/财报.json"
node agent.mjs catalog recipes
node agent.mjs example coffee --out "inbox/门店.json"
node agent.mjs catalog layers
node agent.mjs catalog sounds 翻页
node agent.mjs render examples/shop.json --out "out/门店演示.mp4"
node agent.mjs render examples/cash-bridge.json --out "out/经营现金流.mp4"
node agent.mjs render examples/capacity-film.json --out "out/产线瓶颈.mp4"
```

`format` 只需要替换一份 `values`，后续镜头引用同一组数字和素材。参考 [门店](../examples/shop.json)、[财报](../examples/cashflow.json)、[产业链](../examples/process.json)。`recipe` 会展开可自由替换的多镜组合，示例数据只作测试。真实节目通常使用 `shots`。三者任选一项，全部省略时自动选镜。多类同名 ID 用 `show ID 类别` 区分。所有相对素材路径以 JSON 文件所在目录为准，命令行 `--out` 按当前工作目录计算。

下面这段任务不依赖私有文件，可以复制为 JSON。取景、字幕和动画共用时间轴。若添加 `video`，字幕应当与对应口播完全匹配。

```json
{
  "schema": "vertical/1",
  "name": "利润核对",
  "theme": "gold",
  "srtText": "1\n00:00:00,000 --> 00:00:03,000\n利润变成现金了吗？\n\n2\n00:00:03,000 --> 00:00:08,000\n净利润一百二十万，经营现金流七十二万。\n",
  "shots": [
    {"scene":"rv-rest","title":"","data":[],"img":"书桌"},
    {
      "scene": "rv-cash",
      "start": "@b02",
      "title": "利润与现金流",
      "data": {"净利润":120,"经营现金流":72},
      "unit": "万元",
      "hero": true,
      "cues": ["@b02:净利润","@b02:经营现金流"],
      "layers": [{"kind":"tag","value":"同一季度","x":650,"y":102,"w":295,"h":72,"from":0.1}],
      "sfx": [["rv_key","@b02:净利润",-6],["rv_glass","@b02:经营现金流",-4]]
    }
  ]
}
```

| 参数 | 用法 |
|---|---|
| `video` / `voice` | 任选一个本地输入，视频保留主讲音轨。无媒体时可用 SRT、JSON 组合或镜表生成无旁白片段 |
| `srt` / `srtText` | 文件与内联正文二选一。提供字幕就跳过转写。已烧字设 `captions:false`，保留时间锚点 |
| `language` / `corrections` | 识别语言默认 zh，可选 auto、en、ja、ko、yue。文字替换表只用于已确认的错词，例如 `{"应收帐款":"应收账款"}` |
| `name` / `brand` / `theme` / `size` | 工程名支持中文。品牌默认空。配色 gold、jade、blue。短边 1080 或 720 |
| `autoFrame` / `host` | 可关自动构图。可手填 `{"cx":540,"faceY":480,"faceH":420,"bright":1}`，用 1080 × 1920 主片里的脸中心和脸高 |
| `images` / `clips` / `library` / `broll` | [图片、录屏、新闻与关联镜头](media.md) |
| `shots[].start` / `until` | 用秒数或 `@b02`。采用 start 时第一镜从 0 开始，后面每镜填起点。采用 until 时最后一镜不写终点。一张镜表仅选一种写法 |
| `seconds` | 无旁白、无字幕时控制单镜长度。其余情况由真实音轨和字幕分配 |
| `data` | 新组件可用有序行数组，也可用中文列名对象。多行用对象数组。保持同一口径和单位，按 `show` 查看行数和字段要求 |
| `cues` | 新组件的两拍递增位置，填镜内比例或字幕词锚点。词锚点按字幕内部的估计位置对齐，重复词优先拆成短句 |
| `layers` / `_layers` | 同一字段的两种拼法，位置按 1080 × 1920 像素填写。图层底边不超过 1310。常用 `tag`、`ring`、`under`、`metric` 和 `warning` |
| `direction` | 真人自动任务可选 `pace`、`marks` 和 `mediaMode`。均衡是默认值。详见[逐镜复盘](editing.md) |
| `sound` / `sfxDb` | smart 会压低重复点缀，auto 跟随全部默认点，off 全部关掉。带主讲默认再降 5 dB，可在 −40 至 +6 dB 间改写 |
| `sfx` / `_audio` | 单镜自定声音表，每行按 ID、落点、增益 dB 填写。空数组整镜关闭，删掉字段恢复默认。可编辑稿已包含全片音量调整，保留其中 `sfxDb:0` 可避免重复衰减 |

## 给不同 Agent 使用

项目内已提供 [AGENTS.md](../AGENTS.md)、[WorkBuddy 项目技能](../.codebuddy/skills/finance-vertical-studio/SKILL.md) 和 [通用项目技能](../.agents/skills/finance-vertical-studio/SKILL.md)。在对应工具里打开项目根目录，允许读取素材和运行本地命令。若客户端未自动发现技能，直接让它读根目录的 `SKILL.md`。参看 [WorkBuddy 项目说明](https://www.codebuddy.cn/docs/workbuddy/From-Beginner-to-Expert-Guide/Function-Description/Project) 和 [Antigravity Skills](https://antigravity.google/docs/skills/)。

需要工具接口时，用下面的命令生成含本机 Node 和脚本绝对路径的配置。将 JSON 中的服务器条目放入客户端的 MCP 配置。用户没有要求时不要改动全局设置。

```sh
node agent.mjs mcp-config --root "inbox"
```

桥接采用 [MCP stdio](https://modelcontextprotocol.io/specification/2025-11-25/basic/transports)，素材目录必须先存在。只允许从目录内读取任务所用的原片、字幕、素材库和插片。结果写在本项目的 `projects` 下。每个连接一次运行一个任务，先用 CLI 准备识别模型。

1. `vertical_doctor` 确认依赖和素材目录，`vertical_search` 接收 `{"type":"scenes","q":"利润","limit":6}`，`vertical_describe` 接收 `{"type":"scenes","id":"rv-cash"}`。单镜和图层返回的 `job` 可交给 `vertical_plan` 或 `vertical_sheet`。只要纯图解时可传 `{"type":"scenes","id":"rv-h-report-gross","surface":"type"}`。
2. `vertical_plan` 的入参如 `{"job":{"video":"口播.mp4","library":"资料"}}`。未提供插片时省略 `library`。用目录匹配后需要手调镜头时，优先使用 CLI 的 `inspect --out` 固定素材路径，避免目录变动影响编号。已转成固定音量的表设 `job.sfxDb=0`。
3. 想先看图时调用 `vertical_sheet`。需要视频时调用 `vertical_render`。两者都接收 `{"job":{...}}` 并返回 `task`，保持同一连接，用 `vertical_status` 传入 `{"task":"返回的标识"}` 直到 `done` 或 `failed`。读取 `result.kind`。两者都返回 `brief`、`sheet` 和 `manifest`，只有渲染任务返回 `mp4`、`qc`。
4. 保持审片版不变时，可在 CLI 用返回的 `manifest` 路径继续。如果只能用 MCP，保持同一 job 与素材版本，或将已确认的固定镜表改写为允许目录内的相对路径后作为 job 提交。MCP 不读取允许范围外的项目文件。

```js
import {openJob, compile, inspect, render, catalog, detail} from './agent.mjs'
const {job, dir} = openJob('inbox/本期.mp4')
const plan = await compile(job, {dir})
console.log(inspect(plan).uncertain, catalog('scenes', '营收', 4))
console.log(detail('rv-price', 'scenes').columns)
const result = await render(job, {dir, out: 'out/本期.mp4'})
console.log(result.mp4, result.qc)
```

## 验收与复用

渲染后的 `projects/<本期>/result.json` 指向 MP4、`speech.srt`、`edit.agent.json`、`out/sheet.png` 及其续页。每页最多 24 镜，抽取开头、中段和末尾。媒体检测报告写在工程内 MP4 旁，含分辨率、帧率、时长、黑帧、边缘与音量检测结果。检查成功不等于语义正确，仍要看图和回听。

`edit.agent.json` 使用相对路径指向原始素材。跨电脑迁移时带上原片、插片、图片及字幕，按需改路径。直接用 `node agent.mjs render "projects/本期/edit.agent.json"` 重新生成。更换一期的数据优先从参数化 JSON 开始。
