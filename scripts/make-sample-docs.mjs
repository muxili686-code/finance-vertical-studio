// One-off asset builder: renders two purely fictional sample pages into template/assets/studio/.
// Not third-party screenshots; fonts are bundled SIL OFL 1.1 Noto Sans SC / Noto Serif SC.
import fs from 'node:fs'
import path from 'node:path'
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const require = createRequire(path.join(root, 'package.json'))
const {chromium} = require('playwright')

function pkgCss(pkg, alias) {
  const dir = path.join(root, 'node_modules/@fontsource-variable', pkg)
  return fs.readFileSync(path.join(dir, 'index.css'), 'utf8')
    .replace(/font-family:\s*[^;]+;/g, `font-family: ${alias};`)
    .replace(/url\(\.\/files\/([^)]+)\)/g, (_, f) => `url(data:font/woff2;base64,${fs.readFileSync(path.join(dir, 'files', f)).toString('base64')})`)
}
const css = pkgCss('noto-sans-sc', 'MiTest') + '\n' + pkgCss('noto-serif-sc', 'SongTest') + '\n'

const webHtml = `<html><head><meta charset="utf-8"><style>${css}
body{margin:0;width:1600px;height:1000px;background:#fff;color:#222;font-family:MiTest,sans-serif}
.nav{height:72px;background:#1d3d6e;color:#fff;display:flex;align-items:center;padding:0 96px;font-size:26px;letter-spacing:2px}
.crumb{padding:20px 96px 0;color:#667;font-size:21px}
h1{position:absolute;left:96px;top:148px;margin:0;font:700 46px SongTest,serif;color:#14213d}
.meta{position:absolute;left:96px;top:222px;font-size:22px;color:#666}
.meta::after{content:'';position:absolute;left:0;top:38px;width:1408px;height:2px;background:#dde3ec}
.line{position:absolute;left:96px;font-size:27px;color:#222;letter-spacing:.5px}
</style></head><body>
<div class="nav">示范政策公开库 · 政策文件</div>
<div class="crumb">首页 &gt; 政策文件 &gt; 专项通知（虚构演示页面）</div>
<h1>关于示范行业专项补贴的申报通知（模拟文本）</h1>
<div class="meta">发布机构：示范部门　　发布日期：2026-03-15　　文号：示范〔2026〕12号</div>
<div class="line" style="top:292px;font-weight:700">第一条　适用范围：本通知适用于在示范区域内开展技术改造的企业。</div>
<div class="line" style="top:352px;color:#555">各地主管部门负责组织初审，并于每年第二季度集中报送项目清单。</div>
<div class="line" style="top:420px;font-weight:600">第三条　扣减条件：已享受其他同口径财政补助的，应当先予扣除；</div>
<div class="line" style="top:478px;font-weight:600">重复申报的不予重复补助，具体金额以项目验收审计结果为准。</div>
<div class="line" style="top:592px;color:#333">申报材料应当真实、完整。发现弄虚作假或重复申报的，取消当年申报资格。</div>
<div class="line" style="top:656px;color:#333">本通知自发布之日起施行，有效期至示范年度末。</div>
<div style="position:absolute;left:96px;top:900px;font-size:20px;color:#999">本页面为程序生成的排版示意文本，不对应任何真实政策。</div>
</body></html>`

const docHtml = `<html><head><meta charset="utf-8"><style>${css}
body{margin:0;width:1070px;height:1390px;background:#faf8f3;color:#26241f;font-family:SongTest,serif}
.head{margin:84px 107px 26px;font:700 34px SongTest,serif;color:#1d1c18;border-bottom:3px double #8a857a;padding-bottom:20px}
.sub{margin:0 107px 30px;font-size:22px;color:#5c5850}
.t{position:absolute;left:107px;font-size:23px;letter-spacing:.5px}
.row{position:absolute;left:107px;width:856px;border-top:1px solid #b9b3a6;padding-top:14px;font-size:22px;display:flex;justify-content:space-between}
</style></head><body>
<div class="head">2025 年度模拟报告 · 附注三　收入与成本</div>
<div class="sub">（本页为程序生成的虚构示例，仅用于测试荧光笔与放大镜对位）</div>
<div class="t" style="top:258px;font-size:25px;font-weight:700">1. 会计口径变更说明</div>
<div class="t" style="top:344px">公司自2025年起将出口运费计入营业成本，上年同期比较数据已按新口径重述。</div>
<div class="t" style="top:416px;color:#4d4940">该重分类仅影响利润表的成本项目列示，不涉及资产、负债项目调整。</div>
<div class="t" style="top:566px;font-size:25px;font-weight:700">2. 毛利率变动分析</div>
<div class="row" style="top:622px"><span>项目</span><span>本期金额（万元）</span></div>
<div class="row" style="top:674px"><span>主营业务收入</span><span>128,450</span></div>
<div class="t" style="top:738px;font-weight:700">调整后主营业务毛利率变动2.4个百分点，其中重分类影响1.9个百分点。</div>
<div class="t" style="top:876px;font-weight:700">上述重分类不影响利润总额与经营活动现金流。</div>
<div class="t" style="top:972px;color:#555">报告期末，公司货币资金余额为 2.34 亿元，短期借款余额为 0.81 亿元。</div>
<div style="position:absolute;left:0;width:100%;top:1306px;text-align:center;font-size:22px;color:#666">P.12</div>
</body></html>`

let b; try { b = await chromium.launch() } catch { b = await chromium.launch({channel: 'msedge'}) }
const p = await b.newPage()
await p.setViewportSize({width: 1600, height: 1000})
await p.setContent(webHtml, {waitUntil: 'load'})
await p.evaluate(() => document.fonts.ready)
await p.screenshot({path: path.join(root, 'template/assets/studio/webshot-sample.png')})

await p.setViewportSize({width: 1070, height: 1390})
await p.setContent(docHtml, {waitUntil: 'load'})
await p.evaluate(() => document.fonts.ready)
await p.screenshot({path: path.join(root, 'template/assets/studio/docpage-sample.png')})
await b.close()
console.log('sample pages generated')
