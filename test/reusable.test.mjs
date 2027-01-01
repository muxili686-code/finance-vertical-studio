import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {spawnSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {catalog,detail,counts,compile,example,taskExample,recipe,expand,editable} from '../agent.mjs'
import {R} from '../scripts/components.mjs'
import {track,timer} from '../scripts/xy-track.mjs'
import {parseSrt} from '../scripts/timing.mjs'
import {framing} from '../scripts/framing.mjs'
import {windows,toSrt} from '../scripts/transcribe.mjs'
import {grounded,amount} from '../scripts/intent.mjs'
import {createServer} from 'node:http'
import {randomInt} from 'node:crypto'
import {listenForRender} from '../scripts/render-port.mjs'
import {exportTemplates} from '../scripts/export-templates.mjs'

test('task examples cover every scene, layer, recipe and format without changing legacy defaults',async()=>{
 let total=0
 for(const type of ['scenes','layers','recipes','formats'])for(const {id} of catalog(type)){
  const task=taskExample(id,type)
  const plan=await compile(task)
  assert.ok(plan.shots.length>0,id)
  if(['scenes','layers'].includes(type)){
   assert.equal(task.director,'pro')
   assert.equal(plan.schedule.cues.length,0)
   assert.deepEqual(detail(id,type).job,task)
   const p=task.shots[0]
   assert.equal(p.source,undefined)
   assert.equal(p.showSource,undefined)
   if(type==='scenes')assert.equal(p.scene,id)
   else assert.equal(p._layers[0].kind,id)
  }
  total++
 }
 assert.equal(total,566)
 assert.deepEqual(taskExample(),recipe('coffee'))
 assert.deepEqual(taskExample('compare'),recipe('compare'))
 assert.equal(taskExample('compare','layers').shots[0]._layers[0].kind,'compare')
 assert.deepEqual(taskExample('cashflow'),detail('cashflow','formats').example)
 assert.throws(()=>taskExample('rv_key','sounds'),/可执行/)
 assert.throws(()=>taskExample('toString'),/未找到/)
 assert.throws(()=>taskExample('rv-ask','scenes','type'),/财经图解/)
 assert.throws(()=>taskExample('coffee','recipes','type'),/财经图解/)
 assert.throws(()=>taskExample('rv-h-report-gross','scenes','anything'),/衬底/)
})
test('advanced task examples switch surfaces and never leak edits into the catalogue',async()=>{
 let n=0
 for(const {id} of catalog('scenes')){
  const record=detail(id,'scenes')
  if(!record.analysis)continue
  const shot=record.job.shots[0]
  assert.deepEqual(shot.data,record.namedExample.data)
  const job=taskExample(id,'scenes','type')
  for(const slot of record.media.slots)assert.equal(job.shots[0].data[slot],null)
  const plan=await compile(job)
  assert.deepEqual(R.analysisRead(plan.shots[0]),record.reading)
  assert.equal(plan.shots[0].surface,'type')
  shot.data[record.media.slots[0]]=null
  assert.notEqual(shot.data[record.media.slots[0]],record.namedExample.data[record.media.slots[0]])
  for(const surface of ['paper','open','ink','auto']){
   const pic=taskExample(id,undefined,surface).shots[0]
   assert.equal(pic.surface,surface)
   assert.deepEqual(pic.data,record.namedExample.data)
  }
  n++
 }
 assert.equal(n,115)
})
test('CLI exports reusable jobs by ID and preserves a previous file',t=>{
 const base=fs.mkdtempSync(path.join(os.tmpdir(),'vertical-scenes-'))
 t.after(()=>fs.rmSync(base,{recursive:true,force:true}))
 const script=fileURLToPath(new URL('../agent.mjs',import.meta.url))
 const run=(...args)=>{
  const r=spawnSync(process.execPath,[script,...args],{cwd:base,encoding:'utf8',windowsHide:true})
  const out=JSON.parse(r.stdout)
  assert.equal(r.status,out.ok===false?1:0,r.stderr)
  return out
 }
 const id='rv-h-report-gross',file='毛利率.private.json'
 const saved=run('example',id,'--surface','type','--out',file)
 const read=()=>JSON.parse(fs.readFileSync(path.join(base,file),'utf8'))
 assert.equal(saved.saved,path.join(base,file))
 assert.deepEqual(read(),taskExample(id,'scenes','type'))
 assert.equal(run('example','rv-h-market-pe','--out',file).ok,false)
 assert.deepEqual(read(),run('show',id,'scenes','--surface','type').job)
 assert.equal(run('validate',file).shots[0].scene,id)
 assert.equal(run('example','compare','layers').shots[0]._layers[0].kind,'compare')
 assert.equal(run('validate',file,'--surface','type').ok,false)
})

test('exported task library preflights every job, keeps editable layers and refuses overwrites',async t=>{
 const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'vertical-json-'))
 t.after(()=>fs.rmSync(tmp,{recursive:true,force:true}))
 const folder=path.join(tmp,'templates')
 const {count}=await exportTemplates(folder)
 const read=name=>JSON.parse(fs.readFileSync(path.join(folder,name),'utf8'))
 const {items}=read('index.json')
 assert.equal(count,566)
 const focus=read('presenter-index.json').items
 assert.equal(focus.length,260)
 assert.equal(focus.filter(x=>x.type==='recipes').length,43)
 assert.ok(focus.every(x=>items.some(y=>y.file===x.file)))
 assert.match(fs.readFileSync(path.join(folder,'presenter-index.csv'),'utf8'),/rv-h-label/)
 assert.equal(new Set(items.map(x=>x.file)).size,count)
 assert.ok(items.every(x=>x.shots>=1&&x.seconds>0&&fs.existsSync(path.join(folder,x.file))))
 assert.equal(read('recipes/coffee.json').format,'reel/1')
 assert.equal(read('layers/ring.json')._layers[0].kind,'ring')
 assert.equal(read('formats/cash-bridge.json').values.净利润,120)
 assert.equal(read('scenes/rv-bridge.json').source,undefined)
 await assert.rejects(exportTemplates(folder),{code:'EEXIST'})
})

test('render server uses a high loopback port and retries a port already in use',async t=>{
 const first=createServer(),second=createServer()
 t.after(()=>{for(const s of [first,second])if(s.listening)s.close()})
 const busy=await listenForRender(first)
 let attempts=0
 const chosen=await listenForRender(second,(lo,hi)=>attempts++===0?busy:randomInt(lo,hi))
 assert.ok(attempts>1)
 assert.ok(chosen>=49152&&chosen<=65535&&chosen!==busy)
 assert.equal(second.address().address,'127.0.0.1')
 assert.equal(second.listenerCount('error'),0)
})

const srtText='1\n00:00:00,100 --> 00:00:03,900\n营业收入80元，营业成本52元。\n\n2\n00:00:04,000 --> 00:00:07,980\n还有哪些成本需要确认？\n'
const result=(name,data)=>R.validate({...example('rv-'+name),data})
const all=Object.values(R.catalog)
test('one registry covers 400 scenes, 40 layers, 65 sounds and two kinds of reusable sequences',()=>{
 assert.deepEqual([counts.scenes,counts.layers,counts.sounds,counts.recipes,counts.formats],[400,40,65,84,42])
 assert.equal(all.length,335)
 assert.equal(catalog('scenes','利润和现金流',1)[0].id,'rv-cash')
 const p=example('rv-price');p.data[0][0]=999
 assert.equal(example('rv-price').data[0][0],20)
 assert.equal(detail('rv-gross').columns[0].name,'收入')
 assert.throws(()=>detail('constructor'))
 assert.throws(()=>catalog('bad'))
})
test('335 original renderers are deterministic, reversible and distinct in all palettes',()=>{
 const frames=new Set()
 for(const d of all){
  assert.ok(d.label&&d.group&&d.use)
  for(const theme of Object.keys(R.themes)){
   const s={...d.example,theme}
   R.events(s)
   for(const k of [0,.1,.32,.6,.95,1]){
    const f=R.render(s,k)
    R.render(s,1-k)
    assert.equal(R.render(s,k),f,s.scene)
    assert.doesNotMatch(f,/undefined|NaN|Infinity|<script\b/,s.scene)
    if(k===1)frames.add(f)
   }
   assert.doesNotMatch(R.render(s,.95,{transparent:true}),/undefined|NaN|Infinity/)
  }
 }
 assert.ok(frames.size>=270)
})
test('all published examples, recipes and finance formats pass real agent preflight',async()=>{
 for(const {id} of catalog()){
  const p=await compile(example(id))
  assert.equal(p.shots.length,1)
  assert.equal(p.shots[0].scene,id)
 }
 for(const {id} of catalog('recipes')){
  const q=R.prepare(id),p=await compile(recipe(id))
  assert.equal(q.length,p.shots.length)
  assert.ok(p.shots.some(s=>s.hero),id)
  assert.equal(p.shots.at(-1).until,undefined)
 }
 for(const {id} of catalog('formats')){
  const sample=detail(id,'formats').example
  const p=await compile(sample)
  assert.equal(p.shots.length,expand(id,sample.values).length)
  assert.ok(p.shots.some(s=>s.hero),id)
  await assert.rejects(compile({format:id,values:{}}),/填写/)
 }
})
test('one set of values changes every dependent occurrence and never mutates the format',async()=>{
 const job=detail('sales','formats').example
 Object.assign(job.values,{商品:'茶饮',物件:'奶茶',日销量:170,单价:16,单位变动成本:10,日固定成本:900})
 const p=await compile(job)
 assert.deepEqual(p.shots[1].data,[[16,170]])
 assert.equal(R.compute(p.shots[1])[1],'2,720元')
 assert.equal(R.compute(p.shots[3])[1],'150杯')
 assert.ok(p.shots.at(-1).data[0][0].includes('6 元'))
 assert.equal(p.shots.at(-1).prop,'奶茶')
 assert.equal(detail('sales','formats').example.values.单价,20)
 await assert.rejects(compile({...job,values:{...job.values,价格:99}}),/多余字段/)
 await assert.rejects(compile({...job,values:{...job.values,单价:'20'}}),/单价/)
})
test('financial outcomes keep units, negative denominators, rounding and edge cases straight',()=>{
 assert.deepEqual(result('margin',[['甲',38],['乙',34.5]]),['变动  /  −350 个基点','−3.5 个百分点'])
 assert.equal(result('cash',[[120,72]])[1],'60%')
 assert.equal(result('cash',[[-10,5]])[1],'+15万元')
 assert.equal(result('even',[[.3,.2,1]])[1],'10杯')
 assert.equal(result('even',[[8,8,1]])[1],'无法保本')
 assert.equal(result('even',[[7,8,0]])[1],'零销量保本')
 assert.equal(result('gross',[[80,52]])[1],'毛利  28元')
 assert.equal(result('dilution',[[25,100,25]])[1],'20%')
 assert.equal(result('discount',[[120,70,300]])[1],'0元')
 assert.equal(result('runway',[[80,40,50]])[1],'未形成净流出')
 assert.equal(result('cost',[['甲',60],['乙',50]])[0],'超出金额')
 assert.equal(result('saving',[[140,-5]])[1],'无法回收')
 assert.equal(result('calendar',[['2024-02-28','2024-03-01']])[1],'2 天')
 assert.equal(result('clock',[['21:30','06:15']])[1],'8 小时 45 分')
 assert.throws(()=>result('calendar',[['2025-02-29','2025-04-01']]))
 assert.throws(()=>result('grid',[[0,0]]))
 assert.throws(()=>result('dilution',[[11,10,1]]))
 assert.throws(()=>result('candle',[[1,2,0,5]]))
 assert.throws(()=>result('funnel',[['甲',1],['乙',2]]))
 assert.throws(()=>result('basket',[['甲',10,0],['乙',2,0]]))
 assert.throws(()=>result('median',[['甲',5]]))
 assert.throws(()=>result('rank',[['甲',1,3],['乙',2,3],['丙',3,1]]))
})
test('40 overlays are frame-based with validation and subtitle protection',()=>{
 for(const {id} of catalog('layers')){
  const layer={...detail(id,'layers').example,from:.2,to:.81}
  assert.equal(R.overlays([layer],.1),'')
  assert.equal(R.overlays([layer],.9),'')
  for(const k of [.21,.39,.77]){
   const h=R.overlays([layer],k)
   assert.ok(h,'missing '+id)
   assert.doesNotMatch(h,/undefined|NaN|Infinity/,id)
   assert.equal(R.overlays([layer],k),h)
  }
 }
 for(const x of [{kind:'tag',y:1285},{kind:'cross',x:-1},{kind:'mini',value:'3,b'},{kind:'percent',value:'101'},{kind:'step',value:'3/0'},{kind:'timer',value:'1.2'},{kind:'legend',value:'a'},{kind:'pin',w:65,h:124},{kind:'fake'}])assert.throws(()=>R.layerSettings([x]))
 assert.throws(()=>R.layerSettings(Array(13).fill({kind:'tag'})))
})
test('every distributed wav is stereo PCM; all timing offsets point inside the clip',()=>{
 assert.equal(R.sounds.size,65)
 for(const s of R.bank){
  const src=fs.readFileSync('template/assets/sfx/'+s.file)
  const view=ReelMix.pcm(src)
  assert.ok(Math.abs(s.duration-view.byteLength/192000)<.00001)
  assert.ok(s.lead>=0&&s.lead<s.duration)
  let peak=0,peakSample=0
  for(let j=0;j<view.byteLength;j+=2){const k=Math.abs(view.getInt16(j,true));if(k>peak){peak=k;peakSample=Math.floor(j/4)}}
  assert.ok(peak>1&&peak<32767,s.id)
  if(s.id.startsWith('rv_'))assert.ok(Math.abs(peakSample/48000-s.lead)<.003,s.id)
 }
})
test('shared WAV mixer trims early starts, pads to timeline, and matches CLI bit-for-bit',async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'vertical-audio-'))
 try{
  const time={duration:7.98,beats:parseSrt(srtText)}
  const shots=[{...example('rv-gross'),until:'@b02',_audio:[['rv_reverse',0,-1],['rv_ink','@b01:成本',0]]},{...example('rv-rest'),_audio:[['xy01_sweep',.4,-4]]}]
  const job=ReelMix.schedule(shots,time.duration,timer(time))
  assert.ok(job.cues[0].startSample<0)
  assert.equal(job.cues[1].t,+timer(time)('@b01:成本').toFixed(6))
  const data=await ReelMix.mix(job,f=>fs.readFileSync('template/assets/sfx/'+f))
  const {file,count}=await track(dir,{time,shots})
  assert.equal(count,3)
  assert.equal(data.length,44+Math.round(time.duration*48000)*4)
  assert.equal(Buffer.compare(fs.readFileSync(file),Buffer.from(data)),0)
  assert.equal(data.at(-1),0)
 }finally{fs.rmSync(dir,{force:true,recursive:true})}
})
test('SRT start and word anchors govern visuals, layers and sounds; an edit manifest round-trips',async()=>{
 const input={srtText,shots:[
  {scene:'rv-gross',data:{收入:80,营业成本:52},title:'毛利拆账',source:'题设',unit:'元',cues:['@b01:收入','@b01:成本'],layers:[{kind:'tag',from:'@b01:成本',to:1}]},
  {scene:'rv-rest',start:'@b02',sfx:[['rv_ink','@b02:确认',-3]]}
 ]}
 const p=await compile(input)
 assert.equal(p.shots[0].until,'@b02')
 assert.equal(p.schedule.plan[0].seconds,4)
 assert.equal(p.schedule.cues.at(-1).t,+timer(p.time)('@b02:确认').toFixed(6))
 const q=await compile(editable(p,input))
 assert.deepEqual(q.schedule.cues,p.schedule.cues)
 assert.equal((await compile({...input,sound:'off'})).schedule.cues.length,0)
 await assert.rejects(compile({...input,shots:[{...input.shots[0],cues:['@b02:确认',.99]},input.shots[1]]}),/镜内/)
 await assert.rejects(compile({shots:[{...input.shots[0],data:{收入:99,价格:40}}]}),/营业成本/)
})
test('local director extracts only supported, qualified observations',async()=>{
 assert.equal(amount('三十四点五'),34.5);assert.equal(amount('两千零五十'),2050)
 for(const [text,scene] of [
  ['毛利率从百分之三十八降到百分之三十四点五','margin'],['去年营收100万元，今年营收120万元','change'],
  ['每杯咖啡20元，一天卖500杯','price'],['营业收入80元，营业成本52元','gross'],['总资产五百万元，总负债三百万元','debt'],
  ['净利润100万元，经营现金流90万元','cash'],['一共300人，其中有200人','grid'],['开放时间早上9点至下午5点','clock'],
  ['原价160元，先打八折，再减15元','discount'],['当前库存850件，日均销量75件','inventory'],['已完成75单，目标100单','distance'],
  ['可用现金120万元，每月流出45万元，每月流入25万元','runway'],['单价20元，单位变动成本8元，固定成本4800元','even'],
  ['触达200人，点击60人，成交20人','funnel'],['如果现金不足，就先核实支出，如果现金充足，就研究新品','fork']
 ])assert.equal(grounded(text)?.scene,'rv-'+scene,text)
 for(const t of ['毛利率从38%降到大概30%','净利润20万元，经营现金流12亿元','去年营收1亿元，今年销量3万吨','一个数字都没有','营业收入80元，营业成本不足52元','营业收入80元，营业成本-1元','一共200人，其中有300人'])assert.equal(grounded(t),null,t)
 const p=await compile({srtText})
 assert.equal(p.shots[0].scene,'rv-gross')
 assert.ok(!JSON.stringify(p.shots).includes('咖啡'))
 const q=await compile({srtText:srtText.replace('营业收入80元，营业成本52元','营收接近一亿元，可能并不准确')})
 assert.ok(!q.shots.some(s=>s.scene==='rv-big'||s.scene==='rv-price'))
})
test('caption corrections and camera bounds are stable for silence, gaps and multiple speakers',async()=>{
 const p=await compile({srtText,corrections:{'营业收入':'销售收入'}})
 assert.match(toSrt(p.time.beats),/销售收入/)
 assert.deepEqual(windows(new Float32Array(50000)),[])
 const x={x:.6,y:.25,w:.25,h:.2}
 assert.equal(framing([[x,x],[x,x]]).mode,'default')
 assert.deepEqual(framing([[x],[x],[]]),{mode:'sampled',hits:2,samples:3,cx:648,faceY:480,faceH:384,variable:false})
 assert.throws(()=>R.arrange(R.prepare('coffee'),p.time))
 assert.throws(()=>R.arrange(R.prepare('coffee').slice(0,2),{...p.time,beats:[p.time.beats[0],p.time.beats[0]]}))
})
test('invalid media, unsupported parameters and unsafe data do not create projects',async()=>{
 const shot=example('rv-price')
 for(const x of [
  {shots:[{...shot,prop:'https://invalid.test/test.png'}]}, {shots:[{...shot,prop:'assets/img/../../missing.png'}]},
  {shots:[{...shot,prop:'assets/img/test.png'}]}, {shots:[{...shot,source:'<b>test</b>'}]},
  {video:'http://example.com/f.mp4'}, {shots:[{...shot,clip:'xx'}]}, {recipe:'bad'}, {shots:[{...shot,stats:3}]},
  {shots:[{...shot,sfx:[['rv_reverse',.1,10]]}]}, {name:'../../temp',recipe:'coffee'}, {size:1920,recipe:'risk'},
  {shots:[{...shot,until:3}]}, {recipe:'retail',shots:[shot]}, {shots:[{...shot,sfx:[['missing',.1]]}]}
 ])await assert.rejects(compile(x))
})
