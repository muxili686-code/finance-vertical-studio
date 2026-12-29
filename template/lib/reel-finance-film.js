// Photo-led calculations. The Agent and the artwork share the same checks
// and amounts. No values are inferred from a filename, a crop or a caption.
(function(R){
'use strict'
const {must,plain,fmt:N,signed:S,calendarDate}=R
function add(id,label,fields,rows,says,use,d,fx,cues,thirdAt,unit,edge='film'){
 R.addComposition(id,label,fields,rows,says,use,d,fx,cues,4.05,
  {finance:true,thirdAt,edge,...unit?{unit}:null})
}
add('tickets','同款换价签','%实拍 时点 #单价',[['街景','调价前',32],['萃取','调价后',26]],'同一杯咖啡，从三十二元降到二十六元','同一规格、同一币种。两张价签随画面打开，最后给出第二个价格减第一个价格的差额。',5.4,'xy07_card xy05_tap',[.05,.399],.695,'元','paper')
add('channel','两条渠道各占多少','%实拍 渠道 #数量',[['街景','到店',360],['萃取','外送',240]],'六百杯里，到店买的占六成','两项不重叠且加起来就是全量。两段画面下的同一根色条按数量分段，末拍显示两边占比。',5.8,'xy49_slide glass',[.07,.391],.69,'杯')
add('filmledger','现场叠一张小账单','%实拍 #实收 #进货 #履约',[['仓库',120,75,15]],'扣除进货和履约，每单还剩三十元','同一笔订单的实收减进货、履约。收据从现场边缘抽出，余额可以为负。未列的成本仍需另扣。',6.2,'xy23_paper xy21_pen',[.048,.304],.69,'元')
add('filmline','实拍上的三期折线','%实拍 指标 第一期 #数值一 第二期 #数值二 第三期 #数值三',[['工厂','交付量','一月',42,'二月',35,'三月',59]],'交付量先回落，三月又升到五十九台','等间隔的三个实际观测点，沿同一线性标尺展开。每个点写明数值，允许负数，最后一点到第三拍再亮。',5.8,'xy12_dot xy41_dot',[.06,.367],.686,'台')
add('turntime','发出到收款的日历','%现场 节点 日期',[['仓库','发货','2026-05-24'],['书桌','到账','2026-06-08']],'五月二十四号发货，六月八号才到账','相邻两笔日历记录配实拍，按自然日之差计算经过天数。不计起始日，可跨年或闰日。',5.9,'xy23_paper xy05_tap',[.06,.38],.67,null,'paper')
add('shelf','三件商品逐一看价','%商品 款名 #单价',[['水杯','随行杯',39],['钱包','零钱包',89],['手袋','手袋',259]],'从随行杯、零钱包到手袋，三个价位','把三件商品的照片或短视频依次摆上柜台，价格按原先的顺序出现。可在检查器查看最高与最低价之差。',6.3,'xy14_hang xy05_tap',[.045,.35],.652,'元')
add('burn','这笔现金能用几个月','%实拍 #可用现金 #月净流出',[['工厂',280,64]],'每月净流出六十四万，够用四个完整月','假定每月净流出不变，只计能覆盖的完整月数。用滚动日历揭晓月数，并保留用完这些月后的现金余额。',6.1,'turn xy05_tap',[.06,.354],.66,'万元')
add('race','两条业务比增速','%现场 业务 #上期 #本期',[['工厂','设备',80,92],['仓库','服务',50,48]],'设备收入增长百分之十五，服务收入降了百分之四','同一指标的两组可比时期。两行实拍旁写出基数和本期，增速在相同的零轴上展开，正负方向有别。',6.2,'xy49_slide xy12_dot',[.04,.39],.693,'万元')
add('crossbill','优惠券谁来出钱','%买家 %门店 #标价 #商家优惠 #平台补贴',[['卡片','街景',40,5,8]],'标价四十，店铺减五，平台补八，买家付二十七','假设平台全额补给商家。先揭买家实付，再揭商家扣平台费前可收金额，补贴不能重复扣。',6.4,'xy07_card xy05_tap',[.05,.374],.682,'元')
add('storeday','销量乘单价看实收','%现场 %商品 #实售量 量词 #实收单价',[['街景','萃取',320,'杯',18]],'今天卖了三百二十杯，每杯实收十八元','同一款商品、每件实际收款相同。把销量和单价放在两段实拍上，最后给出总实收。',5.8,'xy49_slide counter',[.05,.375],.674,'元')
R.filmCompute=p=>{
 const id=R.catalog[p.scene].composition.id,rows=p.data,u=p.unit||'',a=rows[0],b=rows[1]
 const clean=x=>Math.round(x*1e4)/1e4
 const valid=(x,min=0)=>must(x>=min&&Math.abs(x-clean(x))<1e-8&&N(x).length<=10,'请检查金额和数量的取值、单位与精度，最多四位小数')
 const numeric=rows.flat().filter(x=>typeof x==='number')
 for(const x of numeric)valid(x,id==='filmline'?-1e10:0)
 if(id!=='turntime'){
  plain(u,4)
  must(id==='filmline'||!/%|％|基点|百分点/.test(u),'这里需要金额或数量单位')
 }else must(!u,'日期按自然日计算，无需另设单位')
 if(['tickets','channel','turntime','shelf','race'].includes(id)){
  for(const row of rows)plain(row[1],id==='shelf'?4:5)
  must(new Set(rows.map(row=>row[1].trim())).size===rows.length,'各项名称或时点需要能够区分')
 }
 const money=n=>N(clean(n))+u
 const growth=v=>R.pct((v[3]-v[2])/v[2])
 switch(id){
  case 'tickets':return ['单价变化',S(clean(b[2]-a[2]))+u]
  case 'channel':{
   const total=clean(a[2]+b[2])
   must(total>0,'不能同时为零')
   const n=Math.round(a[2]/total*10000)
   return [a[1]+' / '+b[1],N(n/100)+'% / '+N((10000-n)/100)+'%']
  }
  case 'filmledger':return ['扣两项后',money(a[1]-a[2]-a[3])]
  case 'filmline':
   plain(a[1],7)
   for(const i of [2,4,6])plain(a[i],4)
   must(new Set([a[2],a[4],a[6]].map(x=>x.trim())).size===3,'请使用三个不同的时点')
   return ['期末'+a[1],money(a[7])]
  case 'turntime':{
   const days=(calendarDate(b[2])-calendarDate(a[2]))/86400000
   must(days>=0&&days<=99999,'请按日期先后填写，跨度最多 99999 天')
   return ['相隔',N(days)+'天']
  }
  case 'shelf':return ['最高与最低价差',money(Math.max(...numeric)-Math.min(...numeric))]
  case 'burn':{
   must(a[2]>0,'月净流出必须大于零')
   const months=Math.floor(Math.round(a[1]*1e4)/Math.round(a[2]*1e4))
   must(months<=9999,'完整月数过大，请检查现金和净流出的计量单位')
   return ['可覆盖',N(months)+'个完整月']
  }
  case 'race':{
   must(rows.every(v=>v[2]>0),'上期必须为正数，零基数不能计算增速')
   must(rows.every(v=>Math.abs((v[3]-v[2])/v[2])<1000),'请确认两期的指标与单位一致')
   return [a[1]+' / '+b[1],growth(a)+' / '+growth(b)]
  }
  case 'crossbill':{
   must(clean(a[3]+a[4])<=a[2],'两项优惠不能超过标价')
   return ['买家实付 / 商家扣费前',money(a[2]-a[3]-a[4])+' / '+money(a[2]-a[3])]
  }
  case 'storeday':
   must(Number.isSafeInteger(a[2]),'本镜头按整件统计，请填写整数销量')
   plain(a[3],2)
   valid(a[2]*a[4])
   return ['总实收',money(a[2]*a[4])]
  default:throw Error('未知的实拍计算')
 }
}
// Dimension the material boxes separately from the typography. All text uses
// one common canvas that scales down on tight portraits.
R.filmRegions=(id,{box,item,h,span,bottom,edgeL})=>{
 const ht=Math.min(h-8,535),y=bottom-ht
 if(id==='shelf'){
  for(let i=0;i<3;i++)item(i,294*i,y+(i===1?0:ht*.065),284,ht*.93)
 }else if(id==='filmledger'){
  item(0,7,y+ht*.04,535,ht*.9,-1.1)
 }else if(id==='race'){
  for(let i=0;i<2;i++)item(i,0,y+i*(ht*.5+5),293,ht*.5-6)
 }else if(['filmline','burn'].includes(id)){
  box(0,edgeL,y,span,ht)
 }else if(id==='storeday'){
  item(0,0,y,span,ht)
  item(1,span-284,y+ht*.04,258,ht*.53,2.4)
 }else{
  const pair=id==='tickets'
  for(let i=0;i<2;i++)item(i,i*(pair?432:440)+(pair?11:0),y+(pair?ht*(i?.074:.04):0),pair?409:432,
    ht*(id==='channel'?(ht<340?.737:.79):pair?.84:1),pair?(i?2.6:-2.9):0)
 }
}
})(globalThis.Reels)
