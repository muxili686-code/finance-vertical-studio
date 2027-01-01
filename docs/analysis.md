# 高级财经图解

[制作手册](README.md) · [专业导演](director.md) · [真人工作流](presenter.md) · [本地模板](../Finance-Templates/)

这 115 个组件分别处理一个财经问题。每个组件有自己的字段、计算或叙事规则。它们共用 34 种图形语法。比如，股权用圆环或分格，成本用票据，流转天数用时间线。画面里只保留一个主讲人。表格中的 JSON 可直接改数或替换媒体。

## 先试做一条

```sh
node agent.mjs show rv-h-report-gross
node agent.mjs example rv-h-report-gross --surface type --out 毛利率.private.json
node agent.mjs sheet 毛利率.private.json
node agent.mjs inspect examples/pro.json --outline 财报.private.md
node agent.mjs sheet examples/pro.json
```

[练习稿](../examples/pro.json)使用虚构数值和内置图。第一镜先讲营业收入 800 万元，再讲营业成本 520 万元，讲到 35% 才揭晓毛利率。下一句“那现金呢”回到讲者。第三镜另起现金口径，末镜算周转天数。正式使用时提供同版口播和字幕，替换所有图片与数据。

单镜任务可以从 [编号直接生成](agent.md#数据与镜头复用)。示例默认使用登记的演示资料。切换为 `type` 后，所有素材位都是 `null`。要用本期视频，把相应位置改成 `{"clip":"本期片段"}` 并在任务里登记文件，`surface` 调回 `auto`。

## 三种用法

1. **给原声和字幕。** `director: "pro"` 按字段次序、完整条件、单位和结论匹配 101 个数值组件。词序、语速、转写质量都会影响匹配。其余组件含人物、日期或原话，部分常见选择与经过也能按原话提取。只出现关键词时看 `inspect.financeSuggestions`，其中列出候选字段。人工查证后决定是否使用。
2. **指定某几段原话。** 用 `finance` 明确需要的图解。指定后，本片的高级图解按这份清单编排，其他句子照常排真人镜头。每一个素材位用一条已获准的照片或视频。缺图时选 `surface: "type"`，把素材位逐项填 `null`。数值模式需完整说出输入、结果名、结果值和相应单位，结论算不通会报错。不能根据关键词补数。单条规则最多覆盖 8 个连续语段，跨镜、重叠、停顿过长或语速太快时请拆开。用 `from: "@b03"` 区分重复句。
3. **写固定镜表。** `shots` 可用中文字段或按列顺序写数组。字段数、单位和日期由组件校验。指定镜头要自行核对资料和原声，系统只能验证结构、计算和部分时点。`cues` 依次给第一、第二组，三组时用 `factAt`，结论用 `thirdAt`。这些数字按镜头时长的比例填写。`type` 保留同一套数据和揭晓顺序，省去图片和视频。其余底板可选 `auto`、`paper`、`ink` 和 `open`。

### 完整的数值原话

```json
{
  "director": "pro",
  "srtText": "1\n00:00:00,000 --> 00:00:07,600\n营业收入800万元，营业成本520万元，毛利率35%。\n",
  "finance": [
    {"scene": "rv-h-report-gross", "surface": "type", "media": [null]}
  ]
}
```

### 灵活表达和人物叙事

`quote` 填原句，`anchors` 为每组读数和结论指明唯一出现的短语。先核对事实和指代。约数、限定条件和否定词随句保留。下面演示的决定要等“后者”出现。

```json
{
  "director": "pro",
  "srtText": "1\n00:00:00,000 --> 00:00:07,000\n再开门店，先建仓库，她选择了后者。\n",
  "finance": [{
    "quote": "再开门店，先建仓库，她选择了后者。",
    "anchors": ["再开门店", "先建仓库", "后者"],
    "shot": {
      "scene": "rv-h-story-choice",
      "surface": "type",
      "data": {"方案一画面": null, "方案二画面": null, "方案一": "再开门店", "方案二": "先建仓库", "选中序号": 2}
    }
  }]
}
```

### 固定镜表中的中文字段

```json
{
  "director": "pro",
  "shots": [{
    "scene": "rv-h-report-fcf",
    "unit": "亿元",
    "surface": "type",
    "data": {"主画面": null, "第二现场": null, "经营净流量": 8.2, "现金资本支出": 5.9},
    "seconds": 7,
    "says": "经营净流量8.2亿元，现金资本支出5.9亿元，自由现金流2.3亿元。"
  }]
}
```

### 复用时要对照什么

- 表中“同单位”由每镜的 `unit` 指定。不要混用元、万元和亿元。百分数按百分数填写，15% 填 `15`。已经写明单位的字段按该单位填。两个相同数字的字段仍各自等到对应词出现。
- 矩阵图把输入数量和单价归为一组，输出同理，两组之后才显示合计。批量计算先按完整精度核算，再对照口播所用精度。分母为零、日期不合法或数量不符合字段规则时修改输入。
- 用 `node agent.mjs example h-valuation` 取得多镜任务。七个新选题为 `h-shopmath`、`h-cashlens`、`h-capround`、`h-importfx`、`h-valuation`、`h-people`、`h-computecost`。在 [联动选题](linked.md) 查其余主题。
- 规则适合讲解示例。实际报表先核对期间、币种和公司披露口径。字段背景可参照 [SEC 财报入门](https://www.sec.gov/reportspubs/investor-publications/investorpubsbegfinstmtguidehtm.html)、[IAS 33 每股收益](https://www.ifrs.org/issued-standards/list-of-standards/ias-33-earnings-per-share/)、[IFRS 3 企业合并](https://www.ifrs.org/issued-standards/list-of-standards/ifrs-3-business-combinations/) 和 [美国能源部数据中心设计指南](https://www.energy.gov/sites/default/files/2024-07/best-practice-guide-data-center-design_0.pdf)。这些资料用于核查，不自动写进画面。

## 分类速查

### 生意与竞争 · 15 镜

| 组件与模板 | 表现方式 | 输入 | 结论或用途 |
| --- | --- | --- | --- |
| [收入靠产品还是服务](../Finance-Templates/scenes/rv-h-biz-mix.json) · [rv-h-biz-mix](../vertical.html#scene=rv-h-biz-mix) | 双片分账 · 2 份素材 | 产品收入（同单位）、服务收入（同单位） | 产品占比　产品收入 ÷ 两项收入合计。只用于恰好覆盖全部收入且互不重叠的两项。 |
| [这门生意占多大市场](../Finance-Templates/scenes/rv-h-biz-share.json) · [rv-h-biz-share](../vertical.html#scene=rv-h-biz-share) | 切开圆环 · 1 份素材 | 企业销售（同单位）、市场总额（同单位） | 市场份额　企业销售 ÷ 市场总额。地区、品类、渠道、含税口径和期间一致。 |
| [前两家拿走多少份额](../Finance-Templates/scenes/rv-h-biz-concentration.json) · [rv-h-biz-concentration](../vertical.html#scene=rv-h-biz-concentration) | 股权分格 · 2 份素材 | 第一名（%）、第二名（%） | 前两家合计　同一市场的前两名份额相加。输入百分数，例如三成填 30。 |
| [一笔订单买了多少](../Finance-Templates/scenes/rv-h-biz-ticket.json) · [rv-h-biz-ticket](../vertical.html#scene=rv-h-biz-ticket) | 明细小票 · 1 份素材 | 实付额（元）、成交订单（单） | 平均每单　已成交的实付总额 ÷ 成交订单数。退单与退款在分子分母中按同一范围处理。 |
| [拉来一位付费新客](../Finance-Templates/scenes/rv-h-biz-cac.json) · [rv-h-biz-cac](../vertical.html#scene=rv-h-biz-cac) | 两站接力 · 2 份素材 | 获客投入（元）、付费新客（人） | 每位获客成本　当期归属该批用户的获客投入 ÷ 去重付费新客。不要把留存支出混入。 |
| [获客投入多久收回](../Finance-Templates/scenes/rv-h-biz-payback.json) · [rv-h-biz-payback](../vertical.html#scene=rv-h-biz-payback) | 日历页 · 1 份素材 | 每客成本（元）、月毛利（元） | 收回所需　单客获客成本 ÷ 单客月毛利。假设用户持续付费且每月毛利不变，不折现。 |
| [回头客占比](../Finance-Templates/scenes/rv-h-biz-repeat.json) · [rv-h-biz-repeat](../vertical.html#scene=rv-h-biz-repeat) | 半圆仪表 · 1 份素材 | 复购客户（人）、购买客户（人） | 复购率　期内至少购买两次的人数 ÷ 同期购买人数。两项都按用户去重。 |
| [进店到付款的三道关](../Finance-Templates/scenes/rv-h-biz-conversion.json) · [rv-h-biz-conversion](../vertical.html#scene=rv-h-biz-conversion) | 逐级漏斗 · 3 份素材 | 进店（人）、试用（人）、付款（人） | 进店成交率　付款人数 ÷ 进店人数。试用为必经环节，同一批去重用户逐级递减。 |
| [每个活跃用户带来多少](../Finance-Templates/scenes/rv-h-biz-arpu.json) · [rv-h-biz-arpu](../vertical.html#scene=rv-h-biz-arpu) | 分式估值 · 1 份素材 | 当月收入（万元）、月活用户（万人） | 月均每用户　当月归属活跃用户的收入（万元）÷ 当月活跃用户（万人），分母也含免费用户。 |
| [老客户次年还值多少](../Finance-Templates/scenes/rv-h-biz-nrr.json) · [rv-h-biz-nrr](../vertical.html#scene=rv-h-biz-nrr) | 基期对读 · 2 份素材 | 期初经常收入（同单位）、同客期末（同单位） | 收入留存率　同批老客期末经常性收入 ÷ 期初经常性收入，含扩容、降配和流失，不含新增客户。 |
| [产线到底有多忙](../Finance-Templates/scenes/rv-h-biz-utilization.json) · [rv-h-biz-utilization](../vertical.html#scene=rv-h-biz-utilization) | 容量水位 · 1 份素材 | 实际产量（同单位）、可用产能（同单位） | 产能利用率　实际产量 ÷ 同期可用产能。此处产能取可达到的上限，不用可超出的额定目标。 |
| [上架后卖掉多少](../Finance-Templates/scenes/rv-h-biz-inventory.json) · [rv-h-biz-inventory](../vertical.html#scene=rv-h-biz-inventory) | 同尺横条 · 2 份素材 | 到货（同单位）、已售（同单位） | 售罄率　同一批次累计净售出件数 ÷ 该批次入库件数，期初没有旧库存混入。 |
| [品牌溢价有多大](../Finance-Templates/scenes/rv-h-biz-premium.json) · [rv-h-biz-premium](../vertical.html#scene=rv-h-biz-premium) | 前后对照 · 2 份素材 | 参照价格（同单位）、品牌价格（同单位） | 相对价差　品牌价格 ÷ 可比参照价格减一。选择同规格同条件商品，价差不等于品牌的因果贡献。 |
| [一笔授权费怎么算](../Finance-Templates/scenes/rv-h-biz-royalty.json) · [rv-h-biz-royalty](../vertical.html#scene=rv-h-biz-royalty) | 回折票据 · 1 份素材 | 计费销售额（同单位）、授权费率（%） | 应计授权费　计费销售额 × 授权费率。单一比例合同，不含保底、阶梯和其他费用。 |
| [门店扩张是开还是关](../Finance-Templates/scenes/rv-h-biz-network.json) · [rv-h-biz-network](../vertical.html#scene=rv-h-biz-network) | 过桥加减 · 2 份素材 | 期初门店（同单位）、新开（同单位）、关停（同单位） | 期末门店　期初门店加新开再减关停，口径不含迁址和加盟身份转换。 |

### 读懂财报 · 20 镜

| 组件与模板 | 表现方式 | 输入 | 结论或用途 |
| --- | --- | --- | --- |
| [毛利率拆给你看](../Finance-Templates/scenes/rv-h-report-gross.json) · [rv-h-report-gross](../vertical.html#scene=rv-h-report-gross) | 单据扣减 · 1 份素材 | 营业收入（同单位）、营业成本（同单位） | 毛利率　营业收入减营业成本，再除以营业收入。营业成本可以高于收入。 |
| [营业利润留几成](../Finance-Templates/scenes/rv-h-report-opmargin.json) · [rv-h-report-opmargin](../vertical.html#scene=rv-h-report-opmargin) | 分式估值 · 1 份素材 | 营业收入（同单位）、营业利润（同单位） | 营业利润率　营业利润 ÷ 营业收入。两项取自同一期间、同一合并范围。 |
| [净利率变了几个点](../Finance-Templates/scenes/rv-h-report-marginmove.json) · [rv-h-report-marginmove](../vertical.html#scene=rv-h-report-marginmove) | 利差刻度 · 2 份素材 | 上期净利率（%）、本期净利率（%） | 净利率变动　本期净利率减上期净利率。输入百分数，结果是百分点，允许跨越零点。 |
| [扣除非经常性损益](../Finance-Templates/scenes/rv-h-report-earnings.json) · [rv-h-report-earnings](../vertical.html#scene=rv-h-report-earnings) | 收支两侧 · 2 份素材 | 归母净利润（同单位）、归母非经常（同单位） | 扣非归母净利　归母净利润减归母口径的非经常性损益，须已扣除所得税和少数股东影响。损失填负数。 |
| [研发投入强度](../Finance-Templates/scenes/rv-h-report-rd.json) · [rv-h-report-rd](../vertical.html#scene=rv-h-report-rd) | 切开圆环 · 1 份素材 | 研发投入（同单位）、营业收入（同单位） | 研发强度　研发投入 ÷ 营业收入。说明研发投入是否含资本化部分，跨期保持口径一致。 |
| [三项费用合在一起](../Finance-Templates/scenes/rv-h-report-expenses.json) · [rv-h-report-expenses](../vertical.html#scene=rv-h-report-expenses) | 明细小票 · 1 份素材 | 销售费用（同单位）、管理费用（同单位）、研发费用（同单位） | 费用合计　销售、管理、研发三项费用加总，不含财务费用，研发费用须未计入管理费用。 |
| [经营现金扣掉资本开支](../Finance-Templates/scenes/rv-h-report-fcf.json) · [rv-h-report-fcf](../vertical.html#scene=rv-h-report-fcf) | 过桥加减 · 2 份素材 | 经营净流量（同单位）、现金资本支出（同单位） | 自由现金流　简化自由现金流取经营活动现金流量净额减现金资本支出。资本支出以正值填入，定义可能因公司而异。 |
| [利润有多少现金支撑](../Finance-Templates/scenes/rv-h-report-quality.json) · [rv-h-report-quality](../vertical.html#scene=rv-h-report-quality) | 同尺横条 · 2 份素材 | 合并净利润（同单位）、经营净流量（同单位） | 净现比　经营活动现金流量净额 ÷ 合并净利润。净利润为正才作这种比率对照，经营现金可以为负。 |
| [三类现金流对账](../Finance-Templates/scenes/rv-h-report-cashbridge.json) · [rv-h-report-cashbridge](../vertical.html#scene=rv-h-report-cashbridge) | 增减台阶 · 3 份素材 | 经营（同单位）、投资（同单位）、筹资（同单位） | 三项净额　三类净现金流按正负号相加。未计汇率变动等调整，与现金余额变动可能不同。 |
| [账面有钱还欠多少](../Finance-Templates/scenes/rv-h-report-netdebt.json) · [rv-h-report-netdebt](../vertical.html#scene=rv-h-report-netdebt) | 收支两侧 · 2 份素材 | 有息债务（同单位）、可抵现金（同单位） | 净债务　期末有息债务减可抵扣的现金及现金等价物，负值代表净现金。两项使用同一租赁和受限资金口径。 |
| [短债有多少流动资产](../Finance-Templates/scenes/rv-h-report-current.json) · [rv-h-report-current](../vertical.html#scene=rv-h-report-current) | 半圆仪表 · 1 份素材 | 流动资产（同单位）、流动负债（同单位） | 流动比率　期末流动资产 ÷ 流动负债。反映账面比例，不代表资产都能立即变现。 |
| [去掉慢变现的资产](../Finance-Templates/scenes/rv-h-report-quick.json) · [rv-h-report-quick](../vertical.html#scene=rv-h-report-quick) | 单据扣减 · 1 份素材 | 流动资产（同单位）、非速动项（同单位）、流动负债（同单位） | 速动比率　流动资产减存货、预付等非速动项目，再除以流动负债。剔除项不重复。 |
| [货款平均等多久](../Finance-Templates/scenes/rv-h-report-receivables.json) · [rv-h-report-receivables](../vertical.html#scene=rv-h-report-receivables) | 日历页 · 1 份素材 | 平均应收（同单位）、全年赊销（同单位） | 应收周转　平均贸易应收账款 ÷ 全年净赊销额 × 365 天。使用一致的含税口径。 |
| [货在仓库停多久](../Finance-Templates/scenes/rv-h-report-stockdays.json) · [rv-h-report-stockdays](../vertical.html#scene=rv-h-report-stockdays) | 日数回环 · 1 份素材 | 平均存货（同单位）、全年营业成本（同单位） | 存货周转　平均存货 ÷ 全年营业成本 × 365 天。库存按成本计量。 |
| [资金被占用几天](../Finance-Templates/scenes/rv-h-report-cycle.json) · [rv-h-report-cycle](../vertical.html#scene=rv-h-report-cycle) | 过桥加减 · 2 份素材 | 存货周转（天）、应收周转（天）、应付周转（天） | 现金周期　存货周转天数加应收周转天数，减应付周转天数。采用同一期间，现金转换周期可为负。 |
| [息税前利润够付息吗](../Finance-Templates/scenes/rv-h-report-interest.json) · [rv-h-report-interest](../vertical.html#scene=rv-h-report-interest) | 分式估值 · 1 份素材 | 息税前利润（同单位）、利息费用（同单位） | 利息保障　息税前利润 EBIT ÷ 同期利息费用。使用利息支出正数，排除利息收入净额。 |
| [每股分到多少利润](../Finance-Templates/scenes/rv-h-report-eps.json) · [rv-h-report-eps](../vertical.html#scene=rv-h-report-eps) | 回折票据 · 1 份素材 | 普通股收益（万元）、加权平均股数（万股） | 基本每股收益　归属于母公司普通股股东的调整后收益 ÷ 已发行在外普通股加权平均数，使用已追溯调整口径。 |
| [三步拆开净资产收益](../Finance-Templates/scenes/rv-h-report-roe.json) · [rv-h-report-roe](../vertical.html#scene=rv-h-report-roe) | 三段路标 · 3 份素材 | 净利率（%）、资产周转（次）、权益乘数（倍） | 净资产收益率　三因素杜邦分解。净利率 × 总资产周转率 × 权益乘数，使用配套的合并净利润、平均资产与平均权益。 |
| [扩大投入还是维持投入](../Finance-Templates/scenes/rv-h-report-capex.json) · [rv-h-report-capex](../vertical.html#scene=rv-h-report-capex) | 同尺横条 · 2 份素材 | 上年资本支出（同单位）、本年资本支出（同单位） | 支出同比　本年现金资本支出减上年，再除以上年。两期同样剔除收购对价等非可比项目。 |
| [跨几年平均长多快](../Finance-Templates/scenes/rv-h-report-cagr.json) · [rv-h-report-cagr](../vertical.html#scene=rv-h-report-cagr) | 复利足迹 · 1 份素材 | 期初收入（同单位）、期末收入（同单位）、间隔年数（年） | 复合年增长率　期末收入 ÷ 期初收入，取间隔年数次方根后减一。年数填间隔数，图中的曲线为等效复合路径。 |

### 股权与并购 · 15 镜

| 组件与模板 | 表现方式 | 输入 | 结论或用途 |
| --- | --- | --- | --- |
| [增资后公司值多少](../Finance-Templates/scenes/rv-h-deal-post.json) · [rv-h-deal-post](../vertical.html#scene=rv-h-deal-post) | 过桥加减 · 2 份素材 | 投前估值（同单位）、新增投资（同单位） | 投后估值　投前股权估值加本轮新增股本投资。假设同价增资，不含老股转让和其他调整。 |
| [新钱换到多少股权](../Finance-Templates/scenes/rv-h-deal-stake.json) · [rv-h-deal-stake](../vertical.html#scene=rv-h-deal-stake) | 切开圆环 · 1 份素材 | 新钱（同单位）、投后估值（同单位） | 新股东持股　同价新增投资 ÷ 投后股权估值。未计期权池、可转债等潜在稀释。 |
| [老股东被稀释到几成](../Finance-Templates/scenes/rv-h-deal-dilution.json) · [rv-h-deal-dilution](../vertical.html#scene=rv-h-deal-dilution) | 股权分格 · 2 份素材 | 原持股（%）、投前估值（同单位）、新增投资（同单位） | 增资后持股　原持股比例乘投前估值，再除以投前估值与新增投资之和。全为同价增资，老股东不跟投，也不买卖旧股。 |
| [两层持股穿透](../Finance-Templates/scenes/rv-h-deal-lookthrough.json) · [rv-h-deal-lookthrough](../vertical.html#scene=rv-h-deal-lookthrough) | 三段路标 · 3 份素材 | 上层持股（%）、下层持股（%） | 间接权益　单条持股链的两段权益比例相乘。只计算经济权益，不推断控制权或投票权。 |
| [不同表决权有多少票](../Finance-Templates/scenes/rv-h-deal-vote.json) · [rv-h-deal-vote](../vertical.html#scene=rv-h-deal-vote) | 双片分账 · 2 份素材 | 甲类股数（万股）、每股票数（票）、乙类股数（万股） | 甲类票权　甲类股数乘每股票数，再除以总票数。乙类每股一票，全部有权表决。 |
| [期权全部行权之后](../Finance-Templates/scenes/rv-h-deal-options.json) · [rv-h-deal-options](../vertical.html#scene=rv-h-deal-options) | 半圆仪表 · 1 份素材 | 现有股份（同单位）、新增期权（同单位） | 新增股份占比　每份期权对应一股新增普通股。期权股数 ÷ 行权后总股数，不计算会计稀释每股收益。 |
| [收购价比公告前高多少](../Finance-Templates/scenes/rv-h-deal-premium.json) · [rv-h-deal-premium](../vertical.html#scene=rv-h-deal-premium) | 前后对照 · 2 份素材 | 基准股价（同单位）、每股对价（同单位） | 收购溢价　每股对价减未受消息影响的基准股价，再除以该基准价。使用同一股本与除权口径。 |
| [并购对价怎么分](../Finance-Templates/scenes/rv-h-deal-payment.json) · [rv-h-deal-payment](../vertical.html#scene=rv-h-deal-payment) | 双片分账 · 2 份素材 | 现金支付（同单位）、股份对价（同单位） | 现金占比　现金支付 ÷ 现金与股份公允价值合计。只适用于恰好这两类对价的交易。 |
| [买下公司多出的商誉](../Finance-Templates/scenes/rv-h-deal-goodwill.json) · [rv-h-deal-goodwill](../vertical.html#scene=rv-h-deal-goodwill) | 收支两侧 · 2 份素材 | 转移对价（同单位）、净资产公允值（同单位） | 商誉　一次取得全部股权的非同一控制下业务合并。转移对价减已调整的可辨认净资产公允价值，负差额须复核。 |
| [换股合并能换几股](../Finance-Templates/scenes/rv-h-deal-swap.json) · [rv-h-deal-swap](../vertical.html#scene=rv-h-deal-swap) | 回折票据 · 1 份素材 | 原有股数（股）、每股可换（股） | 理论换得　原股数乘换股比率。未处理碎股、现金替代或税费。 |
| [股权价值转企业价值](../Finance-Templates/scenes/rv-h-deal-ev.json) · [rv-h-deal-ev](../vertical.html#scene=rv-h-deal-ev) | 增减台阶 · 3 份素材 | 股权价值（同单位）、有息债务（同单位）、现金等价物（同单位） | 企业价值　简化 EV 为普通股股权价值加有息债务，减现金及现金等价物。假定没有少数股权、优先股等其他调整。 |
| [回购注销后还剩多少](../Finance-Templates/scenes/rv-h-deal-buyback.json) · [rv-h-deal-buyback](../vertical.html#scene=rv-h-deal-buyback) | 单据扣减 · 1 份素材 | 注销前股数（同单位）、实际注销（同单位） | 注销后股数　注销前已发行股份减实际注销股份。尚在回购账户但尚未注销的股份不能扣减。 |
| [增发实际到手多少](../Finance-Templates/scenes/rv-h-deal-raise.json) · [rv-h-deal-raise](../vertical.html#scene=rv-h-deal-raise) | 明细小票 · 1 份素材 | 发行股数（万股）、发行价格（元）、发行费用（万元） | 募集净额　发行股数（万股）乘发行价格（元），再扣减同口径发行费用（万元）。不含老股转让。 |
| [解禁数量占总股本多少](../Finance-Templates/scenes/rv-h-deal-lockup.json) · [rv-h-deal-lockup](../vertical.html#scene=rv-h-deal-lockup) | 容量水位 · 1 份素材 | 本次解禁（同单位）、总股本（同单位） | 解禁占比　本次解禁股数 ÷ 解禁时总股本。解禁数量不等于实际卖出数量。 |
| [老股转让款归谁](../Finance-Templates/scenes/rv-h-deal-exit.json) · [rv-h-deal-exit](../vertical.html#scene=rv-h-deal-exit) | 两站接力 · 2 份素材 | 转让股数（万股）、成交单价（元） | 卖方转让款　老股转让股数（万股）乘每股成交价（元）。款项归卖方，不计税费，不计公司融资。 |

### 宏观与资金 · 15 镜

| 组件与模板 | 表现方式 | 输入 | 结论或用途 |
| --- | --- | --- | --- |
| [货物贸易顺差还是逆差](../Finance-Templates/scenes/rv-h-macro-trade.json) · [rv-h-macro-trade](../vertical.html#scene=rv-h-macro-trade) | 双向流量 · 2 份素材 | 出口额（同单位）、进口额（同单位） | 货物贸易差额　同一统计范围内货物出口减货物进口。正为顺差，负为逆差，不含服务。 |
| [跨境资金净流向](../Finance-Templates/scenes/rv-h-macro-flow.json) · [rv-h-macro-flow](../vertical.html#scene=rv-h-macro-flow) | 双向流量 · 2 份素材 | 流入（同单位）、流出（同单位） | 资金净流入　站在同一经济体一侧，指定渠道的流入减流出，两项都填正数或零。不混用国际收支表的记账符号。 |
| [外币货款折成本币](../Finance-Templates/scenes/rv-h-macro-fx.json) · [rv-h-macro-fx](../vertical.html#scene=rv-h-macro-fx) | 两站接力 · 2 份素材 | 货款（万美元）、人民币每美元（元） | 折合人民币　美元金额（万美元）乘同一时点的人民币每美元汇率。未计点差、套保与税费。 |
| [汇率变化多付多少钱](../Finance-Templates/scenes/rv-h-macro-exposure.json) · [rv-h-macro-exposure](../vertical.html#scene=rv-h-macro-exposure) | 收支两侧 · 2 份素材 | 应付美元（万美元）、原汇率（元）、新汇率（元） | 人民币增付　固定美元负债乘人民币每美元汇率的变动，正为多付，负为少付。未套保且忽略点差。 |
| [同样的出口能换回多少](../Finance-Templates/scenes/rv-h-macro-terms.json) · [rv-h-macro-terms](../vertical.html#scene=rv-h-macro-terms) | 基期对读 · 2 份素材 | 出口价格、进口价格 | 贸易条件指数　同一基期出口价格指数 ÷ 进口价格指数 × 100。基期为 100，不直接表示贸易金额。 |
| [政策利率动了多少基点](../Finance-Templates/scenes/rv-h-macro-policy.json) · [rv-h-macro-policy](../vertical.html#scene=rv-h-macro-policy) | 利差刻度 · 2 份素材 | 调整前（%）、调整后（%） | 利率变动　新利率减旧利率。两项输入百分数，每一个百分点等于一百个基点。 |
| [长短端利差倒挂了吗](../Finance-Templates/scenes/rv-h-macro-yieldcurve.json) · [rv-h-macro-yieldcurve](../vertical.html#scene=rv-h-macro-yieldcurve) | 利差刻度 · 2 份素材 | 两年期（%）、十年期（%） | 十年减两年　同一时点、同一发行主体与币种，十年期收益率减两年期收益率，再乘 100。负值表示这一段倒挂。 |
| [名义利率扣除通胀](../Finance-Templates/scenes/rv-h-macro-real.json) · [rv-h-macro-real](../vertical.html#scene=rv-h-macro-real) | 分式估值 · 1 份素材 | 名义利率（%）、同期通胀（%） | 实际利率　同期间的 1 加名义利率，除以 1 加实际通胀率，再减一。输入百分数，使用精确复合关系。 |
| [物价同比是怎么算的](../Finance-Templates/scenes/rv-h-macro-cpi.json) · [rv-h-macro-cpi](../vertical.html#scene=rv-h-macro-cpi) | 基期对读 · 2 份素材 | 上年同月、本月 | 物价同比　本月固定基期价格指数 ÷ 上年同月同一基期指数减一。不能把两个月的同比读数相除。 |
| [采购经理指数离五十多远](../Finance-Templates/scenes/rv-h-macro-pmi.json) · [rv-h-macro-pmi](../vertical.html#scene=rv-h-macro-pmi) | 零点差尺 · 1 份素材 | 上月读数（%）、本月读数（%） | 本月距五十　以百分数表示的本月 PMI 减 50，上月用于方向对照。距离不是产出增速。 |
| [名义产出换成平减指数](../Finance-Templates/scenes/rv-h-macro-deflator.json) · [rv-h-macro-deflator](../vertical.html#scene=rv-h-macro-deflator) | 分式估值 · 1 份素材 | 名义产出（同单位）、实质产出（同单位） | 平减指数　同一经济体同期名义 GDP ÷ 以基期价格表示的实际 GDP × 100。须使用配套的水平值。 |
| [收支缺口对照](../Finance-Templates/scenes/rv-h-macro-fiscal.json) · [rv-h-macro-fiscal](../vertical.html#scene=rv-h-macro-fiscal) | 收支两侧 · 2 份素材 | 预算收入（同单位）、预算支出（同单位） | 支出减收入　指定预算支出减收入，仅作两项差额对照。未含调入调出、结转等其他安排。 |
| [公共债务放到经济体量里](../Finance-Templates/scenes/rv-h-macro-debt.json) · [rv-h-macro-debt](../vertical.html#scene=rv-h-macro-debt) | 切开圆环 · 1 份素材 | 债务余额（同单位）、全年名义产出（同单位） | 债务占产出　年末指定口径公共债务余额 ÷ 当年名义 GDP。明确政府层级与债务范围，比率可以超过百分之百。 |
| [外储覆盖几个月进口](../Finance-Templates/scenes/rv-h-macro-reserve.json) · [rv-h-macro-reserve](../vertical.html#scene=rv-h-macro-reserve) | 日数回环 · 1 份素材 | 外汇储备（同单位）、月均进口（同单位） | 进口覆盖　期末可用外汇储备 ÷ 指定期间月均进口支出。假定进口节奏不变，不评价整体偿债能力。 |
| [公开市场当天净投放](../Finance-Templates/scenes/rv-h-macro-injection.json) · [rv-h-macro-injection](../vertical.html#scene=rv-h-macro-injection) | 过桥加减 · 2 份素材 | 当日投放（同单位）、当日到期（同单位） | 净投放　同一工具新增投放减到期回笼。负值为净回笼，不等于全部流动性变化。 |

### 行情与估值 · 15 镜

| 组件与模板 | 表现方式 | 输入 | 结论或用途 |
| --- | --- | --- | --- |
| [总市值怎么算](../Finance-Templates/scenes/rv-h-market-cap.json) · [rv-h-market-cap](../vertical.html#scene=rv-h-market-cap) | 报价屏 · 1 份素材 | 股价（元）、总股本（亿股） | 总市值　同一时点股价（元）乘总股本（亿股）。假设只有一种同价普通股。 |
| [一块盈利值几倍](../Finance-Templates/scenes/rv-h-market-pe.json) · [rv-h-market-pe](../vertical.html#scene=rv-h-market-pe) | 分式估值 · 1 份素材 | 总市值（同单位）、滚动归母利润（同单位） | 滚动市盈率　普通股总市值 ÷ 过去十二个月归属普通股股东的净利润。本镜只展示正盈利时的 PE。 |
| [市价和账面净资产](../Finance-Templates/scenes/rv-h-market-pb.json) · [rv-h-market-pb](../vertical.html#scene=rv-h-market-pb) | 分式估值 · 1 份素材 | 总市值（同单位）、普通股净资产（同单位） | 市净率　普通股总市值 ÷ 同一股本范围的最新普通股账面净资产。分母必须为正。 |
| [市值相当于几倍收入](../Finance-Templates/scenes/rv-h-market-ps.json) · [rv-h-market-ps](../vertical.html#scene=rv-h-market-ps) | 回折票据 · 1 份素材 | 总市值（同单位）、滚动收入（同单位） | 滚动市销率　总市值 ÷ 过去十二个月营业收入。分母为同一企业的正收入。 |
| [买入价对应的现金股息](../Finance-Templates/scenes/rv-h-market-dividend.json) · [rv-h-market-dividend](../vertical.html#scene=rv-h-market-dividend) | 半圆仪表 · 1 份素材 | 每股股息（同单位）、参照股价（同单位） | 股息率　过去十二个月每股税前现金股息 ÷ 同口径参照股价。不推断未来分红。 |
| [利润里有多少拿去分红](../Finance-Templates/scenes/rv-h-market-payout.json) · [rv-h-market-payout](../vertical.html#scene=rv-h-market-payout) | 切开圆环 · 1 份素材 | 现金分红（同单位）、归母利润（同单位） | 现金分红率　归属该期间的普通股现金分红 ÷ 同期归属普通股利润。可以超过百分之百，未计回购。 |
| [基金成交价偏离净值多少](../Finance-Templates/scenes/rv-h-market-etf.json) · [rv-h-market-etf](../vertical.html#scene=rv-h-market-etf) | 零点差尺 · 1 份素材 | 每份净值（同单位）、市场价格（同单位） | 折溢价率　ETF 同一估值时点的市场价格减每份净值，再除以每份净值。负为折价，正为溢价。 |
| [分红算进回报](../Finance-Templates/scenes/rv-h-market-return.json) · [rv-h-market-return](../vertical.html#scene=rv-h-market-return) | 报价屏 · 1 份素材 | 期初价（同单位）、期末价（同单位）、期间派息（同单位） | 持有期回报　期末未复权价格减期初未复权价格，加期间每股现金派息，再除以期初价格。无拆并股，不再投资，未计税费。 |
| [离阶段高位还有多远](../Finance-Templates/scenes/rv-h-market-drawdown.json) · [rv-h-market-drawdown](../vertical.html#scene=rv-h-market-drawdown) | 同尺横条 · 2 份素材 | 前期高位（同单位）、当前点位（同单位） | 当前回撤　前期高位减当前点位，再除以高位。回撤按正幅度表示，不代表历史最大回撤。 |
| [跌完要涨多少才回本](../Finance-Templates/scenes/rv-h-market-recover.json) · [rv-h-market-recover](../vertical.html#scene=rv-h-market-recover) | 半圆仪表 · 1 份素材 | 初始金额（元）、现有金额（元） | 回本所需涨幅　初始金额减当前金额，再除以当前金额。假设期间无资金进出和费用，当前金额为正且不高于初始值。 |
| [流通股换手有多快](../Finance-Templates/scenes/rv-h-market-turnover.json) · [rv-h-market-turnover](../vertical.html#scene=rv-h-market-turnover) | 容量水位 · 1 份素材 | 成交股数（同单位）、流通股数（同单位） | 换手率　指定期间成交股数 ÷ 同口径流通股数。重复成交可以令比率超过百分之百。 |
| [一天的振幅怎么算](../Finance-Templates/scenes/rv-h-market-range.json) · [rv-h-market-range](../vertical.html#scene=rv-h-market-range) | 报价屏 · 1 份素材 | 最高价（同单位）、最低价（同单位）、昨收价（同单位） | 当日振幅　当日最高价减最低价，再除以昨收价。使用同一交易场所的可比价格。 |
| [有没有跑赢基准](../Finance-Templates/scenes/rv-h-market-excess.json) · [rv-h-market-excess](../vertical.html#scene=rv-h-market-excess) | 利差刻度 · 2 份素材 | 基准回报（%）、组合回报（%） | 超额回报　同期间简单组合回报率减基准回报率，结果以百分点表示。股息与费用口径一致。 |
| [一只成分股拉动多少](../Finance-Templates/scenes/rv-h-market-weight.json) · [rv-h-market-weight](../vertical.html#scene=rv-h-market-weight) | 零点差尺 · 1 份素材 | 期初权重（%）、当期回报（%） | 指数贡献　期初权重乘该成分的区间回报。单期固定持仓、无中途调仓，按百分点显示。 |
| [今天成交是平时几倍](../Finance-Templates/scenes/rv-h-market-volume.json) · [rv-h-market-volume](../vertical.html#scene=rv-h-market-volume) | 同尺横条 · 2 份素材 | 前五日均额（同单位）、今日成交（同单位） | 成交额倍数　今日全日成交额 ÷ 此前五个完整交易日的日均成交额。均值不含今天。 |

### 人物与事件 · 15 镜

| 组件与模板 | 表现方式 | 输入 | 结论或用途 |
| --- | --- | --- | --- |
| [一个人从哪里起步](../Finance-Templates/scenes/rv-h-story-founder.json) · [rv-h-story-founder](../vertical.html#scene=rv-h-story-founder) | 人物档案 · 2 份素材 | 人物、原来身份、转身做了 | 后来　第一张放人物或工作照，第二张放新事业。先交代名字和旧身份，最后翻出新角色。 |
| [从宣布到落地](../Finance-Templates/scenes/rv-h-story-timeline.json) · [rv-h-story-timeline](../vertical.html#scene=rv-h-story-timeline) | 事件时间线 · 2 份素材 | 公开日、落地日 | 相隔　两次事件按自然日计算间隔，不含起始日，可跨闰年。素材依次放公开记录与落地现场。 |
| [掌舵多久交棒](../Finance-Templates/scenes/rv-h-story-tenure.json) · [rv-h-story-tenure](../vertical.html#scene=rv-h-story-tenure) | 日历页 · 1 份素材 | 上任年份（年）、交接年份（年） | 相隔年份　交接年份减上任年份，仅衡量年份差，未知月份时不当作足年任期。 |
| [一句原话改变方向](../Finance-Templates/scenes/rv-h-story-quote.json) · [rv-h-story-quote](../vertical.html#scene=rv-h-story-quote) | 原话摘录 · 1 份素材 | 发言人、场合、原话 | 原话　放讲话现场或原文照片。填写已核对的短句，保留原意与上下文，原话到第三拍才出现。 |
| [生意转向的那一刻](../Finance-Templates/scenes/rv-h-story-pivot.json) · [rv-h-story-pivot](../vertical.html#scene=rv-h-story-pivot) | 前后对照 · 2 份素材 | 从前、后来、契机 | 转折点　对照两种实际业务，最后点明经材料确认的转折事件。不能仅凭时间先后写成因果。 |
| [两条路最后选哪条](../Finance-Templates/scenes/rv-h-story-choice.json) · [rv-h-story-choice](../vertical.html#scene=rv-h-story-choice) | 分岔路径 · 2 份素材 | 方案一、方案二、选中序号 | 最后选择　两种备选方案分别配图。选中序号填 1 或 2，结论从原文取回，不重复输入。 |
| [交班前后谁负责](../Finance-Templates/scenes/rv-h-story-handoff.json) · [rv-h-story-handoff](../vertical.html#scene=rv-h-story-handoff) | 两站接力 · 2 份素材 | 交出人、接手人、交接业务 | 交接范围　按交出、接手的顺序放人像或工作现场。最后明确交接职责，不把职位变动写成股权转让。 |
| [三次迁移的足迹](../Finance-Templates/scenes/rv-h-story-path.json) · [rv-h-story-path](../vertical.html#scene=rv-h-story-path) | 三段路标 · 3 份素材 | 第一站、第二站、第三站 | 第三站　三段地点或渠道随原话依次出现。第三站的实拍和短注同时揭晓。 |
| [一件事的起因和余波](../Finance-Templates/scenes/rv-h-story-incident.json) · [rv-h-story-incident](../vertical.html#scene=rv-h-story-incident) | 事件时间线 · 3 份素材 | 先发生、随后、最新进展 | 最新进展　按已证实的事件顺序放三段素材，最后交代时间截止点前的最新进展。 |
| [当初的承诺兑现了吗](../Finance-Templates/scenes/rv-h-story-pledge.json) · [rv-h-story-pledge](../vertical.html#scene=rv-h-story-pledge) | 前后对照 · 2 份素材 | 承诺日期、完成日期 | 履约进度　比较承诺与实际完成日期。早于目标显示提前天数，晚于目标显示延后天数，恰好同日显示如期。 |
| [争议与当事人回应](../Finance-Templates/scenes/rv-h-story-response.json) · [rv-h-story-response](../vertical.html#scene=rv-h-story-response) | 原话摘录 · 2 份素材 | 争议点、回应方、回应原话 | 回应　一侧放问题相关材料，另一侧放回应原件。准确摘录发言，不把一方回应当作已证实事实。 |
| [旧名字和新招牌](../Finance-Templates/scenes/rv-h-story-alias.json) · [rv-h-story-alias](../vertical.html#scene=rv-h-story-alias) | 人物档案 · 2 份素材 | 原名称、新名称、启用日期 | 启用日期　旧标识和新标识并置，最后标出生效日期。只表达名称变化，不推断主体变更。 |
| [原计划和实际结果](../Finance-Templates/scenes/rv-h-story-proof.json) · [rv-h-story-proof](../vertical.html#scene=rv-h-story-proof) | 分岔路径 · 2 份素材 | 原计划、实际进展、仍需 | 下一道关　用一页计划和一段最新现场核对两种进度。末拍给出材料明确列出的下一条件。 |
| [从第一单到第一个里程碑](../Finance-Templates/scenes/rv-h-story-first.json) · [rv-h-story-first](../vertical.html#scene=rv-h-story-first) | 日数回环 · 1 份素材 | 首单日、里程碑日 | 走了　从首单记录到指定里程碑的自然日差。订单号、目标内容由口播和素材原文交代。 |
| [危机之后怎么恢复](../Finance-Templates/scenes/rv-h-story-rescue.json) · [rv-h-story-rescue](../vertical.html#scene=rv-h-story-rescue) | 三段路标 · 3 份素材 | 困难、应对、结果 | 后续观察　按困难、应对动作、后续观察分三拍。最后一项只写已核实的结果，避免暗示唯一原因。 |

### 算力与芯片 · 20 镜

| 组件与模板 | 表现方式 | 输入 | 结论或用途 |
| --- | --- | --- | --- |
| [一次调用两笔钱](../Finance-Templates/scenes/rv-h-tech-tokens.json) · [rv-h-tech-tokens](../vertical.html#scene=rv-h-tech-tokens) | 输入输出账 · 2 份素材 | 输入百万词元、输入单价（元）、输出百万词元、输出单价（元） | 调用合计　输入、输出分别按百万 token 和每百万单价相乘再相加。未含缓存、工具和分段计费。 |
| [缓存命中省多少](../Finance-Templates/scenes/rv-h-tech-cached.json) · [rv-h-tech-cached](../vertical.html#scene=rv-h-tech-cached) | 单据扣减 · 1 份素材 | 命中百万词元、原单价（元）、缓存单价（元） | 节省输入费　命中的百万 token 数乘正常输入和缓存输入单价之差。忽略缓存写入和存储费用。 |
| [调用预算够多少次](../Finance-Templates/scenes/rv-h-tech-budget.json) · [rv-h-tech-budget](../vertical.html#scene=rv-h-tech-budget) | 容量水位 · 1 份素材 | 预算（元）、每次费用（元） | 完整调用　预算 ÷ 每次固定费用，向下取整。按万分之一元转换为整数，避免浮点误差。 |
| [模型吐字到底多快](../Finance-Templates/scenes/rv-h-tech-throughput.json) · [rv-h-tech-throughput](../vertical.html#scene=rv-h-tech-throughput) | 报价屏 · 1 份素材 | 输出词元（个）、实测用时（秒） | 输出吞吐　批次所有已输出 token ÷ 同一测试窗口实际秒数。区分总吞吐与单用户速度。 |
| [首字出现之前时间花在哪](../Finance-Templates/scenes/rv-h-tech-latency.json) · [rv-h-tech-latency](../vertical.html#scene=rv-h-tech-latency) | 时延接续 · 2 份素材 | 传输（毫秒）、排队（毫秒）、首次处理（毫秒） | 首词元延迟　首个 token 到达前实测的三段互不重叠耗时相加。传输含发送及首词元返回的网络时间。 |
| [上下文还能放多少](../Finance-Templates/scenes/rv-h-tech-context.json) · [rv-h-tech-context](../vertical.html#scene=rv-h-tech-context) | 容量水位 · 1 份素材 | 窗口（个）、已占（个）、预留输出（个） | 剩余可输入　共享窗口总 token 数减已有内容及预留输出。已占部分含系统指令与工具消息。 |
| [同一组题多答对多少](../Finance-Templates/scenes/rv-h-tech-bench.json) · [rv-h-tech-bench](../vertical.html#scene=rv-h-tech-bench) | 同尺横条 · 2 份素材 | 旧版答对（题）、新版答对（题）、总题数（题） | 准确率变化　新版与旧版正确题数之差 ÷ 总题数 × 100。题集、评分规则和抽样方法须一致。 |
| [一轮训练消耗多少卡时](../Finance-Templates/scenes/rv-h-tech-gpu.json) · [rv-h-tech-gpu](../vertical.html#scene=rv-h-tech-gpu) | 机柜连乘 · 2 份素材 | 加速卡（张）、每卡用时（小时） | 计算用量　卡数乘每张卡的实际使用时长。固定并行规模，不能当作有效浮点运算量。 |
| [租卡的账单怎么算](../Finance-Templates/scenes/rv-h-tech-rental.json) · [rv-h-tech-rental](../vertical.html#scene=rv-h-tech-rental) | 明细小票 · 1 份素材 | 计费卡时（卡时）、每卡时价（元） | 租卡账单　计费卡时乘单价。假定统一费率，未计存储、带宽和折扣。 |
| [模型权重需要多少显存](../Finance-Templates/scenes/rv-h-tech-memory.json) · [rv-h-tech-memory](../vertical.html#scene=rv-h-tech-memory) | 晶圆阵列 · 1 份素材 | 参数量（亿）、每参数位数（位） | 纯权重体积　参数量（亿）乘每参数位数再除以 80，按十进制 GB。忽略量化元数据、缓存和运行时开销。 |
| [数据中心有多少额外用电](../Finance-Templates/scenes/rv-h-tech-pue.json) · [rv-h-tech-pue](../vertical.html#scene=rv-h-tech-pue) | 分式估值 · 1 份素材 | 设施总耗电（同单位）、设备耗电（同单位） | 能效比 PUE　数据中心总能耗 ÷ 同期 IT 设备能耗。使用同一计量边界，设施总量包含 IT 部分。 |
| [一座机房一天耗多少电](../Finance-Templates/scenes/rv-h-tech-power.json) · [rv-h-tech-power](../vertical.html#scene=rv-h-tech-power) | 机柜连乘 · 2 份素材 | 机柜数（台）、每柜平均功率（kW）、运行时间（小时） | 设备用电　运行机柜数 × 每柜实测平均千瓦数 × 小时数。只含机柜用电，不含机房公共负载。 |
| [电价变化牵动多少成本](../Finance-Templates/scenes/rv-h-tech-bill.json) · [rv-h-tech-bill](../vertical.html#scene=rv-h-tech-bill) | 利差刻度 · 2 份素材 | 原电价（元）、新电价（元）、用电量（万度） | 电费变动　每度电综合单价的变化乘固定用电量（万度）。忽略需量电费等独立收费项。 |
| [一片晶圆有多少颗合格](../Finance-Templates/scenes/rv-h-tech-yield.json) · [rv-h-tech-yield](../vertical.html#scene=rv-h-tech-yield) | 晶圆阵列 · 1 份素材 | 测试裸片（颗）、通过测试（颗） | 测试良率　通过测试的裸片数 ÷ 同批已测裸片总数。图形只表示比例，不推断晶圆缺陷位置。 |
| [一颗合格裸片摊多少钱](../Finance-Templates/scenes/rv-h-tech-diecost.json) · [rv-h-tech-diecost](../vertical.html#scene=rv-h-tech-diecost) | 回折票据 · 1 份素材 | 单片晶圆成本（元）、合格裸片（颗） | 每颗分摊　单片晶圆成本 ÷ 该片合格裸片数量。只算分摊的晶圆成本，未含封测等后续费用。 |
| [从裸片到封装交付](../Finance-Templates/scenes/rv-h-tech-package.json) · [rv-h-tech-package](../vertical.html#scene=rv-h-tech-package) | 逐级漏斗 · 3 份素材 | 投入（颗）、封装通过（颗）、终测通过（颗） | 全程通过率　终测合格数量 ÷ 初始投入数量。假设每件一颗裸片、同批次且不补料。 |
| [哪一环卡住出货](../Finance-Templates/scenes/rv-h-tech-constraint.json) · [rv-h-tech-constraint](../vertical.html#scene=rv-h-tech-constraint) | 最窄一环 · 3 份素材 | 前道产能（同单位）、封装产能（同单位）、测试产能（同单位） | 出货上限　同一时段串联三步取可用产能最小值。统一折成成品当量，不含期初在制品。 |
| [交货周期拆成几段](../Finance-Templates/scenes/rv-h-tech-lead.json) · [rv-h-tech-lead](../vertical.html#scene=rv-h-tech-lead) | 时延接续 · 2 份素材 | 制造（天）、封测（天）、配送（天） | 交付周期　严格串行、不重叠的生产、封装测试和配送天数相加。并行任务请按实际关键路径计算。 |
| [一批服务器能装多少卡](../Finance-Templates/scenes/rv-h-tech-cluster.json) · [rv-h-tech-cluster](../vertical.html#scene=rv-h-tech-cluster) | 机柜连乘 · 2 份素材 | 机架数（组）、每架服务器（台）、每台卡数（张） | 满配卡数　同一配置机架数 × 每架服务器数 × 每台加速卡数。仅算满配物理槽位数量。 |
| [传一份数据至少多久](../Finance-Templates/scenes/rv-h-tech-bandwidth.json) · [rv-h-tech-bandwidth](../vertical.html#scene=rv-h-tech-bandwidth) | 两站接力 · 2 份素材 | 数据体积（GB）、有效速率（Gb/s） | 传输用时　十进制 GB 乘 8 再除以有效 Gb/s。假设净传输速率不变，不含启动时间。 |
