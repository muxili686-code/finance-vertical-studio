# 开发与测试

[首页](README.md) · [制作手册](docs/README.md) · [制作技能](SKILL.md)

在仓库根目录运行。先完成[本机准备](docs/agent.md)，用公开例子或合成素材复现。不要把用户的整份反馈、原片、截图、转写、账号信息、模型、第三方字库或测试输出放进提交。

## 改动从哪里开始

| 想改什么 | 先读 | 重点验证 |
| --- | --- | --- |
| CLI、项目和 MCP | `agent.mjs`、`scripts/production.mjs`、`scripts/bridge.mjs`、`scripts/agent-worker.mjs` | 自动与固定任务、路径范围、标准输出 JSON、历史工程重开 |
| 字幕与逐句排镜 | `scripts/captions.js`、`scripts/story.mjs`、`scripts/sentences.mjs`、`scripts/auto-edit.mjs` | 同一原话跨行、否定、条件、相同数字重复出现、问答先后 |
| 真人与图解 | `template/lib/reel-*.js`、`template/lib/finance-fx.js`、`template/lib/xy-*.js` | 字段和单位、字形越界、人物遮挡、前后跳转、原声对齐 |
| 实拍与原件 | `scripts/materials.mjs`、`scripts/stock-brief.mjs`、`scripts/composition.mjs` | 缺素材、重复别名、静音、插片时长、画面降级 |
| 交付与审片 | `scripts/outline.mjs`、`scripts/review.mjs`、`scripts/render.mjs`、`scripts/compare-sheets.mjs` | 分页、切点改变、人物位置、上轮文件未覆盖、审片阶段不生成 MP4 |
| 目录与模板 | `scripts/components.mjs`、`scripts/index-vertical.mjs`、`scripts/export-templates.mjs` | IDs、参数、示例、文档跳转与全部可执行模板 |

修改项目技能时，以根目录 `SKILL.md` 为操作入口。`.agents/` 和 `.codebuddy/` 只负责引导，具体规范写进 `docs/` 并加导航。详细使用方法不要再次堆到首页。

## 运行检查

```sh
node agent.mjs doctor
npm run catalog
npm run templates:check
npm test
npm run test:ui
npm run test:render
npm run test:media
git diff --check
```

- 修改[按画面查实拍](docs/retrieval.md)时先检查 `node --test test/vision.test.mjs`。本机装好可选模型后运行 `npm run test:vision`，用仓库示例和合成视频离线核对真实推理、切点、检索、复用、联网候选排序和重新打开镜表。
- `npm test` 包括自动排镜、算式和示例校验。`test:ui` 用浏览器测试画面和操作。`test:render` 与 `test:media` 使用合成素材在本机验收，输出只应留在 `out/` 和 `projects/`。
- [专业导演](docs/director.md)的审片验收包含 `node scripts/pro-check.mjs`。跑实际渲染页面、指定镜头修订、对照表和有停顿的校准音。高级组件的布局与编辑器用 `node scripts/analysis-check.mjs` 检查。
- `npm run catalog` 生成 `docs/vertical-index.md`。只想检查索引时用 `node scripts/index-vertical.mjs --check`。模板、清单或其说明有变时，先用 `node scripts/export-templates.mjs "out/候选模板"` 在新目录生成，审阅差异后同步相应文件并运行 `npm run templates:check`。不要手改生成文件而遗漏生成器。
- 修改独立工作台时用 `npm run vertical` 重建离线版本。旧画廊用 `npm run gallery`。本机演示素材可能包含私人画面，分享前先核对内容。
- 报告问题时写出输入类型、最小示例、命令、实际结果和预期结果。涉及画面时注明镜号和时间，遮盖私人内容。音效问题另记 `sound`、单镜事件与增益。
- 代码沿用 [MIT 许可](LICENSE)和原署名。基础竖屏代码来自 wallstreet-explainer 的本地适配。字体及外部素材按各自许可使用。`template/assets/kit` 中为原库程序化纹理，`template/assets/studio` 为可替换的示例素材。
