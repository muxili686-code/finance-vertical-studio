import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import '../template/lib/finance-fx.js'
import {parseSrt} from '../scripts/timing.mjs'
const fx=globalThis.FinanceFX
const sample=(key,over={})=>({...fx.examples().find(p=>p.scene==='fx-'+key),...over})
test('25 additions, 49 legacy registrations and matching standalone gallery',()=>{
 const lib=f=>fs.readFileSync('template/lib/'+f+'.js','utf8')
 assert.equal(Object.keys(fx.list).length,25)
 assert.equal(new Set([...(lib('vert')+lib('vpro')).matchAll(/S\('(vp?-[\w-]+)'/g)].map(m=>m[1])).size,49)
 assert.ok(fs.readFileSync('gallery.html','utf8').replaceAll('\r','').includes(lib('finance-fx').replaceAll('\r','')))
})
test('seek is deterministic across 3 themes at 6 phases',()=>{
 for(const s of fx.examples())for(const theme of Object.keys(fx.themes))for(const progress of [0,.08,.23,.6,.84,1]){
  const p={...s,theme},svg=fx.draw(p,progress)
  assert.doesNotMatch(svg,/NaN|undefined|Infinity/)
  assert.equal(svg,fx.frame(p,progress*4,4))
 }
})
test('negative profit, rebates, zero basis and new subjects',()=>{
 assert.match(fx.draw(sample('cost',{base:20,data:[['渠道',40]]})),/>-20元</)
 assert.match(fx.draw(sample('ledger',{data:[['年费',150,3],['返现',-10,2]]})),/>430元</)
 assert.match(fx.draw(sample('flow',{labels:['专项预算'],data:[['市政',100],['交通',42],['教育',18]]})),/160亿元/)
 assert.match(fx.draw(sample('kpi',{data:[['净现金',0,20]]})),/差额 \+20/)
 assert.match(fx.draw(sample('trend',{labels:['早','晚'],data:[['客流',-12,-20]],unit:'人'})),/-20人/)
 assert.match(fx.draw(sample('pricing',{base:100,data:[['现付','无',0,0],['分期','有手续费',0,9]]})),/>109元</)
 assert.match(fx.draw(sample('supply',{data:[90,1,10,1,-20]})),/40 → 30/)
 assert.match(fx.draw(sample('mix',{data:[['A',1],['B',3]]})),/>75%</)
})
test('reject missing sources, invalid models, impossible percentages and invalid media',()=>{
 for(const p of [sample('kpi',{source:''}),sample('supply',{data:[1,0,2,1,3]}),sample('mix',{data:[['甲',0],['乙',0]]}),sample('footage',{img:'../private.jpg'}),sample('evidence',{img:'assets/x.png',region:[1,1,0,0,2,2]}),sample('pricing',{base:0})])assert.throws(()=>fx.draw(p))
})
test('UTF-8 SRT, overlapping cues, segmentation, character positions',()=>{
 const s='1\r\n00:00:00,100 --> 00:00:02,000\r\n这是一条超过十六个字的长字幕需要逐字对齐时间\r\n\r\n2\r\n00:00:02.000 --> 00:00:03.000\r\n完成'
 const [a,b]=parseSrt(s,3)
 assert.equal(a.id,'b01');assert.equal(a.text.length,a.chars.length);assert.ok(a.text.includes('，'));assert.equal(b.chars[1][1],2.5)
 assert.throws(()=>parseSrt(s.replace('02.000 -->','01.000 -->'),3))
})

