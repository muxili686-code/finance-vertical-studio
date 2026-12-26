// Additional families for narration, business, research and cross-topic explainers.
(function(R){
'use strict'
const {must,fmt:N,pct:P,signed:S,sum}=R
let group
function add(id,label,says,title,keys,data,settings={},sound='key glass',use=says,bounds){
 const scene='rv-'+id
 const example={scene,says,title,data,...settings}
 R.catalog[scene]={label,group,columns:keys?keys.split(' '):[],example,sounds:sound.split(' ').filter(Boolean),use,seconds:settings.img?4:5}
 if(bounds)R.variable[id]=bounds
}
const host={img:'街景'},source='虚构示例 · 同一口径',money={unit:'元',source},numbers={unit:'件',source}
group='口播节奏'
for(const s of ['rest','hook','aside','answer','numberpair','cueword','myth','bookmark'])R.hostIds.add(s)
add('rest','纯口播留白','这一句留给真人讲','回到现场','',[],host,'','保留原人声、字幕和真人，清空图形。可单独叠挂件。无真人时用静帧。')
add('hook','悬念揭字','为什么门店排队还会亏','排队两小时','先藏后显',[['却还在亏钱？']],host,'reverse seal','第一行先出，遮片滑开才出现反差。只写已核实的反差。')
add('aside','两侧短评','大家担心的其实不同','两种疑问','左侧 右侧',[['贵不贵？','划算吗？']],host,'key key','两侧依次出现疑问，留出人脸中心。适合谈观点分歧。')
add('answer','评论回复','先回一个很实际的问题','评论区提问','问题 回答',[['营业额等于利润吗？','还要扣成本']],host,'paper lock','用真实问题或虚构演示，隐藏头像和个人账号。')
add('numberpair','真人双数对比','先记住两个数字','同一款商品','标签 数值',[['原价','120 元'],['到手价','86 元']],{...host,source},'key glass','真人上半身保留，两条数字并排停在胸前。')
add('cueword','关键词定格','这件事的关键词是周转','抓住关键词','关键词 注释',[['周转','从进货到回款']],host,'seal','在重读词落下大字，解释沿底线展开。关键字宜 2–5 字。')
add('myth','判断翻牌','售罄一定代表赚钱了吗','售罄就赚钱？','判定 理由',[['未必','可能只是库存少']],host,'turn lock','先给一个判断题，翻出答案和一句理由。')
add('bookmark','真人章节定位','第二步回到单位成本','追踪一张订单','序号 小节',[['02','每单能留下多少钱']],host,'turn','小节序号固定在脸左侧，胸前接小节名。')
group='经营公式'
add('gross','毛利拆解','一张订单的毛利怎么算','每单能赚多少','#收入 #营业成本',[[80,52]],money,'key counter','收入减营业成本等于毛利，按同一口径算毛利率。收入为零时隐藏比例。')
add('discount','折扣再减券','折扣和优惠券叠加','最后付多少钱','#原价 #折后百分数 #优惠券',[[160,80,15]],money,'paper lock','先按原价的百分数打折，再减去固定券额，实付不低于零。')
add('change','同比与差额','差额和增幅怎样区分','同比增长多少','时期 #读数',[['去年同期',300],['今年同期',360]],numbers,'counter glass','上年同期作为分母，基期小于等于零时只报绝对差额。')
add('debt','资产负债恒等式','资产的资金来自哪里','负债与权益','#资产 #负债',[[500,320]],{unit:'万元',source},'key lock','权益等于资产减负债。负权益明确标记，支持负债高于资产。')
add('runway','现金可用月数','按目前速度还能撑多久','账面现金能用多久','#可用现金 #月流出 #月流入',[[120,45,25]],{unit:'万元',source:'恒定净流出 · 静态示例'},'counter lock','可用现金除以每月净流出，净流出非正时不估算耗尽时间。')
add('inventory','库存可售天数','存货够卖多少天','货架还能撑几天','#当前库存 #日均销量',[[850,75]],{unit:'件',source:'不补货 · 日销量恒定'},'key counter','按当前库存除以日均销量，销量为零时不报可售天数。')
add('efficiency','人均产出','人数不变时要看人均','每人每天完成几单','#产出 #人数 #天数',[[3360,12,7]],{unit:'单',source},'key glass','同一群体的总产出除以人数和天数。')
add('basket','加权均价','不能把单价直接平均','真实平均售价','规格 #单价 #销量',[['小杯',15,25],['中杯',20,55],['大杯',26,20]],money,'counter glass','以各规格销量为权重，分子是总销售额。',[2,5])
group='统计与市场'
add('scatter','双变量散点','客流多就一定卖得贵吗','客流和客单价','对象 #横轴 #纵轴',[['甲',25,32],['乙',82,54],['丙',65,40],['丁',45,71]],{source:'示例观察 · 不解释因果',axes:['客流 / 人','单价 / 元']},'key glass','横纵轴按数据范围缩放，点旁保留标号。不要把相关解释为因果。',[2,6])
add('median','均值与中位数','一个大单怎样拉高平均数','典型订单有多大','订单 #金额',[['甲',20],['乙',25],['丙',26],['丁',29],['戊',170]],money,'counter glass','按数值排序，奇偶样本分别取中间或中间两项均值。',[3,7])
add('matrix','定性四象限','优先做哪一件事','两条轴分四类','象限 样例',[['高价值低难度','马上做'],['高价值高难度','拆分做'],['低价值低难度','顺手做'],['低价值高难度','暂缓']],{source:'讨论示例 · 无数值尺度',axes:['难度','价值']},'sweep lock','顺序为左上、右上、左下、右下。横轴向右增大，纵轴向上增大。')
add('share','分项圆环','单看总数容易漏掉结构','订单来自哪里','来源 #数量',[['自营',56],['外送',31],['团购',13]],{unit:'单',source},'sweep counter','按非负数据求各项在总数中的占比，色序跟随输入顺序。',[2,5])
add('spark','多组迷你趋势','哪一组在加速','四周变化','分组 #第一周 #第二周 #第三周 #第四周',[['甲线',30,35,56,74],['乙线',61,38,50,47],['丙线',68,63,52,30]],numbers,'sweep glass','同一纵轴范围的四周趋势，右侧显示末值。',[2,4])
add('sigma','上下界带状图','估计值有多大波动范围','三种情形的跨度','时期 #下限 #中值 #上限',[['一季',30,40,48],['二季',35,48,60],['三季',32,60,75],['四季',45,67,90]],{unit:'吨',source:'假设区间 · 不含概率'},'sweep glass','中线为输入的基准值，色带连接上下界，不能当置信区间。',[3,6])
add('candle','开高低收','一根蜡烛线怎么看','读懂四个价格','#开盘 #最高 #最低 #收盘',[[32,45,28,40]],{unit:'元',source:'虚构行情 · 仅示意'},'key lock','只讲一个区间的开高低收，实体按红涨绿跌标识，校验高低范围。')
add('pareto','头部集中度','前两项占到多少','需求集中在哪里','类别 #数量',[['西区',20],['北区',42],['南区',27],['东区',11]],numbers,'counter seal','按数量降序排列，折线是累计占比，结论报前两项合计。',[3,6])
group='图文叙事'
add('duo','双物件选择','两件商品差在哪里','同价买哪一个','*物件 标签 理由',[['跑鞋','通勤','每天走路'],['帆布鞋','出游','轻便好收']],{source:'示例 · 使用场景'},'sweep lock','用两个透明物件对照需求和理由。也可换成工具、原料或图标。')
add('timelinepic','图文年鉴','把演变放在同一页看','从店内走到线上','%照片 时间 事件',[['街景','2022','开第一家店'],['仓库','2024','建区域仓'],['商品','2026','尝试线上零售']],{source:'虚构发展历程'},'turn key','一张照片配一个日期和事件，适合人物、历史、产品迭代。',[2,4])
add('archive','对象档案','先认清这家公司的业务','样本公司','字段 内容',[['主营','仓储配送'],['客户','本地商家'],['结算','按月对账']],{img:'仓库',source:'虚构档案'},'paper key','用一张环境照和简短字段介绍对象，支持人物、地点、机构。',[2,4])
add('glossary','双语术语','报表中的英文怎么理解','收入','英文 常见译法 容易误读',[['Revenue','营业收入','不能直接等同利润']],{source:'术语示例'},'paper ink','外文或简称先亮出，再落译文和一条辨析。')
add('proofread','原文旁批','条件经常藏在句子后半段','找出限制条件','原句前段 原句后段 旁批',[['允许提前结算','须经双方书面同意','须双方同意']],{source:'示例合同 · 第六条'},'paper ink','逐字摘录原文，在下方单独写出解读，避免混为原话。')
add('chat','对话推演','两方怎么谈付款时间','一次模拟协商','角色 发言',[['商家','可以先发货吗？'],['客户','能等验收后付款吗？'],['商家','先约定验收期限。']],{source:'虚构对话'},'key key','交替出现两方的发言，适合模拟谈判、追问。',[2,4])
add('maplist','行程站牌','一次出差有几次交接','货物去往何处','时间 地点 动作',[['08:20','产地','装货'],['12:30','中转站','换车'],['17:45','门店','签收']],{source:'假设行程 · 当地时间'},'turn lock','沿时间从上往下排，站点可以替换为岗位或流程。',[2,5])
add('reveal','物件溯源','手里这杯从哪里来','追一件商品','%现场 注解',[['采摘','上游原料'],['烘焙','中游加工'],['街景','终端销售']],{prop:'咖啡',source:'流程示意'},'sweep reverse','保持同一件物品固定，让三处背景依次接力。')
group='通识与表达'
add('clock','时钟跨度','跨过午夜也要算清楚','一班工作多久','起点 终点',[['21:30','06:15']],{source:'示例 · 终点更早视作次日'},'key counter','用 24 小时 HH:mm 时间，按不满一天的区间计算，不扣休息时间。')
add('flow','流向分配','一批订单分给谁','这批货如何分流','目的地 #数量',[['城区',58],['郊区',27],['外地',15]],numbers,'sweep glass','左侧为合计，右侧流带宽度与分配量成正比。',[2,4])
add('balance','天平对照','两边差多少','取舍怎么比','选项 #分量',[['时间成本',72],['费用节省',48]],{unit:'分',source:'主观评分示例 · 非实测'},'key lock','两边单位一致，天平只表示相对大小。')
add('equation','公式分解','把一个公式翻译成人话','效率怎么算','左项 运算符 右项 结果',[['总产出','÷','投入时间','单位时间产出']],{source:'概念说明'},'key glass','由两项构成一个符号公式，适合解释定义，数值运算请用计算组件。')
add('venn','交集示意','什么人同时满足两个条件','找到共同点','左集合 交集 右集合',[['常来','高频复购','常买']],{source:'概念关系 · 面积无数量含义'},'sweep lock','不按数量绘制，用交集表达共同需求或同时满足的条件。')
add('countdown','倒序揭榜','前三名最后揭晓第一','最常见的三个问题','名次 项目',[['03','送到要多久'],['02','能不能退'],['01','到手多少钱']],{source:'虚构问卷 · 按频次排序'},'counter seal','按第三、第二、第一揭晓，第一名占中间大版面。')
add('stack','剖面分层','一个产品由什么构成','拆开看三层','层级 注释',[['表层','使用体验'],['中层','交付流程'],['底层','技术系统']],{source:'结构示意 · 非比例'},'sweep lock','三层等厚剖面自底向上装配，按上中下顺序填写。')
add('track','一周记录','这周有几天达成目标','七天记录','星期 #是否达成',[['一',1],['二',0],['三',1],['四',1],['五',0],['六',1],['日',1]],{source:'虚构记录 · 1 为达成'},'key counter','按周一至周日填入 0 或 1。自动统计达成天数。')
function minutes(t){
 must(/^([01]\d|2[0-3]):[0-5]\d$/.test(t),'时间格式是 HH:mm')
 const [h,m]=t.split(':').map(Number)
 return h*60+m
}
function extraCompute(p){
 const id=p.scene.slice(3),r=p.data,[a,b,c,d]=r[0]||[],u=p.unit||'',v=r.map(x=>x[1]),total=()=>sum(v)
 const positive=()=>must(r.flat().filter(x=>typeof x==='number').every(x=>x>=0),'金额或数量不能为负')
 if(id==='scatter'||id==='matrix'){
  must(Array.isArray(p.axes)&&p.axes.length===2,'请注明横纵轴')
  p.axes.forEach(t=>R.plain(t,14))
 }
 switch(id){
 case 'gross':positive();return [a>0?'毛利率   '+P((a-b)/a):'收入为零 · 仅列毛利','毛利  '+N(a-b)+u]
 case 'discount':positive();must(b<=100,'折后百分数在 0 到 100 之间');return ['实付金额',N(Math.max(0,a*b/100-c))+u]
 case 'change':{
  const k=v[1]-v[0]
  return [b>0?'相对基期变化  '+S(+((100*k/b).toFixed(2)))+'%':'基期非正 · 仅列差额','差额  '+S(k)+u]
 }
 case 'debt':positive();return [a>0?'资产负债率  '+P(b/a):'资产为零 · 仅列权益','权益  '+N(a-b)+u]
 case 'runway':positive();return ['月净流出  '+N(b-c)+u,b>c?N(a/(b-c))+' 个月':'未形成净流出']
 case 'inventory':positive();return ['可售天数',b===0?'暂无销量':N(a/b)+' 天']
 case 'efficiency':positive();must(b>0&&c>0&&Number.isInteger(b),'人数为正整数且天数须大于零');return ['人均每日产出',N(a/b/c)+u]
 case 'basket':{
  positive();const count=sum(r.map(x=>x[2]));must(count>0,'总销量须为正')
  return ['加权均价  /  总销量 '+N(count),N(sum(r.map(x=>x[1]*x[2]))/count)+u]
 }
 case 'median':{
  const vals=v.slice().sort((a,b)=>a-b),h=Math.floor(v.length/2)
  return ['算术平均数   '+N(total()/v.length)+u,'中位数  '+N((vals[h]+vals[Math.floor((v.length-1)/2)])/2)+u]
 }
 case 'share':case 'flow':case 'pareto':
  positive();must(total()>0,'总量须为正')
  if(id==='pareto')return ['前两项合计占比',P(sum([...v].sort((a,b)=>b-a).slice(0,2))/total())]
  break
 case 'sigma':must(r.every(([,l,m,h])=>l<=m&&m<=h),'下限、中值、上限应依次不减');break
 case 'candle':
  must(c<=Math.min(a,d)&&b>=Math.max(a,d),'最低价和最高价须包住开盘和收盘价')
  return [a>0?'收盘较开盘  '+S((d-a)*100/a)+'%':'开盘非正 · 仅报差额',S(d-a)+u]
 case 'clock':{
  const gap=(minutes(b)-minutes(a)+1440)%1440
  return [minutes(b)<minutes(a)?'跨至次日':'同日时长',gap&&gap%60===0?gap/60+' 小时':gap<60?gap+' 分钟':Math.floor(gap/60)+' 小时 '+gap%60+' 分']
 }
 case 'balance':positive();return ['两项相差',N(Math.abs(b-v[1]))+u]
 case 'track':must(v.every(x=>x===0||x===1),'记录只填 0 或 1');return ['达成天数  /  共七天',total()+' 天']
 }
 return null
}
R.extraCompute=extraCompute
R.drawTopic=function(id,env){
 let {p,u,r,a,b,c,n,v,unit,colors,gold,jade,dark,mid,brick,ink,pale,muted,white,hair,header,bg,base,shade,part,first,last,after,intro,rows,one,two,fx,clamp,ease,layer,E,text,svg,path,rect,line,arrow,dot,card,photo,obj,txt,cap,label,show,bar,backdrop}=env
 let body=''
 const amount=(x,y,w,h,tag,xv,k,col=gold)=>show(card(x,y,w,h)+text(tag,x+24,y+28,w-48,40,muted,'center')+text(xv,x+24,y+h*.48,w-48,71,col,'center',820),k)
 const disc=(x,y,r,col,k=1)=>E(x-r,y-r,r*2,r*2,'','background:'+col+';border-radius:50%;opacity:'+k)
 const capsule=(x,y,w,t,k,col)=>show(rect(x,y,w,98,col,49)+text(t,x+15,y+17,w-30,48,ink,'center',800),k)
 const nozero=t=>t||1
 const curve=(x,y,a,b,col,width,k)=>svg(path('M'+x+' '+y+' C'+(x+110)+' '+y+' '+(a-118)+' '+b+' '+a+' '+b,col,width,k))
 const format=x=>N(x)+unit
 switch(id){
 case 'rest':break
 case 'hook':
  body=show(text(p.title,62,803,921,82),first)
  body+=show(text(a,63,956,920,112,gold,'left',880),last,18,0,.08)
  body+=rect(65+911*last,942,911*(1-last)*first,160,gold,4);break
 case 'aside':
  body=show(text(p.title,65,127,886,50,gold),intro)+capsule(53,746,367,a,first,pale)+capsule(628,926,355,b,last,gold)
  body+=show(dot(391,715,pale,15)+dot(419,689,pale,8),first)+show(dot(673,900,gold,14)+dot(650,875,gold,7),last);break
 case 'answer':
  body=show(card(62,720,905,240,pale)+disc(135,783,30,ink)+text('?',111,756,48,40,pale,'center')+text(p.title,189,756,713,38,ink)+text(a,99,838,825,62,ink),first)
  body+=show(arrow(105,988,187,1057,gold,last,9)+text(b,224,1012,755,80,gold),last,0,56);break
 case 'numberpair':
  body=show(txt(p.title,738,56,white),intro)+rows(([s,t],i,k)=>amount(66+i*465,864,439,271,s,t,k,colors[i]));break
 case 'cueword':
  body=show(text(p.title,70,725,885,44,muted),intro)+show(text(a,58,790,910,164,gold,'left',850),first,62,0,.09)
  body+=line(69,1036,954,1036,gold,5,first)+show(text(b,70,1071,881,53),last);break
 case 'myth':{
  const flip=fx((one+two)/2,.17)
  body=show(txt(p.title,755,71),intro)
  body+=show(E(171,899,702,183,rect(0,0,702,183,flip<.5?mid:gold,16)+text(flip<.5?'?':a,25,29,652,91,flip<.5?white:ink,'center',850),'transform:scaleY('+Math.abs(1-2*flip)+');'),first)
  body+=show(txt(b,1112,47,white),last);break
 }
 case 'bookmark':
  body=show(text(a,57,127,281,131,gold,'center',870)+rect(93,300,200,8,gold),first)
  body+=show(text(p.title,67,852,883,52,muted)+text(b,63,964,905,79),last,12,55);break
 case 'gross':{
  const z=Math.max(a,b,1)
  body=show(text('销售收入',68,373,412,49)+text(format(a),475,351,498,73,jade,'right'),first)
  body+=rect(69,507,895*a/z*first,131,jade,8)+rect(69,507,895*b/z*last,131,brick,8)
  body+=show(text('营业成本',68,683,412,49,brick)+text(format(b),475,664,498,65,brick,'right'),last)
  body+=show(text(b>a?'成本超出收入':'剩余色段为毛利',71,824,895,41,muted),last);break
 }
 case 'discount':{
  body=show(card(86,338,873,574,pale)+rect(86,338,873,16,gold),intro)
  ;[['标价',format(a)],['按原价的 '+N(b)+'%',format(a*b/100)],['优惠券','− '+format(c)]].forEach(([s,t],i)=>{
   const k=part(i,3),y=393+141*i
   body+=show(text(s,128,y,435,48,ink)+text(t,564,y-9,347,60,ink,'right'),k)
   if(i<2)body+=rect(129,y+101,779,2,'#243c3a33')
  })
  for(let i=0;i<33;i++)body+=rect(131+24*i,835,12,4,'#72817d')
  break
 }
 case 'change':{
  const max=Math.max(...v,0),min=Math.min(...v,0),Y=x=>807-(x-min)*365/nozero(max-min)
  body=line(72,Y(0),968,Y(0),muted,3)
  body+=rows(([t,x],i,k)=>{
   const y=Y(x*k),z=Y(0),l=112+458*i
   return rect(l+48,Math.min(y,z),278,Math.abs(y-z),colors[i],7)+show(text(format(x),l,Math.min(y,z)-84,377,56,colors[i],'center')+text(t,l,851,377,41,white,'center'),k)
  })
  break
 }
 case 'debt':{
  const z=Math.max(a,b,1)
  body=amount(66,377,354,467,'资产',format(a),first)
  body+=show(text('=',435,552,102,81,white,'center'),first)
  body+=amount(558,377,414,213,'负债',format(b),last,jade)+amount(558,631,414,213,'权益',format(a-b),last,a<b?brick:gold)
  body+=bar(69,907,902,13,first*a/z,gold)+bar(69,935,902,13,last*b/z,jade);break
 }
 case 'runway':{
  body=show(text('可用现金',68,347,411,48,muted)+text(format(a),457,322,514,78,gold,'right'),first)
  const fraction=b>c&&a>0?clamp((b-c)/a):0
  for(let i=0;i<20;i++){
   const x=70+i*45
   body+=rect(x,492,35,139,'#ffffff18',4)+rect(x,492,35*clamp(20*(first-last*fraction)-i),139,gold,4)
  }
  body+=show(text('扣除一个月净流出后',69,663,896,39,muted),last)+show(text('流入 '+format(c),70,785,421,54,jade)+text('流出 '+format(b),519,785,451,54,brick,'right'),last);break
 }
 case 'inventory':{
  body=show(text('现有库存',69,353,419,43,muted)+text(format(a),70,425,434,75,gold),first)
  body+=show(text('每日卖出',553,353,420,43,muted)+text(format(b),554,425,416,75,jade),last)
  const fraction=b>0?clamp(a/(b*14)):a?1:0
  for(let i=0;i<14;i++){
   const x=70+i%7*129,y=597+Math.floor(i/7)*118
   body+=rect(x,y,106,98,mid,8)+rect(x,y,106*clamp(14*fraction*last-i),98,jade,8)
  }
  body+=show(cap('每格表示一天，最多展示两周',70,856,887),last);break
 }
 case 'efficiency':
  body=show(txt(format(a),346,107,gold)+txt('总产出',514,43,muted),first)
  body+=line(91,624,948,624,white,5,fx((one+two)/2))
  body+=amount(85,686,344,211,'人数',N(b),last,jade)+text('×',441,754,150,65,white,'center')+amount(606,686,342,211,'天数',N(c),last,jade);break
 case 'basket':{
  const count=sum(r.map(x=>x[2]))
  body=cap('规格',70,318,192)+cap('单价',312,318,252)+cap('销量占比',602,318,362)
  body+=rows(([t,x,y],i,k)=>{
   const top=412+518*i/n
   return show(text(t,68,top,214,45)+text(format(x),308,top,262,44,gold)+rect(601,top+17,222*y/count,24,jade,5)+text(P(y/count),830,top,144,36,jade,'right'),k)
  });break
 }
 case 'scatter':{
  const x0=Math.min(...v),x1=Math.max(...v),ys=r.map(t=>t[2]),y0=Math.min(...ys),y1=Math.max(...ys)
  const X=x=>x1===x0?548:186+694*(x-x0)/(x1-x0),Y=y=>y1===y0?641:832-384*(y-y0)/(y1-y0)
  body=text(p.axes[1],73,313,439,38,muted)+text(p.axes[0],538,325,425,38,muted,'right')
  for(let i=0;i<=4;i++)body+=line(133,407+i*116,945,407+i*116)+line(133+i*203,407,133+i*203,871)
  body+=rows(([s,x,y],i,k)=>{
   const l=70+i%3*301,t=913+Math.floor(i/3)*129
   return show(disc(X(x),Y(y),33,colors[i])+text(i+1,X(x)-29,Y(y)-23,58,34,ink,'center',750)+text((i+1)+'  '+s,l,t,274,41,colors[i])+text(N(x)+' / '+N(y),l,t+57,277,35),k)
  });break
 }
 case 'median':{
  const data=[...r].sort((a,b)=>a[1]-b[1]),lo=Math.min(...v,0),hi=Math.max(...v,0),Y=x=>816-(x-lo)*361/nozero(hi-lo)
  body=line(68,Y(0),969,Y(0),hair)
  data.forEach(([s,x],i)=>{
   const k=part(i),step=900/n,l=69+(i+.5)*step,y=Y(x*k),col=Math.abs(i-(n-1)/2)<=.5?gold:muted
   body+=line(l,Y(0),l,y,col,10)+dot(l,y,col,17*k)
   body+=show(text(N(x),l-step/2,y-91,step,43,col,'center')+text(s,l-step/2,868,step,39,col,'center'),k)
  });break
 }
 case 'matrix':
  body=arrow(97,1085,970,1085,muted,first,4)+arrow(97,1085,97,356,muted,first,4)
  body+=text(p.axes[0],436,1105,534,38,muted,'right')+text(p.axes[1],143,320,776,38,muted)
  body+=rows(([s,t],i,k)=>{
   const x=142+i%2*419,y=404+Math.floor(i/2)*332
   return show(card(x,y,402,312,i===0?gold:mid)+text(s,x+15,y+59,372,43,i?muted:ink,'center')+text(t,x+14,y+159,374,60,i?white:ink,'center',780),k)
  });break
 case 'share':{
  const total=sum(v)
  let offset=0
  body=svg('<circle cx="342" cy="712" r="218" fill="none" stroke="'+hair+'" stroke-width="78"/>')
  body+=rows(([s,x],i,k)=>{
   const frac=x/total,t=712+(i-(n-1)/2)*150
   const ring=svg('<circle cx="342" cy="712" r="218" fill="none" stroke="'+colors[i]+'" stroke-width="78" transform="rotate(-90 342 712)" pathLength="1" stroke-dasharray="'+frac*k+' 1" stroke-dashoffset="'+(-offset)+'"/>')
   offset+=frac
   return ring+show(text(s,656,t-61,324,43,muted)+text(P(frac),658,t-2,313,52,colors[i]),k)
  })
  body+=show(text('合计',208,610,263,43,muted,'center')+text(format(total),193,699,298,68,white,'center'),after);break
 }
 case 'spark':{
  const vals=r.flatMap(t=>t.slice(1)),lo=Math.min(...vals),hi=Math.max(...vals)
  body=cap('近四周',69,328,460)+text('末周 / '+unit,497,328,473,38,muted,'right')
  body+=rows(([s,...nums],i,k)=>{
   const h=755/n,y=413+i*h,h2=h*.55,top=y+.14*h
   const Y=x=>top+(hi===lo?.5:(hi-x)/(hi-lo))*h2
   const points=nums.map((x,j)=>(j?'L':'M')+(310+j*143)+' '+Y(x)).join(' ')
   return rect(69,y,903,2,hair)+show(text(s,69,y+h*.41-34,208,47)+text(N(nums[3]),761,y+h*.41-39,211,56,colors[i],'right'),k)+svg(path(points,colors[i],9,k))+dot(739,Y(nums[3]),colors[i],15*k)
  });break
 }
 case 'sigma':{
  const vals=r.flatMap(row=>row.slice(1)),lo=Math.min(...vals),hi=Math.max(...vals),X=i=>107+814*i/(n-1),Y=x=>hi===lo?680:905-418*(x-lo)/(hi-lo)
  const pts=j=>r.map((row,i)=>X(i)+' '+Y(row[j]))
  const k=clamp((u-one+.045)/(two-one+.04))
  body=cap('色带为上下界  /  金线为基准  /  '+unit,69,337,900)
  for(let j=0;j<4;j++)body+=line(78,492+j*141,953,492+j*141)
  body+=layer(svg('<polygon fill="'+jade+'" opacity=".27" points="'+[...pts(1),...pts(3).reverse()].join(' ')+'"/>'+path('M'+pts(2).join(' L'),gold,8)),'clip-path:inset(0 '+(100-100*k)+'% 0 0)')
  body+=rows(([s,l,m,h],i,k)=>show(dot(X(i),Y(m),gold,13)+text(s,X(i)-97,935,194,37,muted,'center'),k))
  body+=show(text('末期区间  '+N(r.at(-1)[1])+' ~ '+format(r.at(-1)[3]),68,1055,902,51,jade),after)
  break
 }
 case 'candle':{
  const close=r[0][3],col=close>a?brick:close<a?jade:white,Y=x=>b===c?643:875-459*(x-c)/(b-c)
  body=line(267,Y(b),267,Y(c),col,9,first)
  const y0=Y(a),y1=Y(a+(close-a)*last)
  body+=rect(191,Math.min(y0,y1),152,first*Math.max(7,Math.abs(y1-y0)),col,3)
  ;[['最高',b],['开盘',a],['收盘',close],['最低',c]].forEach(([s,x],i)=>{
   const y=379+i*153
   body+=show(text(s,474,y,163,45,muted)+text(format(x),643,y-6,322,54,col,'right')+line(476,y+96,963,y+96),part(i,4))
  });break
 }
 case 'pareto':{
  const all=sum(v),arr=r.slice().sort((x,y)=>y[1]-x[1]),step=893/n
  body=cap('柱为数量  /  线为累计占比',68,307,847)
  let acc=0,prev
  arr.forEach(([s,x],i)=>{
   const l=73+step*(i+.5),k=part(i),h=322*x/arr[0][1]
   acc+=x
   const y=744-335*acc/all
   body+=rect(l-step*.32,818-h*k,step*.64,h*k,i<2?gold:mid,5)
   body+=show(text(s,l-step/2,863,step,41,white,'center')+text(N(x),l-step/2,731,step,40,i<2?ink:white,'center'),k)
   if(prev)body+=line(prev[0],prev[1],l,y,jade,7,k)
   body+=dot(l,y,jade,12*k)+show(text(P(acc/all),l-step/2,y-64,step,35,jade,'center'),k)
   prev=[l,y]
  });break
 }
 case 'duo':
  body=rows(([o,s,t],i,k)=>{
   const x=67+i*467
   return show(card(x,382,436,678,i?pale:gold)+obj(o,x+41,445,354)+text(s,x+20,815,396,63,ink,'center')+text(t,x+20,924,396,44,ink,'center'),k,53,i?60:-60)
  });break
 case 'timelinepic':
  body=rows(([pic,s,t],i,k)=>{
   const h=842/n,y=336+i*h
   return show(photo(pic,66,y,352,h-20)+text(s,463,y+h*.11,518,45,gold)+text(t,464,y+h*.47,514,57)+rect(461,y+h-20,514,2,hair),k,0,49)
  });break
 case 'archive':
  body=show(photo(p.img,0,320,1080,388)+rect(0,320,1080,388,'linear-gradient(transparent 40%,#101a21da)'),intro)
  body+=show(rect(65,663,909,493,pale,8)+rect(105,651,247,25,gold,5),first)
  body+=rows(([s,t],i,k)=>{
   const h=407/n,y=713+i*h
   return show(text(s,107,y+h/2-34,273,42,'#52655f')+text(t,402,y+h/2-36,532,51,ink)+rect(106,y+h-1,813,2,'#38455335'),k)
  });break
 case 'glossary':
  body=show(text(a,60,412,915,130,gold,'left',750)+rect(67,619,905,3,hair),first)
  body+=show(text(b,66,696,898,88,white)+text(c,69,933,900,50,muted),last)
  body+=show(rect(69,879,118,8,jade),last);break
 case 'proofread':
  body=show(card(67,368,900,450,pale)+text('“',114,378,95,108,ink)+text(a,116,497,784,58,ink)+text(b,116,634,784,59,ink),first)
  body+=line(117,719,115+Math.min(778,[...b].length*62),715,brick,10,last)
  body+=show(arrow(222,850,133,975,gold,last)+text(c,191,970,771,64,gold),last);break
 case 'chat':
  body=rows(([s,t],i,k)=>{
   const right=i%2,h=821/n,y=344+i*h,x=right?241:66
   return show(text(s,x,y,735,37,muted,right?'right':'left')+rect(x,y+58,735,131,right?jade:pale,25)+text(t,x+29,y+84,678,54,ink),k,0,right?62:-62)
  });break
 case 'maplist':
  body=show(rect(63,348,913,800,pale,19)+rect(63,348,913,31,gold,8),intro)
  body+=rows(([t,s,label],i,k)=>{
   const h=718/n,y=392+i*h
   let m=text(t,99,y+h/2-35,201,45,ink)+text(s,359,y+h/2-38,293,52,ink)+text(label,660,y+h/2-33,272,47,'#236c60','right')
   if(i<n-1)m+=line(106,y+h,934,y+h,'#2a474d4d')
   return show(m,k)
  });break
 case 'reveal':
  header=false
  bg=base+rows(([pic],i,k)=>layer(backdrop(pic),'opacity:'+(i?k:1)))+shade
  body=show(txt(p.title,140,71),intro)+show(obj(p.prop,228,380,588),first)
  body+=rows(([,s],i,k)=>show(rect(67+i*308,1048,292,97,i===n-1||part(i+1)<.45?gold:mid,8)+text(s,72+i*308,1069,282,43,i===n-1||part(i+1)<.45?ink:white,'center'),k));break
 case 'clock':{
  const begin=minutes(a),gap=(minutes(b)-begin+1440)%1440
  const angle=2*Math.PI*(begin+gap*last)/1440-Math.PI/2
  body=disc(352,633,269,mid)+svg('<circle cx="352" cy="633" r="218" fill="none" stroke="'+gold+'" stroke-width="26" pathLength="1" stroke-dasharray="'+gap*last/1440+' 1" transform="rotate('+(begin/4-90)+' 352 633)"/>')
  for(let i=0;i<24;i++){
   const a=i*Math.PI/12
   body+=dot(352+249*Math.cos(a),633+249*Math.sin(a),muted,i%6?3:8)
  }
  body+=line(352,633,352+174*Math.cos(angle),633+174*Math.sin(angle),white,11,first)+dot(352,633,white,14)
  body+=show(text('开始',681,423,289,42,muted)+text(a,678,492,293,71),first)+show(text('结束',681,649,289,42,muted)+text(b,678,719,293,71,gold),last);break
 }
 case 'flow':{
  const total=sum(v)
  let y=702-84
  body=show(text('合计',65,613,226,40,muted)+text(format(total),64,695,239,54),first)
  body+=rows(([s,num],i,k)=>{
   const t=717+(i-(n-1)/2)*198,h=168*num/total,top=y+h/2
   y+=h
   return (h>0?curve(367,top,674,t,colors[i],h,k):'')+show(text(s,793,t-68,181,43)+text(format(num),789,t,184,42,colors[i]),k)
  });break
 }
 case 'balance':{
  const dif=(b-v[1])/Math.max(b,v[1],1)*127*last
  body=svg('<path d="M523 666 L456 893 H590Z" fill="'+muted+'"/>')+line(121,667+dif,925,667-dif,gold,12,first)+dot(523,667,gold,20)
  body+=rows(([t,x],i,k)=>{
   const l=85+i*562,y=643+(i?-dif:dif)
   return show(rect(l,y,315,32,gold,13)+text(t,l,y-207,315,42,muted,'center')+text(format(x),l,y-119,315,65,colors[i],'center'),k)
  });break
 }
 case 'equation':
  body=show(card(65,379,370,222)+text(a,78,439,344,65,white,'center'),first)
  body+=show(text(b,444,420,150,96,gold,'center')+card(598,379,377,222)+text(c,608,439,357,65,white,'center'),fx((one+two)/2))
  body+=show(arrow(520,660,520,796,gold,last,8)+txt(r[0][3],891,90,gold),last);break
 case 'venn':
  body=show(disc(356,709,287,gold+'bc')+text(a,98,670,245,56,ink,'center'),first)
  body+=show(disc(688,709,287,jade+'ba')+text(c,717,670,227,56,ink,'center'),last)
  body+=show(rect(341,635,358,160,dark,80)+text(b,358,675,322,51,white,'center'),after);break
 case 'countdown':
  body=rows(([s,t],i,k)=>{
   const x=i===2?68:68+i*466,y=i===2?674:379,w=i===2?899:433,h=i===2?394:258
   return show(card(x,y,w,h,i===2?gold:mid)+text(s,x+20,y+24,w-40,i===2?98:53,i===2?ink:gold,'center',850)+text(t,x+25,y+h*.52,w-50,i===2?83:49,i===2?ink:white,'center'),k,52,0,.09)
  });break
 case 'stack':{
  for(let i=2;i>=0;i--){
   const y=465+i*225,k=part(2-i,3),col=colors[i]
   body+=show(svg('<path d="M69 '+y+'l242 -102 242 102v41l-242 102 -242 -102Z" fill="'+col+'" opacity=".75"/><path d="M69 '+y+'l242 -102 242 102 -242 102Z" fill="'+col+'"/>')+text(r[i][0],144,y-34,332,50,ink,'center',790)+line(556,y,625,y,col,4)+text(r[i][1],651,y-31,315,48,col),k,-124)
  }break
 }
 case 'track':
  body=rows(([day,on],i,k)=>{
   const x=66+131*i
   return show(text('周'+day,x,451,116,37,muted,'center')+rect(x,583,116,157,on?jade:mid,14)+svg(path(on?'M'+(x+26)+' 654l29 27 39 -61':'M'+(x+33)+' 659h48',on?ink:muted,9,k)),k)
  })
  body+=show(txt('打勾表示达成',828,41,muted),first);break
 default:throw Error('缺少竖屏渲染器 '+id)
 }
 return {body,header,bg}
}
})(globalThis.Reels)
