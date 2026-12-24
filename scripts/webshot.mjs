// 真实网页截图 + 关键词自动定位荧光笔框，直接产出 fx-webshot 可用的镜头 JSON。
// 用法：
//   node scripts/webshot.mjs <工程目录或仓库目录> <https://...> [--name policy] [--keywords 扣除,申报] [--selector main] [--full] [--width 1440]
// 说明：
// - 只用 Playwright Chromium（没有自带浏览器时回退本机 Edge）。只截 http/https 网页。
// - 不覆盖已有文件：同名已存在时自动改 -2、-3。
// - 输出图片在 <工程>/assets/img/<name>.png，同名 .json 内就是可贴进 shots.json 的镜头模板。
// - 网页有第三方图片/字体时只作评论引用；成片请在 source 写明来源与日期。
import fs from 'node:fs'
import path from 'node:path'
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'

const arg = (k, def = null) => { const i = process.argv.indexOf(k); return i >= 0 ? process.argv[i + 1] : def }
const has = k => process.argv.includes(k)

// Pure helpers (unit-tested without browser)
export function validateUrl(url) {
  let u
  try { u = new URL(url) } catch { throw new Error('URL 格式不对：' + url) }
  if (!['http:', 'https:'].includes(u.protocol)) throw new Error('只支持 http/https 网页地址')
  return u
}
export function normRect([x, y, w, h], [ox, oy], [W, H]) {
  if (!(W > 0 && H > 0)) throw new Error('截图宽高必须大于 0')
  const x0 = Math.max(0, x - ox), y0 = Math.max(0, y - oy)
  const x1 = Math.min(W, x - ox + w), y1 = Math.min(H, y - oy + h)
  const cw = x1 - x0, ch = y1 - y0
  if (cw < 2 || ch < 2) return null
  const r = n => Math.round(n * 10000) / 10000
  return [r(x0 / W), r(y0 / H), r(cw / W), r(ch / H)]
}

function loadPlaywright() {
  const here = path.dirname(fileURLToPath(import.meta.url))
  for (const t of [process.env.PLAYWRIGHT_FROM, path.join(process.cwd(), 'package.json'), path.join(here, '../package.json'), import.meta.url].filter(Boolean)) {
    try { return createRequire(t)('playwright') } catch {}
  }
  throw new Error('找不到 playwright：先运行 npm install')
}
export async function openBrowser() {
  const {chromium} = loadPlaywright()
  try { return await chromium.launch() } catch { return await chromium.launch({channel: 'msedge'}) }
}

export function uniqueBase(dir, name) {
  let candidate = path.join(dir, name), i = 2
  while (fs.existsSync(candidate + '.png')) candidate = path.join(dir, `${name}-${i++}`)
  return candidate
}

export async function shotWeb({dir, url, name = 'web', keywords = [], selector = null, full = false, width = 1440}) {
  const u = validateUrl(url)
  keywords = (Array.isArray(keywords) ? keywords : String(keywords).split(/[,，]/)).map(s => s.trim()).filter(Boolean).slice(0, 8)
  const assetsDir = path.join(dir, 'assets/img')
  fs.mkdirSync(assetsDir, {recursive: true})
  const outBase = uniqueBase(assetsDir, name)
  const b = await openBrowser()
  try {
    const page = await b.newPage({viewport: {width, height: 1080}, deviceScaleFactor: 1})
    await page.goto(u.href, {waitUntil: 'domcontentloaded', timeout: 45000})
    await page.waitForTimeout(1500)
    let shotBox = null
    if (selector) {
      const loc = page.locator(selector).first()
      await loc.waitFor({state: 'visible', timeout: 15000})
      await loc.scrollIntoViewIfNeeded()
      await page.waitForTimeout(400)
      shotBox = await loc.boundingBox()
      await page.screenshot({path: outBase + '.png'})
    } else if (full) {
      await page.screenshot({path: outBase + '.png', fullPage: true})
    } else {
      await page.screenshot({path: outBase + '.png'})
    }
    // Measure screenshot natural size from PNG header (bytes 16..24, big endian)
    const buf = fs.readFileSync(outBase + '.png')
    const pw = buf.readUInt32BE(16), ph = buf.readUInt32BE(20)
    const origin = shotBox ? [shotBox.x, shotBox.y] : full ? [0, 0] : await page.evaluate(() => [window.scrollX, window.scrollY])

    const raw = await page.evaluate(keys => {
      const out = []
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
      for (const kw of keys) {
        const found = [], low = kw.toLowerCase()
        walker.currentNode = document.body
        let n
        while ((n = walker.nextNode()) && found.length < 4) {
          const tag = n.parentElement?.tagName
          if (!tag || ['SCRIPT', 'STYLE', 'NOSCRIPT'].includes(tag)) continue
          const txt = n.nodeValue || '', pos = txt.toLowerCase().indexOf(low)
          if (pos < 0) continue
          const range = document.createRange()
          range.setStart(n, pos); range.setEnd(n, pos + kw.length)
          const rects = [...range.getClientRects()].filter(r => r.width > 1 && r.height > 1)
          for (const r of rects) found.push({x: r.left + window.scrollX, y: r.top + window.scrollY, w: r.width, h: r.height})
        }
        out.push(found)
      }
      return out
    }, keywords)

    const data = [], labels = []
    raw.forEach((rectsForKw, i) => {
      for (const r of rectsForKw) {
        const nr = normRect([r.x, r.y, r.w, r.h], origin, [pw, ph])
        if (nr && !data.some(d => Math.abs(d[1] - nr[1]) < .012 && Math.abs(d[0] - nr[0]) < .012)) {
          data.push(nr); labels.push(keywords[i].slice(0, 12))
          break
        }
      }
    })

    const host = u.hostname
    const date = new Date().toISOString().slice(0, 10)
    const relImg = `assets/img/${path.basename(outBase)}.png`
    const shot = {
      scene: 'fx-webshot',
      title: '原文怎么说',
      summary: data.length ? `荧光笔标出「${keywords[0]}」所在位置。` : '原文页面展示，建议手动补高亮框。',
      data: data.length ? data : [[.05, .2, .9, .08]],
      labels: labels.length ? labels : ['核对处'],
      img: relImg,
      source: `网页：${host} · ${date}`.slice(0, 32),
      url: host,
      says: '展示网页原文与关键词位置'
    }
    fs.writeFileSync(outBase + '.json', JSON.stringify(shot, null, 2) + '\n')
    return {shot, jsonPath: outBase + '.json', imagePath: outBase + '.png'}
  } finally {
    await b.close()
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [dirArg, url] = process.argv.slice(2).filter((v, i, a) => !['--name', '--keywords', '--selector', '--width'].includes(a[i - 1]) && !v.startsWith('--'))
  if (!dirArg || !url) {
    console.log('用法：node scripts/webshot.mjs <工程目录> <https://...> [--name policy] [--keywords 扣除,申报] [--selector main] [--full] [--width 1440]')
    process.exit(1)
  }
  try {
    const r = await shotWeb({dir: path.resolve(dirArg), url, name: arg('--name', 'web'), keywords: arg('--keywords', ''), selector: arg('--selector'), full: has('--full'), width: Number(arg('--width', '1440'))})
    console.log(JSON.stringify(r.shot, null, 2))
    console.log('\n已保存：' + r.jsonPath + '\n提示：直接改 JSON 里的 data 框坐标可微调荧光笔；加 "spot":[x,y,r] 可加聚光圈。')
  } catch (e) {
    console.error('截图失败：' + e.message)
    process.exit(1)
  }
}
