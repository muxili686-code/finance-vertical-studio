# 图视频组件怎么用

[全部 20 个媒体场景与字段](vertical-index.md#media) · [出片指令](agent.md) · [可替换的门店参数](../examples/shop.json)

新组件的素材位可以放内置照片、单独的截图、透明道具以外的普通图片，或引用本地视频。每个视频独立走时。插片不会带入自己的声音，主讲视频的原声、口型和字幕时间不变。成片不会额外挂来源条或“示意画面”标签。网页原本的字、商标和水印仍会保留。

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

建一个独立目录，只放可用插片和图片。文件名用下划线或加号分隔触发词，例如 `工厂_产线_车间.mp4`、`物流_港口_集装箱.mp4`、`公告_季度报告.png`。主片另外放。运行

```sh
node agent.mjs library "inbox/常用素材" --out "inbox/materials.json"
node agent.mjs inspect "inbox/口播.mp4" --library "inbox/materials.json" --out "inbox/本期.agent.json"
node agent.mjs render "inbox/本期.agent.json" --out "out/本期.mp4"
```

也可一步执行 `node agent.mjs render "inbox/口播.mp4" --library "inbox/materials.json"`。文件名只负责给出初始关键词，Agent 应确认素材内容，按需要修订。匹配按口播原文查找词组，优先较长的匹配词，每条规则默认只用一次，自动插片之间至少隔一镜。已选择的财务计算镜头不会被普通素材替换。未命中时保留原编排。只有实际引用的库内文件才会复制或抽帧。输出里的 `insertions` 记录命中词、镜号、组件和视频别名。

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

简单规则用 `clip` 或 `image`，配合 `rv-roll`、`rv-softwide`、`rv-hostcut`。复杂规则用一整个 `shot`，不要带 `says`、`start`、`until`、`seconds`。节目镜表已指定时，直接在素材位里引用素材库的文件别名。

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
node agent.mjs render "门店.json"
npm run demo:press
```

换数据和素材时只改 `values`。例如在文件顶层加入 `"clips":{"brew":{"file":"出品.mp4","seconds":6}}`，把 `values` 里的 `出品素材` 改为 `{"clip":"brew"}`，相同素材会出现在整段的对应位置。新闻样片使用本地构造的虚构门店数据和自制滚动网页。运行 `node scripts/press-demo.mjs --shop "店面.mp4" --beans "加工.mp4" --out "公告解读.mp4"` 还可以换掉两处配图。两段插片需有足够长度，样片没有旁白。

## B 站抽看笔记

这些观察用于解释剪辑方法，示例代码没有嵌入参考视频、人物肖像或声音。

- [川渝消费的竖屏讲解](https://www.bilibili.com/video/BV12bAUzBEfF/) 约 01:01 从店面切到翻台概念，约 01:19 又回到商店实景。可用 `rv-roll` 衔接 `rv-metricfilm` 和财务组件。
- [广东消费的竖屏讲解](https://www.bilibili.com/video/BV1M9CXBuEXi/) 约 00:19 先虚化关联画面，再抬出与台词对应的物件。约 00:31 使用两张照片组织问题。可分别用 `rv-objectcut` 和 `rv-printpair`。
- [社保主题竖屏视频](https://www.bilibili.com/video/BV1eQ2FB6E8t/) 约 00:11 是讲者，00:18 从办公楼叠化到办公场景，00:27 又回到讲者。可以先用 `rv-rest`，再用 `rv-dissolve`，最后回到真人。
- [直男财经的货币题材](https://www.bilibili.com/video/BV1AV4y1Y784/) 约 00:18 在相关画面上叠物件，约 00:19 回到讲者。可用 `rv-hostcut` 完成一句话内的往返。
- [小Lin说的 AMD 分析](https://www.bilibili.com/video/BV1nM4m1R7i3/) 是横版，仅参考开场图表与物件的切入顺序。竖版采用上下对照或下方留字幕的布局。
