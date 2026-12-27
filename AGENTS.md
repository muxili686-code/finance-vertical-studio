# Finance Vertical Studio

本项目用于制作中文 9∶16 财经口播。用户给出素材并要求出片时，先读 [SKILL.md](SKILL.md)，使用根目录的 `agent.mjs` 或已配置的 MCP。默认保留主讲原声，导出 1080 × 1920 MP4，不需要手工剪辑、预览审批或二次配音。

- Windows 可用 `.\studio.cmd` 代替 `node agent.mjs`，优先加载项目的本机运行时。先执行 `.\studio.cmd doctor`。附带素材文件夹时直接指定 `--library "资料"`。
- 真人竖屏优先读 [真人口播](docs/presenter.md)。保留原片和原声，在口播动词处切入实拍。优先用 `rv-h-cut` 和 `rv-h-inset`，在同日起算的期限间用 `rv-h-receipt`。没有匹配材料时保留原景。不要凭场景名或文件名猜金额和企业。
- 用 [组件索引](docs/vertical-index.md)、[F 系列竖屏镜头](docs/focus.md) 和 [图视频手册](docs/media.md) 选择表现方法。依据原话和材料填数据。不得把样例金额、企业或公告当成事实。不额外添加来源文字和“示意画面”角标。
- 真人原片、截图、转写、工作文件和模型留在本机。保留已完成的成片，重试自动分配新工程。交付不包含外部发布。
- 开发时以 `template/lib/reel-*.js` 的注册表为准。变更后跑 `npm run catalog`、`npm test`、`npm run test:ui`、`npm run test:render` 和 `npm run test:media`。用 `npm run templates:check` 核对 `Finance-Templates` 里的可执行模板和两套索引。不要提交私有素材、模型、运行时、项目目录或测试输出。
