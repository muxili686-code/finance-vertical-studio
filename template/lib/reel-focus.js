// Portrait finance sequences. The registry is also loaded by the headless audio pass.
(function(R){
'use strict'
const {must,plain,sum,fmt:N,signed:S}=R
const doc='assets/studio/docpage-sample.png',web='assets/studio/webshot-sample.png'
let group='F · 连续对比'
function define(key,label,title,says,fields,data,use,extra={},sfx='',seconds=5,range){
 const id='f-'+key,scene='rv-'+id,columns=fields.split(' ')
 const example={scene,title,says,data,...extra}
 const slots=columns.filter(k=>k.startsWith('%')).map(k=>k.slice(1))
 const d=R.catalog[scene]={feature:true,group,label,columns,example,use,seconds,sounds:sfx.split(' ').filter(Boolean)}
 if(slots.length)d.media={slots,rows:data.length,accepts:['photo','image','clip'],audio:'silent',example:{clip:'cutaway',fit:'cover',x:.5,y:.5,offset:0,speed:1,end:'hold'}}
 if(range)R.variable[id]=range
 if(['ledger','duet','brief','strip','reel'].includes(key))R.hostIds.add(id)
}
const monthly=[['1月',32,-28],['2月',28,-37],['3月',41,-38],['4月',35,-36],['5月',39,-31],['6月',48,-34]]
const accounts={axes:['收款','付款','净额'],unit:'万元'}
define('ledger','口播底表逐格填','这笔钱留下了多少','假设六月收款四十八万，付了三十四万','期间 #第一项 #第二项',[monthly.at(-1)],
 '在口播下沿逐格填两项带符号的金额，自动求和。流出填负数。与走势、汇总共用同一行。',{...accounts,img:'街景',hold:false},'key lock')
define('trend','正负柱图连底表','每月现金净额','蓝色是流入，橙色是流出','期间 #第一项 #第二项',monthly,
 '按时间画正负堆叠柱和净额折线。最后一期与口播底表同位，hold 为真时不重复入场。',{...accounts,avatar:true,hold:true},'sweep glass',6,[2,12])
define('matrix','多期底表展开','把半年放在一起','看每一行的净额，就知道哪几个月没留下钱','期间 #第一项 #第二项',monthly,
 '从同一条末行往上展开。逐行核对金额，不把规模不同的期间当成可加总项目。',{...accounts,avatar:true,hold:true},'paper key',5.5,[2,6])
define('duet','双向资金卡','钱从哪来，到哪去','左边是付出去的，右边是收回来的','项目 #金额',[['付款',34],['收款',48]],
 '真人下方一出一入。方向随左右卡片固定，金额均填非负值。接双景切换可保留两卡。',{unit:'万元',img:'街景',hold:false},'turn key')
define('share','构成扇区推近','哪一块占得最多','每一项都用同一个总量作分母','类别 #数额',[['材料',41],['人力',29],['物流',18],['其他',12]],
 '按同口径非负数据计算占比。锁定 focus 指定项，分离扇区并连到标签，右上角可留讲者。',{unit:'万元',focus:1,avatar:true},'sweep glass',5.4,[2,5])
define('rank','名次换位','谁在加速','把上期和本期放在同一把尺子上','名称 #之前 #之后',[['一店',38,42],['二店',32,51],['三店',29,24],['四店',22,31]],
 '同量纲条形按两期真实值换位。并列时显示相同名次，中间移动过程不编造销量。',{axes:['上月','本月'],unit:'万单',avatar:true},'turn counter',5.5,[2,6])

group='F · 资金与风险'
define('link','双向交易路径','谁把钱给了谁','一边交货，另一边付款','上方 下方 上行动作 下行动作',[['供应商','门店','付款','交货']],
 '两端固定，先标上行再标下行。可换成借款还本、供应商结算、云端与客户的服务交换。',{avatar:true},'key turn')
const fund=['企业','融资平台','资金方']
define('flow','三方资金流','钱是怎么走的','先看资金如何经过中间一层到达企业','顶端 中间 底端 上段动作 下段动作',[[...fund,'放款','出资']],
 '按出资、使用两步点亮，反向时从上往下。主体、两段动作、方向都能替换。',{direction:'up',avatar:true,hold:false},'key sweep',5.8)
define('lock','回款中断传导','哪一环出了问题','假如企业没有如期付款，下一段也会承压','顶端 中间 底端 触发条件',[[...fund,'回款延期']],
 '沿用三方资金图。先在第一段制动，再让下游降色。用于已核实的风险事件或口播明确的假设。',{avatar:true,hold:true},'lock')
define('term','期限错配透视','两端差多久','资金三十天到期，货款九十天才到账','资产端 #收回天数 资金端 #到期天数',[['应收货款',90,'借款',30]],
 '以同一起点的天数画两条期限轴。自动判断谁先到期和相差几天，不推定一定违约。',{avatar:true},'key glass')
define('rollup','利息滚入本金','利息如何滚进本金','假设每期末把利息计入本金','#本金 #每期利率 #期数',[[100,5,3]],
 '本金乘以一加每期利率的期数次方。逐期算新增利息和期末本息，利率填百分数。',{unit:'万元',avatar:true},'counter lock',6)
define('chapters','三张论点卡','品牌靠什么定价','先拆成本，再看渠道，最后看复购','论点 追问',[['成本','原料花了多少'],['渠道','谁在为位置买单'],['复购','顾客还回来吗']],
 '把三个追问依次翻开。用作品牌拆解、报告目录或段落复盘，不需要头像。',{},'turn key',5.5)

group='F · 讲者与资料'
define('screen','上片下讲者','先看这道工序','从原料到出品，中间多了哪些环节','%画面',[['萃取']],
 '上方实拍，中间放一句话，下方保留讲者肩像。实拍内不重复打标题。无主讲则全屏。',{avatar:true,layout:'lower',presentAt:0},'')
define('orbit','圆窗伴随插片','看交付现场','镜头从产线转到交付现场','%画面',[['码头']],
 '真人圆窗压在左上边缘，实拍重点留在中间。字幕贴近实拍下沿。',{avatar:true,layout:'corner',presentAt:0},'')
define('brief','上人下文划线','看原文怎么写','这份公告最重要的是这一行','%原文 #位置 #起笔 #收笔',[[doc,.32,.07,.8]],
 '上方保留真人，下方放截图或录屏。位置是原文高度比例，左右是宽度比例。用真实原图划线。',{img:'书桌',avatar:true},'paper ink',5.2)
define('doc','长报全屏跟读','回到报告里的数字','把原文推到要核对的那一行','%原文 #起点 #终点',[[doc,.16,.638]],
 '全文铺底，阅读窗滚到指定高度，讲者落在下方。两点按页面高度比例填写，不添加仿造报道。',{avatar:true},'turn ink',5.6)
define('cover','实景压题','供给为什么跟不上','把注意力放在交货日期上','%画面 重点',[[ '仓库','交付周期' ]],
 '在现场或相关视频上叠加主题和一条划线短语。背景保留运动，适合财经要闻开头。',{avatar:true},'key ink',4)
define('print','报道叠放校读','哪一处变了','先打开网页，再对照另一份文件','%资料 线索',[[web,'首版条款'],[doc,'后续修订']],
 '两份官网或报道按顺序从后向前推移，保留前一页边缘。线索可留空。视频从各自露出时播放。',{avatar:true},'paper turn',5.5)

group='F · 连续插片'
define('quote','事件叠行情','这段时间价格怎么走','把同一口径的四个报价连起来看','%事件 #起点 #第二点 #第三点 #终点',[['黄金',120,112,124,132]],
 '事件图片或视频叠上四个等间隔读数，逐点连线，自动算首尾变动率。用于报价和指数。',{unit:'元',avatar:true},'sweep glass')
define('spot','实景圆形特写','看里面这一层','把镜头拉近看，差异在这一道工序','%全景 %特写 标记',[['工厂','商品','细节']],
 '全景持续播放，圆形特写从右上展开，随后放大接管画面。两处都支持照片或视频。',{avatar:true},'key sweep')
define('strip','真人下方产品列','放在一起算','对比三件商品的价格和规格','%画面 短名 标值',[['水杯','随行杯','59 元'],['手袋','手袋','129 元'],['球鞋','跑鞋','269 元']],
 '真人在上方，同高的商品图、人物照片或视频在下方逐个弹出。每项单独写单位，标值可空。',{img:'街景'},'paper key',5.5,[1,4])
define('reel','按句连剪回讲者','','从加工到仓储，再到发运','%画面',[['工厂'],['仓库'],['码头']],
 '连切两到五段实拍，小窗和字幕位置保持稳定。cuts 按词切换，每段独立起播。returnAt 设为 1 取消回切。',{cuts:[],returnAt:.84,avatar:true,layout:'lower',presentAt:0},'',7,[2,5])
define('cross','双景切换留数','两笔钱去哪了','付款看进货，收款看销售','%支出画面 支出项 #支出额 %收入画面 收入项 #收入额',[['烘焙','付款',34,'萃取','收款',48]],
 '保留双向资金卡，两个关联镜头与说明对象同步切换。先支出后收入，均写非负值。',{unit:'万元',hold:true},'turn')
define('pins','原图多点定位','这几处要一起看','从左侧的货架看向右侧的出货区','%原图 点一 #横一 #纵一 点二 #横二 #纵二',[['仓库','备货',.25,.56,'出库',.78,.39]],
 '直接在所给地图、官网或视频上定位两处。坐标按可见框宽高的 0–1 比例填写，不代造地图。',{avatar:true},'key glass')

R.focusCuts=(p,ctx)=>{
 const n=p.data.length
 const time=x=>typeof x==='string'&&x.startsWith('@')&&ctx?.at?(ctx.at(x)-ctx.t0)/ctx.d:x
 const end=time(p.returnAt??1)
 must(Number.isFinite(end)&&end>0&&end<=1,'returnAt 要在镜内，或填 1 关闭回切')
 must((p.presentAt??0)<end,'讲者入画需要早于回切')
 const spec=p.cuts??[]
 must(Array.isArray(spec)&&(!spec.length||spec.length===n-1),'cuts 需比素材数量少一个，或留空均分')
 const start=p.cutIn??0
 must(Number.isFinite(start)&&start>=0&&start<end,'实拍切入应早于回切')
 const edges=[start,...(spec.length?spec.map(time):p.data.slice(1).map((_,i)=>start+(i+1)*(end-start)/n)),end]
 must(edges.every((x,i)=>Number.isFinite(x)&&(!i||x>edges[i-1])),'连剪时刻须递增且早于回切，锚点需要有效字幕')
 return edges
}
R.focusCompute=p=>{
 const id=p.scene.slice(5),r=p.data,x=r[0],v=r.map(t=>t[1]),u=p.unit||''
 const pos=(xs,zero=true)=>must(xs.every(x=>zero?x>=0:x>0),zero?'请输入非负数':'请输入大于零的数值')
 const ratio=(...a)=>must(a.every(n=>n>=0&&n<=1),'定位点的范围为 0–1')
 const labels=(n)=>{must(Array.isArray(p.axes)&&p.axes.length===n,'请填 '+n+' 个表头');p.axes.forEach(s=>plain(s,6))}
 if(p.presentAt!=null)must(Number.isFinite(p.presentAt)&&p.presentAt>=0&&p.presentAt<=.9,'讲者入画请填 0–0.9 的镜内比例')
 if(p.layout!=null)must(['screen','reel','orbit'].includes(id)&&['lower','corner','front','clean'].includes(p.layout),'实拍布局需选 lower、corner、front 或 clean')
 if(p.hold!=null)must(typeof p.hold==='boolean','hold 需要布尔值')
 // Values that round to zero should be rescaled before putting them on a phone.
 for(const row of r)for(const val of row)if(typeof val==='number')must(!val||Math.abs(val)>=.0001,'数值过小，请换算单位')
 switch(id){
 case 'ledger':case 'trend':case 'matrix':
  labels(3)
  for(const [k] of r)plain(k,6)
  must(new Set(r.map(x=>x[0])).size===r.length,'同一表内的期间名称不能重复')
  return [p.axes[2],S(r.at(-1)[1]+r.at(-1)[2])+u]
 case 'rank':labels(2);pos(r.flatMap(a=>a.slice(1)));break
 case 'duet':pos(v);break
 case 'cross':pos([x[2],x[5]]);break
 case 'share':{
  pos(v)
  must(sum(v)>0&&Number.isInteger(p.focus)&&p.focus>=1&&p.focus<=r.length,'总量须为正，focus 从 1 起填写行号')
  const [label,n]=r[p.focus-1]
  return [label,R.pct(n/sum(v))]
 }
 case 'term':{
  const [a,d,b,t]=x
  pos([d,t]);must([d,t].every(Number.isInteger),'天数须为整数')
  return [d===t?'同日到期':(d>t?b:a)+'在先',N(Math.abs(d-t))+'天']
 }
 case 'rollup':{
  const [b,rate,n]=x
  must(b>0&&rate>=0&&rate<=1000&&Number.isInteger(n)&&n>0&&n<=6,'本金为正，每期利率 0–1000，期数 1–6')
  const total=b*(1+rate/100)**n
  must(total<1e11,'本息数值过大，请换算单位')
  return ['期末本息',N(total)+u]
 }
 case 'flow':must(['up','down'].includes(p.direction),'资金方向选择 up 或 down');break
 case 'quote':pos(x.slice(1));must(x[1]>0,'首期报价应大于零');return ['首尾变动',S((x[4]-x[1])/x[1]*100)+'%']
 case 'brief':ratio(...x.slice(1));must(x[3]>x[2],'划线终点应在起笔右侧');break
 case 'doc':ratio(x[1],x[2]);break
 case 'pins':ratio(x[2],x[3],x[5],x[6]);break
 }
 return null
}
})(globalThis.Reels)
