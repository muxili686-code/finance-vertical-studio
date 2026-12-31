# 真人竖屏财经口播

一个镜头只强调一件事。展示实物时给动作足够的画面，讲结论时回到真人。主片始终按原时钟推进，插片静音。默认输出带原声的 1080 × 1920、30 fps MP4。

## 直接交给 Agent

有粗剪与同版字幕时先按[逐句排镜](editing.md)读稿。需要确认画面时用 `sheet` 先出[三帧联系表](delivery.md)。精剪项目按[栏目规范](house-style.md)选择同框、实景和短注。下方命令是直接渲染的用法。

默认 [真人自动剪辑](editing.md) 会先分清提问、证据和揭晓，在原有间隙跟随停顿。只想改某一处时用 `direction.marks` 指定字幕编号与作用。固定组合与镜表不自动重排。

在含 `agent.mjs` 的目录打开 Codex、WorkBuddy 或 Antigravity，附上口播和可选资料。可以直接说

> 按这里的真人财经口播工作流，把原片剪成竖屏成片。保留我的原声。核对转写里的公司、数字、单位和时间。动作择机切入资料，结论切回我。不加出处条、示意角标、配音或音乐。自己看过成片后交 MP4 和可复用工程。

Windows 版优先使用项目自带的运行时。先检查环境，再任选一种制作方式。其他系统可将 `.\studio.cmd` 换成 `node agent.mjs`。

```powershell
.\studio.cmd doctor
.\studio.cmd render "口播.mp4" --out "第一版.mp4"
.\studio.cmd render "口播.mp4" --srt "口播.srt" --library "资料" --out "实拍版.mp4"
```

只有主片也能运行。缺少字幕时使用本地识别，首次可能需要[准备模型](agent.md)。指定 `shots`、`recipe` 或 `format` 时使用指定镜头。任务根部加 `"speakerFirst": false` 可关闭视频任务的自动真人编排。纯音频和纯字幕任务仍可用原有图解。

精细剪辑时先生成镜表，按原话修改镜头，再一次渲染。

```powershell
.\studio.cmd inspect "口播.mp4" --library "资料" --out "本期.agent.json"
.\studio.cmd validate "本期.agent.json"
.\studio.cmd render "本期.agent.json" --out "本期.mp4"
```

`projects/<工程名>/edit.agent.json` 保留字幕、镜头、切点和排好的声音，原片与插片用相对路径引用。移动工程时一并保留文件或修改路径。再次渲染请用新文件名。

## 先看这四镜

[真人推近版](push.json) 把纸边实拍连续推满画面，随后在实物上盖章。同一段**假设**还可以拆成 [直接切入版](parcel.json) 和 [真人同框版](field.json)。前者适合包装表面有空白的固定镜头。后者适合手持素材，或想让观众先看见主讲人的时候。

| 样例时段 | 口播 | 实物批注版 | 真人同框版 |
|---|---|---|---|
| 0 至 2.73 秒 | 货发出去了，钱呢？ | 纸箱贴上「已发货」，第二拍盖「待回款」 | 真人胸前抬起一张会动的照片 |
| 2.73 至 6.13 秒 | 收到货和收到钱的区别 | 仓库切到送货，转折处回到真人 | 同样的两段实拍 |
| 6.13 至 11.13 秒 | 假设第 30 天还款，第 90 天回款 | 单据逐项填写，再圈出相隔天数 | 仓库实拍上依次出现两个读数和时间差 |
| 11.13 秒至结束 | 谁来垫钱？ | 保留表情和字幕 | 保留表情和字幕 |

三份 JSON 是换料模板，没有附带原始视频。复制到制作目录，改 `video` 和 `clips` 中的文件、起点及长度。示例对应「口播.mp4」「打包.mp4」「仓库.mp4」「送货.mp4」。替换 `srtText`、数据及 `@bNN` 落点。送货的样例入点是 9.63 秒，换片时按实际动作修改。

### 保留编排，跟随本期录音

[可复用的发货素材规则](parcel-library.json) 只保存关键词、动作剪法和素材配置。把它复制到素材旁，换成这一期的关键词和实际文件。确认原话确实说明发货未回款后再使用这段批注。模板不依赖固定字幕编号。第一镜以 `expand: true` 从真人推满画面，关闭它可直接切入实拍。第二个动作指定了 `"allowAdjacent": true`，可紧跟前一段，随后回到真人。

```powershell
.\studio.cmd render "口播.mp4" --library "parcel-library.json" --out "本期成片.mp4"
```

自动编排能把分成几句的“假设第 30 天还款，第 90 天才回款，中间差了 60 天”合并成一镜，按各自话音显示。只有两笔期限和明确说出的间隔吻合时才生成这张单据。口述不一致时保留原声与人像，并在报告中提示复听。例子会在纸面标题保留“假设”。已有字幕可加 `--srt "口播.srt"`。

## 怎样选 191 个 H 组件

其中 115 个是[高级财经图解](analysis.md)。可以用字段、单位和原话确认是否适合，给每份素材单独设置入场时点。没有对应实拍时用 `surface:"type"`，各素材位填 `null`。栏目与审片读[专业导演](director.md)。

随包的 `Finance-Templates/presenter-index.csv` 适合挑选真人模板，`presenter-index.json` 可由 Agent 读取。源码项目可使用 `npm run templates` 生成。按 `rv-h-` 加下列 ID 调用。用 `.\studio.cmd show rv-h-label` 查看字段和 JSON。完整约束见[组件索引](vertical-index.md)。

| 用途 | ID | 剪法 |
|---|---|---|
| 图与实拍同屏 | float、stack、flanks、mosaic、detail、handset | 给一个动作、两个角度或一主两辅留位置 |
| 相机前后分层 | wings、studio、depth、newsroom、showcase | 区分背景、真人和前景物件，原件核对在上方 |
| 证据和局部 | tear、headlines、twin、routepic | 按原件行或画面坐标点出限定词和关键部位 |
| 流程与场景切换 | chain、passes、fieldnotes、diptych、iris | 三段顺次展开或两段切换，讲完归还画面 |
| 实拍拆数 | tickets、channel、filmledger、filmline、turntime、shelf、burn、race、crossbill、storeday | [按字段核实后计算](composition.md)，结果跟最后一拍 |
| 表达与观点 | `pause`、`question`、`contrast`、`verdict` | 原景留白、提问、辨析或收束。结论讲完让文字退场 |
| 读数与比较 | `figure`、`change`、`rate` | 保留单位和限制词。毛利率从 20% 到 23% 的差是 3 个百分点 |
| 收付款与期限 | `cash`、`term`、`receipt`、`interval` | 收付款金额分别填非负数。后三种只用于同日起算的两笔期限，先说的项目放前面 |
| 生意拆账 | `unit`、`volume`、`share`、`route` | 区分贡献额和净利润。比较销量时两档售价使用相同的单位变动成本。付款箭头指向收款方 |
| 主讲与实拍 | `inset`、`window`、`pair`、`reveal` | 带纸边的实拍、宽幅实拍、同位置接力或展开回收。都要保留眼神和面部 |
| 资料与特写 | `record`、`label`、`cut` | 原件划线、实物批注、1 至 5 段整屏动作组接 |
| 现场与产品 | `loupe`、`wipe`、`contact`、`strip`、`pricetag` | 在同一帧放大细节、揭开对照、随讲举照片、叠放工序、划去旧价 |
| 原件精读 | `proof`、`quote`、`filepair` | 实拍配原件、抽出原话、同屏对照两行 |
| 发货实景与条件 | `track`、`fulfill`、`clause` | 三点引线、现场交货数、同一原件平移读两处 |
| 签单与回款 | `backlog`、`installments`、`milestones` | 期末在手订单、三笔计划款、三次实际日期之间的自然日差 |
| 订阅与服务 | `prepaid`、`renewal` | 服务按月均摊、新签与到期续约分列 |
| 单笔生意 | `commission`、`waterfall`、`breakeven`、`usage` | 核实费率、三项成本、保本量、AI 输入输出价格 |
| 进度和资金 | `target`、`yoy`、`coverage`、`interest` | 交付进度、两期比较、到期差额、固定本金的一年利息变化 |

真人工作台还列出 `rv-f-screen`、`rv-f-orbit`、`rv-f-reel`。`layout` 可选 `front`、`lower`、`corner` 或 `clean`。`presentAt` 决定主讲入场比例。

初版六套 H 组合为 `h-parcel`、`h-field`、`h-discount`、`h-collection`、`h-earnings`、`h-ledger`。只沿用编排，示例数字与口播都换成本期事实。零售、制造、云服务和 AI 订阅的定价与成本均可复用。

## 实拍怎样跟上口播

- **选素材。** `【组接】发货_01.mp4` 与 `【组接】发货_02.jpg` 在说到发货时依次出现。单个动作用 `【实拍】装箱.mp4`，临时举出一张图或视频用 `【随讲】门店.mov`。更多命名见[图视频手册](media.md)。文件名只帮助选片，不能证明画面属于某家企业。
- **切点。** `start` 是本镜开始，`cues` 是两个强调点。`cuts` 只填内部切点，N 段需要 N−1 个，空数组为均分。`returnAt` 是切回讲者的时刻，填 1 表示不回切。每段视频从自己的入点开始。
- **差额。** `receipt` 和 `interval` 的 `resultAt` 要在第二个日期之后、镜尾之前，如 `"cues": ["@b05", "@b06"], "resultAt": "@b07"`。讲完两笔期限再揭示差额，默认音效跟随结果出现。只改两个日期，差值自动重算。
- **声音。** 专业模式默认 `off`，旧版 `sound` 默认 `smart`，自动减少密集音效。全片关闭音效用 `"sound": "off"`，只关闭某镜用 `"sfx": []`。盖章可用 `xy17_stamp`，纸张用 `xy23_paper`，圈画用 `xy21_pen`。主讲始终是主声轨。

### 真人推近与实物批注

```json
{
  "scene": "rv-h-label",
  "title": "",
  "data": [[{"clip":"pack","zoom":1.58,"x":0.07,"y":1},"已发货","待回款",0.097,0.55,0.56,7]],
  "expand": true,
  "cues": [0.477,0.598]
}
```

`expand` 可选。`rv-h-label` 开启后，先在讲者胸前放实拍，第一拍前推到全屏，第二拍落章。`rv-h-inset` 开启后，第二拍将素材推满全屏。放大前后共用同一条素材时钟。固定机位的画面可把第一个时间点放在 1.3 秒左右，留够观众看动作的时间。

先调整素材的 `x`、`y` 和 `zoom`。再设两段短语、左边距、上边距、宽度比例和角度。每段短语最多 5 个字符，宽度 0.27 至 0.88，倾斜不超过 20°。批注固定在画面坐标上。检查首帧、中间和最后一帧，物体平移时可换成三点定位的 `track`。画面剧烈移动或手会挡住文字时，选 `cut` 或 `inset`。贴纸只做口播批注，不能仿造企业回执或公章。

### 门店算账和财报原件

[门店四镜](store.json) 和 [财报四镜](report.json) 也可直接换料。新增 5 套 H 组合和 4 套联动数据任务。见 [逐镜参数与匹配规则](desk.md)。

### 履约和订阅

[签约回款四镜](contract.json) 给出了片内入点、三处坐标和两类金额时间关系。按 `h-shipment`、`h-stages`、`h-subscriber` 复用四镜节奏，按 `h-contract`、`h-cohort` 复用联动数据。详见 [拍摄和计算用法](contract.md)。

### 一次更新一组数据

真人系列的 6 套参数化选题和其余 19 套都可以从工作台的「联动选题」入口直接填数、换图或录屏、查看关联镜头并导出本期参数。以后只改一组数，详见 [操作说明](linked.md)。

### 可视化预览

打开 [vertical.html 真人页](../vertical.html#presenter) 或单文件样片版。主讲预览静音。手调脸部位置后，导出 Agent 任务会写入文件名和取景。试放起点只影响预览。没有改取景时，正式渲染仍会尝试自动找脸。照片或视频可逐个位置替换。在「镜表」载入 SRT、校准口播、导出 Agent 任务。重新打开网页时需要重新选取本机素材。

单文件样片版提供「看样片 → 真人推近 / 直接切入 / 真人同框 / 门店算账 / 财报拆读 → 复用这 4 镜」。播放器默认静音，打开声音可试听音效。它将四个可编辑镜头追加在已有镜表后。内置主讲只用于预览。导出的任务引用文件名，不包含媒体字节。换成自己的口播、话术和插片后，将原片、素材和任务放在同一目录。

### 可选的真人前景

仅 `layout: "front"` 需要人像分割。本机交付目录已带分割运行时。使用源码包时如需这个构图，可在项目根目录运行

```powershell
npm install --prefix .runtime/matte --ignore-scripts @mediapipe/tasks-vision@0.10.22-rc.20250304
Invoke-WebRequest -Uri "https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_segmenter/float16/latest/selfie_segmenter.tflite" -OutFile ".runtime/matte/selfie_segmenter.tflite"
```

也可用 `STUDIO_MATTE_DIR` 指向上述目录。分割只处理所需的本地帧。缺少依赖时使用下方肩像。检查头发、手部和麦克风边缘。H 系列全部可独立于分割模型使用。

## 交片检查

1. 复听人名、币种、比率、账期和假设条件。单位不同或没有依据时保留原话。
2. 检查手势、脸部、平台右栏和底部字幕。连续素材应推进动作，避免用无关镜头填满全片。
3. 看成片和分页抽帧图，核对时长、黑帧、边缘与音量，交付 MP4 和工程路径。安装与 MCP 见 [Agent 手册](agent.md)。
