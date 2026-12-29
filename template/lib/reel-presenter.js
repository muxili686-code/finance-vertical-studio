// H: portrait speaker scenes. No sample amounts are copied into automatic jobs.
(function(R){
'use strict'
const {plain,must,fmt:N,signed:S}=R
const add=(id,label,group,title,fields,data,says,use,seconds,fx='',opts={})=>{
 const name='h-'+id,scene='rv-'+name
 const columns=fields?fields.split(' '):[]
 const slots=columns.filter(k=>k.startsWith('%')).map(k=>k.slice(1))
 const example={scene,title,data,says,...opts}
 const def=R.catalog[scene]={presenter:true,group:'H · '+group,label,columns,example,use,seconds,sounds:fx?fx.split(' '):[]}
 if(slots.length)def.media={slots,rows:1,accepts:['photo','image','clip'],audio:'silent',
  example:{clip:'cutaway',x:.5,y:.5,fit:'cover',offset:0,speed:1,end:'hold'}}
 R.hostIds.add(name)
}
R.addPresenter=add
const act='真人表达',num='真人算账',mat='真人与证据'
add('pause','原景留白',act,'','',[],'先把这句话听完','保留表情、手势和完整原声，不挂任何图解。用于铺垫和观点转折。',3)
add('question','提问与重音',act,'咖啡降价','追问',[['得多卖几杯？']],'降价以后得多卖几杯','短句压在胸前，停顿后手写线标出问题。不要提前给答案。',3.6,'ink')
add('figure','单个关键数',act,'一杯的变动成本','数值 限定词',[['12元','每杯']],'每杯的变动成本是十二元','只突出一个数字。把约、预计、至多或计量单位留在原文里。',3.5,'counter')
add('contrast','两个概念辨析',act,'先分清这两件事','概念一 概念二',[['营业收入','现金到账']],'有收入不等于收到现金','两边概念分别出现，中间手绘不等号。用于原话明确区分两项概念时。',4,'key ink')
add('verdict','真人收束',act,'看利润之前','重点',[['先看钱何时到账']],'先看钱究竟什么时候到账','一笔画出结论，末尾退场，把视线还给讲者。',3.6)
add('change','同口径增减',num,'咖啡售价','起点 #前值 终点 #后值',[['原价',20,'现价',16]],'单价从二十元降到十六元','同一指标及单位，按先后揭开两次读数，算出实际差额。百分比指标请用百分点镜头。',4,'key turn',{unit:'元'})
add('rate','百分点变化',num,'毛利率','起点 #原百分数 终点 #新百分数',[['上季度',20,'本季度',23]],'毛利率从20%升至23%','填百分数 20 与 23，不填 0.2 与 0.23。只报百分点差。',4.8,'key lock')
add('cash','收付款小票',num,'本月收付款','收款项 #收款额 付款项 #付款额',[['收款',48,'付款',34]],'收到四十八万付出三十四万','仅展示这两笔现金的差。同一主体和期间，两个输入都填非负数。',4.8,'paper lock',{unit:'万元'})
add('term','账期时间尺',num,'从同一天算起','流出 #付款天 流入 #收款天',[['还款',30,'回款',90]],'三十天还款九十天回款','同日起算的两笔期限。时间尺按天数比例绘制并指出哪一笔先到。',5.4,'key lock')
add('unit','单件贡献拆分',num,'每杯能留下多少','#单价 #单位变动成本',[[20,12]],'二十元减掉十二元变动成本','单价减单位变动成本，固定成本还没扣。勿把贡献额叫作净利润。',4.2,'key glass',{unit:'元'})
add('volume','等贡献销量',num,'单杯贡献','原方案 #原单价 新方案 #新单价 #单位变动成本',[['原价',20,'降价后',16,12]],'每杯贡献从八元降到四元','同一单位变动成本，比较两种售价下达到相同贡献总额的销量倍数。无正贡献时不报倍数。',5.4,'turn lock',{unit:'元'})
add('route','三方付款方向',num,'谁付给谁','起点 动作一 中间 动作二 终点',[['用户','订阅','平台','采购','供应商']],'用户付给平台平台付给供应商','三个主体依次建立联系。箭头朝收款方，交易事实需有依据。',5.3,'key turn')
add('share','占比拆条',num,'预付订单','部分 #部分 总量 #合计',[['预付',36,'全部',120]],'一百二十单里有三十六单预付','同一分母的部分与总量，保留原始读数和单位。',4.5,'key glass',{unit:'单'})
add('window','胸前宽幅实拍',mat,'装箱出库','%实拍',[['仓库']],'这批货已经装箱出库','实拍从下方进入。保留讲者上身和原声，图片与视频都可用。',4.4,'sweep')
add('pair','双素材同位接力',mat,'交付环节','%第一段 先 %第二段 后',[['工厂','生产','仓库','入库']],'生产完成再放进仓库','两个动作按第二落点衔接。第二段从入画起播，讲者镜头全程连续。',5.6,'turn key')
add('record','原件划线',mat,'毛利率变动','%原件 #纵向位置 #划线起点 #划线终点',[['assets/studio/docpage-sample.png',.543,.098,.49]],'留意调整后的毛利率','从整行推近关键原文，纵坐标定位行，起终点按宽度比例标注。录屏请先固定关键帧。',4.8,'paper ink')
add('reveal','实拍展开再回人',mat,'','%实拍',[['萃取']],'说到这里再回到这杯咖啡','图视频从画面下边缘展开后收回。不替换讲者时间轴。用两个落点指定展开和回切。',4.8,'sweep',{cues:[.12,.75]})
// Topic-independent inserts. Keep the speaker's unbroken audio and switch the visual subject.
const story='实拍叙事'
add('cut','动作组接',story,'','%实拍',[['工厂'],['仓库'],['码头']],'货从车间出来，再送到客户手上','一到五段相关视频或照片，按口播动词连切。可在最后一个重音切回真人。画面只留一句字幕。',5.4,'',{cuts:[],returnAt:.82})
R.variable['h-cut']=[1,5]
R.catalog['rv-h-cut'].media.rows=3
add('inset','随手看一张',story,'','%照片或视频',[['萃取']],'先看咖啡是怎么做出来的','主讲保持原取景，一张带纸边的实拍从胸前抬起，第二拍可收回或推满全屏，保留同一段实拍的连续动作。适合横向实拍、现场照和网页细节。',4.8,'paper',{cues:[.08,.82],expand:false})
add('label','实物上的批注',story,'','%实拍 状态一 状态二 #横向起点 #纵向起点 #宽度 #旋转角',[['仓库','已发货','待回款',.145,.47,.58,-4]],'货已经发出去了','在留有空面的纸箱、货架或桌面加两步文字批注。前三个定位值按完整画幅的比例计算，角度按度。固定机位优先。开启从真人推入，第一拍推满实拍，第二拍盖章。',3.4,'paper xy17_stamp',{cues:[.12,.65],expand:false})
add('receipt','账期单据',story,'账期对照','第一笔 #天数一 第二笔 #天数二',[['还款',30,'回款',90]],'假设第30天还款，第90天才能回款','同日起算的两笔期限。沿口播次序揭开账期，最后圈出两者相隔的天数。纸面不代造企业或票号。',5.7,'xy23_paper xy21_pen',{cues:[.08,.48],resultAt:.72})
add('interval','实景中的天数',story,'','%背景 第一笔 #天数一 第二笔 #天数二',[['仓库','还款',30,'回款',90]],'从还款到回款，中间相隔六十天','把同日起算的两笔天数放在现场视频上。按时间顺序画出跨度，显示真实差额。相同时显示同一天。',4.3,'lock',{cues:[.06,.4],resultAt:.69})
R.resultTime=(p,ctx)=>{
 const second=R.cues(p,ctx)[1]
 let k=p.resultAt??Math.max(.715,second+.42*(1-second))
 if(typeof k==='string'&&k.startsWith('@')&&ctx?.at)k=(ctx.at(k)-ctx.t0)/ctx.d
 must(Number.isFinite(k)&&k>second&&k<1,'结果必须在第二个口播落点后，且早于本镜结束')
 return k
}
// The financial result is shared by the inspector and the renderer.
R.presenterCompute=p=>{
 const id=p.scene.slice(5),[a,b,c,d,e]=p.data[0]||[],unit=p.unit||''
 if(p.expand!=null)must(['label','inset'].includes(id)&&typeof p.expand==='boolean','展开实拍使用布尔值')
 const short=(...s)=>s.forEach(v=>plain(v,7))
 if(id!=='pause'&&p.title)plain(p.title,14)
 if(R.catalog[p.scene]?.composition)return R.validateComposition(p)
 if(R.catalog[p.scene]?.desk)return R.deskCompute(p)
 const money=()=>must(!/[%％]|百分点|基点/.test(unit),'此处使用金额或数量单位。利率变化请选择百分点组件')
 for(const x of [a,b,c,d,e])if(typeof x==='number'){
  must(!x||Math.abs(x)>=.0001,'请换算单位以便手机显示')
  must(N(x).length<=12,'读数太长，请换算单位')
 }
 switch(id){
  case 'question': case 'verdict':plain(a,13);break
  case 'figure':plain(a,14);short(b);break
  case 'contrast':short(a,b);break
  case 'route':short(a,c,e);plain(b,5);plain(d,5);break
  case 'change':short(a,c);money();return ['差额',S(d-b)+unit]
  case 'rate':short(a,c);return ['相差',S(d-b)+'个百分点']
  case 'cash':
   short(a,c);money();must(b>=0&&d>=0,'收款和付款均填非负值')
   return ['净收付款',S(b-d)+unit]
  case 'label':
   plain(b,5);plain(c,5)
   {
    const angle=p.data[0][6],width=p.data[0][5],t=Math.abs(Math.sin(angle*Math.PI/180))
    must(Math.abs(angle)<=20&&width>=.27&&width<=.88,'批注宽度 0.27–0.88，倾角在 ±20° 以内')
    const dx=width*.49*t,dy=width*.5625*t
    must(d-dx>=0&&d+width+dx<=1.01&&e-dy>=.018&&e+width*.28+dy<.95,'批注超出画面范围')
   }
   break
  case 'interval':return R.presenterCompute({scene:'rv-h-term',title:'',data:[[b,c,d,e]]})
  case 'receipt':
  case 'term':
   short(a,c);must([b,d].every(v=>Number.isInteger(v)&&v>=0&&v<=9999),'期限为 0–9999 天的整数')
   return b===d?['同日到期','0天']:[(b<d?a:c)+'在先',N(Math.abs(b-d))+'天']
  case 'unit':
   money();must(a>=0&&b>=0,'单价和变动成本不能为负')
   return ['单位贡献',N(a-b)+unit]
  case 'volume':{
   short(a,c);money();must([b,d,e].every(v=>v>=0),'单价与变动成本不能为负')
   if(b<=e||d<=e)return ['有一档贡献非正','不比较倍数']
   const top=Math.round((b-e)*1e6),bottom=Math.round((d-e)*1e6)
   const factor=top/bottom
   must(factor>=.0001&&factor<1e7,'倍数超出显示范围')
   return ['等额贡献所需销量',(Math.abs(factor-Math.round(factor*1e4)/1e4)>1e-10?'约':'')+N(factor)+'倍']
  }
  case 'share':short(a,c);money();must(d>0&&b>=0&&b<=d,'总量需为正，部分不可超出总量')
   return [a+'占比',R.pct(b/d)]
  case 'pair':short(b,d);break
  case 'record':
   must(b>=0&&b<=1&&c>=0&&c<d&&d<=1,'原件定位为 0–1 的比例，终点在起点右方')
   must(!a?.zoom||a.zoom===1,'原件按原图定位，请不要缩放原件')
   break
 }
 return null
}
})(globalThis.Reels)
