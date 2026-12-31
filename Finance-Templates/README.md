# 财经口播模板库

按用途找一份 JSON，换成本期口播、数据和素材。模板需要工作室的渲染代码、字体和音效。示例数字和文案只用于试排。

[真人索引 CSV](presenter-index.csv) · [真人索引 JSON](presenter-index.json) · [全库 CSV](index.csv) · [全库 JSON](index.json)

| 目录 | 使用场景 | 如何复用 |
| --- | --- | --- |
| [scenes](scenes/) | 一镜讲一个概念 | 保留原切点，替换 `says`、标题、数据、单位和素材 |
| [layers](layers/) | 局部标记或圈画 | 将示例的 `_layers` 放进目标镜头，检查起止时刻与位置 |
| [recipes](recipes/) | 一组镜头讲一件事 | 用作结构参考，重新对齐本期的原声、字幕和切点 |
| [formats](formats/) | 同类选题按期换数据 | 用 `values` 联动更新整组镜头，保留原始参数文件 |

高级财经 115 镜见 [高级财经手册](../docs/analysis.md)。用 node agent.mjs show rv-h-report-fcf 查中文字段、计算口径和示例结果。七套联动选题可从 h-shopmath、h-cashlens、h-capround、h-importfx、h-valuation、h-people、h-computecost 开始。正式镜头使用实测数据和自己的口播。

## 找到第一份可用模板

Agent 先按 `label`、`use` 和 `media` 筛选索引，再读取 `file` 指向的配置。路径从本目录起算。以下命令在包含 `agent.mjs` 的仓库根目录运行。

```sh
node agent.mjs catalog scenes 回款 6
node agent.mjs show rv-h-receipt scenes
node agent.mjs validate Finance-Templates/formats/cash-bridge.json
node agent.mjs sheet Finance-Templates/recipes/coffee.json
```

- **真人和资料**　`rv-h-pause` 留真人，`rv-h-inset` 放单幅资料，`rv-h-stack` 叠特写，`rv-h-mosaic` 一主两辅，`rv-h-tear` 叠原文。
- **经营数据**　订单、门店、财报、调用成本可选 `h-order`、`h-store`、`h-report`、`h-tokens`。合同和订阅可选 `h-contract`、`h-cohort`。
- **精剪**　从仓库的 `docs/shot-guide.md` 查表达方法，`docs/house-style.md` 查版式与口播规范，`docs/delivery.md` 查验收方法。

下载独立模板包时先放到工作室根目录下的 `Finance-Templates/`，或将命令里的模板路径改为实际位置。打开本地 `vertical.html` 可查看和编辑。无需上传私人素材。
