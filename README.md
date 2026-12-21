# Finance Vertical Studio ｜ 竖屏财经口播工作室

把真人口播、字幕、图片和数据编排成 9∶16 视频。适用于商业分析、消费、产业、宏观和公司研究。包含 49 个基础场景与 25 个新增场景，按时间点确定画面，支持逐帧复现。

![图片、透明商品、价格标签、票据和曲线示例](docs/story.jpg)

**先看效果。** 下载仓库并双击 [gallery.html](gallery.html)，无需安装软件。前七项示范图片参与叙事，后十八项用于分析、推演和章节组织。可切主题、重播、拖进度、替换本地图片和复制 JSON。画廊只显示内容区。浏览器字体可能与渲染字体不同。

示例图像为 AI 生成的场景与透明物件。价格、经营数据和文档均为虚构示例。仓库不包含创作者原片、肖像、音频、第三方视频截图或账号信息。

## 五分钟跑通一个短样例

使用 Node.js 20+、npm、FFmpeg 和 FFprobe。确保命令行可调用 ffmpeg、ffprobe，FFmpeg 需带 libx264 和 AAC。Windows PowerShell 如果禁止 npm.ps1，改用 npm.cmd。

```sh
npm ci
npm run setup
npm test
node studio.mjs story coffee
node studio.mjs preview coffee v1
```

安装依赖及 Chromium 需要网络。已安装 Edge 的 Windows 机器可尝试跳过 setup，渲染器会回退到 Edge。样片为 24.5 秒无声演示，检查图在 `projects/coffee/out/sheet.png`，视频在 `projects/coffee/out/coffee-v1-720p.mp4`。

`npm run demo` 新建完整 25 镜工程并输出联系表。再运行 `node studio.mjs preview demo v1` 可导出整套示例。重复检查旧示例不会重置镜表，更新模板后请换个工程名。

## 制作真人口播

```sh
node studio.mjs init episode01 "rough.mp4" "speech.srt"
node studio.mjs check episode01
node studio.mjs still episode01 1,5
node studio.mjs preview episode01 v1
```

1. 用已经剪好的竖屏口播和对应的 UTF-8 SRT。自动完成抽帧、提取音轨、时间轴和单个真人起始镜头。仅传视频时需自行装好可从命令行运行的开源 Whisper，首用需下载模型，校对生成的 SRT。默认中文 small，环境变量 `WHISPER_MODEL` 可改模型。
2. 打开 `projects/episode01/out/face-grid.jpg`，用每格 100 px 的网格测量脸中心。在 `config.json` 设置 host.cx、host.faceY 和栏目名。默认不附带任何个人品牌。
3. 阅读 `timeline.json`，在 `shots.json` 里逐镜安排人物、证据和结论。画廊中的配置可直接复制。工具不会自动编造选题数据、购买素材或代替人工编导。
4. 用 check 查看各镜初、中、末帧。看完 720p 后有改动就用 v2、v3。保留旧版。
5. 预览得到明确认可后，才运行下列命令。正式版检查对应版本的预览记录、配置、时间轴及镜表是否一致。音效计划可在确认后补充。

```sh
node studio.mjs final episode01 v1 --approved
```

如有改动，另出新版预览。该开关是本地流程提醒，不是权限控制系统。底层脚本提供渲染接口。

## 一个可以放进 shots.json 的例子

假设有至少 5 条字幕。第二镜从 b03 开口开始，在 b05 开口前结束。请替换为自己时间轴里的编号。单镜建议 2–7 秒。

```json
[
  {"scene":"v-host","zoom":1.25,"says":"提出问题","until":"@b03"},
  {"scene":"fx-cost","title":"单件成本","summary":"剩余金额还要覆盖未列费用。","base":100,"unit":"元","labels":["售价","余额"],"data":[["原料",32],["物流",10],["渠道",21]],"source":"假设示例 · 每件","says":"按统一口径扣除三笔成本","until":"@b05"},
  {"scene":"v-host","zoom":1.4,"says":"解释适用范围"}
]
```

## 文档与再开发

- [25 个新增组件与 49 个基础场景](docs/components.md)
- [从收片到交付的流程、音效与检查](docs/production.md)
- [给制作助手的项目指引](SKILL.md)
- 修改 `template/lib/finance-fx.js` 或 `scripts/gallery.html` 后运行 `node scripts/gallery.mjs`，再运行 `npm test`。镜表只使用可信本地输入，旧场景允许 HTML，勿直接运行来路不明的工程或镜表。
- 公开版默认从依赖加载 Noto Sans SC 和 Montserrat，工程生成后字体在本地。代码沿用 [MIT 许可及原署名](LICENSE)，基础竖屏代码来自 wallstreet-explainer 的本地适配版。字体按各自的授权文件使用。`template/assets/kit` 仅含原库程序化生成的两种纹理，`template/assets/studio` 两张 AI 示例图随项目提供，可替换。使用自己的图像和音效时，请先确认使用范围。无须上传源视频。

