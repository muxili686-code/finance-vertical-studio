# 图视频组件怎么用

[多素材与实拍拆数](composition.md) · [真人口播](presenter.md) · [F 系列排版与素材命名](focus.md) · [全部 196 个媒体场景与字段](vertical-index.md#media) · [出片指令](agent.md) · [可替换的门店参数](../examples/shop.json)

新组件的素材位可以放内置照片、单独的截图、透明道具以外的普通图片，或引用本地视频。每个视频独立走时。插片不会带入自己的声音，主讲视频的原声、口型和字幕时间不变。成片不会额外挂来源条或“示意画面”标签。网页原本的字、商标和水印仍会保留。

给 Agent 的资料目录可直接按 `【双照】产地_01_西部.jpg` 和 `【双照】产地_02_东部.mp4` 命名，按相同的主题自动组镜。`【对照】` 用左右分界，`【三联】` 依次铺三段，`【放大45-38】` 指定画幅内圆心，`【摘录54.3-9.8-49】` 指定原页中的文字。完整命名与可拖动的原件框选见 [原件与实拍](desk.md)。

实物在画面里平移时，先裁成最终画幅，再用 `rv-h-track` 标出三处位置。交货量配合实景用 `rv-h-fulfill`。同一份原件需要前后精读两行时用 `rv-h-clause`。这三种镜头需要真实坐标或数字，在手动镜表里填，详见 [签约到回款](contract.md)。

## 按讲解目的选画面

| 说到什么 | 可以怎么剪 | 建议组件 |
|---|---|---|
| 一句话只需要看到动作 | 讲者说出对象，切入 2–4 秒相关片段，再回到讲者。竖片可以铺满，横片可留全貌 | `rv-roll`、`rv-softwide`、`rv-hostcut` |
| 从原料到产品、从办公楼到办公桌 | 前后动作叠化，或把同一件透明物件叠到运动背景上 | `rv-dissolve`、`rv-objectcut` |
| 看一个关键细节或数字 | 先连续播放，听到关键名词再定格圈点，或压暗画面只保留一个带单位的大数 | `rv-freeze`、`rv-metricfilm` |
| 官网、财报原文、软件录屏 | 先交代所在页面，然后推近关键行。竖长图按宽排入镜内，滚到对应段落停住 | `rv-browser`、`rv-webfocus`、`rv-pagepan` |
| 讲一条消息或发布会 | 新闻标题压在照片或视频上。原文先独立停留，再退为小图，主画面换成相关视频 | `rv-headline`、`rv-evidence`、`rv-podium` |
| 核两个说法、两条产线或前后两版产品 | 两份原文逐条核对，运动画面可上下同播，或用擦镜控制左右可见范围 | `rv-bulletin`、`rv-dualscreen`、`rv-wipe` |
| 一个行业里有三个环节 | 连续三次短切，或者远景不断、叠两个近景。要让观众复述时再同屏回顾 | `rv-relay`、`rv-cutins`、`rv-contact` |
| 两张档案照片或两个产品 | 两张卡片先后进入，每张都能独立放视频 | `rv-printpair` |

普通关联画面用于解释概念，不能单独证明某家企业或某条产线的实际情况。原文、图表与关键数字按讲述对象和时间核实。只用能用于本片的素材。程序支持已保存的截图、照片和视频，不把链接当本地文件，也不会自动登录网站、抓取网页或下载第三方视频。

## 给 Agent 常用的素材目录

把可复用的插片和图片放在同一个目录。只需指定目录，Agent 会扫描这一层的文件，跳过本次口播主片和子目录。只用文件名做初筛，选中后仍需检查实际内容。同一段视频有多个叫法时，用下划线或加号分隔匹配词。

```sh
node agent.mjs render "inbox/口播.mp4" --library "inbox/资料" --out "out/本期.mp4"
```

文件名中可选以下前缀。全角方头括号和英文方括号都可用。前缀只影响布局，画面不会出现文件名或标签。未写前缀且匹配成功时，真人口播默认全屏切入实拍再回到主讲者。无主讲视频或关闭真人优先时，默认使用全屏插片。

| 素材目录中的文件 | 匹配到的口播词 | 镜头处理 |
|---|---|---|
| `【实拍】收银.mov` | 收银 | 占满画面，最后回到主讲者，口播原声不变 |
| `【组接】发货_01.jpg`、`【组接】发货_02.mp4` | 发货 | 同名 2–5 份图视频按序号连切。默认在本镜的 84% 回到真人 |
| `【随讲】打包.mp4` | 打包 | 主讲胸前展示带纸边的横向实拍或照片 |
| `【展开】门店.png` | 门店 | 实拍从下方铺开，讲完收回 |
| `【前景】仓库.mp4` | 仓库 | 先铺实拍，再合成主讲人。缺少可选模型时改用下方人像 |
| `【回切】装配_生产线.mp4` | 装配、生产线 | 先保留讲者，切进动作，再回到同一时间点的讲者。纯音频任务改为全屏 |
| `【横片】航运_港口.mov` | 航运、港口 | 横向画面完整保留，上下用同一视频的柔焦画面填充 |
| `【网页】计费标准_套餐.mp4` | 计费标准、套餐 | 录屏或截图放入浏览器窗口，不在画面上加网址 |
| `【长图】经营现金流_附注.png` | 经营现金流、附注 | 长图从顶部滚到末尾。需要定位单行时，用下方的原文推近组件 |
| `【全屏】出库_发货.mp4` | 出库、发货 | 让观众看清动作，保留口播原声 |

同一个目录也可用于 MCP。将 `{"job":{"video":"口播.mp4","library":"资料"}}` 交给 `vertical_plan`。如果要调整切点、固定素材别名、让特定镜头重复出现或组织多窗口，先生成 JSON 再修改。

```sh
node agent.mjs library "inbox/常用素材" --out "inbox/materials.json"
node agent.mjs inspect "inbox/口播.mp4" --library "inbox/materials.json" --out "inbox/本期.agent.json"
node agent.mjs render "inbox/本期.agent.json" --out "out/本期.mp4"
```

也可一步执行 `node agent.mjs render "inbox/口播.mp4" --library "inbox/materials.json"`。文件名只负责给出初始关键词，Agent 应确认素材内容，按需要修订。匹配按口播原文查找词组，优先较长的匹配词，每条规则默认只用一次，自动插片之间默认至少隔一镜。确定需要把同一动作接起来时，仅在第二条素材规则加 `"allowAdjacent": true`，见[组接规则示例](parcel-library.json)。已选择的财务计算镜头不会被普通素材替换。未命中时保留原编排。只有实际引用的库内文件才会复制或抽帧。输出里的 `insertions` 记录命中词、镜号、组件和视频别名。

可手工编写以下库。路径以素材库文件所在目录为准。示例文件名需要换成现有素材。

```json
{
  "clips": {
    "factory":{"file":"车间.mp4","start":2.4,"seconds":7},
    "cargo":{"file":"港口.mp4","start":1,"seconds":6}
  },
  "images": {"report.png":"公告首页.png"},
  "broll": [
    {"when":["车间","工厂"],"clip":"factory","layout":"rv-hostcut","maxUses":2},
    {"when":"航运","clip":"cargo","layout":"rv-softwide"},
    {"when":["发布公告","公告原文"],"shot":{
      "scene":"rv-evidence","title":"原文怎么说",
      "data":[["assets/img/report.png",{"clip":"factory"},"注意生效日期"]]
    }}
  ]
}
```

简单规则用 `clip` 或 `image`，配合 `rv-roll`、`rv-softwide`、`rv-hostcut`、`rv-browser`、`rv-pagepan`。复杂规则用一整个 `shot`，不要带 `says`、`start`、`until`、`seconds`。节目镜表已指定时，直接在素材位里引用素材库的文件别名。

## 一条含真人、网页和两段视频的任务

以下假定有三段字幕，真实任务按 `inspect` 的文本和 ID 更换。保存为 UTF-8 JSON，与对应文件放在一起。

```json
{
  "schema":"vertical/1",
  "video":"口播.mp4",
  "srt":"口播.srt",
  "images":{"web.png":"季度公告.png"},
  "clips":{
    "plant":{"file":"车间实拍.mov","start":2,"seconds":8},
    "port":{"file":"港区横片.mp4","start":0,"seconds":10}
  },
  "shots":[
    {"scene":"rv-hostcut","title":"","data":[[{"clip":"plant","x":0.65}]],"cues":[0.2,0.76]},
    {"scene":"rv-webfocus","start":"@b02","title":"先看生效时间","data":[["assets/img/web.png",0.3,0.58,"以条款日期为准"]]},
    {"scene":"rv-dualscreen","start":"@b03","title":"产量与出货",
      "data":[[{"clip":"plant","offset":2,"speed":0.85},"生产"],[{"clip":"port","fit":"cover","x":0.62},"出港"]],
      "hero":true}
  ]
}
```

1. `clips` 的 `start` 以原文件开头为零点，`seconds` 是抽取长度，默认 8 秒，单段最多 600 秒。素材位里的 `offset` 在这一段内再次取起点。同一条录像可以复用多次。
2. `speed` 允许 0.1–5，`end` 默认为 hold，短片播尽后停在尾帧。循环演示可显式用 loop。指定 `freeze` 时填选段内部的时间点。常规新闻素材避免循环造成误读。
3. `fit` 取 cover 或 contain。前者铺满取景框，后者保留整幅。用 0–1 的 `x`、`y` 调整焦点，`zoom` 范围 1–5。自备照片也能用 `{"image":"assets/img/web.png","fit":"contain"}`。
4. `rv-freeze` 和 `rv-webfocus` 的两个数字是初始窗口里的位置，不是视频像素。原图和框比例不同会有裁切或留边。用联系表检查落点，长页用 `rv-pagepan`。已有录屏直接用 `rv-browser`，避免两层滚动。
5. `rv-softwide`、`rv-browser`、`rv-podium` 的讲者小窗用 `avatar` 开关。没有主讲视频时不会凭空生成讲者。两次切点可用 `cues` 绑定到字幕中的具体词。
6. 可视化编辑器在本机浏览器临时解码所选视频。关闭页面后需要重新选择文件。导出的 `episode.agent.json` 只写文件名和设置，将原文件放在任务旁或修改 JSON 路径即可。浏览器无法预览的编码仍可交给支持该编码的 FFmpeg。

## 直接复用整段

```sh
node agent.mjs example shop-film --out "门店.json"
node agent.mjs example briefing --out "公告.json"
node agent.mjs example process-film --out "生产.json"
node agent.mjs example cash-bridge --out "现金流核对.json"
node agent.mjs example capacity-film --out "交付能力.json"
node agent.mjs render "门店.json"
npm run demo:press
```

换数据和素材时只改 `values`。例如在文件顶层加入 `"clips":{"brew":{"file":"出品.mp4","seconds":6}}`，把 `values` 里的 `出品素材` 改为 `{"clip":"brew"}`，相同素材会出现在整段的对应位置。新闻样片使用本地构造的虚构门店数据和自制滚动网页。运行 `node scripts/press-demo.mjs --shop "店面.mp4" --beans "加工.mp4" --out "公告解读.mp4"` 还可以换掉两处配图。两段插片需有足够长度，样片没有旁白。

### 把财报和生产视频用在同一组镜头里

- [利润到经营现金流](../examples/cash-bridge.json) 用同一报告期的调节表填写。输入经营性应收、存货的增加额，减少填负数。其他净调整按对现金流的影响带符号填写。示例为 120 + 12 − 40 − 20 = 72 万元。调整额须取自同一张调节表，不能把未经核对的资产负债表余额差直接填入。程序会检查合计。将 `业务素材` 和 `库存素材` 换成自己的两段视频就能保留前后镜头的对应关系。
- [产线瓶颈](../examples/capacity-film.json) 适用于三道串联工序、无中间缓冲的简化情景。三段素材与环节顺序对应，最低环节的素材会再次出现。改造单个环节后重新取最小值。样例中包装从每小时 75 件提高到 130 件，发货仍是每小时 100 件，整线的上限因此为每小时 100 件。

## B 站抽看笔记

这些观察用于解释剪辑方法，示例代码没有嵌入参考视频、人物肖像或声音。

- [川渝消费的竖屏讲解](https://www.bilibili.com/video/BV12bAUzBEfF/) 约 01:01 从店面切到翻台概念，约 01:19 又回到商店实景。可用 `rv-roll` 衔接 `rv-metricfilm` 和财务组件。
- [广东消费的竖屏讲解](https://www.bilibili.com/video/BV1M9CXBuEXi/) 约 00:19 先虚化关联画面，再抬出与台词对应的物件。约 00:31 使用两张照片组织问题。可分别用 `rv-objectcut` 和 `rv-printpair`。
- [社保主题竖屏视频](https://www.bilibili.com/video/BV1eQ2FB6E8t/) 约 00:11 是讲者，00:18 从办公楼叠化到办公场景，00:27 又回到讲者。可以先用 `rv-rest`，再用 `rv-dissolve`，最后回到真人。
- [直男财经的货币题材](https://www.bilibili.com/video/BV1AV4y1Y784/) 约 00:18 在相关画面上叠物件，约 00:19 回到讲者。可用 `rv-hostcut` 完成一句话内的往返。
- [小Lin说的 AMD 分析](https://www.bilibili.com/video/BV1nM4m1R7i3/) 是横版，仅参考开场图表与物件的切入顺序。竖版采用上下对照或下方留字幕的布局。
