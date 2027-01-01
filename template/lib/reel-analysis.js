// H / finance. The catalog, inspector, agent and moving picture all share
// these measurements. No sample input is ever substituted for missing data.
(function(R){
'use strict'
const {must,plain,calendarDate,fmt}=R
const table=Object.create(null)
const open=new Set(['ring','dial','clock','chip','gauge','road','funnel','flow','spread','ticker','steps','queue','equity','bridge','split'])
const ivory=new Set(['before','dossier','quote','decision','timeline','fold','receipt','toll','calendar'])
const surface=v=>open.has(v)?'open':ivory.has(v)?'paper':'ink'
const groups={biz:'生意与竞争',report:'读懂财报',deal:'股权与并购',macro:'宏观与资金',market:'行情与估值',story:'人物与事件',tech:'算力与芯片'}
// Spoken search phrases never supply amounts. Keep them separate from the
// worked examples, which must not be used to fill an automatic job.
const lexicon={
 biz:{
  mix:'收入结构 产品占比 业务构成',share:'市场份额 市占率 市场占有率',concentration:'市场集中度 前两家 CR2',
  ticket:'客单价 单笔实付 每单金额',cac:'获客成本 付费新客 CAC',payback:'获客回收期 获客回本',
  repeat:'复购率 回头客',conversion:'进店成交率 转化漏斗 进店转化',arpu:'每用户收入 ARPU',
  nrr:'收入留存率 老客留存 NRR',utilization:'产能利用率 产线负荷',inventory:'售罄率 净售出',
  premium:'品牌溢价 同款价差',royalty:'授权费 特许权使用费',network:'净开店 门店数量 新开门店'
 },
 report:{
  gross:'毛利率 营业成本',opmargin:'营业利润率 营业利润',marginmove:'净利率变动 净利率变化',
  earnings:'扣非归母 扣非净利润 非经常性损益',rd:'研发强度 研发占比 研发投入',expenses:'期间费用 三项费用',
  fcf:'自由现金流 现金资本支出 FCF',quality:'净现比 利润含金量 经营现金净额',cashbridge:'三类现金流 筹资现金流',
  netdebt:'净债务 净负债 净现金',current:'流动比率 流动资产',quick:'速动比率 速动资产',receivables:'应收周转 应收账款周转 DSO',
  stockdays:'存货周转 库存天数 DIO',cycle:'现金转换周期 营运周期 资金占用 CCC',interest:'利息保障倍数 利息覆盖 EBIT',
  eps:'每股收益 每股盈利 EPS',roe:'净资产收益率 杜邦分析 杜邦分解 ROE',capex:'资本开支 资本支出 CAPEX',
  cagr:'复合增速 年复合增长率 复合年增长率 CAGR'
 },
 deal:{
  post:'融资估值 投后估值 投前估值',stake:'新股东持股 融资占比',dilution:'股权稀释 摊薄比例 持股稀释',
  lookthrough:'股权穿透 间接持股 间接权益',vote:'表决权 投票权 同股不同权',options:'期权池 期权行权',
  premium:'收购溢价 要约收购',payment:'支付对价 并购支付 股份对价',goodwill:'商誉 可辨认净资产',swap:'换股比例 换股合并',
  ev:'企业估值 企业价值 EV',buyback:'回购注销 注销股份',raise:'募集净额 增发融资 发行费用',lockup:'限售解禁 解禁股',
  exit:'老股转让 原股东套现'
 },
 macro:{
  trade:'贸易差额 贸易顺差 贸易逆差 进出口',flow:'跨境资金 资金净流出 资金净流入 资本流动',
  fx:'汇率换算 外币折算 人民币汇率',exposure:'汇率敞口 汇率变动 汇率影响',terms:'贸易条件 出口价格指数',
  policy:'政策利率 加息 降息 利率基点',yieldcurve:'长短端利差 期限利差 收益率曲线 利差倒挂',real:'实际利率 名义利率',
  cpi:'物价同比 居民消费价格 CPI',pmi:'采购经理指数 荣枯线 PMI',deflator:'GDP平减指数 名义产出 实际产出',
  fiscal:'预算收支 财政缺口 预算支出',debt:'债务占比 公共债务 政府债务',reserve:'外汇储备 外储覆盖',injection:'公开市场 净投放 净回笼'
 },
 market:{
  cap:'总市值 总股本',pe:'市盈率 PE PE-TTM',pb:'市净率 PB',ps:'市销率 PS',dividend:'股息率 现金股息',
  payout:'分红率 派息率',etf:'折溢价率 ETF 基金净值',return:'持有期回报 含息收益',drawdown:'阶段回撤 距离高点',
  recover:'回本涨幅 跌后回本',turnover:'换手率 流通股',range:'当日振幅 日内振幅',excess:'超额收益 跑赢基准 超额回报',
  weight:'指数贡献 成分股权重',volume:'成交额放大 成交额倍数 成交量对比'
 },
 story:{
  founder:'创始人 创业之前 创业故事',timeline:'宣布到落地 正式落地',tenure:'掌舵人 任期 交棒',quote:'他的原话 她的原话 创始人说',
  pivot:'业务转型 生意转向 转折点',choice:'两个方案 两个选择 最后选择',handoff:'交接工作 业务交接 接班人',
  path:'第一站 第三站 出海历程',incident:'事件经过 最新进展 事件时间线',pledge:'如期交付 延期交付 承诺日期',
  response:'当事人回应 公司回应 回应争议',alias:'正式更名 公司改名',proof:'原计划 实际进展',first:'第一单 里程碑',
  rescue:'危机应对 恢复经营 扭转局面'
 },
 tech:{
  tokens:'推理价格 模型调用费用 词元计费 Token计费',cached:'缓存命中 缓存计费',budget:'调用预算 每次调用',
  throughput:'模型吞吐 输出吞吐 每秒词元 每秒输出',latency:'首字延迟 首词元延迟 TTFT',context:'上下文窗口 上下文长度',
  bench:'评测准确率 正确率 模型评测',gpu:'训练卡时 加速卡 GPU卡时',rental:'租卡成本 租卡费用 租卡账单 算力租赁',
  memory:'模型显存 模型权重 参数量',pue:'数据中心能效 PUE',power:'机房用电 机柜功率',bill:'电价变化 电费成本',
  yield:'晶圆良率 裸片良率 测试良率',diecost:'裸片成本 晶圆成本 单颗成本',package:'封装良率 封装测试 芯片封测',
  constraint:'产能瓶颈 出货上限',lead:'交货周期 制造周期',cluster:'集群规模 卡数 服务器机架',bandwidth:'传输速率 网络带宽'
 }
}
const visuals={
 ring:'切开圆环',split:'双片分账',bars:'同尺横条',toll:'单据扣减',funnel:'逐级漏斗',road:'两站接力',
 receipt:'明细小票',ladder:'增减台阶',balance:'收支两侧',bridge:'过桥加减',clock:'日数回环',calendar:'日历页',
 dial:'半圆仪表',curve:'复利足迹',index:'基期对读',axis:'零点差尺',fold:'回折票据',equity:'股权分格',
 flow:'双向流量',spread:'利差刻度',multiple:'分式估值',ticker:'报价屏',timeline:'事件时间线',quote:'原话摘录',
 dossier:'人物档案',before:'前后对照',steps:'三段路标',decision:'分岔路径',chip:'晶圆阵列',rack:'机柜连乘',
 gauge:'容量水位',bottleneck:'最窄一环',queue:'时延接续',matrix:'输入输出账'
}
const ruleNames={n:'非负数',p:'正数',i:'非负整数',j:'正整数',s:'有符号数',r:'0–100',q:'大于 0 且不超过 100',g:'大于 −100',t:'短文本',d:'YYYY-MM-DD'}
const ok={
 n:x=>x>=0,p:x=>x>0,i:x=>Number.isInteger(x)&&x>=0,j:x=>Number.isInteger(x)&&x>0,
 s:x=>Number.isFinite(x),r:x=>x>=0&&x<=100,q:x=>x>0&&x<=100,g:x=>x> -100
}
const spec=(value,unit='$',kind='n')=>({value,unit,kind})
const n=(x,u)=>spec(x,u),p=(x,u)=>spec(x,u,'p'),s=(x,u)=>spec(x,u,'s')
const i=(x,u)=>spec(x,u,'i'),j=(x,u)=>spec(x,u,'j'),r=x=>spec(x,'%','r'),q=x=>spec(x,'%','q'),g=x=>spec(x,'%','g')
const t=(x,limit=10)=>({...spec(x,'','t'),limit}),date=x=>spec(x,'','d')
const days=(a,b)=>{
 const count=(calendarDate(b)-calendarDate(a))/86400000
 must(count>=0,'结束日期不能早于起始日期')
 return count
}
const within=(x,total)=>{must(x<=total,'组成部分不能超过总量，请核对统计范围与单位');return x}
const positive=x=>{must(x>0,'合计或计算分母必须为正数');return x}
// Fields carry explicit units. $ is the *same* editable scale on both sides.
const suffix=(unit,p)=>unit==='$'?p.unit:unit
function display(x,u,sign=false){
 if(typeof x==='string')return x
 must(Number.isFinite(x)&&Math.abs(x)<1e11,'结果过大或无法表示，请核对分母并换用更大的计量单位')
 const small=Math.abs(x)>0&&Math.abs(x)<.00005
 const f=small?(x<0?'−':'')+'不足0.0001':(sign?R.signed(x):fmt(x))
 return f+u
}
function inspect(p){
 must(['auto','open','paper','ink','type'].includes(p.surface??'auto'),'画面衬底可选 auto / open / paper / ink / type')
 const entry=table[p.scene],{inputs,measure,shown,unit}=entry.meta
 if(unit){
  plain(p.unit,4)
  must(/^[\p{L}¥￥$€£]+$/u.test(p.unit)&&!/基点|百分|倍|点差/.test(p.unit),'请选择一致的金额或数量单位，不能填百分比或倍率')
  const family=/股$/.test(unit)?/^(?:万亿|亿|万|千)?股$/:unit==='点'&&p.unit==='点'?/^点$/:
   unit==='家'?/^(?:万|千)?家$/:unit.endsWith('度')?/^(?:万亿|亿|万|千)?度$/:
   unit.endsWith('件')?/^(?:万亿|亿|万|千)?(?:件|杯|台|单|吨|辆|份|套|个|张|颗|部|片)$/:
   /^(?:(?:万亿|亿|千万|百万|万|千)?(?:美元|港元|欧元|日元|元|人民币)|(?:万亿|亿|千万|百万|万)|[¥￥$€£])$/
  must(family.test(p.unit),'金额、股数、数量或点位请与组件的计量口径保持一致')
 }else must(p.unit==null,'此镜头已在字段中指定单位，不可单独修改')
 const values=p.data[0].slice(entry.slots)
 const facts=inputs.map(({name,kind,unit,rule,limit,calendarYear},k)=>{
  const x=values[k]
  if(kind==='t')plain(x,limit)
  else if(kind==='d')calendarDate(x)
  else{
   must(ok[kind](x),name+' 需要'+rule)
   must(Number.isInteger(x)||Math.abs(x-Number(x.toFixed(4)))<1e-9,name+' 最多保留四位小数')
  }
  const u=suffix(unit,p)
  // A calendar year is a label. A duration also uses 年 but remains a quantity.
  return {name,value:x,unit:u,text:calendarYear?String(x)+u:display(x,u)}
 })
 const value=entry.fn(values)
 const u=suffix(measure.unit,p)
 const result={name:measure.name,value,unit:u,text:display(value,u,measure.signed)}
 if(typeof value==='string')plain(value,14)
 if(entry.meta.visual==='matrix'){
  const pairs=[0,2].map((k,i)=>{
   const count=values[k],price=values[k+1],value=count*price
   return {name:i?'输出':'输入',value,text:display(value,'元'),detail:fmt(count)+' × '+fmt(price)+'元'}
  })
  return {facts:pairs,result}
 }
 return {facts:facts.slice(0,shown),result}
}
const tactile=new Set(['receipt','toll','calendar','fold','dossier','quote','before','timeline','decision'])
function series(group){
 must(Object.hasOwn(groups,group),'未知系列')
 return (slug,label,visual,photos,unit,fields,output,says,formula,fn,options={})=>{
  const id=group+'-'+slug,key='rv-h-'+id,media=photos.split(' '),slots=media.length
  must(!R.catalog[key]&&visuals[visual]&&slots>=1&&slots<=3,'核对组件编号、构图与素材 '+id)
  const [name,outUnit='$',signed=false]=output
  const entries=Object.entries(fields),shown=options.shown??entries.length
  const inputs=entries.map(([name,{value,...description}])=>({name,...description,rule:ruleNames[description.kind]}))
  must(shown>=2&&shown<=3&&inputs.length>=shown&&entries.length<=4,'核对数据个数 '+id)
  must(!!unit===(outUnit==='$'||inputs.some(x=>x.unit==='$')),'核对单位 '+id)
  const cols=inputs.map(x=>(['d','t'].includes(x.kind)?'':'#')+x.name)
  const roles=options.roles||['主画面','第二现场','第三现场'].slice(0,slots)
  const columns=[...roles.map(x=>'%'+x),...cols].join(' ')
  const data=[[...media,...entries.map(([,x])=>x.value)]]
  const paper=tactile.has(visual),fx=paper?'xy23_paper xy21_pen':slots===3?'xy07_card xy05_tap':
   ['ring','dial','clock','chip','gauge'].includes(visual)?'xy12_dot xy41_dot':slots===2?'xy49_slide xy05_tap':'xy49_slide xy12_dot'
  const seconds=shown===3||slots===3?6.6:6
  R.addComposition(id,label,columns,data,says,formula,seconds,fx,[.054,shown===3?.315:.365],4.1,
   {finance:true,surface:'auto',thirdAt:shown===3?.685:.654,edge:paper?'paper':'film',...unit?{unit}:null})
  const def=R.catalog[key]
  const meta={series:group,terms:lexicon[group][slug].split(' '),category:groups[group],visual,layout:visuals[visual],surface:surface(visual),inputs,shown,measure:{name,unit:outUnit,signed},unit,formula}
  def.group='H · '+groups[group]
  def.analysis=meta
  def.composition.advanced=true
  table[key]={meta,slots,fn}
 }
}
// Regions are measured in the original portrait canvas. Keep chronological
// sequences left to right. Mirror only the media dock with its text column.
const pairs=['split','bars','road','flow','spread','decision','before','matrix','index','timeline']
const panorama=['ticker','curve','axis','multiple']
R.analysisBeats=(p,starts)=>{
 const d=R.catalog[p.scene],three=d.analysis.shown===3
 must(p.factAt===undefined||three&&Number.isFinite(p.factAt)&&p.factAt>starts[1]&&p.factAt<starts[2],
  '第三项读数只适用于三项输入，并应在第二项与结论之间')
 const mid=three?(p.factAt??(starts[1]+starts[2])*.5):starts[2]
 const mediaAt=p.surface==='type'?[]:starts.slice(0,d.composition.slots)
 if(mediaAt.length===3)mediaAt[2]=mid
 if(p.mediaCues!==undefined){
  must(mediaAt.length&&Array.isArray(p.mediaCues)&&p.mediaCues.length===mediaAt.length&&
   mediaAt.every((t,i)=>Number.isFinite(p.mediaCues[i])&&p.mediaCues[i]>=t&&p.mediaCues[i]<(mediaAt[i+1]??starts[2])),
   '素材时点须从对应读数起，早于下一项或结论')
  return {mediaAt:p.mediaCues.slice(),factAt:mid}
 }
 return {mediaAt,factAt:mid}
}
R.analysisCanMirror=p=>{
 const {analysis:{visual},composition:{slots}}=R.catalog[p.scene]
 return slots!==3&&!(slots===2&&pairs.includes(visual))&&(!panorama.includes(visual)||p.scene==='rv-h-market-pb')
}
R.analysisRegions=(p,plan,{box,h,span,bottom,edgeL})=>{
 const {analysis:{visual},composition:{slots}}=R.catalog[p.scene]
 const height=Math.min(536,h+(bottom<1320?26:32)),top=bottom-height
 const style=(p.surface??'auto')==='auto'?surface(visual):p.surface
 const mode=slots===3?'trip':slots===2&&pairs.includes(visual)?'duo':panorama.includes(visual)&&p.scene!=='rv-h-market-pb'?'panorama':'side'
 const left=plan.side==='left',gap=visual==='before'?18:10
 const slot=(i,x,y,w,z,a=0)=>box(i,edgeL+x,top+y,w,z,a)
 plan.analysis={height,top,mode,style,...R.analysisBeats(p,plan.starts)}
 if(style==='type')return
 if(mode==='trip'||mode==='duo'){
  const count=slots,w=(span-(count-1)*gap)/count
  const rise=visual==='ladder'?height*.052:0
  for(let k=0;k<count;k++){
   const y=(count-1-k)*rise
   slot(k,(gap+w)*k,y,w,height*.716-y,visual==='before'?(k?1.1:-1.1):0)
  }
 }else if(mode==='panorama')slot(0,0,0,span,height)
 else{
  const mirror=(i,x,y,w,z,a=0)=>slot(i,left?x:span-w-x,y,w,z,left?a:-a)
  if(slots===1)mirror(0,0,0,style==='open'?352:visual==='quote'?361:397,height,visual==='calendar'?-1.5:style==='open'?-2.3:0)
  else{
   const paper=style==='open'||visual==='dossier'||visual==='quote'
   mirror(0,0,0,332,height*.564,paper?-2:0)
   mirror(1,38,height*.486,335,height*.51,paper?1.9:0)
  }
 }
}
R.analysisGroups=groups
R.analysisLayouts=visuals
R.analysisRead=inspect
R.analysisCompute=p=>{
 const {result}=inspect(p)
 return [result.name,result.text]
}
R.namedAnalysis=p=>{
 const d=R.catalog[p.scene]
 must(d?.analysis,'请指定高级财经组件')
 R.validate(p)
 return {...p,data:Object.fromEntries(d.columns.map((k,i)=>[k.replace(/^[#%]/,''),p.data[0][i]]))}
}
R.analysisTools={series,n,p,i,j,s,r,q,g,t,date,days,within,positive,must}
})(globalThis.Reels)
