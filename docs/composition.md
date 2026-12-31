# 真人财经口播的多素材构图与实拍拆数

[出片指令](agent.md) · [自动剪辑](editing.md) · [260 份真人模板](../Finance-Templates/presenter-index.csv) · [全部字段](vertical-index.md)

把最能解释这句话的一份材料先放出来。讲到第二个对象时才补特写或对照。原话停顿、转折、说观点时留给讲者。素材跟着话走，原声不断。

如果只有口播，先看[按口播找素材](sourcing.md)。

## 一条口播和一个资料夹

```powershell
.\studio.cmd render "口播.mp4" --library "本期资料" --out "本期.mp4"
```

也可以把下面这句话和文件交给 Agent。

> 按本项目的真人财经口播流程直接出片。保留我的竖屏和原声。用本期资料，按实际讲到的先后放一至三份。实拍静音，给脸和字幕留空间。引用原件时保留限定词。数字以我给的资料为准，缺证据时回到讲者。不加来源条、示意角标、背景音乐或配音。请交付成片和可改工程。

在 macOS 或 Linux 中把 `.\studio.cmd` 换成 `node agent.mjs`。首次部署见[安装说明](agent.md)。有同一版本的字幕可加 `--srt "口播.srt"`。运行时目录或素材可用性以 `doctor` 为准。

### 由口播词决定

资料夹直接放 `分拣.mp4`、`打包.mp4`、`配送员.mp4`。在同一段六秒的“分拣完成，再打包，最后交给配送员”里，三份实拍可以依次接起来。“仓库负责备货，码头负责装船”可以在仓库画面旁补码头。文件名按原话取词，允许用下划线分隔同一素材的多个叫法。

- 自动编排按字幕或本地转写的词序匹配文件名，依靠词或字幕时间估计入场。它不会浏览网页、识别视频里的业务关系或凭空补事件现场。
- 只有不同文件、独立词、可定位的时间和足够的观看时长才会自然组合。优先匹配较长的词，跳过重叠的短别名。两份至少留 3.25 秒，三份至少 4.55 秒。同一镜内的相邻命中至少相隔 0.94 秒。
- 文字限定、算式、真假判断、提问、转折和明确留白优先于凑齐素材。需要核对的原件、带数字的金额或合同请明确指定。低置信度和过短段落可能回到讲者。
- 想限制自动匹配时加 `--media-mode single`，或在任务的 `direction` 内填 `"mediaMode":"single"`。默认 `auto`。指定的组合、`shots`、`recipe` 和联动选题仍按原配置。用 `marks` 和角色 `hold` 指定某句只留讲者。
- 有预先编好的片段或自定义镜头时，使用 JSON 素材库。可先运行 `node agent.mjs library "本期资料" --out "本期素材.json"`。检查 `clips` 中的 `file`、`start`、`seconds`，支持按文件替换截取范围。

### 同一组文件指定版式

```text
本期资料/
  【主辅】发货_01_仓储.mp4
  【主辅】发货_02_分拣.jpg
  【主辅】发货_03_装车.mp4
  【录屏】订阅_01_官网.png
  【录屏】订阅_02_手机.mp4
  【肩侧】新款手袋.jpg
```

以“发货”或“订阅”匹配原话。相同前缀、相同主题、从 01 开始的连续编号才组成一组。短注建议 2–4 个字。部分布局只使用序号与内容，短注仅作命名识别。原件和可见图文以原图为准。素材目录只读本层，文件路径相对于任务或素材库所在位置。

## 20 种构图

点击 ID 可在本地项目的工作台定位。代码里用完整的 `rv-h-` 名称。实拍位可混用图片、静帧与视频。自动匹配栏里的全角括号可直接用作文件名前缀。写“镜表”的版式需要给坐标、道具或原文范围。

| 镜头 | 适合的讲法 | 自动匹配 |
|---|---|---|
| [float](../vertical.html#scene=rv-h-float) | 一张竖图贴到更空的一侧，宽片可退到胸前 | 【肩侧】 |
| [stack](../vertical.html#scene=rv-h-stack) | 先给主场景，再叠局部照片或另一段视频 | 【叠放】 |
| [flanks](../vertical.html#scene=rv-h-flanks) | 两个同等重要的对象分开出现 | 【两肩】 |
| [mosaic](../vertical.html#scene=rv-h-mosaic) | 一幅主画面，两段细节沿边对齐 | 【主辅】 |
| [detail](../vertical.html#scene=rv-h-detail) | 同一视频的一处细节同步放大 | 镜表 |
| [tear](../vertical.html#scene=rv-h-tear) | 先放现场，再把财报中的一行接上来 | 镜表 |
| [diptych](../vertical.html#scene=rv-h-diptych) | 两段实拍短暂铺满竖屏，上下斜切 | 【斜切】 |
| [fieldnotes](../vertical.html#scene=rv-h-fieldnotes) | 主实拍铺底，补充两份相关照片或影片 | 【叠片】 |
| [studio](../vertical.html#scene=rv-h-studio) | 两地同时出现，讲者在两段实拍之前 | 【双景】 |
| [depth](../vertical.html#scene=rv-h-depth) | 现场在后、讲者在中、物件在前 | 【穿插】 |
| [headlines](../vertical.html#scene=rv-h-headlines) | 原话和限定条件分行读，两个原件可独立更换 | 镜表 |
| [twin](../vertical.html#scene=rv-h-twin) | 同一主画面的两个局部，随录像同步 | 镜表 |
| [showcase](../vertical.html#scene=rv-h-showcase) | 店景上放一件商品，第二位用内置道具或透明图 | 镜表 |
| [chain](../vertical.html#scene=rv-h-chain) | 三道工序或三方关系按话头连线 | 【链路】 |
| [passes](../vertical.html#scene=rv-h-passes) | 一次展开一段，前一段停在窄边 | 【接力】 |
| [iris](../vertical.html#scene=rv-h-iris) | 从圆窗揭开下一段画面 | 【揭开】 |
| [wings](../vertical.html#scene=rv-h-wings) | 保留原环境，两幅资料在肩后展开 | 【肩后】 |
| [newsroom](../vertical.html#scene=rv-h-newsroom) | 在主讲上方重读原件，头顶空间足够时保留桌面和手势 | 镜表 |
| [routepic](../vertical.html#scene=rv-h-routepic) | 在地图、产品图、航拍上点两处并连线 | 镜表 |
| [handset](../vertical.html#scene=rv-h-handset) | 一张宽图或横片叠一段完整竖录屏 | 【录屏】 |

### 用已核对的数据控制第三拍

```json
{
  "scene":"rv-h-mosaic",
  "title":"",
  "says":"先入库，再分拣，最后送到客户手里",
  "data":[[{"clip":"store"},"入库"],[{"image":"assets/img/sort.jpg"},"分拣"],[{"clip":"van","x":0.42},"配送"]],
  "place":"left",
  "edge":"film",
  "cues":[0.05,0.37],
  "thirdAt":0.68
}
```

这是一条 `shots` 中的镜头。把 `store` 和 `van` 填入任务的 `clips`，把 `sort.jpg` 填入 `images`。每个素材在自己的入场时间开始播放，原片时钟保持连续。短片默认停在末帧，必要时按 [媒体手册](media.md) 设置偏移、速度、定格和画幅。

- `place` 默认 `auto`，可用 `left`、`right` 调整主次方向。保留主讲的镜头还可用 `below` 取消前后分层和肩侧排布。某些镜头由原图位置决定方向。可选边缘处理为 `film` 窄边和 `paper` 相纸。
- `cues` 是镜内两处落点，支持比例和字幕锚点。一主两辅和实拍拆数还可以用 `thirdAt` 填第三拍的比例。它必须晚于第二拍并早于镜尾。三环和胶片接力的第一段从镜头开头就出现，`cues` 控制其余两段。
- 两个局部和连线坐标相对于摆放后的画框。换图、换比例、换裁切后要重新核对。在工作台中拖动圆点，可用方向键微调，按住 Shift 加大步幅。画面里的手部、文字和运动主体仍需抽帧查看。
- 原件高亮按整张原图归一化。点「框选原文」在原图上划出目标行。原件是录屏时可以先停在准确时间点。两份原文各自划线，避免把相邻行或漏掉条件的半句话突出显示。

## 10 个实拍拆数镜头

通过 `node agent.mjs catalog scenes 实拍拆数 10` 选择组件。用 `node agent.mjs show rv-h-crossbill` 查看列顺序、默认落点和可用素材位。只把用户提供或已核实的数字写进镜表。时间和口径需要与口播一致。

| ID | 用途 | 计算口径 |
|---|---|---|
| [tickets](../vertical.html#scene=rv-h-tickets) | 同款换价 | 后价减前价，商品规格和单位一致 |
| [channel](../vertical.html#scene=rv-h-channel) | 两渠道占比 | 两项互斥且覆盖全量，合计为零时拒绝计算 |
| [filmledger](../vertical.html#scene=rv-h-filmledger) | 一张订单算余额 | 实收减进货、履约，允许余额为负，未扣其余成本 |
| [filmline](../vertical.html#scene=rv-h-filmline) | 三期折线 | 三个等间隔观测值使用同一标尺，允许负数和持平 |
| [turntime](../vertical.html#scene=rv-h-turntime) | 发货到回款 | 第二个日历日减第一个，格式为 YYYY-MM-DD |
| [shelf](../vertical.html#scene=rv-h-shelf) | 三件商品看价 | 保留实际标价和次序，检查器另算最高与最低之差 |
| [burn](../vertical.html#scene=rv-h-burn) | 现金支持月数 | 按固定且大于零的月净流出计算完整月数和剩余现金 |
| [race](../vertical.html#scene=rv-h-race) | 两组增速 | 分别以上一期为基数，上期必须为正数 |
| [crossbill](../vertical.html#scene=rv-h-crossbill) | 促销券谁出钱 | 标价减去商家优惠，平台补贴全额结算给商家，单独显示买家实付和商家扣费前可收 |
| [storeday](../vertical.html#scene=rv-h-storeday) | 单款日实收 | 整件实售量乘同一实收单价，成本另算 |

## 一次换数据，重用整段

[联动选题工作台](linked.md) 新增十套，每套四镜。可用 `node agent.mjs example h-cupday --out "下期.json"` 导出。修改 `values`、主片和字幕后，以原任务调用 `inspect`、`render`。保留原联动文件，逐镜调整另存 `edit.agent.json`。

| 经营与资金 | 实拍和原件 |
|---|---|
| [h-cupday](../vertical.html#format=h-cupday) 两个渠道与当天实收 | [h-linecost](../vertical.html#format=h-linecost) 三道工序和保本量 |
| [h-voucher](../vertical.html#format=h-voucher) 两类优惠、扣点和余额 | [h-transit](../vertical.html#format=h-transit) 交付和回款 |
| [h-cycle](../vertical.html#format=h-cycle) 三个日期和两段等候 | [h-branches](../vertical.html#format=h-branches) 两方进度 |
| [h-cashperiod](../vertical.html#format=h-cashperiod) 月收支与完整月数 | [h-reading](../vertical.html#format=h-reading) 主张和限定条件 |
| [h-trendpair](../vertical.html#format=h-trendpair) 两条业务三期变化 | [h-serviceplan](../vertical.html#format=h-serviceplan) 官网页面和续费 |

只复用节奏时可从[组合库](../Finance-Templates/recipes)取一套，修改各镜的 `data` 和 `says`。组合中的示例数据独立，跨镜统一改数请选联动文件。

- 商品与渠道可用 `h-retail`、`h-coffee-line`、`h-network`、`h-tagchange`、`h-ordersplit`、`h-catalogue`。
- 供应链与资金可用 `h-at-port`、`h-supply-route`、`h-floor`、`h-harbor`、`h-freightday`、`h-production`。
- 新闻、账单和原件可用 `h-compare-notes`、`h-bill`、`h-briefing`。

## 如何判断实际摆放

导出后看 `result.json` 的 `compositions`。其中 `n` 是镜号，`at` 是全片中的秒数，`pattern` 是实际版式，`why` 解释位置或备用处理，`regions` 给出 1080 × 1920 设计坐标。使用自动模式时也可在工程中打开 `direction.html`。固定镜表会按给定时间渲染。

有主片且未手工指定人脸高度位置时，工作室在本机按镜抽帧，给人脸活动范围和字幕预留空间。低置信度、多人或位移明显时改用保守位置。可用区域太小时，这一镜只留讲者并给提示。人像分割不可用时，肩后双图和双景会改为双幅，前景物件退到主图叠特写，原件背景退到下方原文条。

这些判断依据抽样。交付前抽查开头、第二份素材入场、结果出现和结尾。额外看一次遮挡、原文范围和字幕数值。若人物变化很大，先按取景拆镜。已核实固定机位时才手工给 `host.cx`、`host.faceY`、`host.faceH`，对应源图按 1080 × 1920 缩放后的人脸中心横坐标、纵坐标与高度。
