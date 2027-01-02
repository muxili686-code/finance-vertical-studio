# 竖屏财经口播工作室 · Finance Vertical Studio

把 **9∶16 真人粗剪 + 同版 SRT 字幕** 做成带原声、字幕和动态图解的 **1080 × 1920 MP4**。你可以交给 Agent 剪，也可以在本机逐镜选组件、换素材、改数据。

[按画面找实拍](docs/retrieval.md)　·　[第一次使用](#start)　·　[给 Agent 的任务单](docs/handoff.md)　·　[精剪规范](docs/house-style.md)　·　[查组件](docs/vertical-index.md)　·　[全部文档](docs/README.md)

![咖啡店口播示例，从一杯咖啡的成本、人工和店租，到保本销量与结余](docs/vertical.jpg)

一杯咖啡卖 20 元，扣掉 8 元变动成本，每杯能分摊 12 元固定开支。一天固定开支 4,800 元，要卖 **400 杯**才能保本。如果卖出 500 杯，扣完这两项成本还剩 **1,200 元**。上图的账就这样一步步算出来。

## 交给 Agent 做

在 Codex、WorkBuddy 或其他能运行本地命令的 Agent 里打开**整个仓库**，附上粗剪、字幕和可选的本期资料。试试这段指令。

> 读取根目录 SKILL.md，按精剪规范处理这条口播。保留完整原声，先读完全文，再按句意排镜。用给定素材解释关键数字，保留原话里的条件。先交项目概况和逐镜三帧联系表，等我确认后直接出 1080p。不要加音乐或音效，不发布。

想一次拿成片，把最后的审片要求换成「自行审片后直接交 1080p」。工作室会在本机保留可继续修改的镜表。

## 自动找实拍和切点

第一次完成下方基础安装后，运行 `npm run setup:vision`。把可跨期复用的照片、视频放在 `inbox/实拍素材/`，直接交主片就能用。也可指定其他文件夹。模型在本地运行，素材无需重命名或逐条打标签。

~~~sh
node agent.mjs find "inbox/实拍素材" "两个人在会议桌前握手" --board "候选.private.html"
node agent.mjs render "inbox/口播.mp4" --srt "inbox/口播.srt" --media-dir "inbox/实拍素材"
~~~

[检索手册](docs/retrieval.md)涵盖按原话匹配、同一视频选多段、竖裁复查、离线审片、关闭检索和 MCP。口播里的真实人物、公司、财报原文与具体事件仍需核对原件。

<a id="start"></a>

## 第一次使用

从仓库根目录运行。需要 Node.js 20+、npm、FFmpeg 和 FFprobe。[安装与排错](docs/agent.md)

```sh
npm ci --include=optional
npm run setup
node agent.mjs doctor
node agent.mjs sheet docs/direction.json --sound off
```

最后一条用[内置的 13.1 秒讲稿](docs/direction.json)试排。无需上传视频，也无需下载语音模型。打开返回的 `brief` 看项目概况、`outline` 看逐句排镜、`sheet` 看 5 个镜头的开头、中间和末尾。此步只出审片材料。

## 用专业导演直接交片

```sh
node agent.mjs render "inbox/粗剪.mp4" --srt "inbox/口播.srt" --director pro --out "out/本期.mp4"
```

CLI、JSON、Node 和 MCP 直接传主片做自动剪辑时，默认使用[专业导演](docs/director.md)。保留原声，按讲稿切换真人、实拍和图解。新增音效默认关闭，已有底栏可选择保留原包装。资料放在 `--library "inbox/资料"`。旧自动流程可用 `--director standard`。交付前检查 `ready`、`warnings`、`audit` 和 `qc`，再结合原声看完整片。

用 `node agent.mjs sheet examples/conversation.json` 试排四镜口语财报。[八类题材导演手册](docs/directing.md)说明全片重点、提问回切、素材取舍和逐镜反馈。查看[115 个高级财经图解](docs/analysis.md)，或按[局部修订示例](docs/director.md)只改选定的镜头。

## 换成自己的口播

将同版文件放在 `inbox/`，或把命令中的路径换成实际位置。下面三步可按需选择。

```sh
# 读稿，查每个数字和镜头的出现时间
node agent.mjs inspect "inbox/粗剪.mp4" --srt "inbox/口播.srt" --outline "本期.private.md" --sound off

# 先看图，生成联系表和可编辑镜表
node agent.mjs sheet "inbox/粗剪.mp4" --srt "inbox/口播.srt" --name 本期_v1 --sound off

# 从上一步确认的镜表直接出片。工程名以返回的 manifest 路径为准
node agent.mjs render "projects/本期_v1/edit.agent.json" --size 1080 --out "out/本期-v1-1080p.mp4"
```

只有主片时可用 `node agent.mjs render "口播.mp4" --sound off`，首次转写需要[本地模型](docs/agent.md)。有照片或视频时，在排镜和出图命令中加 `--library "本期资料"`。`--sound off` 关闭新增音效，保留原声。需要自动配短音效时选 `--sound smart`。

## 继续制作

| 想做什么 | 从这里开始 |
| --- | --- |
| 让新 Agent 接手一期节目 | [操作入口](SKILL.md) · [任务单和交接记录](docs/handoff.md) · [MCP 接口](docs/agent.md) |
| 改画面节奏、选图表、控制人像和字幕 | [逐句排镜](docs/editing.md) · [按文案选镜](docs/shot-guide.md) · [精剪规范](docs/house-style.md) |
| 换数据或找素材 | [42 套联动选题](docs/linked.md) · [查找实拍和原件](docs/sourcing.md) · [566 份模板](Finance-Templates/) |
| 对比修改前后、做最后检查 | [审片与交付](docs/delivery.md) · [项目文件和旧版工具](docs/README.md) |

下载后在本机打开 `vertical.html`，可以预览组件、试听音效、导出任务。正式渲染使用 `agent.mjs`。自动编排依靠本地规则，金额、人物身份、素材语义和画面遮挡要结合原声复核。原片、工程与转写留在本机，不会自动发布。

[开发与测试](CONTRIBUTING.md)　·　[历史版本](docs/history.md)　·　[MIT 许可](LICENSE)
