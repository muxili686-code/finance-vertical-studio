import {test} from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {R} from '../scripts/components.mjs'
import {measureSpeech,breathBoundary} from '../scripts/cadence.mjs'
import {makeReview} from '../scripts/review.mjs'
import {paces} from '../scripts/story.mjs'
import {directions,readStory} from '../scripts/story.mjs'
import {direct} from '../scripts/auto-edit.mjs'
import {compile,toSrt,inspect,editable} from '../scripts/production.mjs'
import {cue} from '../scripts/timing.mjs'
const timeOf=(lines,d=3)=>({duration:d*lines.length,beats:lines.map((s,i)=>cue(s,i*d,(i+1)*d,i))})
const auto=(lines,d=3,options={},prefs={})=>direct(timeOf(lines,d),directions(prefs),options)
const jobOf=(lines,d=3,options={})=>({srtText:toSrt(timeOf(lines,d).beats),direction:{},...options})
const job=(lines,d,options)=>compile(jobOf(lines,d,options))
const all=(p)=>p.shots.map(q=>q.scene.slice(3)).join('/')


const story=['这家公司一年赚了100个亿。','但你猜怎么着？','它账上居然没钱了。']
const speaker={src:'real.jpg',w:1080,h:1920,cx:491,cy:524,fh:416}
const env={speaker,ctx:{t0:0,d:3},frameAt:(id,f)=>id+'-'+f+'.jpg'}
const type=p=>p.direction.log.map(b=>b.role)
test('a single caption and three captions give the same suspense, response and literal amount',async()=>{
 for(const lines of [story,[story.join('')],['这家公司一年赚了100个亿，但你猜怎么着？它账上居然没钱了。']]){
  const d=9/lines.length,p=await job(lines,d)
  assert.deepEqual(type(p),['number','turn','answer'])
  assert.equal(all(p),'h-figure/h-pause/h-verdict')
  assert.equal(p.shots[0].data[0][0],'100个亿')
  assert.doesNotMatch(JSON.stringify(p.shots[0]),/净利润|100亿元|没钱/)
  assert.equal(p.direction.log[2].replyTo,lines.length===1?'b01':'b02')
  assert.ok(p.shots[1].push>0)
  assert.deepEqual(p.shots[1]._audio,[])
  assert.equal(p.time.beats.length,lines.length)
  assert.equal(p.time.beats[0].end,d)
  if(lines.length===1)assert.equal(p.time.captionBreaks.b01.length,2)
  assert.ok(!p.shots.some(q=>q.source))
 }
})
test('question and answer lettering waits for the recorded onset, even on reverse seek',async()=>{
 const {shots}=await job(story)
 for(const [p,word] of [[shots[0],'100个亿'],[shots[2],'居然没钱了']]){
  const before=R.render(p,p.cues[0]-.015,env)
  assert.equal(before.includes(word),false)
  assert.ok(R.render(p,p.cues[0]+.09,env).includes(word))
  assert.equal(before,R.render(p,p.cues[0]-.015,env))
 }
 assert.notEqual(R.render(shots[1],0,env),R.render(shots[1],.8,env))
 assert.throws(()=>R.validate({...shots[1],push:.4}))
 assert.throws(()=>R.validate({...shots[0],push:.05}))
})
test('only a literal full overlay can take the place of the duplicate bottom line',async()=>{
 const p=await job(story)
 assert.deepEqual(Object.keys(p.time.graphicCaptions),['b01','b03'])
 assert.equal((await job(story,3,{captions:true})).time.graphicCaptions,undefined)
 const draft=editable(p,{})
 draft.shots[2].title='另一句'
 assert.equal((await compile(draft)).time.graphicCaptions.b03,undefined)
 assert.equal((await job(story,3,{captions:false})).config.captions,false)
})
test('exported edit can be replayed without running the director twice',async()=>{
 const j=jobOf([story.join('')],9,{sfxDb:-4})
 const p=await compile(j),edit=editable(p,j),other=await compile(edit)
 assert.equal(edit.direction,undefined)
 assert.equal(edit.sfxDb,0)
 assert.deepEqual(p.shots,other.shots)
 assert.deepEqual(p.time,other.time)
 assert.deepEqual(p.schedule.cues,other.schedule.cues)
 assert.equal(other.direction,null)
 assert.equal(inspect(p).direction.stats.shots,3)
 edit.captionBreaks.b01[1][0]=0
 await assert.rejects(compile(edit),/字幕/)
})
test('a directed hold keeps the speaker even with an exact match for media or money',()=>{
 const p=auto(['营收100亿元。','我们看看这家工厂。'],3,{rules:[{when:'工厂',clip:'one'}]},
   {marks:[{at:'@b01',role:'hold'},{at:'@b02',role:'hold'}]})
 assert.equal(all(p),'h-pause/h-pause')
 assert.ok(p.direction.log.every(r=>r.marked&&r.role==='hold'))
 assert.equal(p.insertions.length,0)
 assert.equal(p.direction.stats.marked,2)
})
test('validate all optional agent hints, reject competing or stale instructions',async()=>{
 const valid={at:'@b01',role:'turn'}
 for(const d of [null,2,{pace:'fast'},{pace:'__proto__'},{test:1},{marks:'hold'},{marks:[{}]},{marks:[valid,valid]},
  {pace:'classic',marks:[valid]},{marks:[{...valid,at:'@b55'}]},{marks:[{...valid,at:'b01'}]},{marks:[{...valid,role:'constructor'}]}]){
  await assert.rejects(job(story,3,{direction:d}))
 }
 for(const patch of [{shots:[{scene:'rv-h-pause',title:'',data:[]}]},{recipe:'coffee'},{format:'earnings'},{speakerFirst:false}]){
  await assert.rejects(job(story,3,patch),/direction/)
 }
})
test('a named phase may ask for a role, but may never inject a financial assertion',async()=>{
 const p=await job(['我们接着往下看。','这就是重点。'],3,{direction:{marks:[{at:'@b01',role:'number'},{at:'@b02',role:'turn'}]}})
 assert.equal(p.shots[0].scene,'rv-h-pause')
 assert.ok(p.shots[1].push)
 assert.equal(p.schedule.cues.length,0)
})
test('all pace modes respond differently to a neutral passage, classic and plain SRT remain available',async()=>{
 const words=Array(11).fill('还要接着往下看')
 const n=Object.keys(paces).map(pace=>auto(words,1.8,{},{pace}).shots.length)
 assert.ok(n[0]<n[1]&&n[1]<n[2])
 assert.equal((await job(story,3,{direction:{pace:'classic'}})).direction,null)
 assert.equal((await job(story,3,{direction:undefined})).direction,null)
})
test('acoustic nudges stay inside real gaps, silent or steady recordings use subtitle timing',()=>{
 const sr=8000,samples=new Float32Array(sr*6)
 samples.fill(.13)
 assert.equal(measureSpeech(samples,sr),null)
 assert.equal(measureSpeech(new Float32Array(sr),sr),null)
 samples.fill(0,sr*2.56,sr*3)
 const profile=measureSpeech(samples,sr),gap=profile.pauseAt(3)
 assert.equal(gap.length,.44)
 assert.equal(profile.pauseCount,1)
 assert.ok(profile.levelAt(2.66,2.87)<-90)
 assert.equal(breathBoundary({end:3},{start:3},profile).cut,3)
 const time={beats:[cue('你猜怎么着？',0,2.6,0),cue('它账上居然没钱了。',3,6,1)],duration:6}
 const before=structuredClone(time),plan=direct(time,directions(),{profile})
 assert.deepEqual(before,time)
 assert.ok(plan.shots[1].start<3&&plan.shots[1].start>=2.84)
 assert.equal(plan.direction.log[1].acoustic,true)
 assert.equal(plan.direction.stats.acoustic,true)
})
test('uncertain recognition protects the full ASR window and leaves its source uncut',()=>{
 const p=auto(['营收100亿元。','售价从20元降到16元。','我们到工厂看。'],3,
  {doubt:[{at:.3,until:6}],rules:[{when:'营收',clip:'r'},{when:'工厂',clip:'f'}]})
 assert.deepEqual(p.direction.stats.review,[1,2])
 assert.ok(p.shots.slice(0,2).every(q=>q.scene==='rv-h-pause'))
 assert.equal(p.insertions[0].word,'工厂')
})
test('a tiny marked subtitle cannot create a sub-frame render job',async()=>{
 const p=await compile({srtText:toSrt([{text:'先',start:0,end:.012},{text:'别急',start:.012,end:2}]),
  direction:{marks:[{at:'@b01',role:'hold'}]}})
 assert.ok(p.schedule.plan.every(q=>q.seconds>=1/30))
 assert.equal(p.time.beats.length,2)
})
test('numeric context, different entities, mixed currencies and conflicting verbs cannot make a false calculation',async()=>{
 for(const text of ['净利润10亿元，乙公司经营现金流2亿元。','营收100万元，另一家营业成本10万元。',
  '净利润100亿元，去年经营现金流2亿元。','总资产500美元，总负债250万元。','毛利率从20%升至19%。',
  '售价从16元降到22元。','今年收入约200万元。','如果利润100亿元。','去年收入5亿元，今年利润9亿元。','营收同比增长20%。']){
  assert.equal(all(await job([text],5)),'h-pause',text)
 }
 assert.equal(all(await job(['不是，','营收100亿元。'],3)),'h-pause/h-pause')
 const conflict=await job(['售价从16元降到22元。'],4)
 assert.deepEqual(conflict.direction.stats.review,[1])
})

test('supported calculations identify each operand, then a separate result, using the full-frame presenter',async()=>{
 const cases=[
  ['h-change','售价从20元降到16元。',2],['h-rate','毛利率从20%升至23%。',2],
  ['h-cash','本月收款48万元，付款34万元。',2],['h-receipt','同日起算，应收账期90天，借款期限30天。',2],
  ['h-unit','售价20元，单位变动成本12元。',2],['h-volume','售价从20元降到16元，每件变动成本固定在12元。',3],
  ['h-share','总共120件，其中90件。',2],['h-commission','一单16元，平台抽佣12.5%。',2],
  ['h-prepaid','预付1200元，服务期12个月，已经用了3个月。',3],
  ['h-renewal','本期到期80家，其中60家续约，另有20家新签。',3],
  ['h-coverage','可动用资金60万元，本月到期80万元。',2],['h-target','本月计划交付100辆，实际交付80辆。',2],
  ['h-installments','合同总额100万元，首款30%，进度款40%。',3],
  ['h-backlog','期初在手订单100台，新增30台，取消5台，完成20台。',4],
  ['h-interest','固定本金100万元，年利率从4%降到3%，按一年单利计算。',3],
  ['h-breakeven','每件售价20元，单位变动成本8元，每天固定成本2400元。',3],
  ['debt','总资产500万元，总负债300万元。',2],['gross','营业收入500万元，营业成本300万元。',2],
  ['cash','净利润100亿元，经营现金流2亿元。',2]
 ]
 for(const [kind,text,n] of cases){
  const program=await job([text],6.15),p=program.shots[0],r=program.direction.log[0]
  assert.equal(all(program),kind,text)
  assert.equal(p.source,undefined)
  assert.ok(p.spoken)
  assert.equal(p.reads.length,n+1,kind)
  assert.ok(p.reads.every((k,i)=>k>=0&&k<1&&(!i||k>p.reads[i-1])))
  assert.ok(r.resultAt>r.reads.at(-1))
  const drawing=R.render(p,.96,env)
  assert.match(drawing,/real\.jpg/,kind)
  assert.doesNotMatch(drawing,/NaN|Infinity|undefined|根据口播|示意画面/)
  for(const sound of r.audio)assert.ok(Math.abs(sound.at-r.resultAt)<.00002,kind)
  assert.throws(()=>R.validate({...p,reads:[0,1]}))
  const replay=await compile(editable(program,{}))
  assert.deepEqual(program.shots,replay.shots)
 }
})
test('no unit contribution or sales multiple before the last operand across two caption rows',async()=>{
 const p=await job(['售价从20元降到16元，','每件变动成本固定在12元。'],3.4)
 assert.equal(all(p),'h-volume')
 const q=p.shots[0],[first,second,cost,result]=q.reads
 assert.ok(first<second&&cost>.5&&cost<result)
 assert.doesNotMatch(R.render(q,cost-.001,env),/2倍|8元|4元|12元/)
 assert.match(R.render(q,cost-.001,env),/16元/)
 assert.doesNotMatch(R.render(q,result-.001,env),/2倍/)
 assert.match(R.render(q,.99,env),/2倍/)
 assert.deepEqual(p.direction.log[0].beatIds,['b01','b02'])
})
test('prepaid months, renewal and result have independent time anchors, even when a value repeats',async()=>{
 const p=await job(['预付1200元，','服务期12个月，','已经用了3个月。'],2)
 const q=p.shots[0],h=R.render(q,.63,env)
 assert.doesNotMatch(h,/已用 3 个月|剩 9 个月|平均每月/)
 assert.match(R.render(q,.99,env),/已用 3 个月/)
 assert.match(R.render(q,.99,env),/剩 9 个月/)
 const equal=await job(['合同总额100万元，首款30%，进度款30%。'],6)
 assert.ok(equal.shots[0].reads[2]>equal.shots[0].reads[1])
})
test('the special receipt still checks the stated gap before using a result',async()=>{
 const text=JSON.parse(fs.readFileSync(new URL('../docs/parcel.json',import.meta.url),'utf8')).srtText
 const p=await compile({srtText:text,direction:{}})
 const idx=p.shots.findIndex(q=>q.scene==='rv-h-receipt')
 assert.ok(idx>=0)
 const shot=p.shots[idx]
 assert.equal(shot.reads.at(-1),shot.resultAt)
 assert.ok(p.direction.log[idx].audio.every(c=>c.at>=p.direction.log[idx].resultAt-.001))
 const changed=text.replace(/60天|六十天/g,'55天')
 assert.notEqual(changed,text)
 const other=await compile({srtText:changed,direction:{}})
 assert.ok(!other.shots.some(q=>q.scene==='rv-h-receipt'))
 assert.ok(other.direction.stats.review.length)
})
test('same calculation and adjacent decorative cards yield to unobstructed speech',()=>{
 const p=auto(['营收100万元。','营收200万元。','营收100万元。','营收300万元。'])
 assert.equal(all(p),'h-figure/h-pause/h-pause/h-figure')
 assert.equal(p.shots.filter(q=>q.hero).length,1)
 assert.equal(p.direction.log[2].view,'原景')
})
test('a matching action starts at its own frame and ends before the negative outcome',()=>{
 const t='货都装箱了，货款还没收。'
 const plan=auto([t],3,{rules:[{when:'装箱',clip:'boxes'}]})
 const p=plan.shots[0]
 assert.equal(p.scene,'rv-h-cut')
 assert.ok(p.cutIn>0&&p.returnAt<1)
 assert.equal(R.focusCuts(p,env.ctx)[0],p.cutIn)
 assert.match(R.render(p,p.cutIn-.01,env),/real\.jpg/)
 assert.match(R.render(p,p.cutIn,env),/boxes-0\.jpg/)
 assert.match(R.render(p,p.returnAt,env),/real\.jpg/)
 assert.doesNotMatch(R.render(p,p.returnAt,env),/boxes-/)
 assert.ok(plan.captionBreaks.b01[0][0]===t.indexOf('货款'))
 assert.throws(()=>R.focusCuts({...p,cutIn:p.returnAt},env.ctx))
 assert.throws(()=>R.validate({...p,cutIn:1}))
})
test('asset cooldown follows a file, not just its alias, and respects user-specified repetition',()=>{
 const lines=['工厂开始生产。','我们接下来看。','这批货在装箱。','又过了两天。','货物正在装箱。']
 const rules=[{when:'工厂',clip:'f'},{when:'装箱',clip:'a',maxUses:3}]
 const assets={clips:{f:{file:'footage/same.mp4'},a:'footage\\same.mp4'}}
 const p=auto(lines,3,{rules,assets})
 assert.deepEqual(p.insertions.map(e=>e.n),[1,5])
 const override=auto(lines,3,{rules:[rules[0],{...rules[1],allowAdjacent:true}],assets})
 assert.deepEqual(override.insertions.map(e=>e.n),[1,3,5])
 assert.equal(auto(['货物装箱。','货物装箱。'],3,{rules:[{when:'装箱',clip:'a',maxUses:2,allowAdjacent:true}]}).insertions.length,2)
})
test('weak or negated material hits do not displace a reveal, amount, turn or question',()=>{
 const p=auto(['货还没装箱。','营业收入100亿元。','但你猜怎么着？','工厂居然没钱了。','为什么去工厂？','这里有OpenAI。'],3,
  {rules:[{when:['工厂','装箱','营业收入','你猜','AI'],clip:'fake',maxUses:4}]})
 assert.equal(p.insertions.length,0)
})
test('automatic smart sound tracks the aggregate timeline and no hit crosses a shot edge',async()=>{
 const lines=['售价从20元降到16元。','毛利率从20%升至23%。','一单16元，平台抽佣12.5%。','利润不等于现金流。','总资产800万元，总负债500万元。','现金余额80万元。']
 for(const [pace,limits] of Object.entries(paces)){
  const p=await job(lines,3.24,{direction:{pace}})
  const cues=p.schedule.cues
  assert.ok(cues.length>=2)
  for(const [i,c] of cues.entries()){
   const bank=R.sounds.get(c.id),shot=p.direction.log[c.shot-1]
   if(i)assert.ok(c.t-cues[i-1].t>=limits.space-.0001)
   assert.ok(c.t-bank.lead>=shot.from-.002&&c.t+bank.duration-bank.lead<=shot.to+.002)
   assert.ok(cues.filter(e=>e.t>=c.t&&e.t<c.t+7.999).length<=limits.cap)
   assert.ok(cues.slice(0,i).every(b=>b.id!==c.id||c.t-b.t>=7.97))
   assert.ok(shot.audio.some(a=>a.id===c.id&&a.db===c.db&&a.at===c.t))
  }
 }
})
test('sound off / auto, explicit cues and existing finished jobs still work without reinterpretation',async()=>{
 const source=jobOf(story,3)
 const off=await compile({...source,sound:'off'})
 assert.ok(off.direction.log.every(r=>!r.audio.length))
 assert.equal(off.schedule.cues.length,0)
 const example=await compile({...source,sound:'auto'})
 assert.ok(example.schedule.cues.length>0)
 const edit=editable(example,{})
 edit.shots[1]._audio=[['rv_key',.1,-11],['rv_key',.2,-10]]
 const replay=await compile(edit)
 assert.equal(replay.direction,null)
 assert.deepEqual(replay.shots[1]._audio,edit.shots[1]._audio)
 assert.equal((await compile({...edit,sound:'off'})).schedule.cues.length,0)
})
test('review page treats all transcript, warning and title strings as data',async()=>{
 const payload='</script><script>alert("test")</script>'
 const p=await job(story)
 const html=makeReview({direction:p.direction,video:'out/sample.mp4',title:payload,warnings:[payload]})
 assert.ok(!html.includes(payload))
 assert.equal(html.match(/<\/script>/g).length,1)
 assert.match(html,/textContent/)
 assert.doesNotMatch(html,/https?:\/\/|\.innerHTML/)
})

test('an unpunctuated Chinese pivot and a spelled-out rate survive caption wrapping',async()=>{
 for(const raw of ['这家公司一年赚了100个亿但你猜怎么着它账上居然没钱了','公司一年赚了一个亿但你猜怎么着它的账上居然没钱了']){
  const p=await job([raw],8)
  assert.deepEqual(type(p),['number','turn','answer'])
  assert.equal(p.time.beats[0].text.replaceAll('，',''),raw)
  assert.equal(all(p),'h-figure/h-pause/h-verdict')
 }
 const rate=await job(['毛利率从百分之二十升至百分之二十三。'],6)
 assert.equal(all(rate),'h-rate')
 assert.deepEqual(rate.shots[0].data[0],['之前',20,'现在',23])
})
test('punctuation between adjacent operands does not lose a valid formula or modify original captions',async()=>{
 for(const [lines,scene] of [
  [['售价从20元降到16元。','每件变动成本固定在12元。'],'h-volume'],
  [['预付1200元。','服务期12个月。','已用3个月。'],'h-prepaid'],
  [['每件售价20元。','单位变动成本12元。','每天固定成本600元。'],'h-breakeven'],
  [['总资产800万元。','总负债500万元。'],'debt'],
  [['营业收入500万元。','营业成本320万元。'],'gross'],
  [['净利润100万元。','经营现金流50万元。'],'cash']
 ]){
  const p=await job(lines,2.65)
  assert.equal(all(p),scene)
  assert.equal(p.shots[0].says,lines.join(''))
  assert.deepEqual(p.time.beats.map(b=>b.text),lines)
 }
})
test('forecast suffixes, leading uncertainty, new parties and a long gap prevent accidental pairing',async()=>{
 for(const lines of [['可能是','营收100万元。'],['营收100万元，','但这只是预计。']]){
  assert.ok((await job(lines)).shots.every(s=>s.scene==='rv-h-pause'))
 }
 const separate=await job(['净利润500万元。','另一家经营现金流300万元。'])
 assert.ok(!separate.shots.some(s=>s.scene==='rv-cash'))
 const t={duration:9,beats:[cue('总资产800万元。',0,3,0),cue('总负债500万元。',6,9,1)]}
 assert.ok(!direct(t,directions()).shots.some(q=>q.scene==='rv-debt'))
})
