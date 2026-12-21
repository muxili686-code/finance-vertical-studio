# 组件选择与参数

## 25 个新增场景

每镜必填 scene、says、title、summary、source、data。图像组按场景排版，部分标题与摘要只作为编导备注。普通标题最多 9 字、摘要 23 字、来源 32 字。样例均使用虚构数据。原始配置可在 gallery.html 复制或查看 [examples.json](examples.json)。

| 场景 | ID | 数据说明 |
|---|---|---|
| 实物压字 | fx-object | data 为 [主数字或大字, 追问]。img 为背景，prop 为透明物件。presenter 可用真人替代背景。 |
| 画面接力 | fx-stages | 2–4 组 [图片, 标题, 补充]，可换为 assets/ 图片 |
| 悬挂价签 | fx-ticket | data 为 [前标签, 前价格, 后标签, 后价格]，两张票可按 reveal 切换 |
| 实景票据 | fx-receipt | base 为总额，2–5 组 [支出, 金额]，自动计算差额，labels 为总额与余额的名称 |
| 情境曲线 | fx-overlay | 图片上绘制带单位与端点的趋势，data 是等距数列，labels 是首末期 |
| 双景抉择 | fx-duet | 两组 [照片, 条件, 结论]，reveal 控制第二幅画面的进入 |
| 条件揭晓 | fx-pass | data 为 [凭证标题, 条件, 结果]。在实拍或照片上沿虚线揭开结果。 |
| 资金流向 | fx-flow | labels 为资金来源，data 为 [[去向, 金额] × 2–5] |
| 成本拆解 | fx-cost | labels 为总额名称、余额名称，base 为收入，data 为 [[成本项, 金额] × 1–4] |
| 动态账单 | fx-ledger | [[项目, 单价, 数量] × 1–5]，负单价表示抵扣，labels 可自定义总计 |
| 关系拆解 | fx-map | labels 为中心节点，data 为 [[节点, 关系] × 2–4]，均由左指向右 |
| 排列模拟 | fx-packing | data 为 [列数, 行数]，labels 为方形和圆形名称。等宽正交排列 |
| 价格筛选 | fx-pricing | base 为原价，data 为 [[路径, 条件, 优惠额, 附加费] × 2–4] |
| 资料取证 | fx-evidence | [出处或文件名, 2–4 行摘录]，focus 指定行索引，可配 img |
| 供需推演 | fx-supply | data 为 [需求截距, 需求斜率绝对值, 供给截距, 供给斜率, 需求截距改变量]，线性模型 |
| 纪录片镜头 | fx-footage | [地点或主题, 镜头说明]，img 为本地图片，clip 为 [帧目录名, fps, 帧数]，不传时显示构图参考线 |
| 核心观点 | fx-thesis | [观点第一行, 第二行, 可选第三行] |
| 章节开篇 | fx-chapter | [序号, 上行, 下行] |
| 时间脉络 | fx-timeline | [[时间, 事件, 补充说明] × 3–5] |
| 多维对照 | fx-compare | labels 为两列名称，data 为 [[维度, 左, 右] × 2–5] |
| 二维定位 | fx-matrix | labels 为横纵轴，data 为 [[名称, x, y] × 2–7]，坐标 0–100 |
| 多线趋势 | fx-trend | labels 为等距时间点，data 为 [[名称, ...数字] × 1–3] |
| 规模排名 | fx-rank | [[项目, 非负数值] × 2–6]，自动降序 |
| 结构占比 | fx-mix | [[类别, 非负数值] × 2–5]，由总额计算占比 |
| 指标变化 | fx-kpi | labels 为两个时期，data 为 [[名称, 基期值, 本期值] × 1–4]，基期非正时显示差额 |

## 使用细节

- 所有 fx- 场景按镜头时间重放。at 可用字幕锚点，例如 @b03:优惠。delay 是相对于本镜开始的秒数，at 优先。span 是动画总秒数，不能越出该镜。reveal 是揭晓时刻占动画总长的比例，范围 0–0.84。曲线图横轴采用等间距样本。
- theme 可填 gold、jade、blue。accent 是 #RRGGBB。decimals 为最多保留 0–4 位小数，单位放 unit，数字只填 JSON 数值。focus 从 0 开始，对应传入顺序。
- 图像组件的 harvest、roast、street、brew 对应内置四格素材。将 img 或 data 中的图片键改为 assets/img/文件.jpg 即可换图。prop 为带透明背景的 PNG 或 WebP。fx-object 和 fx-pass 可设 presenter 为 true，启用真人底片，覆盖圆头像。画廊无原片，用照片代替真人。fx-stages、fx-duet 在 data 的每行第一项指定不同图片。
- fx-evidence 使用截图时，先将文档裁到目标段落。img 给图像路径，region 填 [原图宽,原图高,左上角x,左上角y,高亮宽度,高亮高度]。下方显示 data 中 focus 指向的文字，请逐字核对。用视频或报告页码标明来源。
- fx-packing 的 100% 与 78.54% 来自正方形及内切圆的面积比 π/4，不代表等容量运输效率。fx-supply 使用 P需求=a−bQ、P供给=c+mQ，需求截距从 a 移到 a+Δ。图为教学推演，不是市场预测。
- fx-cost 和 fx-receipt 的余额只扣除输入项。fx-flow 以所有去向之和为总额。fx-mix 的百分比分母是输入总和。fx-kpi 的基期非正时显示差额，避免误读。金额运算使用 JS 浮点数，用于视频说明，重要数字请对原表复算。
- 图像手法可以跨行业替换。用芯片抠图配每片制造成本，用厂房照片与产能曲线讲制造业，用企业网点与线上界面讲渠道选择，用合同截图与高亮展示收费条款。

## 49 个基础场景

- v-host
- v-host-cards
- v-host-num
- v-host-words
- v-host-bubbles
- v-host-sides
- v-clip
- v-full
- v-chapter
- v-meme
- v-doc
- v-stack
- v-collage
- v-phone
- v-list
- v-data
- v-bars
- v-vs
- v-pie
- v-move
- v-sum
- v-table
- v-line
- v-chain
- v-title
- v-quiz
- v-brand
- v-quote
- v-number
- vp-words
- vp-newspile
- vp-person
- vp-reject
- vp-paper
- vp-verdict
- vp-voices
- vp-number
- vp-bars
- vp-versus
- vp-chain
- vp-list
- vp-line
- vp-photo
- vp-quote
- vp-timeline
- vp-share
- vp-rank
- vp-chapter
- vp-ask

字段定义见 template/lib 下的 vert.js、vpro.js。搜索场景 ID 后查看 need 与 help。v-host 用于真实讲解，照片与实拍优先选择 v-clip、v-full、vp-photo。历史对照使用 vp-timeline，逐项强调可用 vp-list。长时间连续使用列表会削弱主持人存在感。
