# 真人口播导演手册

[专业导演](director.md) · [按文案选镜](shot-guide.md) · [栏目规范](house-style.md) · [审片交付](delivery.md)

拿到主片后，先用用户的讲稿回答三个问题。观众为什么要听下去，哪句话改变了前面的理解，讲者希望观众记住哪一个判断。保持原声与口播顺序。排镜记录、素材说明和回听提示只给制作人看。

## 跟着一段口播走一遍

```sh
node agent.mjs inspect examples/conversation.json --outline 口语排镜.private.md
node agent.mjs sheet examples/conversation.json
```

对照 [口语财报](../examples/conversation.json) 的 11 条字幕，先看全片，再看逐镜记录。示例只有字幕和内置图片，真实成片还需主片。

| 时间 | 原话任务 | 画面决定 | 需要复核 |
| --- | --- | --- | --- |
| 0–5.65 秒 | “这期营收是……” | 营收、成本顺次入画，等到“35%”才显示毛利率 | 结果只停留约 0.64 秒 |
| 5.65–7.70 秒 | “那现金呢？” | 撤下上一张表，回到真人，给表情留空间 | 别在问题上提前给答案 |
| 7.70–14.20 秒 | “再减掉 60 万元现金资本支出” | 先打数字，等名词出现再配第二份素材。以自由现金流回应上一镜 | 资本支出的素材要和本期口径一致 |
| 14.20–20.60 秒 | “算下来现金周期就是 25 天” | 三项周转天数和结论分开揭晓，素材不足时用纯图解 | 结果只有约 0.52 秒，手机上看是否读得清 |

## 按题材决定镜头

`direction.topic` 可以省略。程序依据原词与已匹配的组件系列提出题材和复核建议。它只影响重点排序与审片提示，不补数据，也不会证明素材真实。多主题时选本期要回答的主问题。

| topic | 题材 | 优先镜头 | 何时回到真人 |
| --- | --- | --- | --- |
| `founder` | 人物与创业 | 当时的两个选择用 `rv-h-story-choice`，决策过程用采访原件或时间线 | 当事人的动机未经证实时，保留讲者的限定语 |
| `business` | 企业与竞争 | 门店动作、成交漏斗 `rv-h-biz-conversion`、份额 `rv-h-biz-share` | 从门店案例转向行业判断，先交代分母 |
| `earnings` | 财报与盈利 | `rv-h-report-gross` → 真人追问 → `rv-h-report-fcf`，必要时再看 `rv-h-report-cycle` | 切换会计口径或解释例外时 |
| `equity` | 融资与股权 | 增资前后用 `rv-h-deal-post`、`rv-h-deal-dilution`，投票权另讲 | 从经济利益转向控制权时 |
| `macro` | 宏观与政策 | 原文、日期、`rv-h-macro-policy`，再按稿件解释传导 | 从已公布变化转向推测的影响时 |
| `market` | 市场与金融事件 | 公告先于行情，区间回撤用 `rv-h-market-drawdown` | 事件先后不足以解释因果时 |
| `product` | AI 公司与产品 | 实测录屏、定价原件、`rv-h-tech-tokens`，分开输入和输出 | 模型版本、样本和测试条件变化时 |
| `compute` | 算力与芯片 | 机房和设备随动作进场，`rv-h-tech-gpu` 解释用量，`rv-h-tech-rental` 解释费用 | 从每卡时单价转向总账单时 |

## 用镜头回答问题

1. 用 `inspect` 或 MCP 的 `vertical_plan` 通读整份 `transcript`。核对 `direction.story.brief` 给出的选题、原话线索和重点镜号。把 `links` 当成提问与后续段落的候选关系，听原声确认是否真的回答了问题。
2. 对照 `direction.log` 的原话、`transition`、`reason`、`alternatives`。专业导演在有匹配素材时保留最多八条候选排法，沿时间线比较，避免过早消耗唯一一份素材。相邻公告原件、具体动作、重复素材和过晚的名词都会影响选择。候选数有限，整片仍需 Agent 审看。
3. 检查 `story.materials`。原件有缺口就按字幕编号找同一主体、日期和版本的原文。普通行业实拍仅用于确有对应动作的语句。标题、文件名和自动命中都不能证明出处。没有合适资料时保留真人，数据完整时可用纯图解。
4. 留意 `resultAt`、`holdSeconds` 和 `match.items[].show`。行内时间取逐字时钟，普通 SRT 按字估时。自动高级图解的结论不足 0.50 秒时留真人，0.50 至不足 0.82 秒缩短进场动画并列入复核。读数不能为了多停几帧而提前。原片不可改时，必要时把密集的一镜换成真人。
5. 单价、数量、总额分三句明确讲出时，自动核对两项变化与总额变化是否吻合。可用于销量、客单价、电费、调用费和租卡账单。比如“每卡时的租金降了一半，但用的卡时数翻到了原来的三倍。总账单，反而涨了百分之五十。”先展示两项原话，再展示涨幅。区分“涨了”和“涨到”，不推算没说出的结论。
6. 先看 `sheet`，成片后打开 `direction.html`，抽看入场前后、嘴型、手势和字层。`ready` 只表示程序检查通过，仍需核对原片、听感、文字口径与授权。看不清就局部改镜。成片用 `render`，检查 `qc`、`audit.findings` 和 `warnings`。

## 一句反馈怎么改

“重点改成自由现金流”可指定第七条字幕。`focus` 只在允许的镜头里调整重点，不能覆盖手动留白、疑似错字或计算冲突。看 `directorBrief.applied` 确认是否成功。只有 SRT 时，传 `director: "pro"` 或直接用以下示例。

```sh
node agent.mjs inspect examples/conversation.json --topic earnings --focus "@b07"
```

JSON、Node 与 MCP 的任务可将下面字段放在同一层。指定 `finance` 只保护被选中的原话区间，旁边的完整段落仍可自动匹配。

```json
{
  "direction": {
    "topic": "earnings",
    "focus": "@b07",
    "marks": [{"at": "@b04", "role": "hold"}]
  },
  "finance": [
    {"scene": "rv-h-report-fcf", "from": "@b05", "media": ["笔记", "工厂"], "surface": "paper"}
  ]
}
```

“只把第 3 镜的第二张图换成视频，其他镜头不动”需要在上轮 `edit.agent.json` 上用 [revise 与 compare](director.md) 固定时间轴。用 `expectScene` 确认镜号，再核对 `review.changes` 和 `review.same`。当镜表含 `mediaCues` 时，它只控制素材入场，比例不能早于对应读数或晚至下一项。若整镜改成纯图解，用 `replace` 写完整镜头并去掉该字段。
