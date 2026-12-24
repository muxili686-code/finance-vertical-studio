import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import '../template/lib/finance-fx.js'
import '../template/lib/finance-geo-doc.js'
import {tileMath} from '../scripts/mapshot.mjs'
import {normRect, validateUrl} from '../scripts/webshot.mjs'
import {parseBoxes} from '../scripts/docgrid.mjs'

const fx = globalThis.FinanceFX, geo = globalThis.FinanceGeoDoc
const sample = (key, over = {}) => ({...fx.examples().find(p => p.scene === (key.startsWith('fx-') ? key : 'fx-' + key)), ...over})

test('4 new components work with original gold/jade/blue themes, deterministic and NaN-free', () => {
  assert.deepEqual(geo.sceneKeys, ['fx-webshot', 'fx-docpage', 'fx-worldmap', 'fx-graph'])
  for (const id of ['gold', 'jade', 'blue']) {
    for (const k of geo.sceneKeys) {
      const p = {...sample(k), theme: id}
      for (const u of [0, .08, .23, .6, .84, 1]) {
        const svg = fx.draw(p, u)
        assert.doesNotMatch(svg, /NaN|undefined|Infinity/)
        assert.equal(svg, fx.draw(p, u))
        assert.equal(svg, fx.frame(p, u * 4, 4))
      }
    }
  }
  assert.throws(() => fx.draw(sample('kpi' in fx.list ? 'fx-kpi' : 'fx-kpi', {theme: 'paper'})))
  assert.throws(() => fx.draw(sample('graph', {theme: 'banknote'})))
})

test('fx-webshot and fx-docpage: highlight rects, escaping, invalid input rejection', () => {
  const w = fx.draw(sample('webshot', {focus: 0, spot: [.4, .3, .2], ar: 1.6}), 1)
  assert.match(w, /<image href="assets\/studio\/webshot-sample\.png"/)
  const inj = fx.draw(sample('webshot', {labels: ['<b>x</b>'], url: 'a<b>'}), 1)
  assert.doesNotMatch(inj, /<script>/)
  assert.match(inj, /&lt;/)

  for (const bad of [{data: [[-.1, .2, .4, .05]]}, {data: [[.8, .2, .3, .05]]}, {data: [[.1, .2, 0, .05]]}, {spot: [.5, .5, 0]}, {zoom: 5}]) {
    assert.throws(() => fx.draw(sample('webshot', bad)))
  }
  assert.match(fx.draw(sample('docpage', {focus: 1, page: '附注 3'}), 1), /附注 3/)
  assert.throws(() => fx.draw(sample('docpage', {region: [1, 1, 0, 0, 2, 2], img: 'assets/studio/docpage-sample.png'})))
})

test('fx-worldmap: linear equirectangular projection and route checks', () => {
  const bounds = [90, 10, 150, 50]
  const [xL] = geo.project(90, 30, bounds, 78, 404, 924, 690)
  const [xR] = geo.project(150, 30, bounds, 78, 404, 924, 690)
  const [, yT] = geo.project(120, 50, bounds, 78, 404, 924, 690)
  const [, yB] = geo.project(120, 10, bounds, 78, 404, 924, 690)
  assert.ok(Math.abs(xL - 78) < 1e-9 && Math.abs(xR - 1002) < 1e-9)
  assert.ok(Math.abs(yT - 404) < 1e-9 && Math.abs(yB - 1094) < 1e-9)
  assert.throws(() => geo.project(200, 30, bounds, 78, 404, 924, 690))

  assert.match(fx.draw(sample('worldmap', {focus: 0, routes: [[0, 1, '海运'], [2, 3, '支线']]}), 1), /深圳/)
  assert.throws(() => fx.draw(sample('worldmap', {routes: [[0, 99]]})))
  assert.throws(() => fx.draw(sample('worldmap', {routes: [[1, 1]]})))
  assert.throws(() => fx.draw(sample('worldmap', {bounds: [10, 50, 20, 40]})))
  assert.throws(() => fx.draw(sample('worldmap', {data: [['X', 10, 99]]})))
})

test('fx-graph: column layouts, custom links, ghost before reveal, bounds checked', () => {
  assert.match(fx.draw(sample('graph'), 1), /控股平台/)
  assert.match(fx.draw(sample('graph'), .02), /？/)
  assert.match(fx.draw(sample('graph', {data: [['甲', 0, '40%'], ['乙', 1, '全资']], links: [[0, 1, '40%']], labels: ['A列', 'B列']}), 1), /40%/)
  assert.throws(() => fx.draw(sample('graph', {links: [[0, 0, 'x']]})))
  assert.throws(() => fx.draw(sample('graph', {links: [[0, 99, 'x']]})))
  assert.throws(() => fx.draw(sample('graph', {data: [['甲', 9, '10%'], ['乙', 1, '90%']]})))
})

test('webshot, docgrid helpers and Tianditu tile math', () => {
  assert.deepEqual(tileMath([-180, 0, 180, 90], 1).cols, 2)
  const m = tileMath([100, 20, 110, 30], 2)
  assert.equal(m.x0, 3); assert.equal(m.x1, 3); assert.equal(m.y0, 0); assert.equal(m.y1, 0)
  assert.throws(() => tileMath([10, 50, 5, 60], 3))
  assert.deepEqual(normRect([110, 110, 100, 40], [100, 100], [1000, 500]), [.01, .02, .1, .08])
  assert.throws(() => validateUrl('file:///C:/secret'))
  assert.equal(parseBoxes('0.1,0.2,0.5,0.05:第一处')[0].label, '第一处')
  assert.throws(() => parseBoxes('0.8,0.2,0.5,0.05'))
  for (const f of ['scripts/mapshot.mjs', 'studio.mjs', 'template/lib/finance-geo-doc.js']) {
    assert.doesNotMatch(fs.readFileSync(f, 'utf8'), /tk=[0-9a-f]{16,}/i)
  }
})
