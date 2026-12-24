/* Finance Studio | Webshot, Docpage, Worldmap, Graph scenes (local preview, MIT).
   Pure SVG, no clock, no network: draw(spec, progress) is seekable in 1080 x 1574 content area.
   All data inputs use tuples so KIT checkKeys passes without vocabulary changes.
   Map basemap policy: only user-generated basemap from scripts/mapshot.mjs (Tianditu vec_c + cva_c, key supplied by user at runtime).
   Without img, fx-worldmap draws a plain graticule schematic and labels it as a schematic, never drawing non-compliant borders. */
(function (g) {
'use strict'
const fx = g.FinanceFX
if (!fx) throw Error('请先载入 finance-fx.js，再载入 finance-geo-doc.js')

const list = fx.list
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x))
const ease = x => 1 - (1 - clamp(x)) ** 3
const txt = (v, n = 50) => { if (typeof v !== 'string' || !v.trim() || [...v].length > n) throw Error('需要 1–' + n + ' 字文本：' + v); return v }
const num = v => { if (Number.isFinite(v) === false || Math.abs(v) > 1e12) throw Error('数值应为有限数字：' + v); return v }
const rows = (v, min, max) => { if (!Array.isArray(v) || v.length < min || v.length > max) throw Error('需要 ' + min + '–' + max + ' 项'); return v }
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]))
const safeMedia = s => { if (!/^assets\/(?:[\p{L}\p{N}_ -]+\/)*[\p{L}\p{N}_ -]+\.(png|jpe?g|webp)$/iu.test(s)) throw Error('图片使用 assets/ 下的 PNG、JPEG 或 WebP'); return esc(s) }
const box = (x, y, w, h, c, r = 0, op = 1) => `<rect x="${x}" y="${y}" width="${Math.max(0, w)}" height="${Math.max(0, h)}" rx="${r}" fill="${c}" opacity="${op}"/>`
const dot = (x, y, r, c, op = 1) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" opacity="${op}"/>`
const path = (d, c, w = 3, extra = '') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linejoin="round" ${extra}/>`
const part = (k, s, dy = 0) => `<g opacity="${clamp(k)}" transform="translate(0 ${(1 - clamp(k)) * dy})">${s}</g>`
const loop = (a, f) => a.map(f).join('')

// Text inside SVG: measure by CJK vs ASCII so labels never overflow their pill.
function label(x, y, str, size = 30, c = '#ffffff', anchor = 'start', maxW = 300, weight = 600) {
  const s = txt(String(str), 30), len = [...s].reduce((n, ch) => n + (/[ -~]/.test(ch) ? 0.56 : 1.0), 0)
  return `<text x="${x}" y="${y}" fill="${c}" font-size="${Math.min(size, maxW / Math.max(len, 1))}" font-weight="${weight}" text-anchor="${anchor}">${esc(s)}</text>`
}

// Fit image inside (x, y, w, h) with xMidYMid meet; returns exact displayed rect so highlight boxes align to pixels.
function fitRect(img, ar, x, y, w, h) {
  const ratio = ar > 0 ? ar : 1.6
  const dw = Math.min(w, h * ratio), dh = dw / ratio
  return {dx: x + (w - dw) / 2, dy: y + (h - dh) / 2, dw, dh}
}
function imageTag(img, r, k = 0) {
  return `<image href="${safeMedia(img)}" x="${r.dx}" y="${r.dy}" width="${r.dw}" height="${r.dh}" preserveAspectRatio="xMidYMid meet"/>`
}

// Highlight rectangle list validation: each [x, y, w, h] relative 0..1 within source image.
function rects(data, min = 1, max = 6) {
  rows(data, min, max)
  return data.map(r => {
    rows(r, 4, 4); r.forEach(num)
    const [x, y, w, h] = r
    if (x < 0 || y < 0 || w <= 0 || h <= 0 || x + w > 1.0001 || y + h > 1.0001) throw Error('荧光笔框应为 [x, y, w, h]（0–1 比例，且不超出图片）')
    return [clamp(x), clamp(y), clamp(w), clamp(h)]
  })
}
function spotCheck(spot) {
  if (spot == null) return null
  rows(spot, 3, 3); spot.forEach(num)
  const [cx, cy, r] = spot
  if (cx < 0 || cx > 1 || cy < 0 || cy > 1 || r <= 0 || r > 0.6) throw Error('spot 应为 [cx, cy, r]（0–1 比例，r 为 0.02–0.6）')
  return spot
}
function cueAt(p, i, k, fallback = .08 + i * .18, len = .14) {
  const at = p.cues?.[i] ?? fallback
  return k(at, Math.min(len, Math.max(.001, 1 - at)))
}
const accentOf = p => p._accent || (p.accent && /^#[\da-f]{6}$/i.test(p.accent) ? p.accent : '#f1c77c')

// ---------------------------------------------------------------------------
// 1. fx-webshot 网页取证：浏览器外框 + 地址栏 + 荧光笔高亮 + 可选聚光压暗
// ---------------------------------------------------------------------------
function paintWebshot({p, d, l, A, k}) {
  const rr = rects(d), sp = spotCheck(p.spot)
  if (p.zoom != null && (num(p.zoom) < 1 || p.zoom > 2.2)) throw Error('zoom 取 1–2.2')
  const ar = p._ar || (num(p.ar ?? 16 / 10) || 1.6)
  const frameX = 84, frameY = 402, frameW = 912, headH = 54
  const innerY = frameY + headH + 16
  const ih = Math.min(636, 1082 - innerY), iw = frameW - 36
  const base = fitRect(p.img, ar, frameX + 18, innerY, iw, ih)

  // Camera zoom & pan around focused highlight (or spot) center: keep center inside base rect bounds so edges do not show blank
  const fi = p.focus ?? -1
  const zoom = clamp(num(p.zoom ?? (sp ? 1.45 : 1.12)), 1, 2.2)
  const zNow = 1 + (zoom - 1) * k(0, .45)
  const camTarget = sp ? [sp[0], sp[1]] : fi >= 0 ? [rr[fi][0] + rr[fi][2] / 2, rr[fi][1] + rr[fi][3] / 2] : [.5, .5]
  const cx = clamp(base.dx + camTarget[0] * base.dw, base.dx + base.dw / (2 * zNow), base.dx + base.dw - base.dw / (2 * zNow))
  const cy = clamp(base.dy + camTarget[1] * base.dh, base.dy + base.dh / (2 * zNow), base.dy + base.dh - base.dh / (2 * zNow))
  const tx = base.dx + base.dw / 2 - zNow * cx, ty = base.dy + base.dh / 2 - zNow * cy

  const highlights = rr.map(([rx, ry, rw, rh], i) => {
    const a = cueAt(p, i, k)
    if (a <= 0) return ''
    const dim = fi >= 0 && fi !== i ? .3 : 1
    const x = base.dx + rx * base.dw, y = base.dy + ry * base.dh, w = rw * base.dw, h = rh * base.dh
    const tag = l[i] ? label(x + 11, y + h + 29, txt(l[i], 12), 25, '#16222e', 'start', Math.min(300, w), 800) : ''
    const tagBg = l[i] ? box(x, y + h + 5, Math.min(Math.max(w, 120), [...txt(l[i], 12)].length * 26 + 20), 34, A, 6, .96) : ''
    return `<g opacity="${dim}">${box(x, y, w * a, h, A, 2, .38)}${box(x, y, 5, h, A, 0, .95 * a)}${tagBg && part(a, tagBg + tag)}</g>`
  }).join('')

  let spotLayer = ''
  if (sp) {
    const [scx, scy, sr0] = sp
    const sx = base.dx + scx * base.dw, sy = base.dy + scy * base.dh, sr = sr0 * base.dw
    const u = cueAt(p, 0, k, .04, .16)
    if (u > 0) spotLayer = `<circle cx="${sx}" cy="${sy}" r="${sr}" fill="none" stroke="${A}" stroke-width="${5 * u}" opacity="${.95 * u}" stroke-dasharray="${2 * Math.PI * sr}" stroke-dashoffset="${2 * Math.PI * sr * (1 - u)}"/>`
  }

  const totalH = (innerY - frameY) + ih + 18
  const frame = box(frameX, frameY, frameW, totalH, '#eef1f4', 14) +
    box(frameX, frameY, frameW, headH, '#1c2a38', 14) + box(frameX, frameY + headH - 14, frameW, 14, '#1c2a38') +
    dot(frameX + 26, frameY + headH / 2, 7, '#f0716c') + dot(frameX + 48, frameY + headH / 2, 7, '#f4c25e') + dot(frameX + 70, frameY + headH / 2, 7, '#5dc994') +
    box(frameX + 102, frameY + 13, frameW - 132, headH - 26, '#2b3b4c', 12) +
    label(frameX + 122, frameY + headH / 2 + 9, txt(p.url || '原文网页', 28), 25, '#d8e6f2', 'start', frameW - 165, 500)
  const clipId = 'wsClip' + Math.abs(Math.round(p.title.length * 31 + d.length))

  return frame +
    `<defs><clipPath id="${clipId}"><rect x="${base.dx}" y="${base.dy}" width="${base.dw}" height="${base.dh}" rx="4"/></clipPath></defs>` +
    `<g clip-path="url(#${clipId})">` +
    `<g transform="translate(${tx} ${ty}) scale(${zNow})">` +
    imageTag(p.img, base) + highlights + spotLayer + `</g></g>`
}

// ---------------------------------------------------------------------------
// 2. fx-docpage 整页原稿荧光笔：报告/公告整页 + 逐行刷荧光笔 + 局部放大镜
// ---------------------------------------------------------------------------
function paintDocpage({p, d, l, A, k, focus}) {
  const rr = rects(d), sp = spotCheck(p.spot)
  const ar = p._ar || (num(p.ar ?? 0.77) || 0.77)
  const pageArea = fitRect(p.img, ar, 84, 396, 656, 696)
  const fi = focus ?? -1, mx = 724, mw = 264, mh = 176, my = 478
  const pageNo = p.page ? label(mx + mw, 444, txt(p.page, 10), 29, A, 'end', mw, 700) : label(mx + mw, 444, '原文放大', 29, '#b1bcc8', 'end', mw, 600)

  const marks = rr.map(([rx, ry, rw, rh], i) => {
    const u = cueAt(p, i, k)
    if (u <= 0) return ''
    const dim = fi >= 0 && fi !== i ? .26 : 1
    const x = pageArea.dx + rx * pageArea.dw, y = pageArea.dy + ry * pageArea.dh, w = rw * pageArea.dw, h = rh * pageArea.dh
    return `<g opacity="${dim}">${box(x - 2, y, (w + 4) * u, h, A, 1, .5)}</g>`
  }).join('')

  // Right-hand notes + magnifier card for the focused (or first) highlight; no text overlap.
  const activeIdx = fi >= 0 ? fi : 0
  const activeU = cueAt(p, activeIdx, k)
  const mAnchor = rr[activeIdx]
  let mag = ''
  if (p.mag !== false) {
    const [rx, ry, rw, rh] = mAnchor
    const wRel = clamp(rw * .5, .16, .3)
    const hRel = Math.min(.45, wRel * pageArea.dw * mh / (mw * pageArea.dh))
    const srcCx = clamp(rx + rw / 2, wRel / 2, 1 - wRel / 2), srcCy = clamp(ry + rh / 2, hRel / 2, 1 - hRel / 2)
    const cxp = pageArea.dx + srcCx * pageArea.dw, cyp = pageArea.dy + srcCy * pageArea.dh
    const s = mw / (wRel * pageArea.dw)
    const clip = `dpMag${d.length}`
    mag = part(activeU, box(mx - 6, my - 6, mw + 12, mh + 12, '#f2eee4', 10) + box(mx - 6, my - 6, mw + 12, 6, A, 3) +
      `<defs><clipPath id="${clip}"><rect x="${mx}" y="${my}" width="${mw}" height="${mh}" rx="6"/></clipPath></defs>` +
      `<g clip-path="url(#${clip})"><rect x="${mx}" y="${my}" width="${mw}" height="${mh}" fill="#faf8f2"/><g transform="translate(${mx + mw / 2} ${my + mh / 2}) scale(${s}) translate(${-cxp} ${-cyp})">${imageTag(p.img, pageArea)}${box(pageArea.dx + rx * pageArea.dw, pageArea.dy + ry * pageArea.dh, rw * pageArea.dw, rh * pageArea.dh, A, 1, .22)}</g></g>`)
  }
  const notes = rr.map(([rx, ry], i) => {
    if (!l[i]) return ''
    const u = cueAt(p, i, k)
    if (u <= 0) return ''
    const y = my + mh + 58 + i * 84, active = i === activeIdx || fi < 0
    return part(u, box(mx, y - 30, 8, 48, active ? A : '#566575', 3) + label(mx + 24, y + 4, txt(l[i], 9), 30, active ? '#f4f5f2' : '#a8b4c0', 'start', mw - 26, 600))
  }).join('')

  return box(pageArea.dx + 10, pageArea.dy + 12, pageArea.dw, pageArea.dh, '#000', 4, .3) +
    box(pageArea.dx, pageArea.dy, pageArea.dw, pageArea.dh, '#f5f2ea', 4) +
    `<defs><clipPath id="dpClip"><rect x="${pageArea.dx}" y="${pageArea.dy}" width="${pageArea.dw}" height="${pageArea.dh}" rx="3"/></clipPath></defs>` +
    `<g clip-path="url(#dpClip)">${imageTag(p.img, pageArea)}${marks}</g>` +
    pageNo + mag + notes
}

// ---------------------------------------------------------------------------
// 3. fx-worldmap 世界地图与航线：天地图经纬度投影底图（用户自备）+ 大圆/贝塞尔航线 + 沿线光点
//    经纬度投影 vec_c：X = x0 + (lon-lonMin)/(lonMax-lonMin)*w，Y = y0 + (latMax-lat)/(latMax-latMin)*h（严格线性，与底图像素一一对应）
// ---------------------------------------------------------------------------
const normBounds = b => {
  const a = b.map(num)
  const [lonMin, latMin, lonMax, latMax] = a
  if (lonMin < -180 || lonMax > 180 || lonMax <= lonMin || latMin < -85 || latMax > 85 || latMax <= latMin) throw Error('bounds 应为 [西经min, 南纬min, 东经max, 北纬max]，如 [-20,-5,145,55]')
  return [lonMin, latMin, lonMax, latMin === latMax ? latMin + 1 : latMax]
}
function project(lon, lat, bounds, x0, y0, w, h) {
  lon = num(lon); lat = num(lat)
  if (lon < -180 || lon > 180 || lat < -85 || lat > 85) throw Error('经纬度超出范围：lon ' + lon + ', lat ' + lat)
  const [lonMin, latMin, lonMax, latMax] = bounds
  const px = x0 + (lon - lonMin) / (lonMax - lonMin) * w, py = y0 + (latMax - lat) / (latMax - latMin) * h
  return [px, py]
}
function paintWorldmap(ctx) {
  const {p, d, k} = ctx
  rows(d, 1, 8)
  const bounds = normBounds(p._mapBounds || p.bounds || [-180, -58, 180, 78])
  const nodes = d.map(r => {
    rows(r, 3, 3); txt(r[0], 8); num(r[1]); num(r[2])
    if (r[1] < bounds[0] - 25 || r[1] > bounds[2] + 25 || r[2] < bounds[1] - 15 || r[2] > bounds[3] + 15) throw Error('节点 ' + r[0] + ' 超出地图范围太多，请调整 bounds 或经纬度')
    return r
  })
  // routes: [[fromIdx, toIdx], ...] into data nodes, default chain adjacent nodes; 1-node map allows empty routes? require >=1 node, routes may be 0 if single node.
  let routes = p.routes
  if (routes == null) routes = nodes.length > 1 ? nodes.slice(1).map((_, i) => [i, i + 1]) : []
  rows(routes, 0, 10)
  routes.forEach(r => {
    rows(r, 2, 3); num(r[0]); num(r[1])
    if (!Number.isInteger(r[0]) || !Number.isInteger(r[1]) || r[0] < 0 || r[1] < 0 || r[0] >= nodes.length || r[1] >= nodes.length || r[0] === r[1]) throw Error('routes 里的航线应写 [起点下标, 终点下标]（对应 data 中的序号，从 0 开始，不能连自己）')
  })

  const X0 = 78, Y0 = 404, W = 924, H = 690
  const fi = p.focus ?? -1, A = ctx.A, B = ctx.B
  const dim = p.dim != null ? clamp(num(p.dim), 0, .85) : (p.img ? .42 : 0)
  const hasImg = !!p.img

  // Basemap: img covers bounds exactly; linear stretch preserves exact lon/lat correspondence
  let baseSvg
  if (hasImg) {
    baseSvg = `<rect x="${X0}" y="${Y0}" width="${W}" height="${H}" fill="#0b1924"/>` +
      `<image href="${safeMedia(p.img)}" x="${X0}" y="${Y0}" width="${W}" height="${H}" preserveAspectRatio="none"/>` +
      box(X0, Y0, W, H, '#06141d', 0, dim)
  } else {
    let gr = ''
    const lonStep = W >= 800 ? 30 : 15, latStep = 20
    for (let lon = Math.ceil(bounds[0] / lonStep) * lonStep; lon <= bounds[2]; lon += lonStep) {
      const [x] = project(lon, 0, bounds, X0, Y0, W, H)
      gr += `<line x1="${x}" y1="${Y0}" x2="${x}" y2="${Y0 + H}" stroke="#3c6a86" stroke-width="1" opacity=".22"/>`
    }
    for (let lat = Math.ceil(bounds[1] / latStep) * latStep; lat <= bounds[3]; lat += latStep) {
      const [, y] = project(0, lat, bounds, X0, Y0, W, H)
      gr += `<line x1="${X0}" y1="${y}" x2="${X0 + W}" y2="${y}" stroke="#3c6a86" stroke-width="1" opacity=".22"/>`
    }
    baseSvg = box(X0, Y0, W, H, '#0c1d2b', 10) + `<defs><radialGradient id="wmSea" cx=".5" cy=".45" r=".7"><stop stop-color="#17364a"/><stop offset="1" stop-color="#0b1b28"/></radialGradient></defs><rect x="${X0}" y="${Y0}" width="${W}" height="${H}" fill="url(#wmSea)"/>` + gr +
      label(X0 + W - 16, Y0 + H - 14, '示意经纬网 · 配 mapshot 天地图底图后可贴岸线', 22, '#9cc0d5', 'end', 460, 500)
  }

  const nodePos = nodes.map(n => {
    const [px, py] = project(n[1], n[2], bounds, X0, Y0, W, H)
    return [clamp(px, X0 + 12, X0 + W - 12), clamp(py, Y0 + 16, Y0 + H - 16)]
  })
  const connected = fi >= 0 ? new Set([fi]) : null
  routes.forEach((r, i) => { if (fi >= 0 && (r[0] === fi || r[1] === fi)) connected.add(i) })

  const routeSvg = routes.map((r, i) => {
    const u = cueAt(p, i, k, .06 + i * .15, .36)
    if (u <= 0) return ''
    const on = fi < 0 || connected.has(i)
    const [x1, y1] = nodePos[r[0]], [x2, y2] = nodePos[r[1]]
    const mx = (x1 + x2) / 2, dist = Math.hypot(x2 - x1, y2 - y1)
    // Gentle arc bowing above the chord: control point directly above midpoint
    const cx = mx, cy = (y1 + y2) / 2 - Math.min(110, dist * .17 + 14)
    const dPath = `M${x1} ${y1} Q${cx} ${cy} ${x2} ${y2}`
    const col = on ? A : B
    const bx = s => (1 - s) ** 2 * x1 + 2 * (1 - s) * s * cx + s ** 2 * x2
    const by = s => (1 - s) ** 2 * y1 + 2 * (1 - s) * s * cy + s ** 2 * y2
    let flowDots = ''
    if (u > .85) {
      const fu = ctx.progress ?? 0
      for (let j = 0; j < 3; j++) {
        const s = (fu * .5 + j / 3 + i * .17) % 1
        flowDots += dot(bx(s), by(s), 5.5, col, on ? .95 : .3)
      }
    }
    // Arrowhead aligned with tangent at end point: B'(1) = 2*(P2 - C)
    const ang = Math.atan2(y2 - cy, x2 - cx), ah = 15
    const b1x = x2 - ah * Math.cos(ang - .45), b1y = y2 - ah * Math.sin(ang - .45)
    const b2x = x2 - ah * Math.cos(ang + .45), b2y = y2 - ah * Math.sin(ang + .45)
    const arrow = `<path d="M${b1x.toFixed(1)} ${b1y.toFixed(1)} L${x2.toFixed(1)} ${y2.toFixed(1)} L${b2x.toFixed(1)} ${b2y.toFixed(1)}" fill="none" stroke="${col}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>`
    const lx = bx(.5), ly = by(.5)
    const rlText = r[2] != null && String(r[2]).trim() !== '' ? txt(String(r[2]), 8) : ''
    const rlW = Math.min(220, [...rlText].length * 27 + 20)
    const rl = rlText ? `<g>${box(lx - rlW / 2, ly - 42, rlW, 34, '#0b1b28', 17, .88)}${label(lx, ly - 18, rlText, 24, col, 'middle', rlW - 12, 700)}</g>` : ''
    return `<g opacity="${on ? 1 : .24}">` +
      path(dPath, col, 9, 'stroke-opacity=".16"') +
      path(dPath, col, 4.5, `pathLength="1" stroke-dasharray="${u} 1" stroke-linecap="round"`) +
      (u > .95 ? arrow : '') +
      flowDots + part(u, rl) + `</g>`
  }).join('')

  const nodeSvg = nodes.map((n, i) => {
    const u = cueAt(p, Math.max(0, i), k, i === 0 ? .01 : .22 + i * .14, .18)
    if (u <= 0) return ''
    const [x, y] = nodePos[i], on = fi < 0 || i === fi || connected.has(i)
    const pulse = p._pulse ? ((p._pulse * 6.28 + i) % 6.28) : u
    const above = i % 2 === 0
    const ly = above ? y - 32 : y + 46
    const wLabel = [...String(n[0])].reduce((a, ch) => a + (/[ -~]/.test(ch) ? .56 : 1) * 31, 36)
    const lx = clamp(x - wLabel / 2, X0 + 6, X0 + W - wLabel - 6)
    return `<g opacity="${u * (on ? 1 : .35)}">` +
      dot(x, y, 24 + 8 * Math.sin(pulse * 3), A, .18) + dot(x, y, 11, A) + dot(x, y, 5, '#0c1d2b') +
      box(lx, ly - 30, wLabel, 40, '#091a26', 8, .86) + label(lx + wLabel / 2, ly - 2, n[0], 27, on ? '#ffffff' : '#b7cad6', 'middle', wLabel - 14, 650) +
      `</g>`
  }).join('')

  return `<defs><clipPath id="wmClip"><rect x="${X0}" y="${Y0}" width="${W}" height="${H}" rx="10"/></clipPath></defs>` +
    `<g clip-path="url(#wmClip)">${baseSvg}</g>` +
    `<rect x="${X0}" y="${Y0}" width="${W}" height="${H}" rx="10" fill="none" stroke="${A}" stroke-opacity=".35" stroke-width="2"/>` +
    routeSvg + nodeSvg
}

// ---------------------------------------------------------------------------
// 4. fx-graph 股权与资金穿透：按列排布主体，连线按讲到的时机画出，未讲到的主体先挂“？”
// ---------------------------------------------------------------------------
function paintGraph({p, d, l, A, B, C, k, step, focus, colors}) {
  rows(l, 2, 3); l.forEach(x => txt(x, 8))
  rows(d, 2, 12)
  const cols = l.length, colIdx = Array.from({length: cols}, () => [])
  d.forEach((r, i) => {
    rows(r, 3, 3); txt(r[0], 8); txt(String(r[2] ?? ''), 9)
    const c = num(r[1])
    if (!Number.isInteger(c) || c < 0 || c >= cols) throw Error('第 ' + (i + 1) + ' 个节点的列序号必须在 0–' + (cols - 1) + ' 之间')
    colIdx[c].push(i)
  })
  const links = []
  if (p.links != null) {
    rows(p.links, 1, 16)
    p.links.forEach(lk => {
      rows(lk, 2, 3); num(lk[0]); num(lk[1])
      if (!Number.isInteger(lk[0]) || !Number.isInteger(lk[1]) || lk[0] < 0 || lk[1] < 0 || lk[0] >= d.length || lk[1] >= d.length || lk[0] === lk[1]) throw Error('links 应写 [起点下标, 终点下标, 可选标签]')
      links.push([lk[0], lk[1], lk[2] != null ? String(lk[2]) : String(d[lk[1]][2] ?? '')])
    })
  } else {
    for (let c = 0; c < cols - 1; c++) {
      const from = colIdx[c], to = colIdx[c + 1]
      if (!from.length || !to.length) throw Error('第 ' + (c + 1) + ' 列与第 ' + (c + 2) + ' 列都要有节点')
      if (to.length === 1 || from.length === 1) {
        from.forEach(fi => to.forEach(ti => { if (from.length === 1 || to.length === 1) links.push([fi, ti, String(d[ti][2] ?? '')]) }))
      } else {
        to.forEach((ti, j) => { const fi = from[Math.min(j, from.length - 1)]; links.push([fi, ti, String(d[ti][2] ?? '')]) })
      }
    }
  }

  const colX = cols === 2 ? [250, 830] : [176, 540, 904], cardW = cols === 2 ? 380 : 236
  const topY = 470, botY = 1082
  const pos = {}
  colIdx.forEach((items, c) => {
    const n = items.length, gap = Math.min(178, (botY - topY - 100) / Math.max(1, n))
    const startY = topY + ((botY - topY) - gap * (n - 1) - 96) / 2 + 48
    items.forEach((idx, j) => { pos[idx] = {x: colX[c], y: startY + j * gap, col: c} })
  })

  const fi = focus ?? -1
  const related = new Set()
  if (fi >= 0) {
    related.add(fi)
    links.forEach(([a, b]) => { if (a === fi) related.add(b); if (b === fi) related.add(a) })
  }

  // Reveal timing per node: cues[i] in 0..0.98 ratio, default staggered by column then row
  const rowInCol = {}
  colIdx.forEach(items => items.forEach((idx, j) => { rowInCol[idx] = j }))
  const cueFor = i => {
    if (p.cues && p.cues[i] != null) return p.cues[i]
    const col = pos[i].col
    return clamp(.02 + col * .16 + rowInCol[i] * .045, .02, .68)
  }

  const linkSvg = links.map(([a, b, lab], i) => {
    const pa = pos[a], pb = pos[b]
    // Draw link only after BOTH endpoints start appearing; finish before next scene beat
    const ca = cueFor(a), cb = cueFor(b), start = Math.max(ca, cb) + .03
    const u = clamp(k(start, Math.min(.14, Math.max(.02, .92 - start))))
    if (u <= 0) return ''
    const on = fi < 0 || (related.has(a) && related.has(b))
    const sx = pa.x + (pb.x > pa.x ? cardW / 2 : -cardW / 2), sy = pa.y
    const ex = pb.x + (pb.x > pa.x ? -cardW / 2 : cardW / 2), ey = pb.y
    const mx = (sx + ex) / 2
    const dPath = `M${sx} ${sy} C${mx} ${sy} ${mx} ${ey} ${ex} ${ey}`
    const col = on ? A : '#6d7f90'
    const labText = lab ? txt(lab, 10) : ''
    const labW = Math.min(cardW ? Math.abs(ex - sx) - 14 : 160, [...labText].reduce((w, ch) => w + (/[ -~]/.test(ch) ? 16 : 25), 0) + 22)
    // Midpoint of curve (t=0.5): pills sit on one clean vertical line and follow card spacing
    const px = mx, py = (sy + ey) / 2
    return `<g opacity="${on ? 1 : .2}">` +
      path(dPath, col, 4.5, `pathLength="1" stroke-dasharray="${u} 1" stroke-linecap="round"`) +
      (u > .96 ? dot(ex, ey, 6, col) : '') +
      (labText && u > .35 ? part(clamp((u - .35) / .65), `<rect x="${px - labW / 2}" y="${py - 19}" width="${labW}" height="38" rx="19" fill="#132331" stroke="${col}" stroke-width="1.8" stroke-opacity=".7"/>` + label(px, py + 9, labText, 25, col, 'middle', labW - 16, 700)) : '') +
      `</g>`
  }).join('')

  const nodeSvg = d.map((r, i) => {
    const u = k(cueFor(i), Math.min(.16, Math.max(.02, 1 - cueFor(i))))
    const p = pos[i], w = cardW, h = 96, x = p.x - w / 2, y = p.y - h / 2
    const on = fi < 0 || related.has(i)
    const col = p.col === 0 ? B : p.col === 1 ? A : (colors?.[2] || C)
    const ghost = box(x, y, w, h, '#18232e', 14) + label(p.x, p.y + 14, '？', 48, col, 'middle', w - 20, 700)
    if (u <= 0) return ghost
    const body = box(x, y, w, h, '#15232f', 14) + box(x, y, 7, h, col, 4) + box(x, y, w, h, col, 14, .09) +
      `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="14" fill="none" stroke="${col}" stroke-opacity="${on ? .75 : .3}" stroke-width="2"/>` +
      label(p.x + 4, p.y + 13, r[0], 35, on ? '#f4f5f2' : '#9fb0be', 'middle', w - 34, 700)
    return `<g opacity="${u}">${u < 1 ? `<g opacity="${1 - u}">${ghost}</g>` : ''}${part(u, body, 14)}</g>`
  }).join('')

  const headers = l.map((name, c) => label(colX[c], 432, txt(name, 8), 32, c === 1 ? A : '#c9d5df', 'middle', cardW - 8, 700)).join('')
  return headers + linkSvg + nodeSvg
}

function makeWorldmapPaint() {
  return ctx => paintWorldmap(ctx)
}

const defs = [
  {
    key: 'webshot', label: '网页取证', group: '取证', need: ['title', 'data', 'summary', 'source', 'img'], minDur: 2.5,
    shape: 'img 本地网页截图；data 为 1–6 个高亮框 [[x,y,w,h]×N]（占截图比例 0–1）；labels 为各框短标签',
    help: {title: '标题（≤9字）', data: '荧光笔框 [[x,y,w,h]×1–6]（0–1 比例）', summary: '一句结论（≤23字）', source: '来源与日期（≤32字）', img: 'assets/ 下的网页截图 PNG/JPG/WebP', labels: '每处高亮的短标签数组（≤12字/个，可选）', focus: '聚焦第几处（0 起，-1 全部，默认 -1）', spot: '聚光圈 [cx,cy,r]（0–1 比例，可选）', zoom: '推近倍数 1–2.2（默认聚焦时 1.12）', url: '浏览器地址栏文字（如 政策官网域名，可选）', cues: '每处高亮出现时刻（0–0.98 或 @句:词）', avatar: '右上角同步圆头像（默认 true，false 关）', theme: '主题 gold / jade / blue', accent: '强调色 #RRGGBB', at: '整体延迟锚点', delay: '镜内延迟秒', span: '动画秒数'},
    example: {title: '原文怎么说', summary: '扣减条件以正文条款为准。', data: [[.055, .284, .59, .05], [.055, .412, .58, .112]], labels: ['适用范围', '扣减条件'], img: 'assets/studio/webshot-sample.png', source: '模拟网页 · 仅作版式演示', url: 'policy.example.gov.cn', focus: -1},
    paint: paintWebshot
  },
  {
    key: 'docpage', label: '整页荧光笔', group: '取证', need: ['title', 'data', 'summary', 'source', 'img'], minDur: 2.5,
    shape: 'img 整页报告/公告原图；data 为 1–6 个高亮框 [[x,y,w,h]×N]；右侧自动放大当前处',
    help: {title: '标题（≤9字）', data: '荧光笔框 [[x,y,w,h]×1–6]（0–1 比例）', summary: '一句结论（≤23字）', source: '来源页码或文件名（≤32字）', img: 'assets/ 下的整页原图', labels: '每处短旁注（≤9字，显示在框右侧，可选）', focus: '聚焦第几处（0 起，-1 全部）', spot: '可选参考点 [cx,cy,r]', page: '页码标签（如 P.12 / 附注 3）', mag: 'false 关闭右侧放大镜', cues: '每处出现时刻（0–0.98 或 @句:词）', avatar: '右上角圆头像', theme: '主题 gold / jade / blue', accent: '强调色 #RRGGBB', at: '整体延迟锚点', delay: '镜内延迟秒', span: '动画秒数'},
    example: {title: '附注里的口径', summary: '毛利率变动来自运费重分类。', data: [[.1, .24, .78, .045], [.1, .52, .72, .05], [.1, .62, .6, .045]], labels: ['口径说明'], img: 'assets/studio/docpage-sample.png', source: '模拟报告 · P.12（示例）', page: 'P.12'},
    paint: paintDocpage
  },
  {
    key: 'worldmap', label: '地图航线', group: '空间', need: ['title', 'data', 'summary', 'source'], minDur: 2.8,
    shape: 'data 为 [[名称, 经度, 纬度]×1–8] 节点；routes 可选 [[起点下标, 终点下标, 可选标签]×N]；img 配 mapshot 天地图底图',
    help: {title: '标题（≤9字）', data: '节点 [[名称, 经度, 纬度]×1–8]（lon -180~180，lat -85~85）', summary: '一句结论（≤23字）', source: '来源；用天地图底图时请写明底图来源（≤32字）', img: '可选：scripts/mapshot.mjs 生成的底图路径', bounds: '可选 [lonMin, latMin, lonMax, latMax]（不给时自动读底图同名 json，或用全球默认）', routes: '可选航线 [[起点下标, 终点下标, 可选标签]×0–10]（下标对应 data 顺序）', focus: '聚焦某个节点并高亮与它相连的航线（0 起，-1 全部）', dim: '底图压暗程度 0–0.85（配浅色底图时默认 0.42）', cues: '各航线起画时刻（0–0.98 或 @句:词）', avatar: '右上角圆头像', theme: '主题 gold / jade / blue', accent: '强调色 #RRGGBB', at: '整体延迟锚点', delay: '镜内延迟秒', span: '动画秒数'},
    example: {title: '货物怎么走到你手上', summary: '主干航线一断，区域仓就要顶上。', data: [['深圳', 114.06, 22.54], ['新加坡', 103.82, 1.35], ['鹿特丹', 4.48, 51.92], ['洛杉矶', -118.24, 33.74]], bounds: [-135, -10, 130, 62], routes: [[0, 1, '海运'], [1, 2, '主干线'], [0, 3, '跨太平洋']], source: '航线示意 · 城市坐标为公开经纬度'},
    paint: makeWorldmapPaint()
  },
  {
    key: 'graph', label: '股权资金穿透', group: '关系', need: ['title', 'data', 'summary', 'source', 'labels'], minDur: 2.8,
    shape: 'labels 为 2–3 个列名；data 为 [[名称, 列序号, 边标签]×2–12]；links 可选 [[起点下标, 终点下标, 边标签]×N]',
    help: {title: '标题（≤9字）', data: '节点 [[名称, 列序号, 边标签]×2–12]（列序号从 0 开始）', labels: '列名数组，2–3 个（如 [股东, 控股主体, 底层资产]）', links: '可选连线 [[起点下标, 终点下标, 边标签]×1–16]（不写则自动按列连接）', summary: '一句结论（≤23字）', source: '来源或假设说明（≤32字）', focus: '聚焦某个节点并高亮其相邻连线（0 起，-1 全部）', cues: '各节点揭开时刻（0–0.98 或 @句:词，按 data 顺序）', avatar: '右上角圆头像', theme: '主题 gold / jade / blue', accent: '强调色 #RRGGBB', at: '整体延迟锚点', delay: '镜内延迟秒', span: '动画秒数'},
    example: {title: '这笔钱到底谁在出', summary: '表面是三家出资，穿透后指向同一实控方。', data: [['平台 A', 0, '45%'], ['产业基金', 0, '30%'], ['自然人 B', 0, '25%'], ['控股平台', 1, '控股'], ['项目公司', 2, '全资']], labels: ['股东层', '控制层', '资产层'], links: [[0, 3, '45%'], [1, 3, '30%'], [2, 3, '25%'], [3, 4, '全资']], source: '示例结构 · 非真实工商信息'},
    paint: paintGraph
  }
]

if (!list['fx-webshot']) {
  for (const s of defs) {
    list['fx-' + s.key] = {label: s.label, group: s.group, shape: s.shape, example: s.example, paint: s.paint}
  }
}

// Project helper exposed for unit tests.
g.FinanceGeoDoc = {project, normBounds, sceneKeys: defs.map(d => 'fx-' + d.key)}

// Register into vertical stage KIT_VERT once it exists.
function registerVert() {
  if (!g.KIT_VERT || g.KIT_VERT._geoDocRegistered) return
  g.KIT_VERT._geoDocRegistered = true
  for (const s of defs) {
    const scene = 'fx-' + s.key
    g.KIT_VERT.S(scene, {
      av: true, real: p => !!p.img, minDur: s.minDur, says: s.label,
      need: s.need, help: s.help,
      async prep(p) {
        if (p.img) {
          const im = new Image()
          await new Promise((res, rej) => { im.onload = res; im.onerror = () => rej(Error('读不到图片 ' + p.img)); im.src = p.img })
          p._ar = im.naturalWidth / im.naturalHeight
        }
        if (scene === 'fx-worldmap' && !p.bounds && p.img) {
          const jsonPath = p.img.replace(/\.(png|jpe?g|webp)$/i, '.json')
          try {
            const r = await fetch(jsonPath)
            if (r.ok) {
              const m = await r.json()
              if (Array.isArray(m.bounds)) p._mapBounds = m.bounds
            }
          } catch { /* fall back to bounds prop or default */ }
        }
      },
      draw(p, c) {
        const cfg = {...p}
        if (cfg.cues != null) {
          const delay = cfg.delay ?? 0, span = cfg.span ?? (c.d - delay)
          cfg.cues = rows(cfg.cues, 1, 7).map(x => typeof x === 'string' && x.startsWith('@') ? (c.at(x) - c.t0 - delay) / span : x)
          cfg.cues.forEach(x => { if (!(x >= 0 && x <= .98)) throw Error('cues 时间必须落在本镜内（0 到 0.98）') })
        }
        if (cfg.at != null) {
          cfg.delay = c.at(cfg.at) - c.t0
          if (cfg.delay < 0 || cfg.delay >= c.d) throw Error('at 必须在本镜内')
        }
        // Theme defaults to project gold when not set per shot (film.js sets config.theme)
        cfg.theme ??= 'gold'
        const render = (t) => {
          const start = cfg.delay ?? 0, span = cfg.span ?? (c.d - start)
          return fx.frame(cfg, Math.max(0, t - start), Math.max(.01, span))
        }
        render(0, true)
        return t => render(t, false)
      }
    })
  }
}

registerVert()
})(globalThis)
