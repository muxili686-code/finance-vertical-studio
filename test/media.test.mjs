import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {buildLibrary,compile,detail,example,expand,catalog} from '../agent.mjs'
import {R} from '../scripts/components.mjs'
import {parseSrt,cue} from '../scripts/timing.mjs'
import {insertMedia} from '../scripts/materials.mjs'
const defs=Object.values(R.catalog).filter(x=>x.media)
test('196 compositions accept moving frames and images interchangeably, including multi-window layouts',()=>{
 assert.equal(defs.length,196)
 for(const d of defs){
  const p=structuredClone(d.example)
  const columns=d.columns.map((k,j)=>k[0]==='%'?j:-1).filter(j=>j>=0)
  assert.deepEqual(detail(p.scene).media.slots,columns.map(j=>d.columns[j].slice(1)))
  let count=0
  for(const row of p.data)for(const j of columns)row[j]={clip:'v'+count++,x:.6,y:.45,offset:.1,speed:.8}
  assert.equal(R.mediaRefs(p).length,count)
  const keys=new Set()
  const env={ctx:{d:d.seconds},lengthOf:()=>240,frameAt:(id,f)=>{keys.add(id);return id+'-frame-'+f+'.jpg'}}
  for(const t of [.01,.23,.41,.54,.78,.96]){
   const frame=R.render(p,t,env)
   assert.doesNotMatch(frame,/NaN|undefined|Infinity|blob:|示意画面/)
   assert.equal(frame,R.render(p,t,env))
  }
  assert.equal(keys.size,count,p.scene)
 }
})
test('clip frames respect trim, speed, hold, loop and selective freeze',()=>{
 const q={clip:'abc',offset:.2,speed:2}
 assert.equal(R.mediaTime(q,0,60),6)
 assert.equal(R.mediaTime(q,.4,60),30)
 assert.equal(R.mediaTime(q,1,60),59)
 assert.equal(R.mediaTime({...q,end:'loop'},1,60),6)
 assert.equal(R.mediaTime({...q,freeze:.5},1,60),15)
 const s={...example('rv-freeze'),data:[[{clip:'a'},.5,.4,'物件']]}
 const frameAt=(id,f)=>'frame-'+f+'.jpg'
 assert.match(R.render(s,.99,{ctx:{d:4},frameAt}),/frame-73\.jpg/)
 const h={...example('rv-hostcut'),data:[[{clip:'a'}]]}
 const env={ctx:{d:6},frameAt,host:'<em>Speaker</em>'}
 assert.doesNotMatch(R.render(h,.04,env),/frame-/)
 assert.match(R.render(h,.43,env),/frame-/)
 assert.doesNotMatch(R.render(h,.95,env),/frame-/)
})
test('all image slots use safe typed references; unknown assets and timing errors are rejected',async()=>{
 for(const v of [{clip:'../asset'},{clip:'sample',speed:0},{clip:'x',end:'bad'},{clip:'x',x:1.1},{clip:'x',image:'街景'},{image:'https://example.com/p.png'},{image:'街景',freeze:1},{clip:'x',unknown:'ok'}]){
  assert.throws(()=>R.validate({...example('rv-roll'),data:[[v]]}))
 }
 assert.throws(()=>R.validate({...example('rv-freeze'),data:[['街景',3,.4,'批注']]}))
 await assert.rejects(compile({shots:[{...example('rv-roll'),data:[[{clip:'missing'}]]}]}),/clips/)
 await assert.rejects(compile({shots:[example('rv-roll')],broll:[{when:'门店',clip:'a'}]}),/自动编排/)
})
test('sources are optional private metadata and never appended to the new composition',async()=>{
 for(const {id} of catalog('formats')){
  const job=detail(id,'formats').example
  for(const k of Object.keys(job.values))if(k.endsWith('来源'))delete job.values[k]
  const p=await compile(job)
  for(const s of p.shots)assert.doesNotMatch(R.render({...s,source:'私有素材备注'},.93),/私有素材备注|示意画面/)
 }
 const s=example('fx-kpi');delete s.source
 await compile({shots:[s]})
})
test('filename index and speech-directed cutaways preserve data charts and skip non-matches',async t=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'reel-bank-'))
 t.after(()=>fs.rmSync(dir,{recursive:true,force:true}))
 fs.writeFileSync(path.join(dir,'厂区_工厂.png'),'')
 fs.writeFileSync(path.join(dir,'不相关_备选.mp4'),'')
 const library=buildLibrary(dir)
 assert.equal(library.broll.length,2)
 assert.ok(library.broll.some(b=>b.when.includes('厂区')))
 fs.writeFileSync(path.join(dir,'library.json'),JSON.stringify(library))
 const srtText='1\n00:00:00,000 --> 00:00:03,900\n让我们先去厂区看一看。\n\n2\n00:00:04,000 --> 00:00:08,000\n营业收入80元，营业成本52元。'
 const p=await compile({srtText,library:'library.json'},{dir,allowRoot:dir})
 assert.deepEqual(p.shots.map(s=>s.scene),['rv-roll','rv-gross'])
 assert.equal(p.insertions[0].word,'厂区')
 assert.equal(Object.keys(p.clips).length,0)
 assert.equal(Object.keys(p.images).length,1)
 const items=Array.from({length:4},(_,i)=>({scene:'rv-rest',says:'看看这里的办公园区',start:i*4}))
 const q=insertMedia(items,[{when:'办公',clip:'o'},{when:'办公园区',clip:'v',layout:'rv-hostcut',maxUses:2}],true)
 assert.deepEqual(q.shots.map(s=>s.scene),['rv-hostcut','rv-rest','rv-hostcut','rv-rest'])
 assert.equal(q.shots[2].start,8)
 assert.equal(q.shots[2].data[0][0].clip,'v')
})
test('three visual formats keep numbers and all material references reusable',()=>{
 const {values}=detail('shop-film','formats').example
 const shots=expand('shop-film',{...values,单价:18,日销量:300,日人工:2000,日租金:1700,加工素材:{clip:'machine'}})
 assert.equal(shots[2].data[0][0].clip,'machine')
 assert.equal(shots.at(-1).data[0][0].clip,'machine')
 assert.equal(R.compute(shots.find(x=>x.scene==='rv-even'))[1],'370杯')
 assert.equal(shots[6].data[0][1],'700')
 assert.equal(shots[6].data[0][2],'元的缺口')
 assert.throws(()=>expand('shop-film',{...values,日销量:-12}))
})
test('a local folder is a library, respects the MCP root and keeps layout tags off screen',async t=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'studio-bins-'))
 t.after(()=>fs.rmSync(dir,{recursive:true,force:true}))
 const bin=path.join(dir,'素材')
 fs.mkdirSync(bin)
 const srtText='1\n00:00:00,000 --> 00:00:04,000\n走进生产车间看看。'
 for(const [layout,scene] of [['【回切】','rv-hostcut'],['[横片]','rv-softwide'],['【网页】','rv-browser'],['[长图]','rv-pagepan'],['【全屏】','rv-roll'],['','rv-roll']]){
  const file=path.join(bin,layout+'车间_产线.png')
  fs.writeFileSync(file,'')
  const data=buildLibrary(bin)
  assert.deepEqual(data.broll[0].when,['车间','产线'])
  const p=await compile({srtText,library:'素材'},{dir,allowRoot:dir})
  assert.equal(p.shots[0].scene,scene==='rv-hostcut'?'rv-roll':scene)
  assert.equal(p.images['cut001.png'],fs.realpathSync(file))
  const {shots}=insertMedia([{scene:'rv-rest',says:'先去车间'}],data.broll,true)
  assert.equal(shots[0].scene,scene)
  assert.doesNotMatch(R.render(shots[0],.71),/【|车间_|NaN|undefined/)
  fs.unlinkSync(file)
 }
 const host=path.join(bin,'主持人.mp4')
 fs.writeFileSync(host,'');fs.writeFileSync(path.join(bin,'【回切】机床.mp4'),'')
 assert.deepEqual(Object.values(buildLibrary(bin,{exclude:host}).clips).map(x=>x.file),['【回切】机床.mp4'])
 await assert.rejects(compile({srtText,library:'..'},{dir:bin,allowRoot:bin}),/超出/)
 await assert.rejects(compile({srtText,library:host},{dir,allowRoot:dir}),/目录或 JSON/)
})
test('operating cash flow must reconcile and show increases, decreases, and zero correctly',async()=>{
 const key='cash-bridge',base=detail(key,'formats').example.values
 const a=expand(key,base)
 assert.deepEqual(R.compute(a[3]),['合计','72万元'])
 assert.equal(a[4].data[0][1],'48')
 assert.throws(()=>expand(key,{...base,其他净调整:5}),/调节项/)
 const b=expand(key,{...base,经营性应收增加:-12,存货增加:4,其他净调整:-3,经营现金流净额:137})
 assert.deepEqual(R.compute(b[3]),['合计','137万元'])
 assert.match(b[2].data[0][1],/减少12万元/)
 assert.match(b[4].says,/多17万元/)
 const c=expand(key,{...base,其他净调整:48,经营现金流净额:120})
 assert.match(c[4].says,/相同/)
})
test('capacity-film tracks the limiting process, non-bottleneck changes, ties and zero',()=>{
 const id='capacity-film',v=detail(id,'formats').example.values
 const s=expand(id,v)
 assert.deepEqual(s.at(-1).data,[['改造前',75],['改造后',100]])
 const t=expand(id,{...v,改造环节:'加工',第二段素材:{clip:'pack'}})
 assert.deepEqual(t[2].data[0][0],{clip:'pack'})
 assert.equal(t.at(-1).data[1][1],75)
 const z=expand(id,{...v,产能一:0,产能二:0})
 assert.match(z[2].says,/并列最低/)
 assert.throws(()=>expand(id,{...v,改造环节:'额外'}),/改造环节/)
 assert.throws(()=>expand(id,{...v,产能二:-1}),/负数/)
})
test('long captions preserve financial groups and units as contiguous tokens',()=>{
 for(const s of ['1,200 元','−19.56%','12,345.67亿元','13.8个百分点','2025-06-30','1,200,000美元']){
  const b=cue('扣完全部已列明的开支后是'+s+'这项数字还没有包含其他收入',0,5,0)
  assert.ok(b.text.includes(s),b.text)
  assert.equal(b.chars.length,b.text.length)
  assert.equal(parseSrt('1\n00:00:00,000 --> 00:00:05,000\n'+b.text)[0].text,b.text)
 }
})
