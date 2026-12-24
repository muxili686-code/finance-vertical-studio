import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import '../template/lib/finance-fx.js'
import '../template/lib/finance-geo-doc.js'
import {parseSrt} from '../scripts/timing.mjs'
const fx=globalThis.FinanceFX
const sample=(key,over={})=>({...fx.examples().find(p=>p.scene==='fx-'+key),...over})
test('35 fx scenes (31 original + 4 new), 49 legacy registrations and matching standalone gallery',()=>{
 const lib=f=>fs.readFileSync('template/lib/'+f+'.js','utf8')
 assert.equal(Object.keys(fx.list).length,35)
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


test('partial chain and table stay hidden until their cues',()=>{
 const chain=sample('cascade',{to:2})
 const a=fx.draw(chain,1)
 assert.match(a,/采购价上涨/);assert.doesNotMatch(a,/原料成本增加/)
 const b=fx.draw({...chain,from:2,to:4},0)
 assert.equal(b,a)
 const board=sample('cross',{phase:'ask'})
 assert.doesNotMatch(fx.draw(board,1),/1,800 元/)
 assert.match(fx.draw({...board,phase:'board'},1),/1,800 元/)
 assert.throws(()=>fx.draw(sample('cross',{column:3}),1))
})
test('recall is seekable, typed and independent from shot timing',()=>{
 const base={...sample('spread'),plate:'cup',phase:'ask',until:'@b02',presenter:true}
 const [a,_,b]=fx.resolve([base,{scene:'v-host'},{scene:'fx-spread',recall:'cup',says:'读出差价'}])
 assert.deepEqual(a.data,b.data)
 assert.notEqual(a.data,b.data)
 for(const s of ['until','phase','cues','presenter','plate','recall'])assert.equal(b[s],undefined)
 assert.match(fx.draw(b,1),/相差 23元/)
 assert.throws(()=>fx.resolve([base,base]))
 assert.throws(()=>fx.resolve([{scene:'fx-spread',recall:'cup'}]))
 assert.throws(()=>fx.resolve([base,{scene:'fx-cross',recall:'cup'}]))
})
test('swing percentage intervals, range checks and media safety',()=>{
 const s=sample('swing')
 assert.match(fx.draw(s,.55),/\+50%/)
 assert.doesNotMatch(fx.draw(s,.55),/−30%/)
 assert.match(fx.draw(s,1),/−30%/)
 for(const cfg of [{marks:[0,0]},{marks:[5,14]},{cues:[.7,.2]},{cues:[1]}])assert.throws(()=>fx.draw({...s,...cfg}))
 assert.throws(()=>fx.draw(sample('spread',{prop:'../bad.png'})))
 assert.throws(()=>fx.draw(sample('cascade',{to:10})))
})

