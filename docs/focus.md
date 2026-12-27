# F 系列 · 竖屏财经口播

24 个镜头、6 套组合、4 套可换参数的选题。每个镜头都能单用。成片为 1080 × 1920，保留讲者原声，插片静音。标题和标注跟随任务字段，默认不追加出处、网址或示意角标。

真人优先的整屏动作、贴纸、原件和期限图解见 [H 系列](presenter.md)。

## 直接调用

```sh
node agent.mjs render "口播.mp4" --library "资料" --out "成片.mp4"
node agent.mjs catalog scenes rv-f-
node agent.mjs show rv-f-brief
node agent.mjs example f-months --out 本期.json
node agent.mjs validate 本期.json
node agent.mjs render 本期.json --out 收支.mp4
```

第一行适合已有口播。其余命令展示如何找组件、按数据生成一段内容。正式任务替换示例值。Windows 本机版可用 ` .\studio.cmd ` 代替 `node agent.mjs`。MCP 和 Node 使用同一组 ID。用户给出原片以后，Agent 先核对转写和各项数据，最后一次渲染成片。

| 讲到这里 | 可连续使用的镜头 | 关键参数 |
| --- | --- | --- |
| 从一个月讲到多个期间 | `rv-f-ledger` → `rv-f-trend` → `rv-f-matrix` | 两个项目使用正负数，第三项自动求和。三列名称、单位和最后一行保持一致。后两镜设 `hold:true` 保持底表 |
| 付出去和收回来 | `rv-f-duet` → `rv-f-cross` | 金额均填非负，左出右入。后镜可换两个视频 |
| 构成、排名和目录 | `rv-f-share`、`rv-f-rank`、`rv-f-chapters` | `focus` 从 1 开始。名次允许并列。三个论点分别填短标题和追问 |
| 一手交钱一手交货 | `rv-f-link`、`rv-f-flow`、`rv-f-lock` | 三方主体按顶部、中间、底部传入，`direction` 为 up 或 down。风险阻断只在原话有依据时用 |
| 账期和利息 | `rv-f-term`、`rv-f-rollup` | 两个期限同日起算。复利按期末计息，每期利率填 5 表示 5% |
| 正面讲解中插入现场或关联画面 | `rv-f-screen`、`rv-f-orbit`、`rv-f-reel` | 下方肩像、左上圆窗、真人前景和整屏实拍均可按需切换。连续插片后可回到讲者。镜头顺序按口播动词排 |
| 报告、网页与录屏 | `rv-f-brief`、`rv-f-doc`、`rv-f-print`、`rv-f-cover` | 原文的纵向位置按整张图高的 0–1 比例填。录屏画面本身滚动时先选定格点再划线 |
| 报价、实物、人物或地点 | `rv-f-quote`、`rv-f-spot`、`rv-f-strip`、`rv-f-pins` | 报价填四个等间隔数。特写和全景各自走时。点位按取景框中的 0–1 坐标填写 |

素材对象格式见[图视频手册](media.md)。普通 F 资料镜头的字幕置于 y=1163 附近。插片镜头按构图移动字幕。补充挂件避开 y=1150–1260，底部约 16% 留给平台操作区。预览中没有主讲时，小窗自动隐藏。

## 素材目录直接复用

| 文件名 | 说明 |
| --- | --- |
| `【上片】仓库.mp4` | 上方实拍，下方讲者 |
| `【圆窗】生产线.mov` | 圆窗保留讲解人 |
| `【连剪】发货_01.jpg`、`【连剪】发货_02.mp4` | 同一个主题的 2–5 份素材按文件名末尾的序号排列 |
| `【划线32-8-82】账期.png` | 在原件 32% 高度，从宽度的 8% 划到 82% |
| `【读报12-67】公告.jpg` | 从页面 12% 滚到 67% |

精准按词切换可在镜头里传 `"cuts":["@b02:入库","@b03:装车"],"returnAt":"@b04"`。三段插片对应两个切点。它们须落在同一镜内且递增。也可用 0–1 比例。没有指定切点时自动均分。回切设为 1 表示不回切。关联画面仅用于解释同类过程，不代表某家公司的现场。

四套参数模板为 [三期收支](../examples/f-months.json)、[期限错配](../examples/f-maturity.json)、[四期报价](../examples/f-quote-tape.json)、[文件核对](../examples/f-files.json)。镜头组合可查 `node agent.mjs catalog recipes f-`。更换稿件时只复用镜头结构，不沿用样例金额。

## 竖屏参考观察

以下时间点用于回看原片，成片不会展示这张表。按 B 站播放器全程播放并抽看画面和转场。仅整理排版和动作，不包含原片、音轨或人物素材。

| B 站原片 | 原始画幅 | 重点段落与可复用动作 |
| --- | --- | --- |
| 小Lin竖着说 [这些国家，靠什么赚钱](https://www.bilibili.com/video/BV1BrdmY1EJW/) | 1080 × 1920 | 约 2 分 30 秒起在小表、全表和走势图间切换，尾段双卡切换强调 |
| 小Lin竖着说 [不到一年，股价翻了20倍](https://www.bilibili.com/video/BV1oXVtzoEcp/) | 1080 × 1920 | 约 2 分 30 秒三张论点卡，2 分 51 秒上方柜台视频、下方讲者，3 分 35 秒回到真人和产品列 |
| 小Lin竖着说 [私募信贷](https://www.bilibili.com/video/BV19dopBaECP/) | 1080 × 1920 | 约 1 分 05 秒两方关系，1 分 54 秒三方路径，2 分 23 秒扇区构成，4 分 45 秒期限对照 |
| 硬核资本论 [中国制造专题](https://www.bilibili.com/video/BV1Qw8TzFE8K/) | 1080 × 1920 | 公告置于真人下方，长文铺屏后讲者下移。后段接供应链地点与产品特写 |
| 硬核资本论 [股市暴涨背后的真相](https://www.bilibili.com/video/BV1TdxbeJEjA/) | 1080 × 1512 竖版 | 中段连续切工作场景、交易屏和活动视频，末尾回到讲者。只取剪辑顺序，输出仍为 9∶16 |
