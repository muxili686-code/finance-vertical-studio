import {test} from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {example,detail} from '../agent.mjs'
import {maskFrames} from '../scripts/matte.mjs'
import {buildLibrary,insertMedia} from '../scripts/materials.mjs'
import {parseSrt} from '../scripts/timing.mjs'
import {selectShots} from '../scripts/director.mjs'
import {onCamera,keepPresenter,presenterSections} from '../scripts/presenter.mjs'
import {R} from '../scripts/components.mjs'
import {grounded} from '../scripts/intent.mjs'
const lines=['咖啡降价，得多卖几杯？','售价从20元降到16元。','本月收款48万元，付款34万元。','毛利率从20%升到23%。']
function timeline(lines,ticks=[0,3,6,10,13]) {
 const tc=x=>'00:00:'+String(x).padStart(2,'0')+',000'
 const srt=lines.map((s,i)=>(i+1)+'\n'+tc(ticks[i])+' --> '+tc(ticks[i+1])+'\n'+s).join('\n\n')
 return {beats:parseSrt(srt,ticks.at(-1)),duration:ticks.at(-1)}
}

const sample=key=>example('rv-h-'+key)
const speaker={src:'live.jpg',w:1080,h:1920,cx:499,cy:698,fh:394}
const auto=(s,d=5,uncertain=false)=>onCamera({...grounded(s)||{scene:'rv-rest'},says:s},[{text:s,start:0,end:d}],0,d,null,uncertain)
test('all 191 speaker shots draw deterministically without publishing notes or sample labels',()=>{
 const list=Object.entries(R.catalog).filter(([id])=>id.startsWith('rv-h-'))
 assert.equal(list.length,191)
 for(const [key,def] of list){
  const shot={...structuredClone(def.example),source:'仅内部看'}
  const f=R.render(shot,.72,{speaker})
  assert.doesNotMatch(f,/NaN|undefined|Infinity|仅内部看|示意画面/,key)
  assert.equal(f.includes('live.jpg'),!def.fullFrame&&!['rv-h-cut','rv-h-label','rv-h-interval'].includes(key),key)
  R.render(shot,.11,{speaker})
  assert.equal(R.render(shot,.72,{speaker}),f,key)
  assert.deepEqual(detail(key).sounds,R.events(shot).map(s=>s[0]),key)
 }
})
test('phone close-ups protect the actual chin above chest material even when the face is large',()=>{
 for(const [w,h,cx,cy,fh] of [[1080,1920,573,729,317],[720,1280,341,411,587],[1920,1080,854,482,768],[1080,1920,496,1190,514],[600,1400,318,407,289]]){
  const q=R.presenterFrame({w,h,cx,cy,fh},1.35)
  assert.ok(q.chin<=923.01)
  assert.ok(q.x+cx*q.w/w>=0&&q.x+cx*q.w/w<=1080)
  assert.ok(q.y+(cy-fh*.5)*q.h/h>=0)
  assert.equal(q.fill,q.w<1079.9||q.y+q.h<1919.5)
 }
})
test('automatic speaking sequence synchronizes two comparable values to caption beats',()=>{
 const t=timeline(lines),q=keepPresenter(selectShots(t,true),t)
 assert.deepEqual(q.map(p=>p.scene),['rv-h-question','rv-h-change','rv-h-cash','rv-h-rate'])
 assert.deepEqual(q.map(p=>p.says),lines)
 assert.deepEqual(q.filter(p=>p.hero).map(p=>p.scene),['rv-h-rate'])
 assert.equal(q[1].start,'@b02')
 assert.deepEqual(q[1].cues,[.25,2/3])
 assert.deepEqual(R.validate(q[2]),['净收付款','+14万元'])
 assert.deepEqual(R.validate(q[3]),['相差','+3个百分点'])
 assert.equal(keepPresenter(selectShots(t,true),t,[{at:4}])[1].scene,'rv-h-pause')
})
test('unverified estimates, mismatched currencies and fast phrases keep only the speaker',()=>{
 for(const s of ['售价从20元降到16美元。','如果售价从20元降到16元。','售价可能降到16元。','当月收款48万元，付款约34万元。','例如售出300瓶','本月收款四十八万元，付款三十四美元']){
  assert.equal(auto(s).scene,'rv-h-pause',s)
 }
 assert.equal(auto(lines[1],1.2).scene,'rv-h-pause')
 assert.equal(auto(lines[2],5,true).scene,'rv-h-pause')
 assert.equal(auto('营业收入不等于现金到账。').scene,'rv-h-contrast')
})
test('same-base date comparison retains spoken order and never substitutes an example number',()=>{
 const p=auto('同日起算，货款账期90天，借款期限30天')
 assert.equal(p.scene,'rv-h-receipt')
 assert.deepEqual(p.data,[['货款账期',90,'借款期限',30]])
 assert.deepEqual(R.validate(p),['借款期限在先','60天'])
 assert.deepEqual(R.validate({...p,data:[['回款',30,'还款',30]]}),['同日到期','0天'])
 assert.throws(()=>R.validate({...p,data:[['回款',.1,'还款',30]]}))
 assert.throws(()=>R.validate({...p,data:[['回款',10000,'还款',30]]}))
 const n={...sample('interval'),data:[['工厂','第一项',9999,'另一项',0]]}
 assert.deepEqual(R.validate(n),['另一项在先','9,999天'])
 assert.doesNotMatch(R.render(n,.94,{speaker}),/NaN|undefined|Infinity/)
})
test('unit and total contribution calculations protect signs, rates and lower bounds',()=>{
 const p=auto('每件从20元降到16元，每件变动成本固定为12元。')
 assert.equal(p.scene,'rv-h-volume')
 assert.deepEqual(R.validate(p),['等额贡献所需销量','2倍'])
 assert.deepEqual(R.validate({...p,data:[['原价',20,'调整后',12,12]]}),['有一档贡献非正','不比较倍数'])
 assert.throws(()=>R.validate({...sample('share'),data:[['甲',0,'乙',0]]}))
 assert.throws(()=>R.validate({...sample('cash'),data:[['收',10,'付',-6]]}))
 assert.throws(()=>R.validate({...sample('change'),unit:'%'}))
 assert.deepEqual(R.validate({...sample('unit'),data:[[20,21]]}),['单位贡献','−1元'])
})
test('a three-beat reveal waits for the third marker, including after a backward seek and when muted',()=>{
 const ctx={t0:3,d:5,at:s=>({'@b01':3,'@b02':5,'@b03':7})[s]}
 for(const id of ['receipt','interval']){
  const p={...sample(id),cues:['@b01','@b02'],resultAt:'@b03'}
  assert.equal(R.resultTime(p,ctx),.8)
  const early=R.render(p,.61,{ctx,speaker})
  assert.doesNotMatch(early,/>60</)
  assert.match(R.render(p,.94,{ctx,speaker}),/>60</)
  assert.equal(R.render(p,.61,{ctx,speaker}),early)
  assert.equal(R.events(p,ctx).at(-1)[1],.8)
  assert.deepEqual(R.events({...p,_audio:[]},ctx),[])
  assert.throws(()=>R.events({...p,_audio:[],resultAt:'@b02'},ctx),/第二个/)
 }
 const p=sample('label')
 assert.deepEqual(R.events(p).map(s=>s[0]),['rv_paper','xy17_stamp'])
 assert.throws(()=>R.validate({...p,data:[['仓库','已发货','待回款',.94,.64,.42,0]]}),/超出/)
 assert.throws(()=>R.validate({...p,data:[['仓库','已发货','待回款',.09,.64,.42,21]]}),/倾角/)
})
test('each action starts on its own first frame and returns to the live take on the spoken cut',()=>{
 const ctx={at:s=>({'@b02':3,'@b03':5})[s],t0:1,d:5}
 const p={...sample('cut'),data:[[{clip:'sort'}],[{clip:'send'}]],cuts:['@b02'],returnAt:'@b03'}
 const env={speaker,ctx,frameAt:(id,f)=>id+'-'+f+'.jpg'}
 assert.deepEqual(R.focusCuts(p,ctx),[0,.4,.8])
 assert.match(R.render(p,0,env),/sort-0\.jpg/)
 assert.match(R.render(p,.4,env),/send-0\.jpg/)
 assert.match(R.render(p,.8,env),/live\.jpg/)
 assert.doesNotMatch(R.render(p,.8,env),/send-/)
 assert.throws(()=>R.focusCuts({...p,cuts:[.9]},ctx))
 assert.throws(()=>R.validate({...p,data:[]}))
})
test('foreground mode allocates only needed frame masks with an independent fallback',()=>{
 const p={...example('rv-f-screen'),layout:'front',presentAt:.18,avatar:true}
 assert.match(R.render(p,.09,{speaker}),/rv-duo clean/)
 assert.match(R.render(p,.6,{speaker}),/rv-duo lower/)
 assert.match(R.render(p,.6,{speaker:{...speaker,mask:'matte.png'}}),/rv-duo front.+matte\.png/)
 assert.match(R.render({...p,avatar:false},.6,{speaker}),/rv-duo clean/)
 const frames=maskFrames([{shot:{...p,avatar:false},t0:0,seconds:2},{shot:p,t0:2,seconds:3},{shot:sample('pause'),t0:5,seconds:2}],210)
 assert.equal(frames[0],76)
 assert.equal(frames.at(-1),152)
 assert.equal(new Set(frames).size,frames.length)
})
test('the library handles stills, clips, numbered sequences and speaker-only fallbacks',t=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'reel-host-'))
 t.after(()=>fs.rmSync(dir,{recursive:true,force:true}))
 for(const f of ['【组接】发货_02.mp4','【组接】发货_01.jpg','【随讲】小票.png','设备.mp4','【前景】物流.mp4','【展开】交易.mp4'])fs.writeFileSync(path.join(dir,f),'')
 const lib=buildLibrary(dir)
 const choose=(s,hasHost=true)=>insertMedia([{scene:'rv-rest',says:'看一看'+s,start:'@b08'}],lib.broll,hasHost,true).shots[0]
 const p=choose('发货')
 assert.equal(p.scene,'rv-h-cut')
 assert.equal(typeof p.data[0][0],'string')
 assert.equal(lib.clips[p.data[1][0].clip].file,'【组接】发货_02.mp4')
 assert.equal(choose('发货',false).returnAt,1)
 assert.equal(choose('小票').scene,'rv-h-inset')
 assert.equal(choose('小票',false).scene,'rv-roll')
 assert.equal(choose('交易').scene,'rv-h-reveal')
 assert.equal(choose('设备').scene,'rv-h-cut')
 assert.equal(choose('设备').start,'@b08')
 assert.equal(choose('物流').layout,'front')
 assert.equal(choose('库存').scene,'rv-rest')
})

const lesson=JSON.parse(fs.readFileSync(new URL('../docs/parcel.json',import.meta.url)))
const lib=JSON.parse(fs.readFileSync(new URL('../docs/parcel-library.json',import.meta.url)))
test('the automatic planner can cut a delivery story from voice beats and a library, without shot times',()=>{
 const t={duration:13+1/6,beats:parseSrt(lesson.srtText)}
 const sections=presenterSections(t)
 const layout=selectShots(t,true,sections)
 const without=keepPresenter(structuredClone(layout),t)
 assert.deepEqual(without.map(s=>s.scene),['rv-h-question','rv-h-contrast','rv-h-receipt','rv-h-pause'])
 assert.deepEqual(without[0].data,[['钱呢？']])
 const placed=insertMedia(layout,lib.broll,true,true)
 assert.equal(placed.hits.length,2)
 const speakers=keepPresenter(placed.shots,t)
 assert.deepEqual(speakers.map(s=>s.scene),lesson.shots.map(s=>s.scene))
 assert.deepEqual(speakers.map(s=>s.start),lesson.shots.map(s=>s.start))
 assert.equal(speakers[0].expand,true)
 assert.equal(speakers[2].title,'账期假设')
 assert.deepEqual(speakers[2].cues,[.1,.4])
 assert.equal(speakers[2].resultAt,.7134)
 assert.deepEqual(R.validate(speakers[2]),['还款在先','60天'])
 assert.equal(speakers[2].hero,true)
 assert.equal(speakers.filter(p=>p.hero).length,1)
})
test('a following action requires an explicit adjacency opt-in and may never replace a calculation',()=>{
 const t={duration:13+1/6,beats:parseSrt(lesson.srtText)}
 const rows=selectShots(t,true,presenterSections(t)),rules=structuredClone(lib.broll)
 delete rules[1].allowAdjacent
 assert.equal(insertMedia(rows,rules,true,true).hits.length,1)
 rules[1].allowAdjacent='yes'
 assert.throws(()=>insertMedia(rows,rules,true,true),/allowAdjacent/)
 rules[1].allowAdjacent=true
 rules.push({clip:'fork',when:'第90天',allowAdjacent:true})
 const placements=insertMedia(rows,rules,true,true)
 assert.equal(placements.shots[2].scene,'rv-h-receipt')
 assert.equal(placements.hits.length,2)
})
test('spoken date examples require complementary actions, an explicit interval and exact arithmetic',()=>{
 const pick=(text,doubt=[],warnings=[])=>presenterSections(timeline([text],[0,7]),doubt,warnings)
 const example='假设第三十天还款，第九十天才回款，中间差了六十天。'
 const rows=pick(example)
 assert.equal(rows[0].shot.scene,'rv-h-receipt')
 assert.equal(pick(example,[{at:4.2}])[0].shot.scene,'rv-h-pause')
 const warnings=[]
 const mismatch=pick(example.replace('六十天','五十天'),[],warnings)
 assert.equal(mismatch[0].shot.scene,'rv-h-pause')
 assert.match(warnings[0],/不一致/)
 for(const line of [example.replace('还款','收款'),example.replace('九十','约九十'),example.replace('。','？'),'并非'+example,'第30天还款第90天回款','第一家公司第30天还款，另一家第90天收款，差了60天'])assert.equal(pick(line).length,0,line)
 const two=timeline(['第90天回款','第30天还款','两者相差60天'],[0,2,4,6])
 assert.deepEqual(presenterSections(two)[0].shot.data,[['回款',90,'还款',30]])
})

test('the presenter push uses one continuous source clock in the paper, the zoom and the full-frame shot',()=>{
 const env={ctx:{d:3},speaker,frameAt:(id,n)=>id+'-'+n+'.jpg'}
 for(const id of ['label','inset']){
  const p=sample(id);p.expand=true;p.cues=id==='label'?[.477,.6]:[.13,.47]
  p.data[0][0]={clip:'parcel',zoom:1.58,x:.07,y:1}
  for(const u of [.11,.32,.39,.5,.8,.32]){
   const f=R.render(p,u,env)
   assert.equal(f.includes('live.jpg'),u<.47)
   assert.deepEqual(f.match(/parcel-\d+\.jpg/g),['parcel-'+Math.floor(90*u+1e-6)+'.jpg'])
   assert.doesNotMatch(f,/NaN|undefined|Infinity/)
  }
  assert.throws(()=>R.validate({...p,expand:'false'}),/布尔值/)
  assert.doesNotMatch(R.render(p,.3,{...env,speaker:null}),/live\.jpg/)
  assert.match(R.render(p,.29,{...env,speaker:null}),/parcel-26\.jpg/)
 }
})
