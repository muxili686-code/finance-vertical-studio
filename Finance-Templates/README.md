# 竖屏财经口播模板

用 index.csv 按用途筛选，或让 Agent 搜索 index.json 的 label、use 和 media，再读取 file 指向的任务。索引本身无需渲染。

真人口播先读 presenter-index.json 或 presenter-index.csv。真人单镜以 rv-h- 开头，组合以 h- 开头。rv-h-cut 按动词切实拍，rv-h-inset 临时举起图片或视频，rv-h-pause 退回原景。三种 F 插片版式为 rv-f-screen、rv-f-orbit 和 rv-f-reel。换片示例见工作室 docs/presenter.md。经营数据按期复用时看 h-order、h-store、h-report 和 h-tokens，字段见 docs/desk.md。合同和订阅可用 h-contract、h-cohort，三点移动批注与原件两处接读见 docs/contract.md。

多份素材同屏先看 docs/composition.md。rv-h-stack 主图叠特写，rv-h-mosaic 一主两辅，rv-h-handset 横片叠竖屏，rv-h-tear 现场叠原文。实拍拆数可从 h-cupday、h-voucher、h-cycle、h-cashperiod 和 h-trendpair 开始。填写核实过的 values 即可同步改动多镜。

独立模板包可解到工作室项目旁的 Finance-Templates 目录。在工作室根目录执行以下任意一行。若模板随工作室放在根目录内，请删去路径开头的 ../ 。

    node agent.mjs render "../Finance-Templates/scenes/rv-cash.json"
    node agent.mjs render "../Finance-Templates/layers/ring.json"
    node agent.mjs render "../Finance-Templates/recipes/coffee.json"
    node agent.mjs render "../Finance-Templates/formats/cash-bridge.json"

Windows 本机版可以用 .\studio.cmd 代替 node agent.mjs。四个目录的文件均能由工作室直接渲染，依赖工作室里的字体、音效和渲染代码。

1. scenes 是单镜。用单镜替换已有分镜时保留原来的切点，填写自己的标题、数据、单位和素材，删除示例 says 或替换成原话。
2. layers 在留白画面上演示一个图层。只需把 _layers 复制到目标镜头，调整位置、内容和出现时间。不要给成片附加来源条。
3. recipes 是按秒数编排的镜表，可和单镜、图层一样导入离线组件库。用于真人口播时应重新对齐字幕和时间。
4. formats 修改 values 可联动更新整段。工作室打开 vertical.html 的「联动选题」或用「导入配置」载入本目录的参数化任务，改完可导出 JSON，也可交给 Agent。见 docs/linked.md。

所有数值和话术均为样例。真实节目请依据口播原文和已核对的材料重新填写。文件不含真人口播、外部录像或识别模型。
