// 整页原图标尺网格图 + fx-docpage 配置生成器。
// 适用：报告 PDF 导出的原页图、公告扫描件（拿不到网页 DOM 关键词时）。
// 用法：
//   1) 出标尺网格图（5% 一格，红粗线每 10%）：node scripts/docgrid.mjs 页图.png --grid
//      看图直接读某行文字的 x, y, w, h（0–1 小数），再运行第 2 步。
//   2) 生成镜头 JSON：node scripts/docgrid.mjs 页图.png --boxes "0.1,0.24,0.78,0.045:口径说明;0.1,0.52,0.72,0.05:变动分析" --title 附注口径 --source "年报附注三 P.12" --page P.12 --out 镜头.json
import fs from 'node:fs'
import {fileURLToPath} from 'node:url'
import path from 'node:path'
import {openBrowser} from './webshot.mjs'

export function parseBoxes(str) {
  const parts = String(str).split(/[;；]/).map(s => s.trim()).filter(Boolean)
  if (!parts.length || parts.length > 6) throw new Error('boxes 需要 1–6 组，格式 x,y,w,h 或 x,y,w,h:标签，分号分隔')
  return parts.map(p => {
    const [nums, label = ''] = p.split(':')
    const box = nums.split(',').map(Number)
    if (box.length !== 4 || !box.every(Number.isFinite) || box[0] < 0 || box[1] < 0 || box[2] <= 0 || box[3] <= 0 || box[0] + box[2] > 1.0001 || box[1] + box[3] > 1.0001) {
      throw new Error('框坐标须在 0–1 内且不超边界：' + p)
    }
    return {box: box.map(v => Math.round(v * 10000) / 10000), label}
  })
}

const arg = (k, d = null) => { const i = process.argv.indexOf(k); return i >= 0 ? process.argv[i + 1] : d }
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main()
async function main() {
const src = process.argv[2]
if (process.argv.includes('--grid')) {
  if (!src || !fs.existsSync(src)) { console.error('找不到图片：' + src); process.exit(1) }
  const b = await openBrowser(), page = await b.newPage()
  const b64 = fs.readFileSync(src).toString('base64')
  const out = path.resolve(src.replace(/\.(png|jpe?g|webp)$/i, '') + '-grid.png')
  await page.setContent(`<body style="margin:0"><canvas id="c"></canvas><script>
  window.run=async()=>{const im=new Image();im.src='data:image/png;base64,${b64}';await im.decode()
  const c=document.getElementById('c');c.width=im.naturalWidth;c.height=im.naturalHeight;const x=c.getContext('2d');x.drawImage(im,0,0)
  for(let i=1;i<20;i++){const px=c.width*i/20,py=c.height*i/20,big=i%2===0
   x.strokeStyle=big?'rgba(220,50,40,.85)':'rgba(30,120,220,.35)';x.lineWidth=big?2.5:1
   x.beginPath();x.moveTo(px,0);x.lineTo(px,c.height);x.moveTo(0,py);x.lineTo(c.width,py);x.stroke()
   if(big){x.fillStyle='#d92c20';x.font='bold 22px sans-serif';x.fillText('x='+(i/20).toFixed(1),px+4,26);x.fillText('y='+(i/20).toFixed(1),4,py-6)}}}</script>`)
  await page.evaluate(() => window.run())
  await page.locator('#c').screenshot({path: out})
  await b.close()
  console.log('标尺网格图已保存（不改动原图）：' + out)
} else {
  const items = parseBoxes(arg('--boxes', ''))
  const out = {
    scene: 'fx-docpage',
    title: (arg('--title', '原文怎么说')).slice(0, 9),
    summary: (arg('--summary', '荧光笔处为本段判断的依据。')).slice(0, 23),
    data: items.map(x => x.box),
    labels: items.map(x => x.label || '').filter(Boolean),
    source: (arg('--source', '原文来源 · 页码待填')).slice(0, 32),
    img: 'assets/img/' + path.basename(src).replace(/[^a-zA-Z0-9_一-龥 .-]/g, '_')
  }
  if (arg('--page')) out.page = arg('--page')
  const text = JSON.stringify(out, null, 2)
  const file = arg('--out')
  if (file) { fs.writeFileSync(file, text + '\n'); console.log('已写出：' + path.resolve(file)) }
  console.log(text)
  console.log('\n把图片复制到工程的 ' + out.img + ' 即可使用。')
}
}
