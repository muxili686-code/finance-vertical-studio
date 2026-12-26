// Reusable editorial sequences. One set of inputs drives all recurring objects and figures.
export const formats={}
const fmt=x=>new Intl.NumberFormat('zh-CN',{maximumFractionDigits:4}).format(x)
const shot=(name,says,title,data,extra={})=>({scene:'rv-'+name,says,title,data,...extra})
const rest=(says,tag)=>shot('rest',says,'',[],{img:'街景',_audio:[],...(tag?{_layers:[{kind:'tag',value:tag,x:66,y:125,w:352,h:78,from:.07,to:.88}]}:{})})
const end=(says,title,a,b)=>shot('rule',says,title,[[a,b]],{img:'街景',_audio:[['rv_lock',.54,-6]]})
const start=(says,title,hint,prop,img='街景')=>shot('ask',says,title,[[hint]],{prop,img})
const source='假设测算 · 金额均为元'
function format(id,label,use,values,make){
 const fields=Object.entries(values).map(([key,v])=>({key,type:key.endsWith('素材')?'media':typeof v,...key.endsWith('来源')?{optional:true}:{}}))
 formats[id]={id,label,group:'财经口播',use,fields,example:{schema:'vertical/1',name:id,format:id,values},make}
}
format('sales','单品生意 · 营收与保本','同一个物件开场和结尾，先讲日流水，再算单件贡献与保本量。适用于实体和数字产品。',{
 商品:'咖啡',物件:'咖啡',数量单位:'杯',单价:20,日销量:500,单位变动成本:8,日固定成本:4800,来源:source
},p=>[
 start('每天卖'+fmt(p.日销量)+p.数量单位+'，能赚钱吗？',p.商品+'能赚多少？','先看一天流水',p.物件),
 shot('price','单价'+fmt(p.单价)+'元，一天卖'+fmt(p.日销量)+p.数量单位,'一天的销售额',[[p.单价,p.日销量]],{brow:'经营拆账  /  01',unit:'元',prop:p.物件,source:p.来源}),
 rest('销售额还要扣掉变动成本和固定成本','再看成本'),
 shot('even','每'+p.数量单位+'变动成本'+fmt(p.单位变动成本)+'元，固定成本每天'+fmt(p.日固定成本)+'元','一天卖多少能保本',[[p.单价,p.单位变动成本,p.日固定成本]],{brow:'经营拆账  /  02',unit:p.数量单位,source:p.来源,hero:true}),
 shot('close','还要看每'+p.数量单位+'能分摊多少固定成本',p.商品+'能赚多少？',[['单'+p.数量单位+'贡献 '+fmt(p.单价-p.单位变动成本)+' 元','还要覆盖固定成本']],{prop:p.物件,img:'街景'})
])
format('cashflow','财报核查 · 利润含金量','净利润和经营现金流复用同一报告期与单位。把观察、推测和下一步核查分开。',{
 主体:'样本公司',期间:'第三季',净利润:120,经营现金流:72,单位:'万元',来源:'模拟财报 · 第八页',可能因素:'回款周期变化',核查项:'应收款项附注'
},p=>[
 shot('hook','利润和现金流同步吗？',p.主体+'的利润',[['变成现金了吗？']],{img:'书桌'}),
 shot('cash',p.期间+'净利润'+fmt(p.净利润)+p.单位+'，经营现金流'+fmt(p.经营现金流)+p.单位,'利润与现金流',[[p.净利润,p.经营现金流]],{brow:p.期间,unit:p.单位,source:p.来源,hero:true,avatar:true}),
 shot('fact','还要翻到'+p.核查项,'差异来自哪里',[[p.经营现金流===p.净利润?'两项数值相同':p.经营现金流<p.净利润?'经营现金流低于净利润':'经营现金流高于净利润',p.可能因素,p.核查项]],{source:p.来源}),
 end('把原因当作待验证的解释','怎样判断利润质量','对照同口径的多期数据','再去核实'+p.核查项)
])
format('two-periods','两期对比 · 增长与基数','用同一指标比较两期金额。基期不为正时只说差额。',{
 指标:'营业收入',前期:'去年同期',本期:'本季',前值:80,本值:100,单位:'亿元',来源:'虚构财报 · 合并口径',条件:'合并范围保持一致'
},p=>[
 shot('big',p.本期+p.指标+'是'+fmt(p.本值)+p.单位,p.指标,[[fmt(p.本值)+p.单位,p.本期]],{img:'书桌',source:p.来源}),
 shot('change','再和'+p.前期+'的'+fmt(p.前值)+p.单位+'放在一起看',p.指标+'变了多少',[[p.前期,p.前值],[p.本期,p.本值]],{source:p.来源,unit:p.单位,hero:true}),
 end('对比要满足同一个条件','比较前的条件',p.条件,'留意统计范围变化')
])
format('points','比例辨析 · 百分点与基点','适用于利润率、市占率等。输入 38 代表 38%，不把百分点差说成增长率。',{
 指标:'毛利率',前期:'去年同期',本期:'本季',前值:38,本值:34.5,来源:'模拟报表 · 同期'
},p=>[
 shot('question','两个百分数相减应该用什么单位',p.指标+'变了多少',[['百分比','百分点','两期之差用百分点']],{img:'书桌'}),
 shot('margin',p.前期+fmt(p.前值)+'%，'+p.本期+fmt(p.本值)+'%',p.指标+'变化',[[p.前期,p.前值],[p.本期,p.本值]],{source:p.来源,hero:true}),
 end('一个百分点等于一百个基点','记住单位换算','1 个百分点','等于 100 个基点')
])
format('expectation','财报预期差 · 预期与实际','先给预期，再用实际数值对齐参考线，不从差额推断股价。',{
 主体:'样本企业',指标:'季度收入',预期:120,实际:108,单位:'亿元',预期来源:'虚构一致预期',实际来源:'模拟财报',口径:'相同财季和币种'
},p=>[
 shot('cueword',p.主体+'的'+p.指标+'符合预期吗？',p.主体,[[p.指标,'先确认比较基准']],{img:'书桌'}),
 shot('check','先把预期和实际放在一起','对照两个数',[['预期',fmt(p.预期)+p.单位],['实际',fmt(p.实际)+p.单位]],{brow:'预期差'}),
 shot('surprise','实绩和预期相差'+fmt(Math.abs(p.实际-p.预期))+p.单位,p.指标+'预期差',[['预期',p.预期],['实绩',p.实际]],{unit:p.单位,source:[p.预期来源,p.实际来源].filter(Boolean).join(' · '),hero:true}),
 end('差额只回答是否符合预期','口径核查',p.口径,'差额不代表后续价格变化')
])
format('drivers','增长归因 · 先价格后数量','两组单价和数量联动，明确交叉项归属，可用于商品、订阅和服务调用。',{
 对象:'门店',前期:'上月',本期:'本月',原单价:20,原数量:500,新单价:22,新数量:550,金额单位:'元',来源:'虚构示例 · 同规格'
},p=>[
 shot('aside','变化来自价格还是销量？',p.对象+'收入变化',[['价格？','销量？']],{img:'街景'}),
 shot('drivers','先用原数量算价格贡献，再用新单价算数量贡献',p.对象+'收入拆解',[[p.前期,p.原单价,p.原数量],[p.本期,p.新单价,p.新数量]],{source:p.来源,unit:p.金额单位,hero:true,brow:'先变价  /  后变量'}),
 end('先后顺序会影响拆分结果','说明计算顺序','交叉项计入数量贡献','总差额不受顺序影响')
])
format('rulebook','文件核查 · 原文和适用条件','用于政策、公告、产品条款。原文三段完整保留，解读单独展示。',{
 文件:'示例公告',前文:'本办法自',划重点:'四月一日',后文:'起施行',适用:'试点门店',补充:'过渡安排见附件',来源:'虚构条款 · 第三条'
},p=>[
 shot('cueword','读一份文件先看关键条款','回到原文',[[p.文件,'适用范围和时间']],{img:'书桌'}),
 shot('quote',p.前文+p.划重点+p.后文,p.文件,[[p.前文,p.划重点,p.后文]],{source:p.来源,img:'书桌',hero:true}),
 shot('check','再确认适用范围和附加条件','逐项核对',[['适用范围',p.适用],['其他安排',p.补充]],{source:p.来源}),
 end('别把适用条件漏掉','适用边界',p.适用,p.补充)
])
format('route','产业链 · 现场与传导','沿三段链条展示可能的变化。末镜保留条件，适合宏观、制造与服务业。',{
 主题:'运费传导',现场图:'码头',上游:'航运',上游变化:'运价上升',中游:'进口',中游变化:'到岸成本增加',下游:'零售',下游变化:'或调整售价',条件:'库存和合同可能缓冲',来源:'简化情景 · 非预测'
},p=>[
 shot('field',p.主题+'从哪里开始？',p.主题,[[p.上游,p.上游变化]],{img:p.现场图,source:p.来源,avatar:true}),
 shot('chain',p.中游+p.中游变化+'，'+p.下游+p.下游变化,p.主题,[[p.上游,p.上游变化],[p.中游,p.中游变化],[p.下游,p.下游变化]],{source:p.来源,hero:true}),
 end('实际传导需要满足条件','先看限制条件',p.条件,'不能直接推出最终结果')
])
format('transaction','商业模式 · 三方资金流','始终用同一组角色与方向，分清交付、付款和结算。',{
 供应方:'商家',客户:'消费者',中间方:'平台',交付:'商品',支付:'订单款',结算:'结算款',限制:'按合同约定结算',来源:'虚构交易 · 仅示意'
},p=>[
 shot('hook','钱付给谁又由谁结算？',p.客户+'付款之后',[['谁先收到钱？']],{img:'商品'}),
 shot('roles',p.供应方+'交付，'+p.客户+'付款，'+p.中间方+'结算','钱和货怎么走',[[p.供应方,p.交付],[p.客户,p.支付],[p.中间方,p.结算]],{source:p.来源,hero:true}),
 end('还要核对结算周期','什么时候到账',p.限制,'下单和入账是两个时间点')
])
format('payback','投入决策 · 静态回收期','在同一物件上切换方案价签，自动计算差价与静态回收期。',{
 对象:'设备',物件:'电视',基准方案:'普通款',新方案:'节能款',原价:1200,新价:4800,每月节省:240,单位:'元',来源:'假设报价 · 同规格'
},p=>[
 start('贵一点的'+p.对象+'值得吗？','多花的钱能收回吗？','先算差价',p.物件,'书桌'),
 shot('before','两种方案相差'+fmt(Math.abs(p.新价-p.原价))+p.单位,p.对象+'价格对照',[[p.基准方案,p.原价],[p.新方案,p.新价]],{prop:p.物件,unit:p.单位,source:p.来源}),
 shot('saving','每月能省'+fmt(p.每月节省)+p.单位+'，要等多久？','静态回收期',[[p.新价-p.原价,p.每月节省]],{unit:p.单位,source:p.来源,hero:true}),
 end('这笔账假设每月节省不变','测算的边界','没有折现','未考虑残值和额外费用')
])
format('shop-film','门店拆账 · 关联画面与实算','更换三处图片或视频和单店数据，联动销售额、贡献额、保本销量和经营余量。金额均为元。',{
 商品:'咖啡',物件:'咖啡',数量单位:'杯',单价:20,日销量:500,单位变动成本:8,日人工:2600,日租金:2200,成品素材:'萃取',加工素材:'烘焙',出品素材:'街景'
},p=>{
 const fixed=p.日人工+p.日租金,u=p.单价-p.单位变动成本,revenue=p.单价*p.日销量,left=p.日销量*u-fixed,q=p.数量单位
 if([p.单价,p.日销量,p.单位变动成本,p.日人工,p.日租金].some(x=>x<0)||!Number.isSafeInteger(p.日销量))throw Error('日销量为非负整数，金额不能为负')
 const answer=left<0?'还差 '+fmt(-left)+' 元':'剩下 '+fmt(left)+' 元'
 return [
  shot('objectcut','假如一天卖出'+fmt(p.日销量)+q+p.商品,'一天能赚多少',[[p.成品素材,'一'+q+' '+fmt(p.单价)+' 元']],{prop:p.物件,seconds:3.2}),
  shot('price','一天的流水是'+fmt(revenue)+'元','流水有多少',[[p.单价,p.日销量]],{brow:'门店拆账  /  01',prop:p.物件,unit:'元',seconds:4}),
  shot('dissolve','先扣掉每'+q+'的变动成本','',[[p.加工素材,p.出品素材]],{cues:[.08,.48],seconds:3.3}),
  shot('dualscreen','人工和店租每天还要'+fmt(fixed)+'元','每天的固定支出',[[p.出品素材,'人工 '+fmt(p.日人工)+' 元'],[p.成品素材,'店租 '+fmt(p.日租金)+' 元']],{seconds:3.9}),
  shot('even','每'+q+'变动成本是'+fmt(p.单位变动成本)+'元','卖多少'+q+'能保本',[[p.单价,p.单位变动成本,fixed]],{brow:'门店拆账  /  02',unit:q,seconds:4.8,hero:true}),
  shot('equation','全天合计贡献'+fmt(u*p.日销量)+'元','先算全天贡献额',[[fmt(u)+' 元','×',fmt(p.日销量)+q,fmt(u*p.日销量)+' 元']],{brow:'门店拆账  /  03',seconds:3.8}),
  shot('metricfilm','扣完人工和店租，'+answer,'只扣这三项',[[p.出品素材,fmt(Math.abs(left)),left<0?'元的缺口':'元的余量']],{seconds:3.7}),
  shot('roll','还有水电和税费要算','别漏掉其他支出',[[p.加工素材]],{seconds:2.8})
 ]
})
format('briefing','新闻核查 · 标题与原文','用三处素材串起话题、官网重点和关联画面。原文定位以窗口内比例表示。',{
 主题:'门店扩张',标题:'开店计划变了吗',事件:'新增门店',原文横坐标:.45,原文纵坐标:.42,核查点:'看适用范围',观察:'计划与开业分开看',
 标题素材:'街景',原文素材:'assets/studio/webshot-sample.png',相关素材:'商品'
},p=>[
 shot('headline',p.标题,p.标题,[[p.标题素材,p.主题,p.事件]]),
 shot('webfocus',p.核查点,'原文怎么说',[[p.原文素材,p.原文横坐标,p.原文纵坐标,p.核查点]],{hero:true}),
 shot('evidence',p.观察,p.主题,[[p.原文素材,p.相关素材,p.观察]]),
 rest('再看后面发生了什么')
])
format('process-film','产业链 · 三段视频与关键环节','三种图片或视频按先后顺序出场，关键环节停帧圈点，最后三格同屏回顾。',{
 主题:'货物运输',起点:'工厂',中段:'仓储',终点:'码头',起点素材:'工厂',中段素材:'仓库',终点素材:'码头',关注点:'先看库存周转',横坐标:.42,纵坐标:.5
},p=>{
 const rows=[[p.起点素材,p.起点],[p.中段素材,p.中段],[p.终点素材,p.终点]]
 return [
  shot('softwide',p.主题,p.主题,[[p.起点素材]],{avatar:true}),
  shot('relay',p.起点+'、'+p.中段+'、'+p.终点,p.主题,rows,{seconds:6}),
  shot('freeze',p.关注点,p.中段,[[p.中段素材,p.横坐标,p.纵坐标,p.关注点]],{hero:true}),
  shot('contact','把三个环节放在一起看',p.主题,structuredClone(rows))
 ]
})
format('cash-bridge','财报拆解 · 利润到经营现金流','把已核实的调节项和经营现金流净额对账。两处素材位可放发货、仓储、业务截图或视频。', {
 期间:'第三季度',单位:'万元',净利润:120,折旧摊销:12,经营性应收增加:40,存货增加:20,其他净调整:0,经营现金流净额:72,
 业务素材:'工厂',库存素材:'仓库'
},p=>{
 const profit=p.净利润,cash=p.经营现金流净额,u=p.单位
 const delta=(n)=>n===0?'持平':(n>0?'增加':'减少')+fmt(Math.abs(n))+u
 const gap=cash-profit
 const rows=[['净利润',profit],['折摊',p.折旧摊销],['应收',-p.经营性应收增加],['存货',-p.存货增加]]
 if(p.其他净调整!==0)rows.push(['其他',p.其他净调整])
 if(p.折旧摊销<0)throw Error('折旧摊销按加回金额填写')
 if(Math.abs(rows.reduce((sum,[,x])=>sum+x,0)-cash)>1e-7)throw Error('调节项合计与经营现金流净额不一致，请核对符号和其他调整')
 return [
  shot('headline','假设净利润是'+fmt(profit)+u,'利润都变成现金了吗',[[p.业务素材,p.期间,'先看经营现金流']],{seconds:3.3}),
  shot('cash','经营现金流净额是'+fmt(cash)+u,'同一期间的两笔数',[[profit,cash]],{brow:p.期间,unit:u,seconds:4.3,cues:[.13,.5]}),
  shot('dualscreen','应收和存货的变动会影响现金流','资金占用变了多少',[[p.业务素材,'经营性应收'+delta(p.经营性应收增加)],[p.库存素材,'存货'+delta(p.存货增加)]],{seconds:4.4}),
  shot('bridge','加回折旧摊销，再逐项调整','净利润到经营现金流',rows,{brow:p.期间,unit:u,hero:true,seconds:5.6}),
  shot('metricfilm',gap===0?'这一期两项金额刚好相同':'比净利润'+(gap>0?'多':'少')+fmt(Math.abs(gap))+u,'经营现金流与净利润',[[p.库存素材,fmt(Math.abs(gap)),gap===0?'两项金额相同':u+'的差额']],{seconds:3.3,cues:[.1,.45]}),
  shot('check','再看应收和存货是怎么变的','下一步查什么',[['经营性应收','核对账龄和回款'],['存货','核对周转和减值']],{seconds:3.8,brow:'财报核查',cues:[.12,.5]})
 ]
})
format('capacity-film','产业链 · 找出瓶颈','沿三段视频计算串联产能上限，选出最低环节的素材，比较改造前后。适合同规格、无库存缓冲的串联流程。',{
 题目:'交付卡在哪里',单位:'件/时',环节一:'加工',环节二:'包装',环节三:'发货',产能一:120,产能二:75,产能三:100,
 第一段素材:'工厂',第二段素材:'仓库',第三段素材:'码头',改造环节:'包装',改造后产能:130
},p=>{
 const names=[p.环节一,p.环节二,p.环节三],caps=[p.产能一,p.产能二,p.产能三],src=[p.第一段素材,p.第二段素材,p.第三段素材]
 if(new Set(names).size!==3||!names.includes(p.改造环节))throw Error('三个环节名称需唯一，改造环节填其中之一')
 if([...caps,p.改造后产能].some(x=>x<0))throw Error('产能不可为负数')
 const after=caps.slice();after[names.indexOf(p.改造环节)]=p.改造后产能
 const beforeLimit=Math.min(...caps),afterLimit=Math.min(...after),spot=caps.indexOf(beforeLimit)
 const rows=v=>v.map((x,i)=>[names[i],x])
 const label=caps.filter(x=>x===beforeLimit).length>1?'并列最低':'产能最低'
 return [
  shot('relay','假设三个环节串联，中间没有库存缓冲',p.题目,src.map((s,i)=>[s,names[i]]),{seconds:4.8}),
  shot('bottle','整条线最多做到'+fmt(beforeLimit)+p.单位,'先找最慢的环节',rows(caps),{unit:p.单位,hero:true,seconds:4.6,brow:'改造前',cues:[.12,.53]}),
  shot('metricfilm',names[spot]+'这一段'+label,names[spot],[[src[spot],fmt(beforeLimit),p.单位+' · '+label]],{seconds:3.4,cues:[.12,.42]}),
  shot('softwide','把'+p.改造环节+'产能调到'+fmt(p.改造后产能)+p.单位,'只改造'+p.改造环节+'环节',[[src[names.indexOf(p.改造环节)]]],{seconds:3.4,avatar:true}),
  shot('bottle','改造后的上限是'+fmt(afterLimit)+p.单位,'再看整条线的上限',rows(after),{unit:p.单位,seconds:4.6,brow:'改造后',cues:[.12,.53]}),
  shot('change','整条线的上限取决于最慢的环节','整线产能上限',[['改造前',beforeLimit],['改造后',afterLimit]],{unit:p.单位,seconds:4,brow:'前后对比',cues:[.1,.46]})
 ]
})
export function expand(key,values){
 if(!Object.hasOwn(formats,key))throw Error('请运行 catalog formats 查看财经组合')
 const f=formats[key]
 if(!values||typeof values!=='object'||Array.isArray(values))throw Error(key+' 需要 values，查看字段请运行 show '+key+' formats')
 const known=new Set(f.fields.map(x=>x.key))
 for(const k of Object.keys(values))if(!known.has(k))throw Error('多余字段 '+k)
 for(const {key:k,type} of f.fields){
  if(k.endsWith('来源')&&!Object.hasOwn(values,k))continue
  const v=values[k]
  if(type==='media'&&v&&(typeof v==='string'||typeof v==='object'&&!Array.isArray(v)))continue
  if(!Object.hasOwn(values,k)||typeof v!==type||(type==='number'?!Number.isFinite(v):!v.trim()))throw Error(key+' 请填写 '+k+' ('+type+')')
 }
 return f.make(values)
}
