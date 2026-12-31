# Finance Vertical Studio

自动真人任务先读 [剪辑规则与复盘](docs/editing.md)。收到粗剪和同版字幕时，先用 `inspect --outline 本期.private.md` 或 `vertical_plan` 通读全稿，逐句检查提问、案例、条件、数字和揭晓。看 `direction.log[].sentences`、`editing.review` 和 `editing.revisit`，结合原话和本期资料决定每一镜。需要保住某句时用 `direction.marks` 标记 `hold`。保留自动任务和提示一起渲染。需要手改时另存固定镜表并校验。

需要素材时读 [检索与原件](docs/sourcing.md)。自动真人任务优先使用当期资料，再加 `--find-media local` 检查本机素材池。允许联网找补充素材时，命令行可用 `--find-media web`。先用 `scout` 区分通用实拍和必须核对的原件，涉及公司、人物、新闻或行情时用可用的搜索工具核对对应的公开材料，静态网页可用 `capture` 定位原文。只发送必要的公开检索词。工程的素材记录留在本机，缺失或不确定时保留真人。

本项目用于制作中文 9∶16 财经口播。用户给出素材并要求出片时，先读 [SKILL.md](SKILL.md)，使用根目录的 `agent.mjs` 或已配置的 MCP。默认保留主讲原声，导出 1080 × 1920 MP4，不需要手工剪辑、预览审批或二次配音。

- Windows 可用 `.\studio.cmd` 代替 `node agent.mjs`，优先加载项目的本机运行时。先执行 `.\studio.cmd doctor`。附带素材文件夹时直接指定 `--library "资料"`。
- 进入第二阶段多素材剪辑时读 [构图与实拍拆数](docs/composition.md)。用不同素材文件名对齐独立口播词，一镜最多组合三项。通过 `result.json` 的 `compositions` 检查入场、人物移动和降级。原文与算账需要给出核实的坐标或数据，不用示例代填。
- 真人竖屏优先读 [真人口播](docs/presenter.md)。保留原片和原声，在口播动词处切入实拍。优先用 `rv-h-cut` 和 `rv-h-inset`，在同日起算的期限间用 `rv-h-receipt`。没有匹配材料时保留原景。不要凭场景名或文件名猜金额和企业。
- 有财报、实物和经营数据时看 [原文与门店算账](docs/desk.md)。先查 `Finance-Templates/presenter-index.json`。`h-order`、`h-store`、`h-report`、`h-tokens` 可以替换数据复用。原文先定位再核对，佣金和其他成本不要重复扣。金额单位、假设或期间缺失时保留原话。
- 遇到合同、交货或预付订阅时先看 [签约和回款](docs/contract.md)。用 `h-contract` 区分计划和实收，`h-cohort` 区分到期续约和新签。三点引线先调裁切和镜长再定位，抽查两段中间帧。原件两段都要核对。
- 收到联动 JSON 时，优先保留 `format` 与 `values`，关联本期原片、字幕与素材。用同一任务核对所有联动数字。需要逐镜调整时另存展开的任务，保留可编辑的原始参数文件。见 [联动选题](docs/linked.md)。
- 用 [组件索引](docs/vertical-index.md)、[F 系列竖屏镜头](docs/focus.md) 和 [图视频手册](docs/media.md) 选择表现方法。依据原话和材料填数据。不得把样例金额、企业或公告当成事实。不额外添加来源文字和“示意画面”角标。
- 真人原片、截图、转写、工作文件和模型留在本机。保留已完成的成片，重试自动分配新工程。交付不包含外部发布。
- 开发时以 `template/lib/reel-*.js` 的注册表为准。变更后跑 `npm run catalog`、`npm test`、`npm run test:ui`、`npm run test:render` 和 `npm run test:media`。用 `npm run templates:check` 核对 `Finance-Templates` 里的可执行模板和两套索引。不要提交私有素材、模型、运行时、项目目录或测试输出。
