import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import {execFileSync} from 'node:child_process'
import {findFootage,catalogFootage,compile} from '../agent.mjs'
import {brief,topics} from '../scripts/stock-brief.mjs'
import {sourceMedia} from '../scripts/stock-media.mjs'
import {features,openIndex,mediaFolder} from '../scripts/vision-index.mjs'
import {createMatcher,distinct,acceptable,topicFor} from '../scripts/vision-match.mjs'
import {visualPhrases} from '../scripts/vision-phrases.mjs'
import {visionStatus,setupVision} from '../scripts/vision-model.mjs'
import {checkCrop,sharpness} from '../scripts/vision-crop.mjs'
import {identities,sourceReview} from '../scripts/material-identity.mjs'
import {makeBoard} from '../scripts/vision-board.mjs'
import {cue} from '../scripts/timing.mjs'

const row=(text,i=0)=>cue(text,i*5,(i+1)*5,i)
const ff=(...args)=>execFileSync('ffmpeg',['-v','error','-nostdin','-n',...args],{windowsHide:true})
const root=t=>{
 const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'studio-retrieval-'))
 t.after(()=>fs.rmSync(tmp,{recursive:true,force:true}))
 return name=>path.join(tmp,name)
}
const unit=k=>{const v=new Float32Array(512);v[k]=1;return v}
const empty={texts:async phrases=>phrases.map((_,i)=>unit(i)),pictures:async arr=>arr.map(()=>unit(1))}
const frame=(topic,cut=false,hash='0f0f0f0f0f0f0f0f')=>{
 const v=unit(Object.keys(visualPhrases).indexOf(topic))
 return {v,quality:.83,x:.43,y:.54,motion:.056,cut,hash}
}
const chunk=(topic,count)=>Array.from({length:count},(_,i)=>frame(topic,!i))
const item=rows=>({file:'port.mp4',kind:'video',label:'port.mp4',w:1280,h:720,digest:'same',step:.5,duration:rows.length*.5,rows})
test('all public topics have plain local prompts, independent of identifiers in the script',()=>{
 assert.deepEqual(Object.keys(visualPhrases).sort(),topics.map(x=>x.id).sort())
 assert.equal(topicFor('集装箱码头'),'port')
 assert.equal(topicFor('机柜'),'server')
 assert.equal(topicFor('握手'),'handshake')
 assert.deepEqual(brief(['握手、算账、纸质图表','数据中心的服务器机架','晶圆厂与光刻机'].map(row)).requests.map(r=>r.topic),['handshake','accounts','charts','server','foundry'])
 assert.deepEqual(brief(['公司官网的机柜','还没握手','财报里的图表','英伟达签约','并未入库','该企业的生产线'].map(row)).requests,[])
})
test('free-form hints stay private and cannot override original, reserved, held or doubtful speech',async()=>{
 const beats=['这条链路跑起来了。','官网展示了这条链路。','这条链路不再拥堵。','这条链路很慢。','这条链路。'].map(row)
 const hints=beats.map((_,i)=>({at:'@b0'+(i+1),word:'链路',query:'机房里闪烁的蓝色灯光'}))
 const args={hints,beats,marks:[{at:'@b03',role:'hold'}],exclude:[{at:15,until:25}]}
 const {report}=await sourceMedia({...args,mode:'web',search:()=>{throw Error('不应联网')}})
 assert.equal(report.requests.length,1)
 assert.equal(report.requests[0].query,undefined)
 assert.equal(report.requests[0].localQuery,hints[0].query)
 assert.equal(report.requests[0].spots[0].id,'b01')
 assert.equal(report.gaps.length,1)
 assert.equal(brief(beats,{...args,rules:[{when:'链路'}]}).requests.length,0)
 for(const extra of [{word:'原话没有'},{at:'@b99'},{at:['@b01']},{url:'http://example.com'},{query:'公司官网'},{query:'<script>'}]){
  assert.throws(()=>brief(beats,{hints:[{...hints[0],...extra}]}),/mediaHints/)
 }
})
test('select contiguous, distinct intervals from one file, never by filename or across a cut',async()=>{
 const matcher=await createMatcher(empty)
 const x=item([{v:null},...chunk('port',12),...chunk('server',10),...chunk('handshake',12),{v:null}])
 const [a,b,c]=await Promise.all(['port','server','handshake'].map(async topic=>(await matcher.match([x],visualPhrases[topic],{topic}))[0]))
 assert.ok(a.detail.start>.5&&a.detail.end<6.5)
 assert.ok(b.detail.start>6.5&&b.detail.end<11.5)
 assert.ok(c.detail.start>11.5&&c.detail.end<17.5)
 assert.equal(matcher.scenes(x).scenes.length,3)
 assert.equal(distinct([a,b,c,a]).length,3)
 assert.equal(distinct([{...a,digest:'near-copy'}],[a]).length,0)
 assert.equal(distinct([{...b,detail:{...b.detail,start:2}}],[a]).length,0)
 for(const [query,list,opts] of [
  ['port',[item(chunk('gold',12))],{}],['fuel',[x],{}],['handshake',[x],{kind:'image'}],
  ['port',[item([...chunk('port',3),...chunk('port',3)])],{}],['server',[x],{minSeconds:6}]
 ])assert.deepEqual(await matcher.match(list,visualPhrases[query],opts),[])
})
test('text similarity alone cannot beat unrelated controls or one short flash',async()=>{
 assert.equal(acceptable(.409,.002,.001),false)
 assert.equal(acceptable(.44,-.022,-.022),false)
 assert.equal(acceptable(.454,.035,0),true)
 const matcher=await createMatcher(empty)
 const x=item([...chunk('fuel',8),...chunk('gold',1),...chunk('fuel',8)])
 assert.deepEqual(await matcher.match([x],visualPhrases.gold),[])
})
test('dark, blank and soft crops never grant permission to enlarge',async()=>{
 for(const n of [0,140,255]){
  const rgb=Buffer.alloc(224*224*3,n)
  assert.equal(features(rgb).data.quality,0)
  assert.equal(sharpness(rgb),0)
 }
 const crop=await checkCrop(empty,{file:'missing.mp4',meta:{w:1280,h:720,kind:'video',start:0,seconds:3},detail:{focus:{x:.5,y:.5}}},unit(4))
 assert.equal(crop.safe,false)
 const portrait=await checkCrop(empty,{meta:{w:720,h:1280},detail:{focus:{x:.5,y:.5}}},unit(4))
 assert.equal(portrait.safe,true)
})
test('index recurses only into the chosen folder, caches by bytes, rejects black, excludes host and its copies',async t=>{
 const p=root(t),folder=p('实拍素材'),cache=p('cache')
 for(const d of ['实拍素材','实拍素材/stills','实拍素材/.private','实拍素材/out','outside'])fs.mkdirSync(p(d))
 const image=(pattern,file)=>ff('-f','lavfi','-i',pattern+'s=896x512','-frames:v','1',p(file))
 image('testsrc=','实拍素材/stills/001.png')
 fs.copyFileSync(p('实拍素材/stills/001.png'),p('实拍素材/002.png'))
 image('testsrc2=','host.png')
 for(const q of ['实拍素材/copy.png','实拍素材/.private/a.png','实拍素材/out/b.png','outside/secret.png'])fs.copyFileSync(p('host.png'),p(q))
 image('color=black:', '实拍素材/black.png')
 fs.writeFileSync(p('实拍素材/broken.mov'),'invalid')
 fs.writeFileSync(p('实拍素材/note.md'),'ignored')
 fs.symlinkSync(p('outside'),p('实拍素材/link'),process.platform==='win32'?'junction':'dir')
 assert.throws(()=>mediaFolder('link',{dir:folder,allowRoot:folder}),/链接|超出/)
 const scan=async()=>{
  const index=openIndex(empty,{cache})
  await index.scan(mediaFolder(folder),[p('host.png')])
  return index
 }
 let idx=await scan()
 assert.equal(idx.items.length,1)
 assert.equal(idx.stats.indexed,1)
 assert.equal(idx.skipped.length,2)
 assert.equal(idx.stats.duplicates,2)
 assert.ok(!JSON.stringify(idx.skipped).includes('secret'))
 fs.renameSync(p('实拍素材/002.png'),p('实拍素材/renamed.png'))
 idx=await scan()
 assert.equal(idx.stats.reused,1)
 const cached=path.join(cache,fs.readdirSync(cache)[0])
 assert.doesNotMatch(fs.readFileSync(cached,'utf8'),/renamed|实拍素材|host[.]png/)
 fs.writeFileSync(cached,'bad cache')
 idx=await scan()
 assert.equal(idx.stats.indexed,1)
 fs.copyFileSync(p('host.png'),p('实拍素材/renamed.png'))
 fs.copyFileSync(p('host.png'),p('实拍素材/stills/001.png'))
 assert.equal((await scan()).items.length,0)
})
test('MCP and Node lookups enforce scope and never download a model on a job',async t=>{
 const p=root(t)
 fs.mkdirSync(p('allowed'))
 fs.mkdirSync(p('other'))
 fs.mkdirSync(p('allowed/实拍素材'))
 const options={dir:p('allowed'),allowRoot:p('allowed')}
 const before=process.env.STUDIO_VISION_DIR
 process.env.STUDIO_VISION_DIR=p('absent')
 t.after(()=>{if(before==null)delete process.env.STUDIO_VISION_DIR;else process.env.STUDIO_VISION_DIR=before})
 assert.equal(visionStatus().ready,false)
 await assert.rejects(setupVision(),/完整模型/)
 for(const mediaDir of ['../other',p('other'),'https://example.com','file:///tmp','\\\\server\\share']){
  await assert.rejects(findFootage({mediaDir,query:'货车'},options),/超出|本地/)
 }
 await assert.rejects(catalogFootage('../other',options),/超出/)
 for(const invalid of [{limit:0},{minSeconds:1},{kind:'mp3'},{query:'a'.repeat(81)},{query:'<script>'}]){
  await assert.rejects(findFootage({mediaDir:'实拍素材',query:'握手',...invalid},options),/limit|minSeconds|kind|画面/)
 }
 await assert.rejects(findFootage({mediaDir:'实拍素材',query:'手持计算器'},options),/setup:vision/)
 const srtText='1\n00:00:00,000 --> 00:00:05,000\n把货物送到集装箱码头。\n'
 const only=await compile({srtText,findMedia:'local'},options)
 assert.equal(only.sourcing.vision.state,'missing')
 assert.equal(only.sourcing.selected.length,0)
 assert.equal(only.sourcing.gaps[0].topic,'port')
 assert.equal(only.insertions.length,0)
 assert.ok(!fs.existsSync(p('absent')))
 const off=await compile({srtText,findMedia:'off',mediaDir:'../other'},options)
 assert.ok(!off.sourcing)
 const plan=await compile({srtText,findMedia:'plan',mediaDir:'../other'},options)
 assert.equal(plan.sourcing.requests.length,1)
 assert.ok(!plan.sourcing.vision)
 const disabled=await compile({srtText,mediaDir:'../other',profile:{media:'none'}},options)
 assert.equal(disabled.sourcing.selected.length,0)
 assert.ok(disabled.sourcing.disabled)
 await assert.rejects(compile({srtText,mediaDir:'../other'},options),/超出/)
 await assert.rejects(compile({srtText,mediaDir:1},options),/mediaDir/)
 await assert.rejects(compile({srtText,mediaDir:'实拍素材',shots:[{}]},options),/自动真人/)
})
test('different aliases may represent disjoint windows but not overlap, repeat, or reference the presenter',async t=>{
 const p=root(t)
 fs.writeFileSync(p('a.mp4'),'abcdefgh')
 fs.copyFileSync(p('a.mp4'),p('b.mp4'))
 const shots=['a','b'].map(clip=>({scene:'rv-h-cut',data:[[{clip}]]}))
 const source=(start,host)=>identities({clips:{a:{file:'a.mp4',start:0,seconds:4},b:{file:'b.mp4',start,seconds:4}}},p,host)
 assert.equal(sourceReview(shots,await source(4.1)).repeated.length,0)
 assert.equal(sourceReview(shots,await source(3.8)).repeated.length,1)
 assert.equal(sourceReview([...shots,shots[0]],await source(4.1)).repeated.length,1)
 assert.ok(sourceReview(shots,await source(4.1,'a.mp4')).repeated[0].host)
})
test('local board escapes imported text, embeds only thumbnails and never overwrites',t=>{
 const p=root(t)
 const input={name:'<script>bad()</script>',rows:[],gaps:[{word:'a<b',reason:'x&y'}]}
 const out=makeBoard(p('board.private.html'),input)
 const html=fs.readFileSync(out,'utf8')
 assert.match(html,/&lt;script&gt;/)
 assert.match(html,/img-src data:/)
 assert.match(html,/x&amp;y/)
 assert.doesNotMatch(html,/<script>|https?:/)
 assert.throws(()=>makeBoard(out,input),/新/)
 assert.throws(()=>makeBoard(p('board.json'),input),/HTML/)
})
test('on-device descriptions respect evidence, holds, negations and user choices',()=>{
 const beats=['桌上摆着两份文件。','两位客人伸手相握。','桌上摆着财报。','两位客人并未伸手相握。','你看见小鸟飞过吗？','这家企业的员工坐在一起。','两个人坐在一起。','店员拿起了一本书。'].map(row)
 const options={discover:true,rules:[{when:'两份文件'}],exclude:[{at:35.5,until:38}],marks:[{at:'@b07',role:'hold'}]}
 assert.ok(!brief(beats).local)
 const result=brief(beats,options)
 assert.deepEqual(result.local.map(x=>x.word),['两位客人伸手相握'])
 assert.equal(result.local[0].query,undefined)
 assert.equal(result.requests.length,0)
})
test('a free-form cue needs agreement across frames and prompts, an ambiguous hit is review-only',async()=>{
 const words=Object.keys(visualPhrases),dim=words.indexOf('handshake')
 const create=async value=>{
  // Choose unit vectors with a controlled text-to-text relationship.
  const phrase=unit(dim);phrase[dim]=.8;phrase[490]=.6
  const model={texts:async list=>list.length===1?[phrase]:list.map((_,i)=>unit(i))}
  const matcher=await createMatcher(model)
  const x=item(chunk('handshake',12))
  for(const r of x.rows){
   const v=r.v
   v[dim]=.45;v[490]=(value-.8*v[dim])/.6;v[491]=Math.sqrt(1-v[dim]**2-v[490]**2)
  }
  return (await matcher.match([x],'两位男士伸手相握',{context:true}))[0]
 }
 assert.equal((await create(.46)).review,false)
 assert.equal((await create(.428)).review,true)
 assert.equal(await create(.36),undefined)
})
test('dedicated opt-in folder preserves original voice workflow and explicit mode overrides',async t=>{
 const p=root(t),opts={dir:p(''),allowRoot:p('')}
 fs.mkdirSync(p('实拍素材'))
 const before=process.env.STUDIO_VISION_DIR
 process.env.STUDIO_VISION_DIR=p('missing')
 t.after(()=>{if(before==null)delete process.env.STUDIO_VISION_DIR;else process.env.STUDIO_VISION_DIR=before})
 ff('-f','lavfi','-i','testsrc2=s=432x768:r=30:d=3','-f','lavfi','-i','anullsrc=r=48000','-t','3','-c:a','aac','-c:v','libx264','-preset','ultrafast',p('host.mp4'))
 const job={video:'host.mp4',silentDemo:true,sound:'off',srtText:'1\n00:00:00,000 --> 00:00:03,000\n货车驶向了集装箱码头。\n'}
 const plan=await compile(job,opts)
 assert.equal(plan.sourcing.mode,'local')
 assert.equal(plan.sourcing.vision.state,'missing')
 assert.ok(!plan.insertions.length)
 assert.ok(!(await compile({...job,findMedia:'off'},opts)).sourcing)
 assert.ok(!(await compile({...job,profile:{media:'none'}},opts)).sourcing)
})
test('visible classifiers are distinct from measured units, questions and verified amounts',async()=>{
 const plan=async text=>compile({srtText:'1\n00:00:00,000 --> 00:00:04,000\n'+text+'\n',director:'pro',findMedia:'plan'})
 const role=async text=>(await plan(text)).direction.log[0].role
 assert.equal(await role('一台台服务器机柜整齐排列。'),'action')
 assert.equal(await role('一杯咖啡放在桌上。'),'setup')
 assert.equal(await role('一杯咖啡的成本是十元。'),'number')
 assert.equal(await role('一台服务器要多少钱？'),'question')
})
test('an explicit visual folder or pool does not pull in other implicit sources',async t=>{
 const p=root(t),opts={dir:p(''),allowRoot:p('')}
 fs.mkdirSync(p('实拍素材'))
 fs.mkdirSync(p('chosen'))
 fs.writeFileSync(p('stock.private.json'),'not a pool')
 fs.writeFileSync(p('manual.json'),JSON.stringify({schema:'stock/1',items:[]}))
 const srtText='1\n00:00:00,000 --> 00:00:04,000\n货车驶向了集装箱码头。\n'
 const before=process.env.STUDIO_VISION_DIR
 process.env.STUDIO_VISION_DIR=p('missing')
 t.after(()=>{if(before==null)delete process.env.STUDIO_VISION_DIR;else process.env.STUDIO_VISION_DIR=before})
 const folder=await compile({srtText,mediaDir:'chosen'},opts)
 assert.equal(folder.sourcing.vision.state,'missing')
 const pool=await compile({srtText,findMedia:'local',pool:'manual.json'},opts)
 assert.ok(!pool.sourcing.vision)
 await assert.rejects(compile({srtText,mediaDir:'chosen',pool:'stock.private.json'},opts))
})
test('automatic overlays preserve a square product photo next to a moving subject',async()=>{
 const {direct}=await import('../scripts/auto-edit.mjs')
 const {stockScope}=await import('../scripts/stock-brief.mjs')
 const {preferences}=await import('../scripts/director-pro.mjs')
 const time={beats:[cue('一头是硅晶圆，另一头是服务器机柜。',0,4.7,0)],duration:4.7,fps:30,inserts:[],pre:0}
 const scope=(word,topic,aspect)=>({spots:[{id:'b01',at:0,end:4.7,word}],topic,aspect,crop:{safe:true},focus:{x:.5,y:.5}})
 const rules=[{when:'硅晶圆',image:'assets/img/wafer.jpg',[stockScope]:scope('硅晶圆','wafer',1)},
  {when:'服务器机柜',clip:'server',[stockScope]:scope('服务器机柜','server',16/9)}]
 const {directions}=await import('../scripts/story.mjs')
 const plan=direct(time,{...directions({}),profile:preferences()},{rules})
 const [p]=plan.shots
 assert.equal(p.scene,'rv-h-stack')
 assert.equal(p.data[0][0].fit,'contain')
 assert.equal(p.data[1][0].fit,undefined)
})
