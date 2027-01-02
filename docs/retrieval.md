# 从一条素材里找到几秒实拍

[制作手册](README.md) · [实拍和原件](sourcing.md) · [示例任务](../examples/retrieval.json)

例如，一条口播先讲集装箱码头，再讲服务器，最后讲双方握手。素材可能只有一条名为 `A017.mp4` 的混剪。工作室读取实际像素，识别切点，分别选取可用的几秒。讲到相关词才上画面，没找到就留给讲者。素材自带的声音不会混进主讲原声。

## 交给 Agent

> 保留真人和原声，用我的当期资料优先。需要补实拍时在指定目录按内容检索，检查插片起止、竖裁和重复画面。看清楚再用。公司、人物、新闻事件、报价和原文必须有对应原件。自动审片并一次交付 1080p 视频、字幕、素材审片页和可重开的镜表。

## 第一次使用

在已按[安装说明](agent.md)准备好的仓库内运行。Windows 也可把 `node agent.mjs` 换成 `.\studio.cmd`。

~~~sh
npm run setup:vision
node agent.mjs doctor
~~~

检查 `vision.ready`。安装命令需联网，独立运行环境和约 191 MB 的模型文件放在 `.models/chinese-clip-v1`。使用 [Chinese-CLIP](https://huggingface.co/OFA-Sys/chinese-clip-vit-base-patch16) 的[固定版本 ONNX 转换](https://huggingface.co/Xenova/chinese-clip-vit-base-patch16/tree/f26904860903e70e050b8f48255e5f48401816e9)，在 CPU 上运行。下载后校验模型和分词表的 SHA-256。运行环境依赖锁在 [vision-runtime](../scripts/vision-runtime/package-lock.json)。已有完整安装时可使用 `STUDIO_VISION_DIR` 指向包含模型、分词表及该运行环境的本地目录。

普通任务不会下载视觉模型，也不把照片、视频、文件名和口播发给模型服务。没有安装时，`find` 和 `index-media` 提示安装。整片任务仍可使用手工规则和主题池，缺画面处保留真人，并在需要识别时报告状态。转写和截图等其他入口仍遵循各自的联网条件。

安装后可运行 `npm run test:vision`。验收只用仓库中的图片、合成视频和模拟图库，不读取用户的收件目录。

## 最短路径

在 `inbox/实拍素材/` 中放可跨期使用的实拍或照片。专业导演处理自动真人主片时会识别这个专用目录，视频和字幕放在它外面。MCP 对应的是授权根目录下的 `实拍素材`。不会默认扫描整个硬盘、网盘、讲者所在目录或旧工程。

~~~sh
node agent.mjs render "inbox/口播.mp4" --srt "inbox/口播.srt" --out "out/本期.mp4"
~~~

如无同版字幕可在本地转写模型已就绪时省略 `--srt`。也可只用本期专属文件夹。只指定 `--media-dir` 就只读该实拍目录，跳过默认主题池。只指定 `--pool` 保留手工池流程。同时指定两者时，手工池优先。需要全部停用检索时传 `--find-media off`。锁定的 `shots` 不会重新选片。

~~~sh
node agent.mjs render "inbox/口播.mp4" --library "本期资料" --media-dir "可复用实拍" --out "out/本期二.mp4"
node agent.mjs render "examples/retrieval.json" --out "out/本期三.mp4"
~~~

## 单独检索与审片

~~~sh
node agent.mjs index-media "可复用实拍" --out "索引.private.json"
node agent.mjs find "可复用实拍" "两个人在会议桌前握手" --kind video --min-seconds 2.5 --limit 5 --board "握手.private.html"
node agent.mjs scout "inbox/口播.srt" --media-dir "可复用实拍" --board "整片.private.html" --out "匹配.private.json"
node agent.mjs inspect "inbox/口播.mp4" --media-dir "可复用实拍" --out "固定镜表.private.json"
~~~

文件名请用未占用的新路径。首次识别直接读原件，后续自动复用相同文件内容的分析结果。文件改名或移动仍可命中，换内容会重做。无需手动执行 `index-media`。

| 看什么 | 判断依据 |
| --- | --- |
| `index-media` | 相对文件名、宽高、镜头段落、候选描述。没有可靠描述时返回 `null` |
| `find` | `kind` 支持 `image`、`video`、`all`。`limit` 为 1–20。视频最短长度 `minSeconds` 为 1.7–7 秒。没有通过筛选的画面时结果为空 |
| `start` / `end` / `seconds` | 素材源时间，以秒计。照片为 0。正式入镜受讲者节奏约束，可短于候选 |
| `similarity` / `margin` | 图文特征余弦相似度、与其他解释的分差。只用于排序和控制误配，不是概率 |
| `crop` | 竖裁后的可见性、可用像素和细节。宽幅环境或容易失去主体的片段优先同框。允许满屏时也要服从讲者节奏 |
| `sourcing.selected` | `used` 和 `shots` 说明最终是否用到和落在哪一镜。查找候选时点见 `requests[].spots` |
| `sourcing.context.review` | 仅供复核的近似结果，默认不剪入。`checks` 需核实原件，`gaps` 没有适用实拍，`skippedFiles` 文件不可用 |
| `sourcingBoard` | `sheet` 和 `render` 在有候选、复核项或跳过记录时写 `sourcing.private.html`。内嵌起、中、末帧与原句，便于手机审片。路径、分数和来源不烧进成片 |

保留原素材和 `edit.agent.json`。固定镜表保存实际使用的文件、起点和长度，后续改镜或重渲染无需视觉模型。移动原件前，请同步更新镜表中的相对路径。清理 `out/vision-cache/` 会使下次重新索引，不影响已固定的入点。

## 同一个词，先看意思

自动编排会先读当前字幕，再检查相邻短句里的限定语。下面是几种常见情况。

| 口播 | 处理方式 |
| --- | --- |
| 打包贷款、数据仓库、主板上市、网络里的三次握手 | 避免给财经或技术术语配上装箱、货架、电路板或签约画面 |
| 咖啡豆打包发货、机箱里的主板、双方当面握手 | 允许找实拍，仍要检查画质和口播剩余时间 |
| 网上传闻，下一行接着说采购服务器 | 进入 `checks` 待核对，不从通用素材池补新闻画面 |
| 第一行说签约，下一行说并不属实 | 暂停自动配图，由讲者说明限制条件 |
| 一句先说晶圆，接着说服务器机柜 | 审片页标记两次口播提示，素材时间和口播时间分别显示 |

这是有限的中文语境规则，不能识别所有公司、歧义、传闻或否定。通常最多回看两条紧邻的短字幕，向后检查一条紧接的更正。句末、明显停顿或转场会截断关联。自动检索不会替换已经指定的原件或固定镜表。必要时手动指定当期资料或在该句使用 `hold`。

`sheet` 和 `render` 在仅有待核对条目、漏配或跳过原因时也生成本地素材审片页。`sourcing.withheld` 记录跳过的字幕编号、时间及原因，`sourcing.checks` 记录要查原件的句子。各保留最多 60 条记录。候选的 `decisions[]` 给出对应镜号、字幕编号和导演判断。有明确匹配时用 `cueAt` 记录主片里说到词的秒数。`start`、`end` 依然是原素材可用区间，实际出现和退场以镜表与成片为准。

## 让一句话更容易匹配

1. 优先读 `library` 和 `broll`，已指定的词沿用人工选择。`stock/1` 主题池可为经审定的素材指定起点和焦点。详见[主题池](sourcing.md)。
2. 72 类题材用于提取有明确画面含义的词。对于词表以外、能直接看见的动作句，系统还会在本机尝试按整句匹配。画面与原句、画面与常见场景相互印证时才交给导演。留白、转折、未核实的原件、否定或存疑句优先保留讲者。
3. 若口播比较抽象，可通过 `mediaHints` 把一句原话明确指向通用实拍。仅在本地匹配，不会转换成线上搜索。用 `inspect` 查看实际字幕编号，`word` 必须出现在对应原句里。

~~~json
{
  "schema": "vertical/1",
  "name": "信息流",
  "director": "pro",
  "srtText": "1\n00:00:00,000 --> 00:00:04,200\n这一段链路，决定了响应速度。\n",
  "mediaDir": "实拍素材",
  "mediaHints": [
    {"at":"@b01","word":"链路","query":"一排排服务器机柜"}
  ]
}
~~~

同一文件的不重叠片段可以分别入镜。相同文件副本、重叠区间和感知上很接近的候选会被过滤。候选再交给全片导演比较，不保证每个命中都插入。`profile.media` 可设 `mixed`、`photo`、`video` 或 `none`。前两种媒介偏好仍受相关性约束，`none` 停用自动素材。

## Node 与 MCP

~~~js
import {findFootage, catalogFootage, render} from './agent.mjs'
const mediaDir = 'inbox/实拍素材'
const index = await catalogFootage(mediaDir)
const result = await findFootage({mediaDir, query: '港口吊车装卸集装箱', kind: 'video'})
const film = await render({video: 'inbox/口播.mp4', srt: 'inbox/口播.srt', mediaDir})
~~~

`vertical_find_media` 传 `{"mediaDir":"实拍素材","query":"签署合同","kind":"video","limit":3}`。保持连接，用 `vertical_status` 跟进 `task`。返回的 `file` 相对 `mediaDir`。如果手工写入 `job.clips`，需拼接此目录并使用 `start` 和 `seconds`。直接出片仅需把 `mediaDir` 放入 `vertical_render` 的 `job`。`vertical_plan`、`vertical_sheet` 和 `vertical_render` 共用同一套匹配逻辑。MCP 不下载模型、不访问图库、不允许越过授权根目录。

## 能力边界

- 支持 MP4、MOV、M4V、MKV、WebM、JPEG、PNG、WebP。要求长边至少 640、短边至少 360，最多 3600 万像素。视频需有至少 1.7 秒可用画面。检查失败会列明缺口。
- 2 分钟以内每秒取 2 帧，2–10 分钟每秒 1 帧，更长时每 2 秒 1 帧。单条建议不超过 1 小时。按切点保留安全余量，单个候选最长 8 秒。快速闪现、运动模糊和很短的动作可能漏检。
- 一次检查最多 400 个文件、36000 个采样位置，递归不超过 12 层或 12000 个目录项。跳过隐藏项、链接、缓存与工程目录。看到 `stats.truncated` 时按题材拆分。最多检查 24 个常规请求和 36 条补充描述，最终进入导演候选的自动实拍最多 12 份。
- 明确获准后使用 `--find-media web` 才能补充公开素材。只使用预设英文主题、同义词和已知的公开文件标题，已安装视觉模型时对返回的候选再做本地画面核对。`STUDIO_OFFLINE=1` 禁止此入口联网。
- 模型不读出财报数字，不确认人脸身份、日期、公司、新闻现场或素材使用权。原件请用人工核对过的 `library`、`broll` 或[官网摘录](sourcing.md)。需要精确动作时检查入点与退场，特别是片段很短、镜头飞快或多个主体同框的场景。
- 素材索引、审片页、清单和字幕都含本地信息。仅保存在工作区，不随源码提交。
