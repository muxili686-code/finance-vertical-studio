// 天地图合规底图生成（WMTS vec_c 经纬度投影底图 + cva_c 注记），给 fx-worldmap 当底图用。
// 用法：
//   Windows PowerShell: $env:TIANDITU_TK="你的天地图Key"
//   Git Bash: export TIANDITU_TK="你的天地图Key"
//   node scripts/mapshot.mjs <工程目录> --bounds 75,0,145,45 [--level 4] [--name asia]
//
// 合规要点：
// - 地图服务来源只用白名单「天地图」（https://lbs.tianditu.gov.cn/server/MapService.html）。
// - 代码不内置、不预设任何 Key；境外地图属“用户自备 Key”场景，Key 仅从环境变量 TIANDITU_TK 读取，打印日志不输出 Key。
// - 国界线、台湾、南海诸岛以天地图官方底图为准；本脚本不自行绘制任何国界线。
// - 坐标系：vec_c / cva_c 为经纬度投影（矩阵集 c），矩阵宽高 w=2^z、h=2^(z-1)，左上角 (lon=-180, lat=90)，
//   单块瓦片覆盖 360/2^z 度。因此本脚本生成的 PNG 像素边界与 bounds 严格线性对应，fx-worldmap 用同一线性式投影像素位置。
import fs from 'node:fs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import {uniqueBase, openBrowser} from './webshot.mjs'

// Pure tile math (unit-tested offline, no network)
export function tileMath(bounds, z) {
  if (!Array.isArray(bounds) || bounds.length !== 4 || !bounds.every(Number.isFinite)) throw new Error('bounds 应为 [lonMin, latMin, lonMax, latMax] 四个数字')
  const [lonMin, latMin, lonMax, latMax] = bounds
  if (lonMin < -180 || lonMax > 180 || lonMax <= lonMin || latMin < -90 || latMax > 90 || latMax <= latMin) throw new Error('bounds 超出范围：lon -180~180，lat -90~90，且左上小于右下')
  if (!Number.isInteger(z) || z < 1 || z > 10) throw new Error('level 取 1–10 整数')
  const n = 2 ** z, cols = n, rowsN = 2 ** (z - 1), deg = 360 / n
  const x0 = Math.max(0, Math.floor((lonMin + 180) / deg)), x1 = Math.min(cols - 1, Math.floor((lonMax + 180 - 1e-9) / deg))
  const y0 = Math.max(0, Math.floor((90 - latMax) / deg)), y1 = Math.min(rowsN - 1, Math.floor((90 - latMin - 1e-9) / deg))
  if (x0 > x1 || y0 > y1) throw new Error('bounds 对应的瓦片为空')
  // Exact pixel crop box inside the stitched tile grid
  const pxPerDeg = 256 / deg
  const gridW = (x1 - x0 + 1) * 256, gridH = (y1 - y0 + 1) * 256
  const originLon = -180 + x0 * deg, topLat = 90 - y0 * deg
  const cx0 = (lonMin - originLon) * pxPerDeg, cy0 = (topLat - latMax) * pxPerDeg
  const cw = (lonMax - lonMin) * pxPerDeg, ch = (latMax - latMin) * pxPerDeg
  return {z, cols, rows: rowsN, deg, x0, x1, y0, y1, gridW, gridH, cx0, cy0, cw, ch, originLon, topLat}
}

// Official WMTS GetTile URL with placeholder-free runtime key (never logged)
function tileUrl(layer, z, row, col, tk) {
  const host = 't' + ((row + col) % 8) + '.tianditu.gov.cn'
  const q = new URLSearchParams({SERVICE: 'WMTS', REQUEST: 'GetTile', VERSION: '1.0.0', LAYER: layer, STYLE: 'default', TILEMATRIXSET: 'c', FORMAT: 'tiles', TILEMATRIX: String(z), TILEROW: String(row), TILECOL: String(col), tk})
  return `https://${host}/${layer}_c/wmts?${q.toString()}`
}

async function fetchTiles(layer, m, tk) {
  const tasks = []
  for (let y = m.y0; y <= m.y1; y++) {
    for (let x = m.x0; x <= m.x1; x++) {
      tasks.push((async () => {
        for (let attempt = 0; attempt < 3; attempt++) {
          const r = await fetch(tileUrl(layer, m.z, y, x, tk))
          if (r.status === 401 || r.status === 403) throw new Error('天地图 Key 无效或无权限（HTTP ' + r.status + '），请检查环境变量 TIANDITU_TK')
          if (r.ok) {
            const buf = Buffer.from(await r.arrayBuffer())
            if (buf.length > 100 && buf[0] === 0x89 && buf[1] === 0x50) return {x: x - m.x0, y: y - m.y0, b64: buf.toString('base64')}
          }
          if (attempt === 2) throw new Error(`天地图瓦片下载失败：级别 ${m.z} 列 ${x} 行 ${y}（HTTP ${r.status}）`)
          await new Promise(r => setTimeout(r, 600 * (attempt + 1)))
        }
      })())
    }
  }
  return Promise.all(tasks)
}

export async function mapShot({dir, bounds, level = 4, name = 'map'}) {
  const tk = process.env.TIANDITU_TK
  if (!tk) throw new Error('未设置天地图 Key。请到 https://console.tianditu.gov.cn/ 申请后设置环境变量 TIANDITU_TK（脚本不会把 Key 写进代码）')
  const m = tileMath(bounds.map(Number), Number(level))
  const assetsDir = path.join(dir, 'assets/img')
  fs.mkdirSync(assetsDir, {recursive: true})
  const outBase = uniqueBase(assetsDir, name)

  const [vec, cva] = await Promise.all([fetchTiles('vec', m, tk), fetchTiles('cva', m, tk)])
  const b = await openBrowser()
  try {
    const page = await b.newPage()
    const crop = await page.evaluate(async ({m, vec, cva}) => {
      const c = document.createElement('canvas')
      c.width = Math.round(m.cw); c.height = Math.round(m.ch)
      const ctx = c.getContext('2d')
      ctx.fillStyle = '#e8eef2'; ctx.fillRect(0, 0, c.width, c.height)
      const drawLayer = async (tiles) => {
        for (const t of tiles) {
          const im = new Image(); im.src = 'data:image/png;base64,' + t.b64
          await im.decode()
          // Position of tile top-left in crop-canvas coordinates
          const tx = t.x * 256 - m.cx0, ty = t.y * 256 - m.cy0
          ctx.drawImage(im, tx, ty)
        }
      }
      await drawLayer(vec)
      await drawLayer(cva)
      return {dataUrl: c.toDataURL('image/png'), width: c.width, height: c.height}
    }, {m, vec, cva})
    const b64 = crop.dataUrl.split(',')[1]
    fs.writeFileSync(outBase + '.png', Buffer.from(b64, 'base64'))
    const boundsExact = bounds.map(Number)
    const meta = {bounds: boundsExact, level: m.z, source: '底图：天地图（vec_c + cva_c，经纬度投影）'}
    fs.writeFileSync(outBase + '.json', JSON.stringify(meta, null, 2) + '\n')
    return {imagePath: outBase + '.png', metaPath: outBase + '.json', bounds: boundsExact, size: [crop.width, crop.height]}
  } finally {
    await b.close()
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const arg = (k, d = null) => { const i = process.argv.indexOf(k); return i >= 0 ? process.argv[i + 1] : d }
  const dir = process.argv[2] && !process.argv[2].startsWith('--') ? process.argv[2] : null
  const bArg = arg('--bounds')
  if (!dir || !bArg) {
    console.log('用法：TIANDITU_TK=你的Key node scripts/mapshot.mjs <工程目录> --bounds lonMin,latMin,lonMax,latMax [--level 4] [--name asia]')
    console.log('示例（东亚航线）：--bounds 95,15,130,45 --level 5')
    process.exit(1)
  }
  try {
    const r = await mapShot({dir: path.resolve(dir), bounds: bArg.split(',').map(Number), level: Number(arg('--level', '4')), name: arg('--name', 'map')})
    console.log('已生成天地图底图：' + r.imagePath)
    console.log('镜头里这样写：{"scene":"fx-worldmap","img":"' + ('assets/img/' + path.basename(r.imagePath)) + '","bounds":' + JSON.stringify(r.bounds) + ',"source":"航线示意 · 底图：天地图",...}')
  } catch (e) {
    console.error('底图生成失败：' + e.message)
    process.exit(1)
  }
}
