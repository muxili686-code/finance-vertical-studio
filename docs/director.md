# B 型专业导演

[制作手册](README.md) · [栏目视觉](house-style.md) · [115 个财经图解](analysis.md) · [交接与修改](handoff.md)

交给 Agent 的任务可以只有一条 9∶16 主片。已有同版 SRT 时一起给它，省去转写。程序在本机完成排镜、渲染与检测。Agent 通读全文，复核数字与素材，处理少数需要新构图的镜头。成片使用主片音轨，默认关闭额外音效，不生成配音、音乐、示意角标或来源条。

## 一次交片

```sh
node agent.mjs render "inbox/粗剪.mp4" --srt "inbox/口播.srt" --director pro --library "inbox/资料" --brand "财经观察" --out "out/成片.mp4"
```

没有资料目录或栏目名就省略对应参数。已有底栏时在栏目配置中设 `footer: "source"`。已烧录字幕时用 JSON 指定 `captions: false`。只给主片可直接 `node agent.mjs render "inbox/粗剪.mp4"`，首次需本机转写模型。默认 1080 × 1920、30 fps。输出文件须为新路径。

- CLI 直接传视频会启用专业导演，`--director standard` 恢复旧版。`--pace classic` 选择旧编排，不能与专业模式叠加。JSON、Node 和 MCP 显式填 `"director":"pro"` 或给 `profile`。旧任务沿用原行为。
- 用户要求看稿或先看图时，选 `inspect` 或 `sheet`。只有用户明确要求分轮确认时才在该阶段等待。要求成片时可直接渲染，自查并修复。
- 未添加音效的专业模式优先直接复用与画面起点、时长吻合的 AAC 音轨，结果中标记 `qc.audioMode: "aac-copy"`。其他输入通过解码母带转码，单声道保留单声道，记为 `master`。关音效不会去除原片已有配乐。
- 不自动删词、修音或改变主讲速度。若需去除重复口误，请先取得剪辑范围，再按同一时间线制作主片与字幕。`--find-media local` 使用允许的素材池。联网检索需 CLI 显式启用。公司、人物或具体事件仍要核对原件。

## 按讲稿排镜

先看 `direction.story.sections` 和 `direction.log`。前者按提问、转折、现场、拆解与结论梳理连续段落。后者保留每句原文、镜头理由、读数、素材触发词及需复听之处。重点看 `editing.review`、`editing.revisit` 和 `direction.story.follow`。出现一排真人留白时，回到讲稿判断哪一处值得新图解。

| 原话的任务 | 可用的剪辑决定 | 检查 |
| --- | --- | --- |
| 让人做选择 | 两个方案分拍出现，等决定或累计数才揭晓 | 对照 [领取方案练习](../examples/reading.json) 的第九条字幕 |
| 货品进店、试用、成交 | 三份现场依次进入漏斗 | 初始人数、各层人数与最终比例要能相互核对 |
| 利润与现金差别 | 同镜保留输入，先完成毛利率，回到讲者追问，再开现金表 | [四镜练习](../examples/pro.json) 分开利润、现金和周转口径 |
| 本期承诺和实际进展 | 先后展示有依据的动作、日期或原话 | 相对时间不补年份，不从素材名称猜事件 |
| 宏观、估值或算力成本 | 用 [字段表](analysis.md) 或 [联动选题](linked.md) 固定计算口径 | 跨镜沿用已有数据时核对单位、主体与期间 |

媒体匹配优先看本期 `broll`、`library` 和明确指定的 `finance`。没有指定布局的多份素材可以合成一主两辅、两肩对照和逐项图解。财经镜头仅在所有素材位都有合适的触发词时自动加图，否则保留真人与纯图解。明确指定的 `shots`、`recipe`、`format` 和手工构图优先。需要自定义布局时先组合媒体和图层，仍然讲不清再按[开发说明](../CONTRIBUTING.md)增加独立组件并补测试。

## 栏目偏好

复制 [column.json](column.json) 到 `inbox/栏目.private.json`，在 CLI 加 `--profile "inbox/栏目.private.json"`。JSON 中也可将 `profile` 写成对象或相对任务文件的路径。CLI 给出的路径相对工作目录。只将用户明确认可的长期偏好写进该文件，单期调整放在任务本身。工具不会自动收集反馈或同步个人信息。

| 字段 | 用法 |
| --- | --- |
| `schema`、`brand` | `director/1`。栏目文字可省略，最长 25 字，不自动生成名称 |
| `footer` | `studio` 保留黑底、细线与可选栏目牌。`source` 关闭新增底栏，沿用原片已有包装 |
| `theme` | `gold`、`jade`、`blue`。已指定的单镜配色优先 |
| `pace`、`push` | `calm`、`balanced`、`brisk`。`push:false` 关闭自动小幅推近 |
| `media` | `mixed` 尝试平衡照片和视频。`video` 或 `photo` 在合适候选中倾向某一种。`none` 停用隐式自动配图 |
| `avoid`、`prefer` | 用已注册的组件 ID 排除或优先匹配合适的版式。明确选定的镜头单独处理。保留 `rv-h-pause` 作为真人备用镜头 |
| `sound` | `off` 只保留原声。需要点缀时显式启用 `smart` 或 `auto`。已固化镜表还需检查各镜的 `_audio` |

固定字幕框从 y=1322 开始，两边目标各留 48 px。底栏从 y=1574 开始。真人回切实拍可用右上角同步圆窗。空间不足时先看头顶留白与下颌位置，实在放不下就保留原景并提醒。`source` 不会识别或重绘主片已有文字，适用前先看现成包装的位置。

## 检查和只改一镜

```sh
node agent.mjs sheet examples/pro.json --name 财报初版
node agent.mjs revise projects/财报初版/edit.agent.json docs/retake.json --out 财报改版.private.json
node agent.mjs sheet 财报改版.private.json --name 财报改版
node agent.mjs compare projects/财报初版 projects/财报改版
```

工程遇到重名会加后缀，按本轮返回的 `dir` 和 `manifest` 选文件。[修改表](retake.json) 只把第一镜换成深色底。换整镜用 `replace` 给出完整组件，改少数字段用 `set`。每项都要给从 1 起算的 `n` 与原来的 `expectScene`。禁止改切点、口播或覆盖素材别名。新增 `images` 或 `clips` 的路径相对修改表。原镜表、素材路径和其他镜头保持可用。换版式后仍需核实主体、数字、单位和时间。

MCP 的 `vertical_revise` 接受固定 `job` 和 `notes` 对象，返回新 `job`、`changed` 和 `frozen`。所有输入路径均相对授权素材根目录。先把已固化任务的素材路径换回该目录内的路径。无需将工程目录开放给 MCP。也可用 CLI 直接修订导出的 `manifest`。

| 结果 | 用途与边界 |
| --- | --- |
| `brief`、`sheet`、`outline` | 项目概况、逐镜开中末图和自动编排的逐句说明。已固定镜表不重新生成自动排镜理由 |
| `mediaAudit` | 对实际使用的外部素材核对路径和字节内容。能发现同一文件换名，无法识别所有转码、取段或改裁切的副本 |
| `readingLinks` | 记录能逐项找到的数字、单位、字幕时点和计划时点。指定镜表遇到差异保留原设置并提醒 |
| `auditFile`、`audit` | Chromium 每半秒和读数、切镜前后抽查。检查可见文字、字幕提前、底栏、重复人像和边界。`findings` 仍需逐条看。不会核实人物身份、原始账目或素材授权 |
| `ready` | 专业模式的栏目硬检查通过状态。出现硬错误时保留本机工程和检查结果，不复制到 `--out`。`ok` 只表示命令完成。检查结果和成片人工验收分开处理 |
| `proofFile`、`compare.review` | 记录并比较切点、读数与版式、音效、字幕、外部文件、主片、栏目和取景。`same` 为记录一致的镜号对，`changes` 列出差异。缺少旧记录时只做并排图，`verified:false`。此记录不能证明编码后的像素完全相同 |
| `qc` | 仅成片有输出规格、音轨与黑边抽检。静音演示须显式指定 `silentDemo:true`、专业模式、视频与同版字幕、关闭音效，并分别检验源音轨和导出音轨全静音。正式制作不要开启此项 |

在[领取方案练习](../examples/reading.json)中，专业模式把标题里的“8 周”和大字里的“440 元”分别对齐到 17.65 和 19.30 秒。前者从原话取词，后者由答案落点控制。关闭烧录字幕仍保留标题的时钟。只对能定位到原话的数字分拍，找不到唯一位置的标题仍需核对。

**对时边界**　普通 SRT 只有句首和句尾，句内读数按字位估计。可在任务里用 `characterStarts` 为某条字幕写入经复核的 `text` 及逐字起点 `times`，单位为秒。固化镜表保留非均匀字级时间。改过字幕后要同步核对或移除该句的逐字时间。转写和推算都不等于人工回听原声。接近切点、连读数字、遮挡、停帧和快动作须结合真机观看复核。
