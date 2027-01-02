# Finance Vertical Studio

本项目处理中文 9∶16 财经口播。命令从包含 `agent.mjs` 的仓库根目录运行。任务范围以用户最新要求为准。

## 制作与审片

- 自动主片按[八类题材导演手册](docs/directing.md)通读、比较素材与选定重点。B 型专业导演采用[栏目预设和局部改镜](docs/director.md)。真人口播统一包装，关闭额外音效，按讲稿自主组织图解与素材。数字和原话先查[高级财经图解](docs/analysis.md)。交付前检查 `ready`、`audit.findings` 和 `qc`。

- [检索实拍](docs/retrieval.md)先看 `doctor.vision.ready` 和用户给出的许可范围。自动主片可直接传 `mediaDir`。对照 `sourcing.private.html` 检查实际切点、竖裁和 `used`，结合 `checks`、`withheld` 和候选 `decisions` 复核原件与同词歧义，近似候选和原件不能混用。模型和视觉索引仅留本机。
- 从[制作技能](SKILL.md)进入。接手上轮时先看用户认可的版本和[交接记录](docs/handoff.md)。只要求看反馈或排镜时，停在对应阶段。
- 有粗剪和同版 SRT 时，先通读原话，再看 `direction.log[].sentences`、`editing.review` 和 `editing.revisit`。按讲稿选择图解或素材。全是 `rv-h-pause` 时复核画面机会，避免给每句都套大字。
- 只看文字用 `inspect`，看三帧联系表用 `sheet`，确认后可从返回的 `manifest` 直接 `render`。要求直接出片时由 Agent 自检后交 1080p。只有用户要求分轮确认时才等待确认。
- 任务采用栏目精剪风格时读[精剪规范](docs/house-style.md)，按[审片与交付](docs/delivery.md)核查。将技术检测、实际观看和未验证项分开报告。
- 视频、字幕、转写、私有素材和工作文件保留在本机。文件名仅用于检索，金额、事件与结论回到原稿和资料核实。只在用户授权范围内联网、发消息或发布。

## 修改仓库

- 命令行入口 `agent.mjs`，主流程 `scripts/production.mjs`，MCP 入口 `scripts/bridge.mjs`。视觉组件由 `template/lib/` 注册。修改前先看[开发说明](CONTRIBUTING.md)。
- 改注册表或模板时更新生成器和输出，不手改索引。保留已有导出、原片、工作台与旧版命令的兼容性。
- 开发验证包括 `npm run catalog`、`npm run templates:check`、`npm test`、`npm run test:ui`、`npm run test:render`、`npm run test:media`。使用仓库示例和合成素材。不要提交私有路径、模型、运行时、工程或测试输出。
