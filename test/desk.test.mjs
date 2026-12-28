import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {example,expand,compile,detail,catalog} from '../agent.mjs'
import {R} from '../scripts/components.mjs'
import {cue} from '../scripts/timing.mjs'
import {buildLibrary,insertMedia} from '../scripts/materials.mjs'
import {presenterSections,keepPresenter,onCamera} from '../scripts/presenter.mjs'
import {selectShots} from '../scripts/director.mjs'
const shot=(key,data,props={})=>({...example('rv-h-'+key),...data?{data} :{},...props})
const result=(key,row,props)=>R.validate(shot(key,[row],props))
const ctx={d:5},env={ctx,frameAt:(id,f)=>id+'_'+f+'.jpg'}
function movies(key){
 const p=shot(key,null,{cues:[.2,.6]})
 for(const [i,row] of p.data.entries()){
  for(const [j,col] of R.catalog[p.scene].columns.entries()){
   if(col.startsWith('%'))row[j]={clip:'ref'+i+j}
  }
 }
 return p
}
test('AI and finance searches find the right recipes without matching the middle of words',()=>{
 assert.equal(catalog('scenes','AI',1)[0].id,'rv-h-usage')
 assert.equal(catalog('formats','AI',1)[0].id,'h-tokens')
 assert.ok(catalog('scenes','抽成',6).some(x=>x.id==='rv-h-commission'))
 assert.ok(!catalog('scenes','AI').some(x=>x.id==='rv-chain'))
})
test('all 24 new presenter scenes are deterministic, support three themes and keep notes private',()=>{
 const list=Object.entries(R.catalog).filter(([,d])=>d.desk)
 assert.equal(list.length,24)
 assert.equal(list.filter(([,d])=>d.media).length,11)
 for(const [id,d] of list){
  assert.equal(detail(id).label,d.label)
  for(const theme of ['gold','jade','blue']){
   const p={...structuredClone(d.example),theme,source:'私有笔记'}
   const render=u=>R.render(p,u,env)
   const last=render(.81)
   for(const t of [0,.09,.23,.45,.47,.518,.64,.89,1]){
    const html=render(t)
    assert.doesNotMatch(html,/NaN|Infinity|undefined|私有笔记|示意画面|来源：|(?:width|height|font-size):-\d/,id+' '+t)
   }
   assert.equal(last,render(.81))
  }
 }
})
test('loupe tracks the exact same decoded frame as the underlying movie, including loop boundaries and seeks',()=>{
 const p=movies('loupe')
 p.data[0][0]={clip:'ref00',speed:1.5,offset:.6,end:'loop'}
 const f=x=>R.render(p,x,{...env,lengthOf:()=>60}).match(/ref00_\d+\.jpg/g)
 assert.deepEqual(f(.8),['ref00_18.jpg','ref00_18.jpg'])
 f(.3)
 assert.deepEqual(f(.8),['ref00_18.jpg','ref00_18.jpg'])
 assert.throws(()=>result('loupe',['仓库',.8,.41,2]),/圆心/)
 assert.throws(()=>result('loupe',['仓库',.56,.56,2]),/圆心/)
 assert.throws(()=>result('pricetag',['仓库',15,14,.46,.6]),/价签/)
})
test('simultaneous comparison and sequential prints use different movie clocks',()=>{
 const frames=key=>R.render(movies(key),.8,env).match(/ref\d+_\d+\.jpg/g)
 assert.deepEqual(frames('wipe'),['ref00_120.jpg','ref02_120.jpg'])
 assert.deepEqual(frames('contact'),['ref00_120.jpg','ref02_30.jpg'])
 assert.deepEqual(frames('strip'),['ref00_120.jpg','ref10_90.jpg','ref20_30.jpg'])
 assert.deepEqual(frames('filepair'),['ref00_120.jpg','ref10_30.jpg'])
 assert.doesNotMatch(R.render(movies('strip'),.19,env),/ref10|ref20/)
 assert.doesNotMatch(R.render(movies('contact'),.54,env),/ref02/)
 assert.throws(()=>result('wipe',['工厂','甲','仓库','乙',.78]),/分界/)
})
test('original document uses full-page coordinates with separate checks for both documents',()=>{
 const pair=movies('filepair')
 const html=R.render(pair,.86,env)
 const centres=[...html.matchAll(/translateY\(calc\([\d.]+px - ([\d.]+)%/g)].map(m=>+Number(m[1]).toFixed(5))
 assert.deepEqual(centres,[54.3,64.2])
 pair.data[1][3]=.79
 assert.throws(()=>R.validate(pair),/高亮/)
 assert.throws(()=>result('quote',[{clip:'report',zoom:1.5},.55,.2,.9,'上升']),/原图/)
 assert.throws(()=>result('proof',['街景',{clip:'report'},.5,.39,.4]),/高亮/)
 assert.throws(()=>result('quote',[{clip:'report'},1.1,.28,.45,'标题']),/高亮/)
})
test('pricing and one order fee protect sign, rate, units and contributions under losses',()=>{
 assert.deepEqual(result('pricetag',['萃取',20,16,.08,.45]),['价差','−4元'])
 assert.deepEqual(result('commission',[80,12.5]),['扣佣后','70元'])
 assert.deepEqual(result('commission',[80,100]),['扣佣后','0元'])
 assert.deepEqual(result('commission',[80,0]),['扣佣后','80元'])
 assert.deepEqual(result('waterfall',[12,'进货',7,'履约',3,'佣金',5]),['单位贡献','−3元'])
 const q=shot('waterfall',[[12,'进货',7,'履约',3,'佣金',5]])
 assert.doesNotMatch(R.render(q,.96,env),/width:-|净利润/)
 assert.throws(()=>result('waterfall',[25,'商品',6,'佣金',1,'佣金',2]),/不同/)
 for(const b of [-1,101,.12345])assert.throws(()=>result('commission',[11,b]))
 for(const unit of ['%','天','百分点'])assert.throws(()=>result('commission',[99,9],{unit}))
 assert.throws(()=>result('commission',[-1,9]))
})
test('break-even uses integer decimal steps and a ceiling, never invents a sale count',()=>{
 const f=(a,b,c)=>result('breakeven',[a,b,c,'件'])
 assert.deepEqual(f(.3,.2,.3),['至少售出','3件'])
 assert.deepEqual(f(19,12,2400),['至少售出','343件'])
 assert.deepEqual(f(15,15,20),['单位贡献非正','无法覆盖'])
 assert.deepEqual(f(2,5,0),['无固定成本','无须摊销'])
 assert.deepEqual(f(8,0,0),['至少售出','0件'])
 assert.throws(()=>f(1,0,-10))
 assert.throws(()=>f(.0001,0,99999999))
})
test('financial comparison distinguishes percentage change, percentage points and basis points',()=>{
 assert.deepEqual(result('target',[114,100]),['完成率','114%'])
 assert.deepEqual(result('target',[1,100000]),['完成率','不足0.01%'])
 assert.throws(()=>result('target',[5,0]),/计划值/)
 assert.deepEqual(result('yoy',['去年',80,'今年',100]),['相对变动','+25%'])
 assert.deepEqual(result('yoy',['去年',-5,'今年',-3]),['两期差额','+2亿元'])
 assert.deepEqual(result('yoy',['去年',0,'今年',-18]),['两期差额','−18亿元'])
 assert.throws(()=>result('yoy',['去年',80,'去年',100]),/期间/)
 assert.deepEqual(result('coverage',[62,90]),['尚未覆盖','28万元'])
 assert.deepEqual(result('coverage',[20,20]),['恰好覆盖','0万元'])
 assert.deepEqual(result('coverage',[100,90]),['覆盖后余量','10万元'])
 assert.deepEqual(result('interest',[100,3.5,3.1]),['全年利息差','−0.4万元'])
 assert.match(R.render(shot('interest'),.88,env),/−40 个基点/)
 assert.deepEqual(result('interest',[.0001,3.5,3.5001]),['全年利息差','增加不足0.0001万元'])
})
test('token prices are per million, preserve small charges and guard integer counts',()=>{
 assert.deepEqual(result('usage',[80000,12000,2.5,10]),['合计','0.32元'])
 assert.deepEqual(result('usage',[1,0,.25,0]),['合计','不足0.0001元'])
 assert.deepEqual(result('usage',[0,0,.01,0]),['合计','0元'])
 for(const n of [1.5,-1,1000000001])assert.throws(()=>result('usage',[n,1,2,3]),/token/)
})
test('four reusable presenter formats recompute a single set of terms without double charging',async()=>{
 const build=(id,extra)=>expand(id,{...detail(id,'formats').example.values,...extra})
 const order=build('h-order',{单价:50,抽佣率:20,原料:12,履约:3})
 assert.deepEqual(R.validate(order[1]),['扣佣后','40元'])
 assert.deepEqual(R.validate(order[2]),['单位贡献','25元'])
 assert.throws(()=>build('h-order',{单价:.01,抽佣率:1.33}),/四位/)
 const store=build('h-store',{现价:18,单位变动成本:7,固定成本:202})
 assert.deepEqual(R.validate(store[2]),['至少售出','19杯'])
 const report=build('h-report',{前值:20,本值:19})
 assert.deepEqual(R.validate(report[1]),['相对变动','−5%'])
 assert.deepEqual(R.validate(build('h-tokens',{调用次数:200})[2]),['合计','64元'])
 assert.throws(()=>build('h-tokens',{调用次数:.9}))
 for(const id of ['h-order','h-store','h-report','h-tokens']){
  const p=await compile(detail(id,'formats').example)
  assert.ok(p.shots.length>=3)
 }
})
const speakerText=(lines,seconds=2.5,doubt=[])=>{
 const time={beats:lines.map((text,i)=>cue(text,i*seconds,(i+1)*seconds,i)),duration:seconds*lines.length}
 return keepPresenter(selectShots(time,true,presenterSections(time,doubt)),time,doubt)
}
test('automatic arithmetic can span separate subtitle cues and prefers the strongest calculation',()=>{
 const shots=speakerText(['订单金额是八十元','平台抽佣百分之十二点五。','可动用资金62万元','本月到期90万元。','每杯售价16元','单位变动成本8元','每天固定成本2400元。'])
 assert.deepEqual(shots.map(x=>x.scene),['rv-h-commission','rv-h-coverage','rv-h-breakeven'])
 assert.deepEqual(shots.map(x=>R.validate(x)[1]),['70元','28万元','300杯'])
 assert.deepEqual(shots.map(x=>x.start),[undefined,'@b03','@b05'])
 assert.deepEqual(shots.filter(x=>x.hero).map(x=>x.scene),['rv-h-breakeven'])
 const p=shots[2]
 assert.equal(p.priceFirst,true)
 assert.doesNotMatch(R.render(p,.09),/2,400元|变动成本|300杯/)
 assert.match(R.render(p,.47),/变动成本/)
 assert.doesNotMatch(R.render(p,.47),/2,400元|300杯/)
 assert.match(R.render(p,.77),/2,400元/)
 assert.doesNotMatch(R.render(p,.77),/300杯/)
 assert.match(R.render(p,.94),/300杯/)
 assert.equal(R.events(p).at(-1)[1],p.resultAt)
 assert.throws(()=>R.events({...p,_audio:[],resultAt:.1}),/第二个/)
 assert.equal(speakerText(['全年计划交付100家，实际交付86家。'],4)[0].scene,'rv-h-target')
 assert.equal(speakerText(['固定本金100万元，年利率从3.5%降到3.1%，按一年单利计算。'],6)[0].scene,'rv-h-interest')
})
test('timed price-first quantity survives production normalization and editing',async()=>{
 const [p]=speakerText(['每杯售价16元','单位变动成本8元','每天固定成本2400元。'])
 const out=await compile({schema:'vertical/1',shots:[{...p,seconds:7.5}],sound:'auto'})
 assert.ok(out.shots[0].priceFirst)
 assert.equal(out.shots[0].resultAt,p.resultAt)
 assert.ok(Math.abs(out.shots[0]._audio.at(-1)[1]-p.resultAt)<.00001)
})
test('estimates, unsupported conditions, incompatible units and uncertainty keep the presenter',()=>{
 for(const s of ['如果一单80元，平台抽佣12%。','可动用资金62万元，本月到期90美元。','计划交付8家，实际交付10台。',
 '固定本金100万元，年利率从3%升到2.9%，按一年单利计算。','固定本金100万元，年利率从3%降到2.8%。','一单80元，平台抽佣112%。',
 '可动用资金预计62万元，本月到期90万元。','每杯售价8元，每件变动成本4元，每天固定成本300元。']){
  const p=onCamera({scene:'rv-rest',says:s},[cue(s,0,6,0)],0,6)
  assert.equal(p.scene,'rv-h-pause',s)
 }
 assert.equal(speakerText(['一单80元，平台抽佣12%。'],4,[{at:2}])[0].scene,'rv-h-pause')
 assert.ok(speakerText(['这并不是','一单80元，平台抽佣12%。'],4).every(x=>x.scene!=='rv-h-commission'))
 assert.equal(speakerText(['一单80元，平台抽佣12%。'],1.4)[0].scene,'rv-h-pause')
})
function mediaFolder(t,names){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'finance-library-'))
 t.after(()=>fs.rmSync(dir,{force:true,recursive:true}))
 for(const name of names)fs.writeFileSync(path.join(dir,name),'')
 return dir
}
test('folder tags form ordered photo and film groups with only the topic as a keyword',t=>{
 const folder=mediaFolder(t,['【对照】建厂_02_改造后.mp4','【对照】建厂_01_改造前.jpg','【双照】产地_01_中部.png','【双照】产地_02_西部.mp4',
 '【三联】咖啡_03_出杯.jpg','【三联】咖啡_01_采摘.mp4','【三联】咖啡_02_烘焙.mp4','【放大45-38】发货单.mp4'])
 const {broll}=buildLibrary(folder)
 assert.equal(broll.length,4)
 const add=(s,host=true)=>insertMedia([{scene:'rv-rest',says:s}],broll,host,true).shots[0]
 assert.equal(add('改造后').scene,'rv-rest')
 assert.equal(add('建厂').scene,'rv-h-wipe')
 assert.equal(add('建厂').data[0][1],'改造前')
 assert.equal(add('产地').scene,'rv-h-contact')
 assert.equal(add('产地',false).scene,'rv-h-wipe')
 assert.deepEqual(add('发货单').data[0].slice(1),[.45,.38,1.9])
 assert.deepEqual(add('咖啡').data.map(row=>row[1]),['采摘','烘焙','出杯'])
 for(const {shot} of broll)R.validate(shot)
})
test('a named document excerpt only matches the subject, never its highlighted claim',t=>{
 const dir=mediaFolder(t,['【摘录54.3-9.8-49】毛利率_变动2.4个百分点.png'])
 const {broll}=buildLibrary(dir)
 assert.deepEqual(broll[0].when,['毛利率'])
 assert.equal(broll[0].shot.scene,'rv-h-quote')
 assert.deepEqual(broll[0].shot.data[0].slice(1),[.543,.098,.49,'变动2.4个百分点'])
 const broken=mediaFolder(t,['【摘录54.3-50-10】毛利率_增长.png'])
 assert.throws(()=>buildLibrary(broken),/高亮/)
})
test('incomplete libraries and bad coordinates give actionable errors instead of guessing',t=>{
 for(const names of [['【双照】甲_02_去年.png'],['【对照】甲_01_去年.mp4','【对照】甲_01_今年.mp4'],['【三联】主题.mp4'],['【放大90-42】甲.jpg']]){
  assert.throws(()=>buildLibrary(mediaFolder(t,names)),/同一主题|序号重复|命名|圆心/)
 }
})
test('preview subtitle phrases do not start in the middle of a price or token usage',()=>{
 const fn=globalThis.ReelCaptions.phraseAt
 const line='订单八十元，平台按百分之十二点五收佣'
 assert.equal(fn(line,.8),'平台按百分之十二点五收佣')
 assert.equal(fn('本季回款达到12,450.50万元，现金流能覆盖吗？',.1),'本季回款达到12,450.50万元')
 assert.equal(fn('一单80元，抽佣12.5%',.2),'一单80元，抽佣12.5%')
 assert.equal(fn('',0),'')
})
