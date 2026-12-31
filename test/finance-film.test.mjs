import test from 'node:test'
import assert from 'node:assert/strict'
import {R,detail} from '../scripts/components.mjs'
import {compile,editable} from '../scripts/production.mjs'
import {expand} from '../scripts/formats.mjs'
const shot=(id,data)=>({...structuredClone(R.catalog['rv-h-'+id].example),...data?{data}:null})
const calc=(id,data)=>R.validate(shot(id,data))[1]
const list=Object.values(R.catalog).filter(d=>d.composition?.finance&&!d.composition.advanced)
const params=id=>structuredClone(detail(id,'formats').example.values)
test('the ten real-material calculations use the same formula in the catalog, inspector and render',()=>{
 assert.equal(list.length,10)
 const expected={tickets:'−6元',channel:'60% / 40%',filmledger:'30元',filmline:'59台',turntime:'15天',shelf:'220元',
  burn:'4个完整月',race:'15% / −4%',crossbill:'27元 / 35元',storeday:'5,760元'}
 for(const {example:p,composition:{id}} of list){
  assert.equal(R.validate(p)[1],expected[id],id)
  assert.equal(R.compositionCues(p)[2],p.thirdAt)
  assert.equal(R.events(p)[1][1],p.thirdAt)
  for(const u of [0,.07,.31,.67,.847,.993]){
   const html=R.render(p,u)
   assert.doesNotMatch(html,/NaN|undefined|Infinity/)
   assert.equal(R.render(p,u),html)
  }
 }
})
test('the final figure, final photo and second rate do not leak into an earlier spoken beat',()=>{
 const table={tickets:'少付 6元',channel:'60%',filmledger:'30元',filmline:'>59<',turntime:'15天',shelf:'259元',burn:'可用整月数',
  race:'+15%',crossbill:'35元',storeday:'5,760元'}
 for(const [id,needle] of Object.entries(table)){
  const p={...shot(id),thirdAt:.74}
  assert.equal(R.render(p,.735).includes(needle),false,id+' early')
  assert.equal(R.render(p,.858).includes(needle),true,id+' late')
  assert.throws(()=>R.validate({...p,thirdAt:p.cues[1]}),/之后/)
 }
 const p=shot('shelf')
 p.data[2][0]={clip:'last'}
 const frames=[]
 const options={ctx:{d:6},frameAt:(key,i)=>{frames.push([key,i]);return 'frame.jpg'}}
 R.render(p,p.thirdAt-.01,options)
 assert.deepEqual(frames,[])
 R.render(p,p.thirdAt+.2,options)
 assert.deepEqual(frames,[['last',36]])
})
test('two labeled media sources, prices and discounts conserve cash, including returns below zero',()=>{
 assert.equal(calc('tickets',[['街景','原价',8.3],['萃取','新价',9.9]]),'+1.6元')
 assert.equal(calc('tickets',[['街景','一月',5],['萃取','二月',5]]),'0元')
 assert.equal(calc('crossbill',[['街景','卡片',1.2,.2,.1]]),'0.9元 / 1元')
 assert.equal(calc('crossbill',[['街景','卡片',1.2,.2,1]]),'0元 / 1元')
 assert.equal(calc('filmledger',[['仓库',9.1,8,2.4]]),'−1.3元')
 assert.equal(calc('storeday',[['仓库','萃取',505,'杯',11.9]]),'6,009.5元')
 assert.throws(()=>calc('storeday',[['仓库','街景',1.5,'件',10]]),/整数/)
 assert.throws(()=>calc('crossbill',[['街景','卡片',15,14,2]]),/超过标价/)
 assert.throws(()=>calc('filmledger',[['仓库',12,-2,1]]),/精度/)
 assert.throws(()=>R.validate({...shot('burn'),unit:'%'}),/单位/)
})
test('shares use one total, growth uses each prior period and a flat or negative series remains drawable',()=>{
 assert.equal(calc('channel',[['工厂','甲',1],['仓库','乙',2]]),'33.33% / 66.67%')
 assert.equal(calc('channel',[['工厂','甲',0],['仓库','乙',2]]),'0% / 100%')
 assert.throws(()=>calc('channel',[['工厂','甲',0],['仓库','乙',0]]),/为零/)
 assert.throws(()=>calc('channel',[['工厂','甲',2],['仓库','甲 ',1]]),/区分/)
 assert.equal(calc('race',[['仓库','甲',50,54],['码头','乙',100,96]]),'8% / −4%')
 assert.throws(()=>calc('race',[['仓库','甲',0,1],['码头','乙',1,1]]),/零基数/)
 for(const values of [[0,0,0],[-8,-8,-8],[-17,51,-32]]){
  const [a,b,c]=values
  const p=shot('filmline',[['仓库','收支','一',a,'二',b,'三',c]])
  assert.doesNotMatch(R.render(p,.84),/NaN|Infinity/)
 }
})
test('elapsed time handles leap days, dates in order and whole periods without division artifacts',()=>{
 const date=(first,second)=>calc('turntime',[['工厂','开始',first],['街景','结束',second]])
 assert.equal(date('2024-02-28','2024-03-01'),'2天')
 assert.equal(date('2024-12-30','2025-01-02'),'3天')
 assert.equal(date('2025-05-10','2025-05-10'),'0天')
 assert.throws(()=>date('2025-02-29','2025-03-01'),/有效/)
 assert.throws(()=>date('2025-04-29','2025-01-01'),/先后/)
 assert.equal(calc('burn',[['仓库',.3,.1]]),'3个完整月')
 assert.equal(calc('burn',[['仓库',1.2,2]]),'0个完整月')
 assert.throws(()=>calc('burn',[['仓库',5,0]]),/大于零/)
})
test('replacing shared values or footage in a linked package updates derived scenes and preserves saved jobs',async()=>{
 const run=(id,patch)=>expand(id,{...params(id),...patch})
 const cup=run('h-cupday',{门店素材:'工厂',甲销量:15,乙销量:25,实收单价:6.5})
 assert.deepEqual(cup[2].data,[['工厂','萃取',40,'杯',6.5]])
 assert.equal(R.validate(cup[2])[1],'260元')
 assert.equal(R.validate(cup[0])[1],'37.5% / 62.5%')
 const bills=run('h-voucher',{标价:50,平台补贴:10,商家优惠:5,扣点百分数:10})
 assert.equal(R.validate(bills[0])[1],'35元 / 45元')
 assert.deepEqual(bills[2].data[0].slice(1),[40.5,11,4])
 const dates=run('h-cycle',{发货日:'2026-05-29'})
 assert.equal(R.validate(dates[0])[1],'25天')
 assert.equal(R.validate(dates[2])[1],'10天')
 assert.equal(dates[3].data[1][1],'2026-05-29')
 const series=run('h-trendpair',{甲素材:'萃取',甲三期:96})
 assert.equal(series[0].data[0][0],'萃取')
 assert.equal(R.validate(series[3])[1],'20% / −4%')
 const job={format:'h-cashperiod',values:{...params('h-cashperiod'),月收款:126,月付款:166}}
 const first=await compile(job),next=await compile(editable(first,job))
 assert.equal(R.validate(first.shots[3])[1],'7个完整月')
 assert.deepEqual(first.shots.map(p=>p.data),next.shots.map(p=>p.data))
 await assert.rejects(compile({...job,values:{...job.values,月付款:126}}),/大于零/)
})
