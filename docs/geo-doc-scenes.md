# 新增的 4 个组件（本地预览版，未上传）

只补充组件，不改配色与主题体系：沿用原有 `gold / jade / blue` 与 `config.json` 原有用法，全部按原 `fx-` 参数规范（`title` ≤9 字、`summary` ≤23 字、`source` ≤32 字、`says`、`focus`、`cues`、`at`/`delay`/`span`、`avatar`）工作。加上原有 31 个 `fx-`，组件库共 **35 个 `fx-` 场景**（另有 49 个 `v-`/`vp-` 基础场景与 30 个 `xy-` 动效场景不变）。

## 1. `fx-webshot` 网页取证
浏览器外框 + 地址栏 + 荧光笔逐处刷出；聚焦或聚光时镜头推近。

- `img`：本地网页截图（`assets/` 下 PNG/JPG/WebP），可用 `scripts/webshot.mjs` 自动生成；
- `data`：荧光笔框 `[[x,y,w,h]×1–6]`，坐标为占截图宽高的比例 `0–1`；
- `labels`：可选，每处下方的小标签（≤12 字）；`focus`：`-1` 全部，`0..N-1` 聚焦推近某处；
- `spot`：可选聚光圈 `[cx, cy, r]`；`zoom`：可选推近倍数 `1–2.2`；`url`：地址栏文字。

自动生成截图与高亮框：
```sh
node scripts/webshot.mjs projects/episode01 "https://原文网址" --name policy --keywords 扣除,申报
```
输出 `assets/img/policy.png` 与同目录 `.json`（可直接贴进 `shots.json`），自动避开重名不覆盖旧文件。

## 2. `fx-docpage` 整页荧光笔
报告、公告、PDF 原页整页展示，逐行刷荧光笔，右侧放大窗显示当前处细节。

- `img`：整页原图；`data`：荧光笔框 `[[x,y,w,h]×1–6]`（0–1 比例）；
- `labels`：放大窗下方短旁注（≤9 字）；`page`：右上角页码标签（如 `P.12`）；
- `focus`：放大镜跟随第几处；`"mag": false` 可关放大窗。

PDF 原页没有 DOM 关键词时用标尺网格读坐标：
```sh
node scripts/docgrid.mjs 页图.png --grid
node scripts/docgrid.mjs 页图.png --boxes "0.1,0.24,0.78,0.045:口径说明;0.1,0.52,0.72,0.05:变动分析" --title 附注口径 --source "年报附注三 P.12" --page P.12
```

## 3. `fx-worldmap` 地图航线
节点按经纬度落位、航线弧形描边后沿线光点流动；`focus` 聚焦某城市并高亮相关航线。

- `data`：`[[名称, 经度, 纬度]×1–8]`（纬度限 -85~85）；
- `routes`：可选 `[[起点下标, 终点下标, 可选标签]×0–10]`，下标对应 `data` 顺序；不写则依次串联相邻节点；
- `bounds`：可选 `[lonMin, latMin, lonMax, latMax]`；配 `img` 不给时自动读同名 `.json`；
- `img`：可选底图，**请用 `scripts/mapshot.mjs` 生成的天地图底图**；`dim`：底图压暗程度 `0–0.85`。

底图生成（合规白名单天地图，代码不内置 Key）：
```sh
# PowerShell: $env:TIANDITU_TK="你的Key"     Git Bash: export TIANDITU_TK="你的Key"
node scripts/mapshot.mjs projects/episode01 --bounds 95,15,130,45 --level 5 --name asia
```
- Key 申请：https://console.tianditu.gov.cn/ 。境外画面按用户自备 Key 处理，不要写入仓库或贴进聊天。
- 使用 `vec_c`（经纬度投影，矩阵集 `c`）+ `cva_c` 注记：像素边界与 `bounds` 严格线性对应。
- 不画非标准国界线；国界、台湾、南海诸岛以天地图官方底图为准。未配 `img` 时只画经纬网示意网格，不冒充国界地图。商用发布按天地图服务协议标注底图来源。

## 4. `fx-graph` 股权与资金穿透
2–3 列主体，未讲到的先挂“？”占位；连线随进度描出。

- `labels`：2–3 个列名（如 `['股东层','控制层','资产层']`）；
- `data`：`[[名称, 列序号, 边标签]×2–12]`，列序号从 0 开始；
- `links`：可选自定义连线 `[[起点下标, 终点下标, 边标签]×1–16]`，不写则自动按相邻列连接；
- `focus`：聚焦某节点并高亮相邻连线；`cues`：各节点揭开时刻（支持 `@句:词`）。

## 验证范围与未验证项

已验证：`npm test` 与 `test:ui` 通过（35 个 `fx-` 场景在原有 3 套配色下全部确定性渲染且无越界）；4 个新场景与原有场景混排的预览片通过 `qc`（无黑帧黑边）；`webshot.mjs` 已用公开网页实测，其他辅助脚本已冒烟测试。
未验证：无用户 `TIANDITU_TK`，`mapshot.mjs` 真实瓦片下载与叠加未实测（仅测试瓦片行列计算与投影公式）。
