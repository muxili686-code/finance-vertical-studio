# 按文案选镜

[制作手册](README.md) · [精剪规范](house-style.md) · [全部组件](vertical-index.md) · [真人模板](../Finance-Templates/presenter-index.json)

讲业务、财报、并购、宏观、估值、人物或算力时，先查[高级财经图解的输入与口径](analysis.md)。栏目工作流读[专业导演](director.md)。只有两个条件时先保留原话，不提前亮出后文才会说的结论。

先明确这句话要观众看懂什么，再选组件。下表提供可调用的候选，自动排镜只覆盖其中一部分。正式使用前用 `node agent.mjs show 场景ID scenes` 查看当前注册表，按本期材料填数据，再跑 `validate` 和 `sheet`。

## 十类常用任务

| 文案在解释什么 | 可从哪些组件开始 | 排镜动作与边界 |
| --- | --- | --- |
| 资金从哪里来、到哪里去 | `rv-f-flow`、`rv-h-route`、`rv-flow` | 先放参与方，听到付款动作再连箭头。区分资金方向、商品方向和比例分流 |
| 一件商品的成本和利润 | `fx-cost`、`rv-h-unit`、`rv-h-commission`、`rv-h-breakeven` | 边扣成本边留余额。未扣固定费用时叫单件贡献，扣佣后余额不能直接叫净利润 |
| 消费账单、订阅、储值 | `fx-receipt`、`fx-ledger`、`rv-h-prepaid` | 票据对应付款动作。分清实际支出、已经使用的金额和未使用余额 |
| 企业、平台与消费者的关系 | `fx-map`、`rv-chain`、`rv-loop` | 静态关系用图，因果传导用链，只有闭环才画回路。没有因果证据时不要补箭头 |
| 包装、仓储、运输效率 | `fx-duet`、`fx-cross`、`rv-h-flanks`、`rv-h-loupe` | 在同尺度下对照实物与细节。需要空间模拟时先拿到尺寸。缺参数只展示定性差异 |
| 优惠券、会员与价格门槛 | `fx-pass`、`rv-h-pricetag`、`rv-numberpair` | 展示领取条件、有效期限与实付。对照同规格商品，不能把挂牌价当实际成交价 |
| 财报和原文高亮 | `rv-h-quote`、`rv-h-proof`、`rv-h-tear`、`fx-webshot` | 先定位报告期、表头、行名和单位，再高亮原句。`rv-f-quote` 是事件叠行情，不能用来摘录原文 |
| 经济机制、增长与复利 | `fx-trend`、`fx-overlay`、`rv-f-rollup`、`rv-compound` | 有完整数列才画真实曲线。先核对起点、期数、利率、每期现金流和结果定义 |
| 工厂、城市、商业场景 | `fx-footage`、`rv-metricfilm`、`rv-headline`、`rv-h-inset` | 实景承担叙事作用。讲到动作时插入，讲到数字时让实拍承托读数，结论回真人 |
| 定义、转折、金句 | `rv-h-pause`、`rv-h-verdict`、`fx-thesis`、`rv-h-contrast` | 用一处短词或停顿。只有明确说出不等关系时才用带 ≠ 的图解 |

有多组数据和重复结构时先看[联动选题](linked.md)。经营按 `h-order`、`h-store`、`h-report`、`h-tokens` 选起点。合同、订阅和交货可从 `h-contract`、`h-cohort` 开始。题材相同仍须替换每个示例数字和道具。

## 可运行的二选一练习

```sh
node agent.mjs inspect examples/reading.json --outline "练习.private.md"
node agent.mjs sheet examples/reading.json
```

[讲稿](../examples/reading.json)用 10 条虚构字幕，默认 23.40 秒。没有真人原片时，练习只验证结构和时序。真实时间按本期原声重新计算。

| 时间 | 信息 | 预期安排 |
| --- | --- | --- |
| 00:00.00–00:02.70 | 两个方案怎么选 | 问题先出现，不放结论 |
| 00:02.70–00:08.20 | A 每周领 50 元，8 周合计 400 元 | 用 `rv-numberpair` 在两个读数上分别落字，保留每周与合计 |
| 00:08.20–00:16.00 | B 第一周 20 元，随后 30、40，每周多 10 | 单期金额按顺序出现，保留听清规则的时间。不能提前写总额 |
| 00:16.00–00:20.40 | B 选项 8 周后能领到 440 元 | 到约 00:19.30 才给出 440 元。这里是本段主落点 |
| 00:20.40–00:23.40 | 如何选 | 归纳累计口径，回到讲者 |

手工复核这份示例时，A 为 50 × 8，B 为 20、30、40、50、60、70、80、90 八项之和。双数镜头只引用口播，不推导未讲的数。换题时如果只说「后来增长得快」，保留定性表达。

## 用哪个入口改镜头

```sh
node agent.mjs catalog scenes 现金流 6
node agent.mjs show rv-h-receipt scenes
node agent.mjs show h-store formats
node agent.mjs validate examples/reading.json
```

1. **改叙事作用**　回到自动任务的 `direction.marks`。例如 `{"at":"@b03","role":"hold"}` 要求第三条字幕保留真人。标记作用不会自动修正口播里的错误。
2. **改组件、素材或画面参数**　先用 `inspect --out 本期.agent.json`，或复制已审工程的 `edit.agent.json`。镜表用 `start` 或 `until` 其中一种。`until:"@b03"` 表示第三条字幕开始前结束本镜，最后一镜省略 `until`。数值切点用全片秒数。`cues` 常用镜内 0–1 的递增比例，或 `"@b03:回款"` 这样的词锚点。
3. **改整期联动数字**　回到 `format` 和 `values`，保留参数稿，再生成一份新镜表。自动 `direction`、固定 `shots`、`recipe` 和 `format` 不要混用。
4. **改完重新校验**　换镜后检查旧的 `reads`、`resultAt`、`_audio`、`captionBreaks`、`hero` 和素材位。整期换稿时重排，不沿用上一期的字幕锚点。

## 常见参数错误

| 遇到什么 | 优先检查 |
| --- | --- |
| 标题为空或太长 | `rv-h-float`、`rv-h-stack` 等多素材构图通常用 `title:""`。普通 `rv-` 标题有独立上限，H 常规标题最多 14 字。按 `show` 返回的示例填 |
| 智能图表识别失败 | 检查字幕是否拆开了金额、百分号和分母。否定、近似、换主体、币种混用或读数停留太短时保留真人 |
| `fx-*` 的文案校验 | 常规 `title` 1–9 字，`summary` 1–23 字。原始绘制层要求 `source`，Agent 混排层可省略来源并隐藏默认页脚。不要用占位点代替需要展示的业务结论 |
| `fx-footage` 形状错误 | `data` 是扁平的 `["车间","包装完成后入库"]`，分别最多 10、18 字。视频使用 `clip:["factory",30,120]` 形式，最后一项为可用帧数 |
| `fx-cross` 对照表 | 2–4 列，2–5 行。列名最多 6 字。每行是对象名再加各列文字，每格最多 9 字。单行重点需 `phase:"row"` 和 `focus` |
| `fx-trend` 或 `fx-overlay` 数量不符 | 多线趋势每行「序列名 + 与 labels 等长的数列」，2–24 个等距点。情境曲线使用一条 2–60 个数字的数组和两个端点标签 |
| `rv-compound`、`rv-f-rollup` 期数 | 前者为 1–40 期且期末值须小于 10¹³，后者为 1–6 期。利率 5% 写作数值 5。两者均需核对是否为本金复合变化 |
| 图片、道具与视频选错字段 | `rv-badges` 的物件字段不能填概念词。图片别名要同时登记在 `images`，使用 `assets/img/文件名`。可换视频的 `rv-` 素材位用 `{"clip":"factory"}` 并登记 `clips`。检查示例中的 `img` 和 `prop` 是否已经替换 |
| 原话和字幕重复或声音重复 | 确认是否已烧录字幕。检查音效表是否来自旧镜头，`_audio` 和 `sfx` 只能保留一个。`sfxDb:0` 不会关音效 |

相关文档：[素材位和命名](media.md) · [实拍拆数](composition.md) · [原件](desk.md) · [账期和续约](contract.md)。
