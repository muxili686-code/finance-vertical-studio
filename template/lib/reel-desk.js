// Reusable evidence and arithmetic for a continuous 9:16 presenter.
// Every public sample is fictional. The automatic director supplies its own operands.
(function(R){
'use strict'
const {must,plain,fmt:N,signed:S,pct:P}=R
const field='现场对比',proof='原件精读',money='单笔生意',report='财报与资金'
const doc='assets/studio/docpage-sample.png'
function add(id,label,group,title,fields,data,says,use,seconds,sounds,opts={}){
 R.addPresenter(id,label,group,title,fields,data,says,use,seconds,sounds,opts)
 const d=R.catalog['rv-h-'+id]
 d.desk=true
 d.fullFrame=['loupe','wipe','strip','proof','pricetag'].includes(id)
 if(d.media)d.media.rows=data.length
}
add('loupe','实拍放大镜',field,'看这批货','%现场 #圆心X #圆心Y #倍率',[['仓库',.625,.503,1.95]],'看清这批纸箱的包装','在已构图的实拍上同步放大一处细节。圆心按手机画幅 0–1 定位，始终指向同一帧。',4.2,'glass ink',{cues:[.22,.52]})
add('wipe','左右揭开对照',field,'','%左画面 左侧 %右画面 右侧 #分界比例',[['工厂','生产','仓库','仓储',.5]],'生产和仓储各占了多大空间','一个滑动分界揭开第二张照片或视频。两段影片从同一时刻向前播放，适合相同机位与同口径前后对照。',5.1,'turn sweep',{cues:[.09,.47]})
add('contact','双照片接力',field,'','%左图 左说明 %右图 右说明',[['采摘','上游采摘','烘焙','下游烘焙']],'从采摘到烘焙，谁承担了成本','讲者胸前先后摊开两张照片或视频。第二张进入时才开始播放，适合对照两家公司、产品和产业环节。',5.3,'xy07_card xy08_card',{cues:[.1,.48]})
add('strip','三段横片顺次铺开',field,'','%实拍 环节',[['采摘','采摘'],['烘焙','烘焙'],['萃取','萃取']],'从采摘到烘焙，再到一杯咖啡','三幅横片沿讲述顺序入场。第一段从头播放，第二、三段分别在两个落点启动。',5.7,'turn turn',{cues:[.29,.61]})
add('quote','从原件摘出一句',proof,'','%原件 #行位置 #起点 #终点 摘录',[[doc,.543,.098,.49,'变动2.4个百分点']],'这里写的是变动二点四个百分点','用真实原件和口播逐字核对。先看行内荧光标记，再把关键短语抽到讲者前。保留限定词和符号。',5.1,'xy23_paper xy21_pen',{cues:[.13,.55]})
add('proof','实拍配原文剪报',proof,'毛利率说明','%现场 %原件 #行位置 #起点 #终点',[['工厂',doc,.543,.098,.49]],'毛利率的变化要看报告怎么解释','现场或相关素材占满画面，把原文对应行铺在下方再划线。两个素材位可换图片、录屏或视频。',5.3,'xy23_paper xy21_pen',{cues:[.22,.58]})
add('filepair','两处原文同屏核对',proof,'','%原件 短标签 #行位置 #起点 #终点',[[doc,'摘要',.543,.098,.49],[doc,'下文',.642,.098,.53]],'把摘要和下文放在一起读','两段原文沿同一基线排版。每行可独立指定原件和高亮范围。适合公告修订、财报前后文与条款核实。',5.9,'paper ink',{cues:[.085,.49]})
add('pricetag','现场划价签',field,'咖啡售价','%商品 #原价 #现价 #横坐标 #纵坐标',[['萃取',20,16,.096,.459]],'原来二十元，现在十六元','从实拍上放下挂签。划掉旧价再显示现价与差额。仅用于同一商品的两次报价，坐标为价签左上角。',4.3,'xy14_hang xy21_pen',{unit:'元',cues:[.105,.51]})
add('commission','一笔订单扣佣',money,'每笔结算','#订单金额 #佣金率',[[80,12.5]],'订单80元，抽佣率12.5%','只扣按比例计算的佣金。填百分数 12.5，不填 0.125。保留金额还没有扣其他成本。',4.7,'xy39_printer xy03_cash',{unit:'元',cues:[.1,.54]})
add('waterfall','单件成本逐项扣除',money,'每单售价','#单价 成本项一 #成本一 成本项二 #成本二 成本项三 #成本三',[[20,'原料',7,'履约',3,'渠道',2]],'每单20元，扣掉三项成本','将三项互不重叠的单位变动成本依次扣除。只算贡献额，不推断净利润。',5.6,'key lock',{unit:'元',cues:[.11,.69]})
add('breakeven','保本销量计数',money,'每天保本量','#单价 #单位变动成本 #期间固定成本 数量单位',[[20,12,2400,'杯']],'每杯贡献8元，每天卖多少杯','假定单价和单位变动成本固定。保本量向上取整，贡献非正时不显示虚假的销量。固定成本与标题期间一致。可用 priceFirst 按售价、变动成本、固定成本和结果分拍讲解。',5.8,'counter seal',{unit:'元',cues:[.12,.58],priceFirst:false})
add('usage','AI 输入输出计费',money,'单次调用费用','#输入量 #输出量 #每百万输入价 #每百万输出价',[[80000,12000,2.5,10]],'输入8万，输出1.2万','前两列是实际 token 数，后两列是每百万 token 的各自单价。不含缓存、折扣或其他费用。',5.4,'key glass',{unit:'元',cues:[.11,.56]})
add('target','计划完成刻度',report,'全年交付计划','#已完成 #计划值',[[86,100]],'计划一百家，目前交付了八十六家','同一口径和期间。沿刻度看目标差距，超过目标时保留超过 100% 的实际值。',4.7,'counter lock',{unit:'家',cues:[.12,.56]})
add('yoy','财报两期变化',report,'营业收入','前期 #前值 本期 #本值',[['去年同期',80,'本期',100]],'去年同期八十亿，今年一百亿','同一口径的两期读数。正基数才计算相对变动，零或负基数仅报告差额。',4.8,'paper key',{unit:'亿元',cues:[.095,.54]})
add('coverage','到期资金覆盖',report,'本月到期','#可动用资金 #到期金额',[[62,90]],'本月到期90万，能覆盖吗','在同一截止日比较可用金额和到期金额。只算静态差额，不由此判断违约。',4.8,'key lock',{unit:'万元',cues:[.12,.55]})
add('interest','利率变动算年息',report,'一年利息差','#固定本金 #原年利率 #新年利率',[[100,3.5,3.1]],'固定本金100万，年息少多少','假设本金全年不变，按单利计算年息差。利率按百分数填写，变动按基点显示。',5.2,'turn lock',{unit:'万元',cues:[.1,.54]})

const inside=(v,a,b)=>Number.isFinite(v)&&v>=a&&v<=b
function original(item,y,left,right){
 must(inside(y,0,1)&&inside(left,0,1)&&inside(right,0,1)&&right-left>=.035,'高亮范围以原件宽高的 0–1 比例表示，起点应在终点左侧')
 must((item?.zoom??1)===1,'原件请用原图定位，勿再次缩放')
}
const rate=x=>must(inside(x,0,100)&&Math.abs(Math.round(x*1e4)-x*1e4)<1e-7,'费率按 0 到 100 之间的百分数填写，最多四位小数')
const value=x=>must(inside(x,0,99999999.9999)&&Math.abs(Math.round(x*1e4)-x*1e4)<.0003,'金额或数量为非负值，保留至多四位小数，过大时请换算单位')
const small=(v,unit)=>v!==0&&Math.abs(v)<.00005?'不足0.0001'+unit:N(v)+unit
const diff=(v,unit)=>v!==0&&Math.abs(v)<.00005?(v>0?'增加':'减少')+'不足0.0001'+unit:S(v)+unit
const zero=n=>Math.abs(n)<1e-12?0:n
R.deskCompute=p=>{
 const key=p.scene.slice(5),[a,b,c,d,e,f,g]=p.data[0],u=p.unit||''
 if(p.priceFirst!=null)must(key==='breakeven'&&typeof p.priceFirst==='boolean','先讲售价只适用于保本销量，使用布尔值')
 if(key==='breakeven'&&p.resultAt!=null)must(p.priceFirst===true,'只有先讲售价才需要第三拍结果时间')
 const amount=()=>must(u.trim()&&!/[%％‰]|点|倍|负/.test(u),'请使用金额或数量单位，百分比另填百分数')
 const short=(v,n=6)=>plain(v,n)
 const check=(...vs)=>{
  amount()
  if(key!=='target')must(!/^(?:日|天|周|年|月|季度?|个|杯|台|家|件|人|份|小时|分钟|秒)$/.test(u),'请使用金额单位')
  vs.forEach(value)
 }
 switch(key){
 case 'loupe':
  must(inside(b,.21,.72)&&inside(c,.18,.51)&&inside(d,1.2,4),'放大镜圆心 X 为 0.21–0.72，Y 为 0.18–0.51，倍率为 1.2–4')
  break
 case 'wipe':short(b);short(d);must(inside(e,.35,.65),'对照分界比例为 0.35–0.65');break
 case 'contact':short(b,8);short(d,8);break
 case 'strip':for(const r of p.data)short(r[1],7);break
 case 'quote':original(a,b,c,d);short(e,14);break
 case 'proof':original(b,c,d,e);break
 case 'filepair':for(const [item,label,y,l,r] of p.data){short(label,4);original(item,y,l,r)}break
 case 'pricetag':
  check(b,c)
  must(inside(d,.055,.375)&&inside(e,.16,.509),'价签横坐标为 0.055–0.375，纵坐标为 0.16–0.509')
  return ['价差',diff(zero(c-b),u)]
 case 'commission':
  check(a);rate(b)
  return ['扣佣后',small(a*(100-b)/100,u)]
 case 'waterfall':
  check(a,c,e,g);short(b,4);short(d,4);short(f,4)
  must(new Set([b,d,f]).size===3,'请分别列出三项不同的变动成本')
  return ['单位贡献',N(zero(a-c-e-g))+u]
 case 'breakeven':{
  check(a,b,c);short(d,3)
  const margin=Math.round(a*1e4)-Math.round(b*1e4),fixed=Math.round(c*1e4)
  if(margin<=0)return [!fixed?'无固定成本':'单位贡献非正',!fixed?'无须摊销':'无法覆盖']
  const cnt=Math.ceil(fixed/margin)
  must(cnt<1e9,'数量过大，请统一换算计量单位')
  return ['至少售出',N(cnt)+d]
 }
 case 'usage':{
  check(c,d)
  must([a,b].every(n=>Number.isSafeInteger(n)&&inside(n,0,1e9)),'用量请填 0 到 10 亿的 token 整数')
  const cost=(a*c+b*d)/1e6
  must(cost<1e8,'费用过大，请换算币种单位')
  return ['合计',small(cost,u)]
 }
 case 'target':
  check(a,b);must(b>0,'计划值要大于零')
  must(a/b<1e5,'计划值与实际值单位可能不统一')
  return ['完成率',a>0&&a/b<.00005?'不足0.01%':P(a/b)]
 case 'yoy':
  amount();short(a);short(c);value(Math.abs(b));value(Math.abs(d));must(a!==c,'请标出两个不同的期间')
  if(b<=0)return ['两期差额',diff(zero(d-b),u)]
  if(Math.abs((d-b)/b)>=1e5)return ['两期差额',diff(zero(d-b),u)]
  return ['相对变动',diff(zero((d-b)*100/b),'%')]
 case 'coverage':
  check(a,b)
  return a<b?['尚未覆盖',N(b-a)+u]:a===b?['恰好覆盖','0'+u]:['覆盖后余量',N(a-b)+u]
 case 'interest':
  check(a);rate(b);rate(c)
  return ['全年利息差',diff(zero(a*(c-b)/100),u)]
 default:throw Error('未知证据或经营组件 '+key)
 }
 return null
}
})(globalThis.Reels)
