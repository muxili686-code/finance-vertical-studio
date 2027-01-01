import test from 'node:test'
import assert from 'node:assert/strict'
import {R,detail,catalog} from '../scripts/components.mjs'
import {compile,inspect,editable,summary} from '../scripts/production.mjs'
import {expand} from '../scripts/formats.mjs'
import {clipSeconds} from '../scripts/composition.mjs'
import {reserveFinance} from '../scripts/analysis-fit.mjs'

const defs=Object.values(R.catalog).filter(d=>d.analysis)
const get=id=>structuredClone(R.catalog['rv-h-'+id].example)
const change=(id,values)=>{
 const p=get(id),d=R.catalog[p.scene]
 p.data[0].splice(d.composition.slots,values.length,...values)
 return p
}
const result=(id,...values)=>R.validate(change(id,values))[1]
const stamp=s=>new Date(Math.round(s*1000)).toISOString().slice(11,23).replace('.',',')
const srt=(lines,d=6.6)=>lines.map((line,i)=>(i+1)+'\n'+stamp(d*i)+' --> '+stamp(d*(i+1))+'\n'+line).join('\n\n')
test('calendar years stay ungrouped in cards, spoken readings and the agent summary',async()=>{
 const scene='story-tenure'
 const p=change(scene,[1998,2026])
 const read=R.analysisRead(p)
 assert.deepEqual(read.facts.map(v=>v.text),['1998年','2026年'])
 assert.equal(read.result.text,'28年')
 assert.ok(!/1,998|2,026/.test(R.render(p,.92,{transparent:true})))
 const record=detail('rv-h-'+scene,'scenes')
 assert.deepEqual(record.reading.facts.map(v=>v.text),['2013年','2025年'])
 const named=R.namedAnalysis(p)
 const job=await compile(named)
 assert.deepEqual(summary(job).shots[0].reading.facts.map(v=>v.text),['1998年','2026年'])
 assert.equal(R.analysisRead(change('report-gross',[12000,6000])).facts[0].text,'12,000万元')
 assert.equal(R.analysisRead(change(scene,[1000,9999])).result.text,'8,999年')
 assert.throws(()=>R.validate(change(scene,[2026,2025])),/年份/)
 assert.throws(()=>R.validate(change(scene,[996,2025])),/年份/)
})
const expected={
 biz:'60% 12.5% 55% 30元 40元 3.75个月 30% 9% 12元 110% 80% 70% +40% 9.1万元 89家',
 report:'35% 13% −2.3个百分点 108万元 10% 205万元 2.3亿元 70% 2亿元 24亿元 1.9倍 1.2倍 40天 60天 25天 5倍 0.8元 19.2% +20% +20%',
 deal:'10亿元 20% 32% 21% 71.4286% 10% +30% 60% 6亿元 780股 88亿元 5,760万股 5,740万元 15% 480万元',
 macro:'+65亿美元 −34亿元 360万元 +20万元 106.6667 −25基点 −30基点 +1.9608% +2% +1.4个百分点 120 +80亿元 60% 6个月 +140亿元',
 market:'208亿元 13倍 1.6倍 2倍 3% 37.5% +0.8% +12% 17% 25% 12% 10% +5个百分点 +0.96个百分点 1.5倍',
 story:'创办烘焙坊 11天 12年 先开一家再说 接到首张大单 先建仓库 门店运营 出口海外 首批货已发出 晚了8天 只是暂停装修 2025-09-01 完成验收 100天 订单回升',
 tech:'15元 24元 6,000次 150个/秒 440毫秒 33,000个 +8.5个百分点 2,304卡时 27,648元 14GB 1.35 15,360度 +7万元 85% 40元 91.2% 24万件 57天 768张 120秒'
}
test('seven series register 115 complete shots with a shared explanation and expected reading',async()=>{
 assert.equal(defs.length,115)
 assert.equal(new Set(defs.map(d=>d.analysis.visual)).size,34)
 assert.equal(new Set(defs.map(d=>d.label)).size,115)
 for(const [key,answers] of Object.entries(expected)){
  const group=defs.filter(d=>d.analysis.series===key)
  assert.deepEqual(group.map(d=>R.validate(d.example)[1]),answers.split(' '))
 }
 for(const d of defs){
  const {scene}=d.example,record=detail(scene,'scenes')
  assert.ok(record.host&&record.portrait&&record.analysis.formula&&record.analysis.terms.length)
  assert.equal(record.columns.length,Object.keys(record.namedExample.data).length,scene)
  const job=await compile(record.namedExample)
  assert.deepEqual(job.shots[0].data,d.example.data)
  assert.deepEqual(summary(job).shots[0].reading,record.reading)
  assert.equal(R.events(d.example).at(-1)[1],d.example.thirdAt)
  const broken=structuredClone(record.namedExample)
  delete broken.data[record.columns.at(-1).name]
  await assert.rejects(compile(broken),/字段/)
 }
})
test('outcomes are absent before the last cue in all finishes and remain stable when seeking',()=>{
 for(const d of defs)for(const surface of ['open','ink','paper']){
  const p={...d.example,surface},x=R.analysisRead(p)
  const render=t=>R.render(p,t,{transparent:true})
  const before=render(p.thirdAt-.001),after=render(.924)
  const label='>'+x.result.name+'</div>'
  assert.ok(!before.includes(label),p.scene+' early')
  assert.ok(after.includes(label),p.scene+' late')
  assert.doesNotMatch(after,/undefined|NaN|Infinity|演示画面|示意画面|来源条/)
  assert.equal(render(.924),after)
 }
})
test('amounts, denominators, percentages, full days and negative directions are checked',()=>{
 assert.equal(result('biz-mix',0,32),'0%')
 assert.equal(result('report-gross',10,11),'−10%')
 assert.equal(result('report-cycle',8,9,33),'−16天')
 assert.equal(result('report-marginmove',-5,3),'+8个百分点')
 assert.equal(result('report-earnings',12,-6),'18万元')
 assert.equal(result('deal-dilution',37,7,2),'28.7778%')
 assert.equal(result('macro-policy',2.75,3),'+25基点')
 assert.equal(result('macro-trade',11,19),'−8亿美元')
 assert.equal(result('market-turnover',140,100),'140%')
 assert.equal(result('market-etf',2,1.6),'−20%')
 assert.equal(result('tech-budget',.3,.1),'3次')
 assert.equal(result('tech-bench',25,18,50),'−14个百分点')
 assert.equal(result('story-timeline','2024-02-28','2024-03-01'),'2天')
 assert.equal(result('story-pledge','2025-01-01','2024-12-31'),'提前1天')
 assert.equal(result('story-choice','甲','乙',1),'甲')
 for(const [id,...values] of [
  ['biz-mix',0,0],['biz-cac',30,0],['biz-conversion',99,52,54],['biz-share',8,7],['report-cagr',5,10,1.3],
  ['report-current',12,0],['report-quick',12,14,10],['report-eps',83,0],['deal-dilution',101,40,12],
  ['deal-vote',20,2.3,80],['deal-goodwill',10,16],['deal-buyback',70,70],['macro-real',1,-100],
  ['market-pe',200,-1],['market-range',20,23,18],['market-recover',50,80],['story-choice','A','A',2],
  ['story-choice','A','B',3],['story-pledge','2025-02-29','2026-03-18'],['story-timeline','2025-03-18','2025-03-17'],
  ['tech-context',20,19,4],['tech-pue',80,125],['tech-package',20,21,22],['tech-gpu',1.2,36],
  ['tech-yield',7,11],['tech-cluster',100000,100000,1000]
 ])assert.throws(()=>result(id,...values),undefined,id)
 for(const x of [{surface:'plain'},{unit:'百分点'},{unit:'%'},{factAt:.6}])assert.throws(()=>R.validate({...get('report-gross'),...x}))
})
test('three independent operands and the third media file arrive before the conclusion',()=>{
 const p=get('tech-package'),ref={clip:'packed'}
 p.data[0][2]=ref;p.factAt=.56
 const plan=R.compositionPlan(p)
 assert.deepEqual(plan.analysis.mediaAt,[...p.cues,.56])
 assert.equal(R.compositionCues(p)[2],p.thirdAt)
 assert.ok(Math.abs(clipSeconds(p,ref,{d:8})-3.52)<1e-8)
 for(const t of [.1,.9])assert.throws(()=>R.validate({...p,factAt:t}))
 const cycle=get('report-cycle')
 const draw=t=>R.render({...cycle,factAt:.524},t,{})
 assert.doesNotMatch(draw(.45),/应付周转|现金周期/)
 assert.match(draw(.6),/应付周转/)
 assert.doesNotMatch(draw(.6),/现金周期/)
 assert.match(draw(.77),/现金周期/)
})
test('all seven linked formats reuse typed values and honor the same media slots',async()=>{
 for(const key of ['shopmath','cashlens','capround','importfx','valuation','people','computecost']){
  const {example:p,fields}=detail('h-'+key,'formats')
  const a=await compile(p)
  assert.equal(a.shots.length,4)
  assert.ok(a.shots.every(s=>R.catalog[s.scene].presenter))
  const first=fields.find(f=>f.type==='media')
  const change=expand(p.format,{...p.values,[first.key]:{clip:'other'}})
  assert.ok(change.some(s=>R.mediaRefs(s).some(x=>x.clip==='other')))
 }
 const rerun=(id,update)=>{
  const p=detail('h-'+id,'formats').example
  return expand(p.format,{...p.values,...update}).map(s=>R.validate(s)?.[1])
 }
 assert.deepEqual(rerun('valuation',{股价元:13}),['104亿元','6.5倍','0.8倍','1倍'])
 assert.equal(rerun('capround',{投前估值:7,新增投资:2,原持股百分数:37})[3],'28.7778%')
 assert.equal(rerun('computecost',{机架数:2,每卡时价:10})[3],'7,680元')
 assert.equal(rerun('importfx',{结算汇率:6.5})[3],'−40万元')
 assert.equal(rerun('people',{选中序号:1})[1],'再开门店')
 assert.throws(()=>rerun('valuation',{总股本亿股:1.001,股价元:2.0031}),/中间数/)
})
test('101 all-numeric definitions round-trip through the closed phrase grammar',async()=>{
 let n=0
 for(const d of defs.filter(x=>x.analysis.inputs.every(k=>!['d','t'].includes(k.kind)))){
  const p=d.example,slots=d.composition.slots,nums=p.data[0].slice(slots)
  const fields=d.analysis.inputs.map((x,i)=>x.name+nums[i]+(x.unit==='$'?p.unit:x.unit))
  const [key,out]=R.validate(p)
  const phrase=fields.join('，')+'，'+key+out.replaceAll(',','')+'。'
  const plan=await compile({srtText:srt([phrase],9.6),finance:[{scene:p.scene,media:p.data[0].slice(0,slots)}]})
  assert.equal(plan.shots.length,1)
  const q=plan.shots[0]
  assert.equal(q.scene,p.scene)
  assert.deepEqual(q.data,p.data)
  assert.equal(R.validate(q)[1],out)
  if(d.analysis.shown===3)assert.ok(q.factAt>q.cues[1]&&q.factAt<q.thirdAt)
  assert.equal(plan.shots[0].says,phrase)
  // A fixed edit should recognize exactly the same numbers as the original
  // plan, including unitless indices, time horizons and computed API costs.
  const fixed=await compile({director:'pro',srtText:srt([phrase],9.6),shots:plan.shots})
  const link=fixed.time.readingLinks?.[0]
  assert.ok(link?.complete&&!link.early,p.scene)
  assert.ok(link.items.every(x=>Math.abs(x.at-x.spoken)<.001),p.scene)
  assert.deepEqual(fixed.shots[0].cues,q.cues)
  n++
 }
 assert.equal(n,101)
})
test('labelled timing preserves clocks across rows and cannot bless wrong scales, factors or answers',async()=>{
 const p=get('tech-latency')
 const rows=['传输 80毫秒，','排队150毫秒，','首次处理210毫秒，','首词元延迟440毫秒。']
 const job={director:'pro',shots:[p],srtText:srt(rows,2)}
 const base=await compile(job)
 const {id,text}=base.time.beats[0]
 const manual=await compile({...job,characterStarts:{[id]:{text,times:text.split('').map((_,i)=>i<text.indexOf('8')?i*.08:1.11)}}})
 const link=manual.time.readingLinks[0]
 assert.ok(link.complete&&link.early)
 assert.equal(link.items[0].spoken,1.11)
 assert.equal(link.items[1].spoken,2.5)
 assert.match(manual.warnings.join(''),/早于字幕/)
 const tried=async(id,lines)=>{
  const c=await compile({director:'pro',shots:[get(id)],srtText:srt([lines],8)})
  const mark=c.time.readingLinks?.[0]
  assert.equal(mark?.complete,false,id)
  assert.match(c.warnings.join(''),/未能逐项对应/)
 }
 await tried('report-gross','营业收入800元，营业成本520元，毛利率35%。')
 await tried('tech-latency','传输80毫秒，排队150毫秒，首次处理210毫秒，首词元延迟441毫秒。')
 await tried('tech-latency','传输80秒，排队150毫秒，首次处理210毫秒，首词元延迟440毫秒。')
 await tried('tech-tokens','输入百万词元3，输入单价2元，输出百万词元0.5，输出单价18元，调用合计15元。')
})
test('spoken 万, 亿 and 万亿 may abbreviate the declared yuan scale and carry to a subsequent calculation',async()=>{
 for(const scale of ['万','亿','万亿']){
  const quote='投前估值8'+scale+'，新增投资2'+scale+'，投后估值10'+scale+'。'
  const job={director:'pro',srtText:srt([quote,'原来持股40%，现在只占32%。'],7),
   shots:[{...get('deal-post'),unit:scale+'元',until:'@b02',cues:[.27,.56],thirdAt:.9},
    {...get('deal-dilution'),unit:scale+'元',cues:[.32,.52],factAt:.62,thirdAt:.9}]}
  const [a,b]=(await compile(job)).time.readingLinks
  assert.equal(a.complete,true,scale)
  assert.equal(b.complete,true,scale)
  assert.equal(b.items[1].previous,a.items[0].spoken)
  assert.equal(b.items[2].previous,a.items[1].spoken)
  for(const unit of [scale+'美元',scale+'港元',scale==='万'?'亿元':'万元']){
   const altered={...job,shots:job.shots.map(p=>({...p,unit}))}
   const changed=await compile(altered)
   assert.ok(changed.time.readingLinks.every(mark=>!mark.complete),unit)
   assert.match(changed.warnings.join(''),/未能逐项对应/)
  }
 }
})
test('named shots, Chinese values and exact timestamped anchors keep the surrounding edit intact',async()=>{
 const phrase='营业收入八百万元，营业成本五百二十万元，毛利率百分之三十五。'
 const pick={scene:'rv-h-report-gross',media:['商品']}
 const job={srtText:srt(['先看这家公司。',phrase,'下面再来看看现金。']),finance:[pick]}
 const p=await compile(job)
 assert.deepEqual(p.shots.map(x=>x.scene),['rv-h-pause',pick.scene,'rv-h-pause'])
 const s=p.shots[1]
 assert.equal(p.automatic,true)
 assert.equal(s.says,phrase)
 assert.deepEqual(s.data,[['商品',800,520]])
 assert.equal(s.unit,'万元')
 assert.equal(p.time.captionBreaks.b02.length,2)
 assert.equal(phrase.slice(p.time.captionBreaks.b02[1][0]),'毛利率百分之三十五。')
 assert.ok(p.time.captionBreaks.b02[1][1]<6.6+s.thirdAt*6.6)
 assert.ok(Math.abs(p.time.beats[1].chars[phrase.indexOf('百分之')][1]-(6.6+s.thirdAt*6.6))<.001)
 assert.ok(s.cues[1]>.23&&s.thirdAt>.6)
 const hint=inspect(p).financeSuggestions.find(x=>x.scene===s.scene)
 assert.deepEqual(hint.fields,['营业收入','营业成本'])
 assert.ok(!JSON.stringify(hint).includes('800'))
 const replay=await compile(editable(p,job))
 assert.deepEqual(replay.shots.map(x=>x.scene),p.shots.map(x=>x.scene))
 assert.equal(replay.shots[1].thirdAt,s.thirdAt)
 const quote='周岚在开店前夜说，先开一家再说。'
 const rule={quote,anchors:['周岚','开店前夜','先开一家'],shot:{scene:'rv-h-story-quote',data:{讲话现场:'笔记',发言人:'周岚',场合:'开店前夜',原话:'先开一家再说'}}}
 const q=await compile({srtText:srt([quote]),finance:[rule]})
 assert.equal(summary(q).shots[0].reading.result.value,'先开一家再说')
 for(const anchors of [['周岚','开店前夜','不存在'],['开店前夜','周岚','先开一家'],['周岚','开店前夜','说']]){
  await assert.rejects(compile({srtText:srt([quote]),finance:[{...rule,anchors}]}),/锚点|落点/)
 }
})
test('unsafe, ambiguous, short or inconsistent requests fail without fabricated operands',async()=>{
 const s='营业收入800万元，营业成本520万元，毛利率35%。'
 const rule={scene:'rv-h-report-gross',media:['工厂']}
 const config={srtText:srt([s]),finance:[rule]}
 for(const text of [s.replace('35%','34%'),s.replace('800万元','800亿元'),s.replace('成本520','成本'),s.replace('。','吗？'),'预计'+s,'不是'+s,s.replace('35%','')]){
  await assert.rejects(compile({...config,srtText:srt([text])}),/不符|安全匹配/)
 }
 await assert.rejects(compile({...config,srtText:srt([s,s])}),/多处匹配/)
 const picked=await compile({srtText:srt([s,s]),finance:[{...rule,from:'@b02'}]})
 assert.equal(picked.shots.filter(x=>x.scene===rule.scene).length,1)
 await assert.rejects(compile({...config,finance:[rule,rule]}),/重叠/)
 await assert.rejects(compile({...config,srtText:srt([s],2)}),/时长/)
 await assert.rejects(compile({...config,finance:[{...rule,media:[]}]}),/素材/)
 await assert.rejects(compile({...config,finance:[{...rule,values:{}}]}),/字段/)
 await assert.rejects(compile({...config,recipe:'coffee'}),/自动真人/)
 await assert.rejects(compile({...config,direction:{marks:[{at:'@b01',role:'hold'}]}}),/安全匹配/)
 assert.throws(()=>reserveFinance([rule],[{id:'b01',text:s,cut:0,unsure:true}],7),/安全匹配/)
})
test('queries distinguish a field, a related concept and an acronym',()=>{
 for(const [term,id] of [['利润和现金流','rv-cash'],['利率基点','rv-h-macro-policy'],['每股收益','rv-h-report-eps'],
  ['推理价格','rv-h-tech-tokens'],['现金转换周期','rv-h-report-cycle'],['融资估值','rv-h-deal-post'],['智算租卡成本','rv-h-tech-rental']]){
  assert.equal(catalog('scenes',term,1)[0].id,id)
 }
})
