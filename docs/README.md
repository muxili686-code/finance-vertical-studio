# 制作手册

[返回首页](../README.md) · [Agent 入口](../SKILL.md) · [命令与接口](agent.md) · [完整组件索引](vertical-index.md)

**新项目从 `agent.mjs` 开始。** 以下命令都在仓库根目录运行。`studio.mjs` 的手动预览和旧画廊放在[旧版指南](legacy.md)。

## 按制作阶段查找

| 阶段 | 当前要解决的问题 | 读哪份文档 |
| --- | --- | --- |
| 素材检索 | 照片和视频内容识别、选片段、检查竖裁、审候选 | [按画面找实拍](retrieval.md) · [主题池与原件](sourcing.md) |
| 镜头决策 | 八类题材、全片重点、问答回切、候选素材与时点 | [真人口播导演手册](directing.md) |
| 专业导演 | 一次交片、栏目偏好、数字到词、局部修订 | [专业导演](director.md) · [115 个高级财经图解](analysis.md) |
| 接片 | 交付到哪一步、能用哪些素材、如何续接上轮 | [任务单与交接](handoff.md) |
| 运行 | 安装依赖、转写、命令行、Node、MCP | [安装与接口](agent.md) |
| 读稿 | 断句、提问和揭晓、保住某一句、改自动镜表 | [逐句排镜](editing.md) |
| 精剪 | 开头、信息层级、头像、字体、栏目条、数据和音效 | [精剪规范](house-style.md) |
| 选组件 | 资金流向、成本、交易、时间线、实物和财报 | [按文案选镜](shot-guide.md) |
| 素材 | 查行业实拍、找原件、管理本地文件名和匹配词 | [检索与原件](sourcing.md) · [图视频用法](media.md) |
| 构图 | 人物、插片、图文同屏、手势和遮挡 | [真人口播](presenter.md) · [多素材构图](composition.md) · [F 系列](focus.md) |
| 审片 | 看联系表、对照相邻版本、核查成片、记录未验证项 | [审片与交付](delivery.md) |

## 按题材找可改的例子

| 题材 | 讲解与示例 | 使用前注意 |
| --- | --- | --- |
| 利润和现金流 | [内置排练](direction.json) · [利润到现金流](../examples/cash-bridge.json) | 可直接试排，无真人音轨 |
| 经营指标与选项比较 | [多句排镜练习](../examples/reading.json) · [读稿顺序](editing.md) | 先听完问题，再分步给答案 |
| 门店成本、订单、财报、AI 用量 | [经营拆解](desk.md) · [门店](store.json) · [报告](report.json) | 四镜任务引用外部文件，换成自己的口播和原件 |
| 合同和回款 | [时间和计算口径](contract.md) · [交货](contract.json) · [账期](parcel.json) | 计划、实际、续约和新签分开 |
| 同一段话的不同取景 | [推近](push.json) · [同框](field.json) · [切入](parcel.json) | 先准备 JSON 里的视频、图片和字幕 |
| 网页、文件、路线、股权 | [场景参数](geo-doc-scenes.md) · [网页定位](sourcing.md) | 使用核实的原件、坐标与关系 |
| 下期沿用，替换数字 | [联动选题](linked.md) · [参数文件](../Finance-Templates/formats/) | 留存 `format` 和 `values` 原稿 |

## 文件和工具在哪里

- **工作台**　下载仓库后本机打开 `vertical.html`。GitHub 上的 HTML 文件页只展示源码。也可运行 `npm run vertical` 生成 `out/vertical-studio.html`。
- **模板库**　[566 份配置](../Finance-Templates/)包括 [400 个场景](vertical-index.md#scenes)、[40 个图层](vertical-index.md#layers)、[84 套组合](vertical-index.md#recipes)和 [42 套联动选题](vertical-index.md#formats)。[81 个图视频场景](vertical-index.md#media)是场景子集。[65 个音效](vertical-index.md#sounds)另计。
- **机器索引**　[真人模板](../Finance-Templates/presenter-index.json)与[全库索引](../Finance-Templates/index.json)的 `file` 相对 `Finance-Templates/`。选一项再读对应文件，避免把整库示例塞进上下文。
- **输入与输出**　`inbox/` 可放本期原件，`projects/` 保存独立工程，`out/` 用于另存成片和工具输出。三者默认不进 Git。
- **开发**　`scripts/` 存排镜、合成与验收代码，`template/` 是每个新工程的基础，`test/` 存回归测试。见[开发与测试](../CONTRIBUTING.md)。

## 维护早期项目

[旧版工作流与画廊](legacy.md) · [旧版交付](production.md) · [基础组件](components.md) · [跨镜头示例](series.md) · [XY 动效与声音](xy/README.md) · [历史版本](history.md)
