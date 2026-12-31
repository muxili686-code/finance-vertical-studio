// Shared by the file-mode editor and the Agent. No network or server required.
(()=>{
'use strict'
// Reusable editorial sequences. One set of inputs drives all recurring objects and figures.
const formats={}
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
// F formats derive figures only from the supplied statements. The same objects
// feed all shots, including the lower shelf when a video replaces the speaker.
const requireAmounts=values=>{
 if(values.some(v=>!Number.isFinite(v)||v<0))throw Error('金额填非负数，支出会自动转成负项')
}
const focusShot=(key,says,title,data,t,more={})=>shot('f-'+key,says,title,data,{seconds:t,...more})
format('f-months','F · 三期收支追踪','三期收付记录共享底表。切换真人、柱图、汇总表和两处实景时续用同一笔金额。',{
 单位:'万元',第一期:'4月',一期收款:35,一期付款:36,第二期:'5月',二期收款:39,二期付款:31,第三期:'6月',三期收款:48,三期付款:34,
 收款素材:'萃取',付款素材:'烘焙'
},p=>{
 const labels=[p.第一期,p.第二期,p.第三期],inside=[p.一期收款,p.二期收款,p.三期收款],outside=[p.一期付款,p.二期付款,p.三期付款]
 requireAmounts([...inside,...outside])
 const data=labels.map((s,i)=>[s,inside[i],-outside[i]])
 const opts={axes:['收款','付款','净额'],unit:p.单位,hold:true,avatar:true}
 const diff=+(inside[2]-outside[2]).toFixed(6),net=diff===0?'收付款持平':(diff>0?'净流入':'净流出')+fmt(Math.abs(diff))+p.单位
 const details=[['付款',outside[2]],['收款',inside[2]]]
 const count=data.filter(([,v1,v2])=>v1+v2<0).length
 return [
  focusShot('cover','假设一家门店收款'+fmt(inside[2])+p.单位,'这笔钱能留下多少',[[p.收款素材,labels[2]+'收款']],3.4,{avatar:true}),
  focusShot('ledger','再扣掉付出去的'+fmt(outside[2])+p.单位,labels[2]+'的收付款',[data[2]],4.1,{...opts,hold:false,img:p.付款素材,cues:[.13,.69]}),
  focusShot('trend',labels[2]+net,'连续三期的现金净额',data,4.8,{...opts,hero:true,cues:[.12,.72]}),
  focusShot('matrix',count?'其中有'+count+'期，付得比收得多':'三期收款都不低于付款','哪一期流出更多',data,4.7,opts),
  focusShot('duet','单看一边，算不出净额','两笔都要看',details,3.6,{unit:p.单位,img:p.收款素材,hold:false}),
  focusShot('cross','付出去多少，和收回来多少','回到'+labels[2],[[p.付款素材,'付款',outside[2],p.收款素材,'收款',inside[2]]],4.5,{unit:p.单位,hold:true,cues:[.08,.48]})
 ]
})
format('f-maturity','F · 资金路径与期限差','三方关系正向放款、反向偿付，最后核算从同一天起的期限差。适合应收账期、供应链融资。',{
 借款人:'供货商',中间方:'融资平台',出资方:'资金方',应收天数:90,借款天数:30,经营素材:'仓库',交货素材:'码头',发货素材:'工厂'
},p=>{
 const names=[p.借款人,p.中间方,p.出资方],days=p.应收天数,term=p.借款天数,gap=Math.abs(days-term)
 if(new Set(names).size!==3)throw Error('三个角色应当能区分')
 if(![days,term].every(k=>Number.isInteger(k)&&k>=0))throw Error('期限请填写非负整数天数')
 const answer=days===term?'从同一天起算，两笔同日到期':(days>term?'借款比货款早到期':'货款比借款早到期')+gap+'天'
 const data=[[...names,'放款','出资']]
 return [
  focusShot('cover','假设今天发货，'+days+'天后才收钱','发货以后',[[p.发货素材,'货款要等'+days+'天']],3.6,{avatar:true}),
  focusShot('reel','货已经发走，周转资金从哪里来','',[[p.发货素材],[p.经营素材],[p.交货素材]],4.8,{cuts:[.31,.6],returnAt:1,avatar:false}),
  focusShot('flow',names[2]+'出资，通过'+names[1]+'放款','钱从哪里来',data,4.9,{direction:'up',avatar:true,hold:false,cues:[.14,.61]}),
  focusShot('flow',names[0]+'要在'+term+'天后还款','钱往哪里去',[[...names,'还款','兑付']],4.4,{direction:'down',avatar:true,hold:true,cues:[.12,.53]}),
  focusShot('term',answer,'同一天开始计时',[['应收货款',days,'借款',term]],5.6,{avatar:true,hero:true,cues:[.13,.57]}),
  focusShot('orbit',days>term?'中间这段时间，周转资金得提前安排':'实际到账日期还要核实',days>term?'怎么补上这'+gap+'天':'最后看到账时间',[[p.经营素材]],3.5,{avatar:true})
 ]
})
format('f-quote-tape','F · 四个报价与现场','四个等间隔读数与实景交替，展示首尾变化和三项分解，不把同一时期的两件事写成因果。',{
 对象:'原料',单位:'元',首期:120,二期:112,三期:124,末期:132,报价素材:'黄金',场地素材:'工厂',细部素材:'商品',
 线索一:'采购量',线索二:'库存量',线索三:'交货期'
},p=>{
 const numbers=[p.首期,p.二期,p.三期,p.末期]
 requireAmounts(numbers)
 if(!p.首期)throw Error('首期报价应当大于零')
 const rate=(p.末期-p.首期)/p.首期*100
 return [
  focusShot('screen','假设有四期，同口径的'+p.对象+'报价',p.对象+'怎么变了',[[p.报价素材]],3.8,{avatar:true}),
  focusShot('quote','从'+fmt(p.首期)+p.单位+'到'+fmt(p.末期)+p.单位,p.对象+'的四期报价',[[p.报价素材,...numbers]],5.4,{avatar:true,hero:true,unit:p.单位}),
  focusShot('spot',!rate?'首尾相同，期间也要看':('首尾'+(rate>0?'上涨':'下跌')+fmt(Math.abs(rate))+'%'),'从价格回到经营',[[p.场地素材,p.细部素材,p.对象]],4.6,{avatar:true}),
  focusShot('chapters','要看影响，还得补三条信息','还要查什么',[[p.线索一,'前后有变化吗'],[p.线索二,'与哪一期对比'],[p.线索三,'何时体现影响']],5.3)
 ]
})
format('f-files','F · 从官网回到原件','一份官网或新闻、一份原件、一处关联视频。直接定位用户指定的真实原文比例，先核对再解释。',{
 主题:'交付进度',网页素材:'assets/studio/webshot-sample.png',原件素材:'assets/studio/docpage-sample.png',关联素材:'仓库',
 原文纵向位置:.32,划线起点:.07,划线终点:.8,关注点:'时间口径',追问:'交货日期确定了吗'
},p=>[
 focusShot('orbit',p.追问,p.主题,[[p.关联素材]],3.6,{avatar:true}),
 focusShot('print','先对照网页和文件里的表述',p.主题,[[p.网页素材,'网页'],[p.原件素材,'文件原件']],4.6,{avatar:true}),
 focusShot('doc','找到和'+p.关注点+'有关的段落',p.关注点,[[p.原件素材,Math.max(0,p.原文纵向位置-.34),p.原文纵向位置]],4.6,{avatar:true}),
 focusShot('brief','再看原文里这一行',p.关注点,[[p.原件素材,p.原文纵向位置,p.划线起点,p.划线终点]],4.7,{img:p.关联素材,avatar:true,hero:true}),
 focusShot('screen','最后再核对实际进度',p.追问,[[p.关联素材]],3.4,{avatar:true})
])
// Keep the same terms and amounts across the shot list. A supplied media slot may be
// either a local image or a clip object. No sample falls back into a user calculation.
const hShot=(key,says,title,data,settings={})=>shot('h-'+key,says,title,data,settings)
const hPause=says=>hShot('pause',says,'',[])
format('h-order','真人 · 订单到贡献额','按同一个订单金额先扣平台佣金，再分项扣除互不重复的单位成本。假定无其他变动成本。',{
 商品:'一杯咖啡',商品素材:'萃取',单价:20,抽佣率:10,原料:7,履约:3,单位:'元'
},p=>{
 const fee=p.单价*p.抽佣率/100,charge=Math.round(fee*1e4)/1e4
 if(Math.abs(fee-charge)>.0000001)throw Error('该笔佣金超过四位小数，请换算金额单位')
 const remain=Math.round((p.单价-charge-p.原料-p.履约)*1e4)/1e4
 return [
  hShot('inset','先看'+p.商品+'卖了多少钱','',[[p.商品素材]],{cues:[.08,.8]}),
  hShot('commission','一单'+fmt(p.单价)+p.单位+'，平台抽佣'+fmt(p.抽佣率)+'%','每笔结算',[[p.单价,p.抽佣率]],{unit:p.单位}),
  hShot('waterfall','回到原价，佣金只扣一次','每单售价',[[p.单价,'原料',p.原料,'履约',p.履约,'佣金',charge]],{hero:true,unit:p.单位}),
  hPause('每单贡献'+fmt(remain)+p.单位+'，还没有扣固定成本')
 ]
})
format('h-store','真人 · 变价后的保本量','同一商品两次标价，按现价和本期成本算出保本件数。',{
 商品:'美式咖啡',商品素材:'萃取',标价:20,现价:16,单位变动成本:8,固定成本:2400,期间:'每天',数量单位:'杯',金额单位:'元'
},p=>[
 hShot('pricetag',p.商品+'从'+fmt(p.标价)+p.金额单位+'变成'+fmt(p.现价)+p.金额单位,p.商品,[[p.商品素材,p.标价,p.现价,.086,.453]],{unit:p.金额单位}),
 hShot('unit','只看一'+p.数量单位+'扣掉变动成本后还能留下多少','单位贡献',[[p.现价,p.单位变动成本]],{unit:p.金额单位}),
 hShot('breakeven',p.期间+'固定成本为'+fmt(p.固定成本)+p.金额单位,p.期间+'保本销量',[[p.现价,p.单位变动成本,p.固定成本,p.数量单位]],{unit:p.金额单位,hero:true}),
 hPause('结果取决于单价、成本和销量能否维持')
])
format('h-report','真人 · 原件与两期经营数字','聚焦原件对应行，比较已核实的两期同口径读数。样例只使用原件里的当期数，前期为假设。',{
 指标:'主营业务收入',现场素材:'工厂',原件素材:'assets/studio/docpage-sample.png',行位置:.509,左端:.713,右端:.907,前期:'假设上期',本期:'本期',前值:120000,本值:128450,单位:'万元'
},p=>[
 hShot('proof','先看原件中的'+p.指标,p.指标,[[p.现场素材,p.原件素材,p.行位置,p.左端,p.右端]]),
 hShot('yoy',p.前期+fmt(p.前值)+p.单位+'，'+p.本期+fmt(p.本值)+p.单位,p.指标,[[p.前期,p.前值,p.本期,p.本值]],{unit:p.单位,hero:true}),
 hPause('比较之前先确认统计范围有没有改变')
])
format('h-tokens','真人 · AI 单次调用与批量用量','固定同一组输入和输出用量，乘以调用次数后按同一费率重新计算。单价按每百万 token 计。',{
 输入量:80000,输出量:12000,每百万输入价:2.5,每百万输出价:10,调用次数:100,单位:'元'
},p=>{
 if(!Number.isSafeInteger(p.调用次数)||p.调用次数<1)throw Error('调用次数必须是正整数')
 const cost=(n,title,says,hero=false)=>hShot('usage',says,title,[[n*p.输入量,n*p.输出量,p.每百万输入价,p.每百万输出价]],{unit:p.单位,...hero?{hero:true}:{}})
 return [
  hShot('question','模型调用的输入和输出分别怎么算','同样是 token',[['单价一样吗？']],{cues:[.1,.47]}),
  cost(1,'单次费用','每百万输入'+fmt(p.每百万输入价)+p.单位+'，每百万输出'+fmt(p.每百万输出价)+p.单位),
  cost(p.调用次数,fmt(p.调用次数)+'次合计','相同用量调用'+fmt(p.调用次数)+'次',true),
  hPause('这里只算输入和输出，折扣和缓存另算')
 ]
})
format('h-contract','真人 · 合同收款计划与实际日期','一份合同、两档比例和三个实际节点。把计划金额和尾款确切收取日分开。',{
 现场素材:'工厂',合同总额:100,首款比例:30,进度款比例:50,金额单位:'万元',签约日:'2025-01-02',交付日:'2025-02-01',尾款日:'2025-04-02'
},p=>[
 hShot('inset','看这份'+fmt(p.合同总额)+p.金额单位+'的合同','',[[p.现场素材]],{cues:[.08,.81]}),
 hShot('installments','首款'+fmt(p.首款比例)+'%，进度款'+fmt(p.进度款比例)+'%','约定收款计划',[[p.合同总额,p.首款比例,p.进度款比例]],{unit:p.金额单位}),
 hShot('milestones','再看交付到收到尾款隔了多少天','',[['签约',p.签约日],['交付',p.交付日],['收到尾款',p.尾款日]],{hero:true}),
 hPause('收款日期要和实际到账记录核实')
])
format('h-cohort','真人 · 到期客户与预付订阅','续约和新签按互不重叠的客户数填，新增不进入续约率。再看单个客户的定期预付。',{
 本期到期:100,到期中续约:82,本期另有新签:24,客户单位:'家',单户预付:1200,金额单位:'元',服务月数:12,已用月数:3
},p=>[
 hShot('question','新签'+fmt(p.本期另有新签)+p.客户单位+'，能算进续约吗','新签客户',[['也算续约吗？']]),
 hShot('renewal','到期'+fmt(p.本期到期)+p.客户单位+'，其中续约'+fmt(p.到期中续约)+p.客户单位,'本期续约率',[[p.本期到期,p.到期中续约,p.本期另有新签]],{unit:p.客户单位,hero:true}),
 hShot('figure','续约和新签分开统计','本期续约与新签',[[fmt(p.到期中续约+p.本期另有新签)+p.客户单位,'两组合计']]),
 hShot('prepaid','单户预付'+fmt(p.单户预付)+p.金额单位+'，服务期'+fmt(p.服务月数)+'个月','预付服务费',[[p.单户预付,p.服务月数,p.已用月数]],{unit:p.金额单位})
])
// A value belongs to the whole package, including footage and factual labels.
const mediaScene=(id,says,data,extra={})=>hShot(id,says,'',data,extra)
format('h-linecost','真人 · 三道工序和保本量','换三段实拍和同一期间的金额。每单位贡献和保本销量使用同一组售价、成本及单位。',{
 原料素材:'采摘',加工素材:'烘焙',成品素材:'萃取',原料环节:'采摘',加工环节:'烘焙',成品环节:'萃取',
 售价:18,单位变动成本:10,固定成本:2400,期间:'每天',金额单位:'元',数量单位:'杯'
},p=>[
 mediaScene('passes','从'+p.原料环节+'到'+p.加工环节+'，再到'+p.成品环节,[[p.原料素材,p.原料环节],[p.加工素材,p.加工环节],[p.成品素材,p.成品环节]]),
 hShot('unit','一'+p.数量单位+'卖'+fmt(p.售价)+p.金额单位+'，变动成本'+fmt(p.单位变动成本)+p.金额单位,'单位贡献',[[p.售价,p.单位变动成本]],{unit:p.金额单位}),
 hPause('接下来，算一算'+p.期间+'要卖多少'+p.数量单位),
 hShot('breakeven',p.期间+'固定成本'+fmt(p.固定成本)+p.金额单位,p.期间+'保本销量',[[p.售价,p.单位变动成本,p.固定成本,p.数量单位]],{unit:p.金额单位,hero:true})
])
format('h-transit','真人 · 从交付到回款','按口播替换上游、仓储和交付实拍。约定量和交付量按同一口径，两个期限须同日起算。',{
 上游素材:'工厂',库存素材:'仓库',运输素材:'码头',约定量:100,已交付:72,单位:'台',还款日数:30,收款日数:85
},p=>[
 mediaScene('mosaic','生产、备货，再到装船',[[p.上游素材,'生产'],[p.库存素材,'备货'],[p.运输素材,'装船']]),
 hShot('fulfill','约好交付'+fmt(p.约定量)+p.单位+'，已交付'+fmt(p.已交付)+p.单位,'这批货',[[p.运输素材,p.约定量,p.已交付]],{unit:p.单位}),
 hPause('交付之后，钱什么时候到账'),
 hShot('receipt','同日起算，第'+fmt(p.还款日数)+'天还款，第'+fmt(p.收款日数)+'天收款','账期对照',[['还款',p.还款日数,'收款',p.收款日数]],{cues:[.085,.48],resultAt:.74,hero:true})
])
format('h-branches','真人 · 两处现场和进度','两组实拍使用同一指标和截止日，分别对照各自的完成量及计划。',{
 甲方素材:'工厂',乙方素材:'仓库',甲方简称:'甲厂',乙方简称:'乙厂',甲已完成:78,甲计划:100,乙已完成:60,乙计划:80,单位:'台'
},p=>[
 mediaScene('studio',p.甲方简称+'和'+p.乙方简称+'，进度各是多少',[[p.甲方素材,p.甲方简称],[p.乙方素材,p.乙方简称]]),
 hShot('target',p.甲方简称+'计划'+fmt(p.甲计划)+p.单位+'，完成'+fmt(p.甲已完成)+p.单位,p.甲方简称+'进度',[[p.甲已完成,p.甲计划]],{unit:p.单位,hero:true}),
 hShot('target',p.乙方简称+'计划'+fmt(p.乙计划)+p.单位+'，完成'+fmt(p.乙已完成)+p.单位,p.乙方简称+'进度',[[p.乙已完成,p.乙计划]],{unit:p.单位}),
 hPause('计划规模不同，完成量和完成率要分开看')
])
format('h-reading','真人 · 原文与补充条件','先将现场与原件放在一起，再读第二处限定。原件、行位置与划线范围会同步到各镜。',{
 现场素材:'工厂',原文素材:'assets/studio/docpage-sample.png',补充素材:'assets/studio/docpage-sample.png',原文行:.543,左端:.098,右端:.49,补充行:.642,补充左端:.098,补充右端:.53,
 第一处:'原文',第二处:'限定',主题:'毛利率'
},p=>[
 mediaScene('tear','说到'+p.主题+'，先看原文这一行',[[p.现场素材,p.原文素材,p.原文行,p.左端,p.右端]]),
 hPause('还有一句限定，也得一起读'),
 mediaScene('headlines','把'+p.第一处+'和'+p.第二处+'一起核对',[[p.原文素材,p.原文行,p.左端,p.右端,p.第一处],[p.补充素材,p.补充行,p.补充左端,p.补充右端,p.第二处]],{hero:true}),
 hShot('verdict','读这段话别漏掉条件','看'+p.主题,[['别漏掉条件']])
])
format('h-serviceplan','真人 · 订阅页面和续费','先看桌面端和手机端，再拆一份服务的月均成本及同批客户的续约率。',{
 官网素材:'assets/studio/webshot-sample.png',手机素材:'卡片',服务:'AI 会员',预付总额:1200,金额单位:'元',总月数:12,已用月数:3,本期到期:100,其中续约:82,本期新签:30,客户单位:'家'
},p=>[
 mediaScene('handset',p.服务+'，先把两个页面放到一起',[[p.官网素材,p.手机素材]]),
 hShot('prepaid',fmt(p.预付总额)+p.金额单位+'预付'+p.总月数+'个月，已经用了'+p.已用月数+'个月',p.服务,[[p.预付总额,p.总月数,p.已用月数]],{unit:p.金额单位}),
 hPause('再看这一批客户里有多少愿意续约'),
 hShot('renewal','到期'+fmt(p.本期到期)+p.客户单位+'，其中'+fmt(p.其中续约)+p.客户单位+'续约，另有'+fmt(p.本期新签)+p.客户单位+'新签','本期续约率',[[p.本期到期,p.其中续约,p.本期新签]],{unit:p.客户单位,hero:true})
])
// One value feeds every mention, including the visible prices and captions.
format('h-cupday','真人 · 两个渠道的日实收','同款同实收价，两个互斥渠道构成当天全部销量。改动任一渠道后会重算合计与总实收。',{
 门店素材:'街景',外送素材:'手袋',单品素材:'萃取',渠道甲:'到店',渠道乙:'外送',甲销量:360,乙销量:240,量词:'杯',实收单价:18,金额单位:'元'
},p=>[
 mediaScene('channel',p.渠道甲+fmt(p.甲销量)+p.量词+'，'+p.渠道乙+fmt(p.乙销量)+p.量词,[[p.门店素材,p.渠道甲,p.甲销量],[p.外送素材,p.渠道乙,p.乙销量]],{unit:p.量词}),
 hPause('这两边卖的是同款，实收单价相同'),
 mediaScene('storeday','合计'+fmt(p.甲销量+p.乙销量)+p.量词+'，每'+p.量词+'实收'+fmt(p.实收单价)+p.金额单位,[[p.门店素材,p.单品素材,p.甲销量+p.乙销量,p.量词,p.实收单价]],{unit:p.金额单位,hero:true}),
 hShot('verdict','要算利润，还得看成本','单日实收',[['成本要另算']])
])
format('h-voucher','真人 · 优惠券和商家到账','把商家优惠和平台全额补贴分开。假设平台按商家优惠后的金额计佣，到账后再扣进货和履约。',{
 买家素材:'卡片',门店素材:'街景',商品素材:'萃取',标价:40,商家优惠:5,平台补贴:8,扣点百分数:10,进货:11,履约:4,金额单位:'元'
},p=>{
 const gross=p.标价-p.商家优惠,net=+(gross*(1-p.扣点百分数/100)).toFixed(4)
 return [
  mediaScene('crossbill','标价'+fmt(p.标价)+p.金额单位+'，商家减'+fmt(p.商家优惠)+'，平台补'+fmt(p.平台补贴),[[p.买家素材,p.门店素材,p.标价,p.商家优惠,p.平台补贴]],{unit:p.金额单位}),
  hShot('commission','按商家扣费前的'+fmt(gross)+p.金额单位+'，扣'+fmt(p.扣点百分数)+'%','商家结算',[[+gross.toFixed(4),p.扣点百分数]],{unit:p.金额单位}),
  mediaScene('filmledger','到账'+fmt(net)+p.金额单位+'，再扣进货'+fmt(p.进货)+'和履约'+fmt(p.履约),[[p.商品素材,net,p.进货,p.履约]],{unit:p.金额单位,hero:true}),
  hPause('还有其他费用没有计入')
 ]
})
format('h-cycle','真人 · 三个日期和两段等候','同一批货的三个日期相互联动。两个相邻时间段都按自然日之差计算。',{
 签约素材:'书桌',发货素材:'仓库',回款素材:'卡片',签约日:'2026-05-04',发货日:'2026-05-24',到账日:'2026-06-08'
},p=>[
 mediaScene('turntime',p.签约日+'签约，'+p.发货日+'发货',[[p.签约素材,'签约',p.签约日],[p.发货素材,'发货',p.发货日]]),
 hPause('货发出去以后，钱还在路上'),
 mediaScene('turntime',p.发货日+'发货，直到'+p.到账日+'才到账',[[p.发货素材,'发货',p.发货日],[p.回款素材,'到账',p.到账日]],{hero:true,edge:'film'}),
 hShot('milestones','把三天放回同一条时间线上','',[['签约',p.签约日],['发货',p.发货日],['到账',p.到账日]])
])
format('h-cashperiod','真人 · 月收支和可用月数','同一计量单位。月付款必须大于月收款。按两者之差推算持续净流出情形下能覆盖的完整月数。',{
 现场素材:'工厂',业务素材:'仓库',可用现金:280,月收款:126,月付款:190,金额单位:'万元'
},p=>[
 mediaScene('float','先看这项业务每月的现金收支',[[p.业务素材]]),
 hShot('cash','月收款'+fmt(p.月收款)+p.金额单位+'，付款'+fmt(p.月付款)+p.金额单位,'一个月的现金收支',[['收款',p.月收款,'付款',p.月付款]],{unit:p.金额单位}),
 hPause('假设接下来每个月都是这个节奏'),
 mediaScene('burn','可用现金'+fmt(p.可用现金)+p.金额单位+'，每月净流出'+fmt(p.月付款-p.月收款)+p.金额单位,[[p.现场素材,p.可用现金,+(p.月付款-p.月收款).toFixed(4)]],{unit:p.金额单位,hero:true})
])
format('h-trendpair','真人 · 两条业务的三期变化','同一指标、相同单位与等长期间。分别放出三期折线，再用最后两期比较各自的增长率。',{
 甲素材:'工厂',乙素材:'仓库',甲业务:'设备',乙业务:'服务',指标:'收入',第一期:'一月',第二期:'二月',第三期:'三月',甲一期:72,甲二期:80,甲三期:92,乙一期:47,乙二期:50,乙三期:48,单位:'万元'
},p=>{
 const series=(src,name,values)=>mediaScene('filmline',name+p.指标+'三期分别是'+values.map(fmt).join('、')+p.单位,[[src,name+p.指标,p.第一期,values[0],p.第二期,values[1],p.第三期,values[2]]],{unit:p.单位})
 return [
  series(p.甲素材,p.甲业务,[p.甲一期,p.甲二期,p.甲三期]),
  series(p.乙素材,p.乙业务,[p.乙一期,p.乙二期,p.乙三期]),
  hPause('只取'+p.第二期+'到'+p.第三期+'这一段'),
  mediaScene('race','同样比较'+p.指标+'，各自的增速是多少',[[p.甲素材,p.甲业务,p.甲二期,p.甲三期],[p.乙素材,p.乙业务,p.乙二期,p.乙三期]],{unit:p.单位,hero:true})
 ]
})
// One edit should propagate through the whole four-shot explanation.
// Derived intermediate measurements pass through the same scene validation.
const measured=(key,line,data,unit,extra={})=>mediaScene(key,line,[data],{...(unit?{unit}:{}),...extra})
const precise=x=>{
 if(!Number.isFinite(x)||Math.abs(x-Number(x.toFixed(4)))>1e-8)throw Error('联动中间数超过四位小数，请调整计量单位或改用独立组件')
 return Number(x.toFixed(4))
}
format('h-shopmath','商业 · 门店客流与获客','同一批新客从进店到付款。付款人数同时进入获客成本和客单价，全部按元。',{
 门店素材:'街景',体验素材:'商品',成交素材:'萃取',引流素材:'卡片',进店人数:1800,试用人数:540,付款人数:162,营销投入:4860,每人一单实付合计:7776
},p=>[
 measured('biz-conversion',fmt(p.进店人数)+'人进店，'+fmt(p.试用人数)+'人试用，最后'+fmt(p.付款人数)+'人付款',
  [p.门店素材,p.体验素材,p.成交素材,p.进店人数,p.试用人数,p.付款人数]),
 hPause('这批人都是第一次付费，而且每人只下一单'),
 measured('biz-cac','花掉'+fmt(p.营销投入)+'元营销费，换来这些付费新客',[p.引流素材,p.门店素材,p.营销投入,p.付款人数]),
 measured('biz-ticket','他们一共付了'+fmt(p.每人一单实付合计)+'元，平均每笔是多少',[p.成交素材,p.每人一单实付合计,p.付款人数],null,{hero:true})
])
format('h-cashlens','财报 · 收入到现金','同一报告期、同一单位。营业收入用于两种利润率，经营净流量用于净现比及自由现金流。',{
 业务素材:'烘焙',产线素材:'工厂',收款素材:'卡片',资金素材:'钱包',建设素材:'码头',单位:'万元',
 营业收入:800,营业成本:520,营业利润:156,合并净利润:120,经营净流量:84,现金资本支出:60
},p=>[
 measured('report-gross','收入'+fmt(p.营业收入)+p.单位+'，扣掉营业成本'+fmt(p.营业成本)+p.单位,[p.业务素材,p.营业收入,p.营业成本],p.单位),
 measured('report-opmargin','营业利润是'+fmt(p.营业利润)+p.单位+'，再对照同一笔收入',[p.产线素材,p.营业收入,p.营业利润],p.单位),
 measured('report-quality','合并净利润'+fmt(p.合并净利润)+p.单位+'，经营现金净流量'+fmt(p.经营净流量)+p.单位,[p.收款素材,p.资金素材,p.合并净利润,p.经营净流量],p.单位),
 measured('report-fcf','从经营现金净流量中再扣除'+fmt(p.现金资本支出)+p.单位+'现金资本支出',[p.产线素材,p.建设素材,p.经营净流量,p.现金资本支出],p.单位,{hero:true})
])
format('h-capround','股权 · 一轮融资之后','投前估值和增资金额自动算出投后估值与原股东摊薄。增资占比按完整精度计算，不截断中间比例。',{
 企业素材:'工厂',投资素材:'黄金',原股东素材:'笔记',单位:'亿元',投前估值:8,新增投资:2,原持股百分数:40
},p=>{
 const post=precise(p.投前估值+p.新增投资)
 if(!(p.投前估值>0&&p.新增投资>0))throw Error('投前估值和新增投资均须为正')
 const stake=p.新增投资/(p.投前估值+p.新增投资)*100
 return [
  measured('deal-post','投前'+fmt(p.投前估值)+p.单位+'，公司收到'+fmt(p.新增投资)+p.单位+'增资',[p.企业素材,p.投资素材,p.投前估值,p.新增投资],p.单位),
  measured('deal-stake','新进的钱，放到投后'+fmt(post)+p.单位+'的估值里',[p.投资素材,p.新增投资,post],p.单位),
  hPause('老股东如果一股不买，也一股不卖呢'),
  measured('deal-dilution','原来持股百分之'+fmt(p.原持股百分数)+'，新股占投后的百分之'+fmt(stake),
   [p.原股东素材,p.企业素材,p.原持股百分数,p.投前估值,p.新增投资],p.单位,{hero:true})
 ]
})
format('h-importfx','宏观 · 同一笔美元进口','固定美元应付款，给两次换算共用一笔货款，揭晓汇率变化带来的人民币差额。',{
 到港素材:'码头',货物素材:'仓库',结算素材:'卡片',应付万美元:80,签约汇率:7,结算汇率:7.25
},p=>[
 measured('macro-fx','签约时这笔货款是'+fmt(p.应付万美元)+'万美元，汇率'+fmt(p.签约汇率),[p.到港素材,p.结算素材,p.应付万美元,p.签约汇率]),
 hPause('货款没有变，也没有提前锁定汇率'),
 measured('macro-fx','到了结算那天，一美元换'+fmt(p.结算汇率)+'元人民币',[p.货物素材,p.结算素材,p.应付万美元,p.结算汇率],null,{surface:'ink'}),
 measured('macro-exposure','两次折算放在一起，看看人民币支出变了多少',[p.到港素材,p.结算素材,p.应付万美元,p.签约汇率,p.结算汇率],null,{hero:true})
])
format('h-valuation','市场 · 一家公司三种倍数','每股价格与总股本只填一次。总市值联动 PE、PB、PS，股本为亿股，报表金额为亿元。',{
 行情素材:'街景',盈利素材:'笔记',资产素材:'工厂',业务素材:'商品',股价元:26,总股本亿股:8,滚动归母利润:16,普通股净资产:130,滚动收入:104
},p=>{
 const cap=precise(p.股价元*p.总股本亿股)
 return [
  measured('market-cap','每股'+fmt(p.股价元)+'元，总股本'+fmt(p.总股本亿股)+'亿股',[p.行情素材,p.股价元,p.总股本亿股]),
  measured('market-pe','用市值除以过去十二个月的归母利润'+fmt(p.滚动归母利润)+'亿',[p.盈利素材,cap,p.滚动归母利润],'亿元'),
  measured('market-pb','再换成账面普通股净资产'+fmt(p.普通股净资产)+'亿',[p.资产素材,cap,p.普通股净资产],'亿元',{surface:'paper'}),
  measured('market-ps','最后对照过去十二个月'+fmt(p.滚动收入)+'亿收入',[p.业务素材,cap,p.滚动收入],'亿元',{hero:true})
 ]
})
format('h-people','事件 · 一个人的转折','把人物、一次抉择和后来进展串起来。姓名与两个备选方案同步改动，选中序号为 1 或 2。',{
 人物素材:'笔记',事业素材:'街景',备选素材:'仓库',讲话素材:'书桌',后续素材:'烘焙',姓名:'周岚',原身份:'质检员',新角色:'烘焙店主',
 方案一:'再开门店',方案二:'先建仓库',选中序号:2,讲话场合:'经营会',原话:'先把供货稳住',后续行动:'自建仓库',最新进展:'供货恢复'
},p=>[
 measured('story-founder',p.姓名+'从'+p.原身份+'变成了'+p.新角色,[p.人物素材,p.事业素材,p.姓名,p.原身份,p.新角色]),
 measured('story-choice','是'+p.方案一+'，还是'+p.方案二+'？',[p.事业素材,p.备选素材,p.方案一,p.方案二,p.选中序号]),
 measured('story-quote',p.姓名+'在'+p.讲话场合+'上说，'+p.原话,[p.讲话素材,p.姓名,p.讲话场合,p.原话]),
 measured('story-incident','后来，'+p.后续行动+'，最新进展是'+p.最新进展,
  [p.人物素材,p.选中序号===1?p.事业素材:p.备选素材,p.后续素材,p.新角色,p.后续行动,p.最新进展],null,{hero:true})
])
format('h-computecost','算力 · 从机架到租卡账单','按相同配置计算加速卡数量、总卡时及租卡费用。机架与机器的画面在三个镜头中复用。',{
 机房素材:'仓库',设备素材:'工厂',任务素材:'书桌',账单素材:'卡片',机架数:4,每架服务器:8,每台卡数:8,每卡用时:6,每卡时价:12
},p=>{
 const count=p.机架数*p.每架服务器*p.每台卡数
 const hours=precise(count*p.每卡用时)
 return [
  measured('tech-cluster',fmt(p.机架数)+'组机架，每架'+fmt(p.每架服务器)+'台，每台'+fmt(p.每台卡数)+'张卡',[p.机房素材,p.设备素材,p.机架数,p.每架服务器,p.每台卡数]),
  measured('tech-gpu',fmt(count)+'张卡同时用'+fmt(p.每卡用时)+'小时',[p.设备素材,p.任务素材,count,p.每卡用时],null,{surface:'open'}),
  hPause('按统一费率，只算租卡这一项'),
  measured('tech-rental',fmt(hours)+'卡时，每卡时'+fmt(p.每卡时价)+'元',[p.账单素材,hours,p.每卡时价],null,{hero:true})
 ]
})

function expand(key,values){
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
Object.defineProperty(globalThis,'ReelFormats',{value:Object.freeze({formats,expand}),configurable:true})
})()
