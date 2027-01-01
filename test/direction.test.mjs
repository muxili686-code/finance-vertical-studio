import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {compile,editable,inspect,toSrt} from '../scripts/production.mjs'
import {program} from '../scripts/director-pro.mjs'
import {outline} from '../scripts/outline.mjs'
import {R} from '../scripts/components.mjs'

const demo=JSON.parse(fs.readFileSync(new URL('../examples/conversation.json',import.meta.url)))
const run=(lines,d=2.45,extra={})=>compile({director:'pro',srtText:toSrt(lines.map((text,i)=>({text,start:i*d,end:(i+1)*d}))),...extra})
const scenes=p=>p.shots.map(s=>s.scene)
const gross='rv-h-report-gross',cash='rv-h-report-fcf',cycle='rv-h-report-cycle',host='rv-h-pause'
const speech=['这期营收是800万元，','营业成本呢，是520万元，','算下来，毛利率是35%。']

test('automatic host video shares the same director across entry points without changing locked jobs',()=>{
 const job={video:'host.mp4'}
 assert.ok(program(job))
 assert.deepEqual([job.director,job.sound,job.direction.pace],['pro','off','balanced'])
 for(const choice of [{director:'standard'},{direction:{pace:'classic'}},{speakerFirst:false},{shots:[{}]},{recipe:'x'},{format:'x'}]){
  const q={video:'host.mp4',...choice},before=structuredClone(q)
  assert.equal(program(q),null)
  assert.deepEqual(q,before)
 }
 assert.equal(program({srtText:'a'}),null)
})
test('oral earnings, cash and cycle stay on the original word clock with a live question between them',async()=>{
 const p=await compile(demo),q=inspect(p)
 assert.deepEqual(scenes(p),[gross,host,cash,cycle])
 assert.deepEqual(q.shots.map(s=>s.reading?.result.text),['35%',undefined,'24万元','25天'])
 assert.ok(p.shots[1].push)
 assert.equal(q.sounds,0)
 assert.equal(q.readingLinks.length,3)
 for(const link of q.readingLinks){
  assert.ok(link.complete&&!link.early)
  for(const fact of link.items)assert.ok(Math.abs(fact.spoken-fact.at)<.00002)
 }
 assert.equal(q.editing.graphics,3)
 assert.equal(q.editing.media,2)
 assert.equal(q.editing.camera,1)
 assert.equal(q.editing.illustrated,2)
 assert.match(outline(p),/3 处图解/)
 assert.ok(q.direction.log[0].holdSeconds>=.5&&q.direction.log[0].holdSeconds<.82)
 assert.ok(q.direction.log[3].holdSeconds>=.5&&q.direction.log[3].holdSeconds<.82)
 assert.ok(q.direction.story.follow.some(x=>x.n===4&&/停留/.test(x.reason)))
 assert.equal(p.time.beats.at(-1).text,'算下来现金周期就是25天。')
 const copy=await compile(editable(p,demo))
 assert.deepEqual(copy.shots,p.shots)
 assert.ok(copy.time.readingLinks.every(r=>r.complete&&!r.early))
})
test('an explicit finance choice protects only its own span in professional mode',async()=>{
 const finance=[{scene:cash,media:['笔记','工厂'],surface:'paper'}]
 const p=await compile({...demo,finance})
 assert.deepEqual(scenes(p),[gross,host,cash,cycle])
 assert.deepEqual(p.direction.log.map(r=>r.calculation),['checked',undefined,'specified','checked'])
 assert.equal(p.shots[2].surface,'paper')
 assert.ok(p.shots[2].mediaCues[1]>p.shots[2].cues[1])
 const hold=await compile({...demo,finance,direction:{marks:[{at:'@b02',role:'hold'}]}})
 assert.ok(!scenes(hold).includes(gross)&&scenes(hold).includes(cycle))
 const shot={scene:gross,data:{主画面:null,营业收入:800,营业成本:520},surface:'type',unit:'万元'}
 const rule={quote:speech.join(''),anchors:['营收','营业成本','毛利率'],shot}
 const precise=await run(speech,2.45,{finance:[rule]})
 assert.equal(precise.shots[0].scene,gross)
 assert.ok(precise.direction.log[0].resultAt>6)
 await assert.rejects(run(speech,2.45,{finance:[{...rule,shot:{...shot,unit:'亿元'}}]}),/原话与指定读数/)
})
test('conversational labels preserve scale, ASR starts, order and actual conclusions',async()=>{
 const phrases=['这期营收是八百万，','营业成本呢，是五百二十万，','算下来，毛利率是百分之三十五。']
 const p=await run(phrases,3)
 assert.deepEqual(scenes(p),[gross])
 assert.equal(p.shots[0].unit,'万')
 assert.deepEqual(p.shots[0].data[0].slice(1),[800,520])
 assert.equal(p.time.readingLinks[0].early,false)
 const together=await run([phrases.join('')],9)
 assert.deepEqual(scenes(together),[gross])
 assert.ok(together.time.captionBreaks.b01.length>=2)
 const job={characterStarts:{b03:{text:speech[2],times:[6,6.1,6.3,6.45,6.7,6.92,7,7.2,7.8,8,8.15,8.4]}}}
 const a=await run(speech,3,job)
 assert.ok(Math.abs(a.direction.log[0].resultAt-7.8)<.00001)
 assert.ok(!a.time.readingLinks[0].early)
 for(const bad of [
  ['如果这期营收是800万元，',...speech.slice(1)],['这期营收约800万元，',...speech.slice(1)],
  [speech[0],'去年营业成本是520万元，',speech[2]],[speech[0],'营业成本呢，是520万美元，',speech[2]],
  [speech[0],'营业成本下降了520万元，',speech[2]],[speech[0],speech[1],'算下来毛利率是35%吗？'],
  [...speech,'说错了，那是去年的。'],[...speech,'刚才我算错了。'],[...speech,'刚才的数字不对。'],[...speech,'这不是公司的真实数据。'],[...speech.slice(0,2),'算下来，毛利率是45%。']
 ])assert.ok(!scenes(await run(bad)).includes(gross),bad.join(''))
 const tooFast=await run(speech,3,{characterStarts:{b03:{text:speech[2],times:[6,6.1,6.3,6.45,6.7,6.92,7,7.2,8.81,8.85,8.91,8.95]}}})
 assert.ok(!scenes(tooFast).includes(gross))
 assert.match(tooFast.warnings.join(''),/停留/)
})

test('professional director compares nearby opportunities before spending a unique cutaway',async()=>{
 const factory={when:['工厂','打包发货'],image:'工厂'}
 const phrases=['这里是工厂。','不过，先别急。','这家工厂正在打包发货。']
 const p=await run(phrases,3.3,{broll:[factory]})
 assert.deepEqual(p.insertions.map(x=>[x.n,x.word]),[[3,'打包发货']])
 assert.equal(p.direction.log[0].alternatives[0].scene,'rv-h-cut')
 assert.match(p.direction.log[0].reason,/第 3 镜/)
 assert.deepEqual(scenes(await run(phrases,3.3,{director:'standard',direction:{},broll:[factory]})),['rv-h-cut',host,host])
 const original={when:'公告',layout:'rv-browser',image:'笔记'}
 const story=['第一次去工厂。','这份公告里写着停产日期。','所以交付还要等。']
 const a=await run(story,3.3,{broll:[factory,original]})
 assert.deepEqual(a.insertions.map(x=>[x.n,x.word]),[[2,'公告']])
 assert.ok(a.direction.log[1].alternatives.some(x=>x.scene===host))
 const again=await run(story,3.3,{broll:[factory,original]})
 assert.deepEqual(again.direction,a.direction)
 assert.deepEqual(again.shots,a.shots)
 const given=await run(story,3.3,{broll:[factory,{...original,allowAdjacent:true}]})
 assert.deepEqual(given.insertions.map(x=>x.n),[1,2])
 const noProof=await run(['这份公告披露了工厂的停产日期。'],5.1,{broll:[factory]})
 assert.equal(noProof.insertions.length,0)
 assert.match(noProof.direction.log[0].advice,/原件/)
 const rejected=await run(phrases,3.3,{profile:{avoid:['rv-h-cut']},broll:[factory]})
 assert.equal(rejected.insertions.length,0)
})
test('media cues can wait for a trailing noun and cannot be moved before a fact or after the result',async()=>{
 const p=await compile(demo),shot=p.shots[2]
 const q=p.direction.log[2]
 assert.equal(shot.surface,'auto')
 assert.ok(shot.mediaCues[1]>shot.cues[1])
 assert.ok(Math.abs(q.match.items[1].show-q.match.items[1].at)<.00001)
 assert.ok(q.match.items[1].show>q.reads[1])
 const info=R.analysisBeats(shot,R.compositionCues(shot))
 assert.deepEqual(info.mediaAt,shot.mediaCues)
 for(const mediaCues of [[],[0,.5],[.3,1],[.3,shot.thirdAt],['bad',.7]]){
  assert.throws(()=>R.compositionCues({...shot,mediaCues}),/素材时点/)
 }
 const idle=await compile({...demo,profile:{media:'none'}})
 assert.ok(idle.shots.every(s=>s.mediaCues===undefined))
 assert.equal(idle.direction.stats.illustrated,0)
})

test('the full story links a question to its answer, with a bounded focus override',async()=>{
 const p=await compile(demo),story=p.direction.story
 assert.equal(story.brief.topic,'earnings')
 assert.equal(story.brief.focus,3)
 assert.deepEqual(story.links,[{question:2,response:3}])
 assert.match(p.direction.log[2].transition,/第 2 镜/)
 assert.match(outline(p),/导演安排 · 财报与盈利/)
 const a=await compile({...demo,direction:{focus:'@b02',topic:'business'}})
 assert.equal(a.direction.story.brief.selected,'specified')
 assert.equal(a.direction.stats.hero,1)
 assert.equal(a.direction.story.brief.applied,true)
 const hold=await compile({...demo,direction:{focus:'@b02',marks:[{at:'@b02',role:'hold'}]}})
 assert.equal(hold.direction.story.brief.applied,false)
 assert.match(hold.warnings.join(''),/重点字幕/)
 for(const direction of [{focus:'b02'},{focus:'@b234'},{topic:'wrong'}])await assert.rejects(compile({...demo,direction}))
 await assert.rejects(compile({...demo,director:'standard',direction:{topic:'business'}}),/专业导演/)
 const needs=await run(['这份公告里提到了交付的日期。','仓库里正在打包。'])
 assert.deepEqual(needs.direction.story.materials.map(m=>m.kind),['original','action'])
 const scripts={founder:'创始人辞职之后重新创业。',business:'市场份额和门店转化率放在一起看。',equity:'投前和投后，持股变了多少？',
  macro:'央行加息之后，汇率会怎么走？',market:'指数回撤，市盈率还高吗？',product:'大模型的输入词元如何计费？',compute:'机柜里的芯片和显存决定什么？'}
 for(const [topic,line] of Object.entries(scripts)){
  const x=await run([line],3.5)
  assert.equal(x.direction.story.brief.topic,topic)
 }
})

test('price and volume are quoted before a separately checked total in retail and compute',async()=>{
 const gpu=['每卡时的租金降了一半，','但用的卡时数翻到了原来的三倍。','总账单，反而涨了百分之五十。']
 const p=await run([...gpu,'这是怎么回事？'],3.3)
 assert.deepEqual(scenes(p).slice(0,2),['rv-numberpair','rv-h-figure'])
 assert.deepEqual(p.shots[0].data,[['每卡时的租金','降了一半'],['用的卡时数','翻到了原来的三倍']])
 assert.doesNotMatch(JSON.stringify(p.shots[0]),/五十|50%/)
 assert.equal(p.direction.stats.hero,2)
 assert.equal(p.direction.story.brief.topic,'compute')
 assert.equal(p.direction.log[1].comparison,'total')
 assert.ok(Math.abs(p.time.captionGates.b01[0][1]-p.direction.log[0].onsets[0])<.00001)
 const cases=[
  ['单价下降了20%，','销量增长了50%，','销售额涨了20%。'],
  ['电价涨了20%，','用电量减少了一半，','总电费降了40%。'],
  ['客单价涨了10%，','订单量增加了20%，','成交金额增长了32%。'],
  ['调用单价降了一半，','调用量变成了原来的四倍，','调用总费用涨了100%。']
 ]
 for(const lines of cases){
  const q=await run(lines,3)
  assert.deepEqual(q.direction.log.map(r=>r.comparison),['drivers','total'],lines.join(''))
  assert.ok(q.direction.log[1].onsets[0]>=6)
 }
 const bad=await run([...gpu.slice(0,2),'总账单涨了百分之六十。'],3)
 assert.match(bad.warnings.join(''),/不一致/)
 assert.ok(scenes(bad).every(x=>x===host))
 for(const lines of [['如果'+gpu[0],...gpu.slice(1)],[gpu[0],gpu[1],'总账单涨到百分之五十。'],[...gpu,'说错了。'],[gpu[0],gpu[1],'成交金额涨了50%。']]){
  const plan=await run(lines,3)
  assert.ok(!plan.direction.log.some(r=>r.comparison))
 }
})

test('a subsequent correction invalidates an explicit finance passage as well',async()=>{
 for(const cancel of ['说错了，那是去年的。','刚才的数字不对。','这不是公司的真实数据。']){
  await assert.rejects(run([...speech,cancel],2.5,{finance:[{scene:gross,media:['商品']}]}),/没有可安全匹配/)
 }
})
test('the 101 numerical schemas accept spoken joins without shifting or inventing values',async()=>{
 let count=0
 for(const [scene,d] of Object.entries(R.catalog)){
  if(!d.analysis?.inputs.every(x=>!['t','d'].includes(x.kind)))continue
  const example=d.example,input=example.data[0].slice(d.composition.slots)
  const terms=d.analysis.inputs.map((field,i)=>field.name+(i?'呢，是':'是')+input[i]+(field.unit==='$'?example.unit:field.unit))
  const [name,text]=R.validate(example)
  const phrase=terms.join('，')+'，算下来，'+name+'就是'+text.replaceAll(',','')+'。'
  const p=await run([phrase],11.2)
  assert.deepEqual(scenes(p),[scene],phrase)
  assert.deepEqual(p.shots[0].data[0].slice(d.composition.slots),input)
  assert.ok(p.time.readingLinks[0].complete&&!p.time.readingLinks[0].early,scene)
  count++
 }
 assert.equal(count,101)
})
