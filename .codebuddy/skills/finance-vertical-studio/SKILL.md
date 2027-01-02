---
name: finance-vertical-studio
description: 用本仓库处理中文竖屏财经真人口播，按粗剪和 SRT 逐句排镜、配资料、出三帧联系表、复核并渲染 1080p。
---

# 财经口播

找到包含 `agent.mjs` 的仓库根目录，读取[根目录制作技能](../../../SKILL.md)。从该目录运行 `node agent.mjs doctor`，按用户指定阶段工作。

- 用[按画面找实拍](../../../docs/retrieval.md)检查 `vision.ready`，自动真人任务可传 `--media-dir`。先核对 `sourcingBoard` 的取样和 `used`。不确定的画面留给讲者。联网检索需明确获准。
- 逐句排镜用 `inspect`，只看联系表用 `sheet`，需要 MP4 时用 `render`。
- 上轮有明确要求时读[交接记录](../../../docs/handoff.md)，保留原声、既有成片和本地素材。
- [文档导航](../../../docs/README.md)按题材和阶段列出选镜、审片和调用方式。

专业导演项目读[栏目预设](../../../docs/director.md)与[财经图解](../../../docs/analysis.md)。自动主片默认启用专业导演，新增音效默认关闭。先看[八类题材与全片衔接](../../../docs/directing.md)。检查 `audit.findings` 和 `ready` 后交片。
