import test from 'node:test'
import assert from 'node:assert/strict'
import {example,compile,detail,expand} from '../agent.mjs'
import {R} from '../scripts/components.mjs'
import {cue} from '../scripts/timing.mjs'
import {keepPresenter,presenterSections,onCamera} from '../scripts/presenter.mjs'
import {selectShots} from '../scripts/director.mjs'
const shot=(key,data,props={})=>({...example('rv-h-'+key),...(data?{data}:{}),...props})
const result=(key,row,props)=>R.validate(shot(key,[row],props))
const env={ctx:{d:4},frameAt:(name,n)=>name+'_'+n+'.jpg'}
const stream={clip:'sample'}
const track=[stream,'首批货物',.12,.59,.34,.39,.88,.45]

test('three anchors are in the delivered 9:16 frame, independent of the direction of seeking',()=>{
 const p=shot('track',[track])
 assert.equal(R.validate(p),null)
 const before=R.render(p,.74,env)
 for(const [u,point] of [[0,[.12,.59]],[.25,[.23,.49]],[.5,[.34,.39]],[.75,[.61,.42]],[1,[.88,.45]],[-.3,[.12,.59]]]){
  assert.deepEqual(R.followPoint(track,u),point)
  assert.doesNotMatch(R.render(p,Math.max(0,u),env),/NaN|Infinity|undefined/)
 }
 assert.match(before,/sample_88\.jpg/)
 assert.equal(R.render(p,.74,env),before)
 for(const i of [2,3,4,5,6,7])assert.throws(()=>result('track',track.with(i,.94)),/实物引线/)
})
test('one document follows two independently selected lines while the movie source is frozen',()=>{
 const p=shot('clause')
 const row=p.data[0]
 row[0]=stream
 const image=u=>R.render(p,u,env)
 assert.match(image(.31),/sample_0\.jpg/)
 assert.match(image(.91),/sample_0\.jpg/)
 assert.match(image(.31),/54\.3\d*%/)
 assert.match(image(.91),/64\.2\d*%/)
 row[0]={...stream,freeze:1.3}
 assert.match(image(.32),/sample_39\.jpg/)
 assert.match(image(.86),/sample_39\.jpg/)
 for(const i of [3,7])assert.throws(()=>result('clause',row.with(i,.93)),/高亮/)
 assert.throws(()=>result('clause',[...row.slice(0,6),...row.slice(2,5)]),/完全相同/)
 assert.throws(()=>result('clause',row.with(0,{...stream,zoom:2})),/原图/)
})
test('delivery progress and unfilled orders do not infer cash or recognized sales',()=>{
 assert.deepEqual(result('fulfill',[stream,100,64]),['待交付','36台'])
 assert.deepEqual(result('fulfill',[stream,64,64]),['待交付','0台'])
 assert.throws(()=>result('fulfill',[stream,0,0]),/约定交付/)
 assert.throws(()=>result('fulfill',[stream,64,65]),/约定交付/)
 assert.deepEqual(result('backlog',[90,60,10,40]),['期末在手','100台'])
 assert.deepEqual(result('backlog',[.1,.2,.3,0],{unit:'万元'}),['期末在手','0万元'])
 assert.throws(()=>result('backlog',[1,2,3,4]),/可用订单/)
 assert.throws(()=>result('backlog',[9,-1,0,0]))
})
test('three scheduled payments always match the face value at the supported precision',()=>{
 assert.deepEqual(R.contractPayments(100,30,50),[[30,30],[50,50],[20,20]])
 assert.deepEqual(R.contractPayments(120,12.5,87.5),[[12.5,15],[87.5,105],[0,0]])
 assert.deepEqual(result('installments',[100,33.3333,33.3333]),['尾款','33.3334万元'])
 assert.throws(()=>result('installments',[.01,1.33,15]),/四位小数/)
 assert.throws(()=>result('installments',[15,60.0001,40]),/合计/)
 assert.throws(()=>result('installments',[0,30,30]),/须为正/)
 assert.throws(()=>result('installments',[15,-1,30]),/百分数/)
 assert.throws(()=>result('installments',[15,10,30],{unit:'家'}),/金额单位/)
 for(const n of [1,13,19,57,1500,99999999])for(const f of [0,7,28,50]){
  const steps=R.contractPayments(n,f,50)
  assert.equal(steps.reduce((sum,r)=>sum+Math.round(r[1]*1e4),0),n*1e4)
 }
})
test('calendar gaps allow day zero, cross leap days and include the year when needed',()=>{
 const rows=[['签约','2023-12-31'],['交付','2024-02-28'],['尾款','2024-03-01']]
 const p=shot('milestones',rows)
 assert.deepEqual(R.deliveryDays(rows),[59,2])
 assert.deepEqual(R.validate(p),['交付到尾款','2天'])
 assert.match(R.render(p,.97,env),/2024\.02\.28/)
 rows[2][1]='2024-02-28'
 assert.deepEqual(R.deliveryDays(rows),[59,0])
 rows[2][1]='2024-02-27'
 assert.throws(()=>R.validate(p),/时间先后/)
 rows[2][1]='2025-02-29'
 assert.throws(()=>R.validate(p))
 rows[2]=['交付','2024-03-01']
 assert.throws(()=>R.validate(p),/不同的名称/)
})
test('subscription cost never implies the unused period can be refunded',()=>{
 assert.deepEqual(result('prepaid',[1200,12,3]),['平均每月','100元'])
 assert.deepEqual(result('prepaid',[100,3,0]),['平均每月','约33.3333元'])
 assert.deepEqual(result('prepaid',[.0001,1200,52]),['平均每月','不足0.0001元'])
 const last=R.render(shot('prepaid',[[130,10,10]]),.95,env)
 assert.match(last,/剩 0 个月/)
 assert.doesNotMatch(last,/退款|可退|收入/)
 for(const row of [[5,0,0],[5,2,3],[5,2,1.5],[5,1201,71]])assert.throws(()=>result('prepaid',row),/月/)
})
test('new accounts cannot change renewal rate, and a customer count must be integral',()=>{
 for(const extra of [0,1,1000])assert.deepEqual(result('renewal',[100,82,extra]),['续约率','82%'])
 assert.deepEqual(result('renewal',[1000000,1,0]),['续约率','不足0.01%'])
 for(const row of [[0,0,1],[1,2,3],[6,3,1.7],[7,-1,3]])assert.throws(()=>result('renewal',row),/客户数量/)
 for(const unit of ['万元','欧元','USD','单'])assert.throws(()=>result('renewal',[100,82,0],{unit}),/客户数量/)
})
test('a linked job uses one set of terms for all shots and the three new recipes compile',async()=>{
 const build=(id,values)=>expand(id,{...detail(id,'formats').example.values,...values})
 const validate=(id,values)=>compile({...detail(id,'formats').example,values:{...detail(id,'formats').example.values,...values}})
 const contract=build('h-contract',{合同总额:200,首款比例:40,进度款比例:20,交付日:'2025-03-20'})
 assert.deepEqual(R.validate(contract[1]),['尾款','80万元'])
 assert.equal(R.validate(contract[2])[1],'13天')
 await assert.rejects(validate('h-contract',{首款比例:51}),/合计/)
 const cohort=build('h-cohort',{本期到期:50,到期中续约:40,本期另有新签:150,单户预付:600})
 assert.deepEqual(R.validate(cohort[1]),['续约率','80%'])
 assert.deepEqual(R.validate(cohort.at(-1)),['平均每月','50元'])
 await assert.rejects(validate('h-cohort',{本期到期:60}),/客户数量/)
 for(const id of ['h-contract','h-cohort','h-shipment','h-subscriber','h-stages']){
  const job=await compile(detail(id,['h-contract','h-cohort'].includes(id)?'formats':'recipes').example)
  assert.ok(job.shots.length>=3)
 }
})
const spoken=(words,span=2,doubt=[])=>{
 const time={beats:words.map((s,i)=>cue(s,i*span,(i+1)*span,i)),duration:words.length*span}
 return keepPresenter(selectShots(time,true,presenterSections(time,doubt)),time,doubt)
}
const lines=[
 ['合同总额100万元，首款30%，进度款50%。','installments','20万元'],
 ['预付1200元，服务期12个月，已用3个月。','prepaid','100元'],
 ['本期到期100家，其中82家续约，另有24家新签。','renewal','82%'],
 ['期初在手订单90台，本期新增60台，取消10台，完成40台。','backlog','100台']
]
test('automatic narration handles whole sentences and independent subtitle beats',()=>{
 for(const [s,key,value] of lines){
  for(const p of [spoken([s],6),spoken(s.split('，'))]){
   assert.equal(p.length,1)
   assert.equal(p[0].scene,'rv-h-'+key)
   assert.equal(R.validate(p[0])[1],value)
   assert.ok(p[0].cues[1]>p[0].cues[0])
  }
 }
})
test('the director rejects inconsistent units, impossibilities, estimates and uncertain transcripts',()=>{
 for(const s of ['合同总额100万元，首款71%，进度款50%。','预付1200元，服务期12个月，已用13个月。','本期到期100家，其中82户续约，另有24家新签。','本期到期100家，其中约82家续约，另有24家新签。','期初在手订单9台，新增60台，取消10台，完成40件。']){
  const p=onCamera({scene:'rv-rest',says:s},[cue(s,0,6,0)],0,6)
  assert.equal(p.scene,'rv-h-pause',s)
 }
 for(const [s,key] of lines){
  assert.notEqual(spoken([s],6,[{at:1.8}])[0].scene,'rv-h-'+key)
  assert.notEqual(spoken([s],1.8)[0].scene,'rv-h-'+key)
 }
})
