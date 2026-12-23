import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import '../template/lib/xy-data.js'
import '../template/lib/xy-motion.js'
import {track} from '../scripts/xy-track.mjs'
const xy=globalThis.XYStudio
const json=p=>JSON.parse(fs.readFileSync('docs/xy/'+p+'.json','utf8'))
test('30 reusable motion scenes and matching timing data',()=>{
 assert.equal(Object.keys(xy.catalog).length,30)
 assert.deepEqual(xy.catalog,json('motion'))
 for(const {example} of Object.values(xy.catalog)){
  for(const k of [0,.15,.45,.8,.96,1]){
   const view=xy.render(example,k)
   assert.doesNotMatch(view,/undefined|NaN|Infinity/)
   assert.equal(view,xy.render(example,k))
  }
 }
})
test('55 stereo effects in 22 families are available in the gallery and templates',()=>{
 assert.deepEqual(xy.bank,json('bank'))
 assert.equal(new Set(xy.bank.map(x=>x.kind)).size,22)
 assert.equal(new Set(xy.bank.map(x=>x.id)).size,55)
 const page=fs.readFileSync('xy-gallery.html','utf8')
 const series=json('series')
 assert.deepEqual(series.flatMap(s=>xy.events(s).map(([id])=>id)),xy.bank.map(b=>b.id))
 for(const row of xy.bank){
  const buf=fs.readFileSync('template/assets/sfx/'+row.file)
  assert.equal(buf.readUInt16LE(22),2)
  assert.equal(buf.readUInt32LE(24),48000)
  assert.ok(Math.abs((buf.length-44)/192000-row.duration)<.00001)
  assert.ok(row.lead>=0&&row.lead<row.duration)
  assert.ok(page.includes(buf.toString('base64')))
 }
})
test('cost changes, local image constraints and muting',()=>{
 const p={scene:'xy-cost',data:[['A',1200,3],['B',700,2]]}
 const h=xy.render(p,.98)
 for(const s of ['400','350','＞'])assert.ok(h.includes(s))
 assert.throws(()=>xy.render({...p,props:['../secret.png',4]},1))
 assert.throws(()=>xy.render({...p,data:[['A',990,0],['B',55,1]]},1))
 assert.deepEqual(xy.events({...p,_audio:[]}),[])
 assert.throws(()=>xy.events({...p,_audio:[['miss',.9]]}))
})
test('SRT boundary, transient offset and audio sample count',async t=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'vertical-test-'))
 t.after(()=>fs.rmSync(dir,{recursive:true,force:true}))
 const time={duration:3,beats:[{id:'b02',start:1,end:3}]}
 const row=xy.bank[1]
 const {count,file}=await track(dir,{time,shots:[{scene:'v-host',until:'@b02'},{scene:'xy-opening',_audio:[[row.id,.55,-1]]}]})
 assert.equal(count,1)
 const [ev]=JSON.parse(fs.readFileSync(path.join(path.dirname(file),'events.json'),'utf8'))
 assert.equal(ev.t,2.1)
 assert.equal(ev.startSample,Math.round((ev.t-row.lead)*48000))
 assert.equal(fs.statSync(file).size,3*192000+44)
})
