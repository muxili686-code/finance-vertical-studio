// Linked scene examples are stored without time codes, so they can be recut against a new take.
(function(R){
'use strict'
const recipes={}
const scene=(name,changes={})=>({...R.catalog['rv-'+name].example,...changes})
function put(id,name,parts){
 recipes[id]={name,shots:parts.map(item=>typeof item==='string'?scene(item):scene(...item))}
}
put('coffee','门店生意 · 多卖就多赚吗',[
 ['ask',{title:'一杯能赚多少？',data:[['先看一天的流水']],says:'多卖咖啡就能多赚吗'}],
 ['price',{brow:'门店生意  / 01 流水',says:'每杯二十，一天卖五百杯'}],
 ['field',{says:'这还只是销售收入',_audio:[],data:[['门店成本','从原料开始扣']],title:'钱还要花在哪'}],
 ['cost',{brow:'门店生意  / 02 成本',data:[['原料',40],['人工',26],['房租',22]],says:'每百元还得扣掉八十八元'}],
 ['even',{brow:'门店生意  / 03 盈亏',title:'一天卖多少杯能保本',hero:true,says:'一天要卖四百杯才保本'}],
 ['close',{says:'多卖之前先算单位贡献',title:'一杯能赚多少？',data:[['单杯贡献十二元','还要覆盖固定成本']]}]
])
put('earnings','公司财报 · 利润和现金',[
 ['news',{title:'利润和现金同步吗',data:[['本季财报','样本公司公布业绩']],img:'工厂',says:'利润增长现金也会增长吗'}],
 ['bridge',{data:[['上期',100],['销量',38],['运费',-10],['租金',-8]],hero:true}],
 ['cash',{says:'一百二十万利润对应七十二万现金'}],
 ['fact',{data:[['经营现金流低于净利润','可能有应收款增加','对照应收账款附注']]}],
 ['rule',{title:'还要观察下一季',data:[['核对回款变化','一次背离不足以下判断']],says:'别只看一个季度'}]
])
put('trade','商业模式 · 钱与货怎么走',[
 ['ask',{title:'谁收走了货款？',data:[['沿着一笔订单找']],says:'顾客买单钱先到谁手里'}],
 'swap',['roles',{hero:true}],'quote',['rule',{title:'留意结算时间',data:[['按实际合同核对','订单完成不等于已收款']],says:'别忘了核对结算周期'}]
])
put('industry','产业链 · 从工厂到港口',[
 ['chapter',{data:[['01','订单卡在哪里']],title:'交付时间',img:'工厂',says:'这批货为什么还没到'}],
 ['inspect',{says:'先看生产现场'}],['bottle',{hero:true}],'window','route',
 ['rule',{title:'瓶颈会变化',data:[['工序串联且无库存缓冲','还要核实临时停机']],says:'别忘了临时停机',img:'仓库'}]
])
put('policy','政策解读 · 日期和适用范围',[
 ['news',{title:'新规从哪天算',data:[['三月一日','示例细则公布']],img:'书桌',says:'公告日就是生效日吗',source:'虚构政策演示'}],
 ['quote',{title:'先找生效条款',data:[['这份示例办法自','四月一日','起施行']],source:'虚构政策演示',says:'原文写的是四月一日'}],
 ['calendar',{hero:true}],
 ['check',{data:[['生效日期','四月一日'],['适用范围','试点门店'],['过渡安排','另查附件']],says:'确认范围再看过渡安排'}]
])
put('growth','增长复盘 · 价格与销量',[
 ['before',{says:'到店外送差了六元'}],['drivers',{hero:true}],['mix',{title:'渠道份额怎么变',says:'还要对照两个渠道的占比'}],
 ['rule',{title:'拆解的前提',data:[['保持商品规格一致','同口径对比两个时期']],says:'别把规格差异算成涨价'}]
])
put('risk','情景推演 · 客流压力',[
 ['question',{title:'门店如何保本',data:[['先看人流','先算成本','两个条件都得看']],says:'保本要看哪些条件'}],
 ['even',{hero:true}],'scenario',
 ['rule',{title:'这是条件推演',data:[['单价和成本保持不变','实际客流尚未确定']],says:'结果要跟着假设一起看'}]
])
put('macro','宏观传导 · 从运费到消费',[
 ['lens',{says:'运费变化怎么影响个人'}],
 ['window',{title:'先看运费',data:[['同航线、同规格再比较']],says:'先比较同一条航线'}],
 ['chain',{title:'运费如何传导',data:[['航运','报价走高'],['进口','到岸成本增加'],['零售','或调整售价']],hero:true,says:'运输成本可能影响零售价'}],
 ['fork',{title:'涨价必然发生吗',data:[['库存充足','暂缓调价'],['库存不足','重新议价']],says:'库存影响调价速度'}]
])
put('product','产品选择 · 省钱回本',[
 ['ask',{prop:'电视',title:'贵一点值得吗？',data:[['先算差价']],says:'多付的钱多久能收回'}],
 ['before',{prop:'电视',title:'两款设备对照',data:[['基础款',1200],['节能款',4800]],source:'虚构设备报价',says:'节能款贵三千六百元'}],
 ['saving',{hero:true}],
 ['close',{prop:'电视',title:'贵一点值得吗？',data:[['每月节省二百四十元','十五个月收回差价']],says:'前提是每月真能省下来'}]
])
put('store','门店数据 · 高峰时段',[
 ['field',{img:'街景',title:'何时最忙',data:[['门店观察','拆开早午晚看']],says:'把一天拆成三个时段'}],
 ['heat',{hero:true}],['limit',{title:'晚间订单预警',data:[['周一',39],['周二',48],['周三',55],['周四',69],['周五',98]]}],
 ['rule',{title:'排班看什么',data:[['复核每周晚间订单','节假日要单列']],says:'把节假日单独拿出来'}]
])
put('knowledge','知识科普 · 定义到例子',[
 'term','quote',['time',{title:'一笔货款的时间线',data:[['三月','签收'],['四月','对账'],['五月','付款']],says:'从签收到付款要一段时间',hero:true}],
 ['rule',{title:'账期从哪一天算',data:[['先看合同约定','再看交付凭证']],says:'起算时间以合同为准'}]
])
put('channel','内容运营 · 转化与复盘',[
 ['big',{title:'看见不等于下单',data:[['5,000 人','本期触达']],says:'五千人看见了活动'}],
 ['funnel',{hero:true}],['fact',{title:'先观察再解释',data:[['复购八十二人','可能受优惠影响','需对照无优惠样本']],says:'优惠有没有带来复购'}],
 ['recipe',{title:'复盘步骤',data:[['锁样本','用同一批人'],['对时间','用相同周期'],['比结果','记录差异']],says:'先统一样本和周期'}]
])
put('compare','横向对比 · 两家门店',[
 ['split',{title:'两家店的差异',data:[['街景','城南'],['喝茶','城北']],says:'两家店谁的变化更大'}],
 ['slope',{hero:true}],['index',{title:'再看同基趋势',data:[['初',80,115],['中',90,104],['末',125,90]],says:'甲是城南乙是城北'}],
 ['rule',{title:'先核对口径',data:[['营业天数一致','考虑商圈差异']],says:'要考虑商圈差异'}]
])
put('proof','证据核查 · 消息是否可信',[
 ['question',{title:'一条消息能信吗',data:[['直接转发','找原文','先查出处']],says:'看到消息先做什么'}],
 ['recipe',{hero:true}],'fact',
 ['rule',{title:'证据尚不完整',data:[['把判断和事实分开','留出后续更正空间']],says:'证据不够就保留判断'}]
])
// Ready-to-expand episode patterns. Keep the final condition visible after the example.
const part=(key,says,props={})=>[key,{says,...props}]
const end=(title,condition,note)=>part('rule',note,{title,data:[[condition,note]]})
put('pricing','消费决策 · 折后价和毛利',[
 part('answer','两种优惠能同时用吗',{data:[['先领券还是先打折？','先看活动规则']]}),
 part('quote','这张券是打折后再减',{data:[['按标价八折后','再减十五元','不与其他券同享']],title:'看清使用顺序',source:'虚构优惠 · 练习用'}),
 part('discount','一百六十元最后付一百一十三元',{hero:true}),
 part('gross','成本七十元毛利还剩四十三元',{data:[[113,70]],title:'假设店方承担优惠'}),
 end('再看谁承担','平台也可能分担折扣','还得看实际结算条款')
])
put('funding','创业融资 · 现金与稀释',[
 part('hook','公司还能运转多久',{title:'账上有一百二十万',data:[['能撑一年吗？']]}),
 part('runway','每月净流出二十万只够六个月',{hero:true}),
 part('dilution','如果增发后未跟投比例就会下降'),
 end('两件事分开算','补了多少现金','还要看新股发行价')
])
put('retail','零售分析 · 库存与周转',[
 part('archive','店里还有八百五十件货',{data:[['经营品类','日用百货'],['现有库存','850 件'],['日均销量','75 件']],title:'一间样本小店'}),
 part('inventory','日均卖七十五件能撑十一天多',{hero:true}),
 part('loop','补货又会改变现有库存'),
 end('什么时候下单','核对补货周期','别忘了安全库存')
])
put('survey','调查分析 · 样本与分布',[
 part('poll','在一百张票里有六十八人选自提'),
 part('matrix','再把建议按价值和难度分类',{title:'怎样决定改进顺序',hero:true}),
 part('fact','距离的影响还要进一步验证',{data:[['样本内自提票数更多','可能和距离有关','需要分地区数据']]}),
 end('样本有边界','仅限这批受访者','其他地区需要重新调查')
])
put('reading','年报入门 · 用图读术语',[
 part('glossary','先区分收入和利润'),
 part('gross','扣掉营业成本后得到毛利',{hero:true}),
 part('debt','换一张表再看资产和负债'),
 end('回到原始报表','金额单位和期间要一致','资产数据注明时点')
])
put('statistics','数据科普 · 避开平均数陷阱',[
 part('hook','均价能代表典型订单吗',{title:'五张订单',data:[['平均值靠谱吗？']]}),
 part('median','大单会拉高平均数',{hero:true}),
 part('cueword','这五单的中位数只有二十六元',{title:'把订单排好序',data:[['中位数','正中间那一项是二十六元']]}),
 end('如何选择指标','想知道总量先看均值和数量','想看典型值再看分布')
])
put('market','市场知识 · 价格区间',[
 part('bookmark','先看一个周期的四个价格',{title:'认识行情图',data:[['01','从四个价开始']]}),
 part('candle','开盘三十二收盘四十',{hero:true}),
 part('range','这次收盘更靠近最高价',{title:'收盘在区间哪里',data:[[28,40,45]],source:'同一虚构周期 · 高低范围'}),
 end('只是历史区间','位置不表示概率','不能据此推出下一次涨跌')
])
put('science','科技科普 · 从系统到部件',[
 part('news','这个系统哪里变慢了',{img:'工厂',title:'系统为什么变慢',data:[['示例实验','响应时间拉长']],source:'虚构测试记录'}),
 part('stack','先把设备服务应用拆开',{title:'拆开三个层次',data:[['应用','响应速度'],['服务','排队时长'],['设备','处理能力']],hero:true}),
 part('bottle','串联任务里计算这步最慢',{data:[['读取',680],['计算',320],['写回',510]],title:'谁拖慢整条链',unit:'次/秒'}),
 end('复测条件','同一批输入','换负载后重新测量')
])
put('history','历史人文 · 发展与转折',[
 part('chapter','故事从一家街边小店开始',{img:'街景',title:'一家店的变化',data:[['01','从街边到线上']]}),
 part('timelinepic','建仓后才开始尝试线上',{hero:true}),
 part('split','顾客看见商品的地方变了',{title:'场景发生了变化',data:[['街景','街边门店'],['商品','线上陈列']]}),
 part('fact','先后关系不等于因果',{data:[['先建仓后上线','仓储或许是前提','还要核实决策记录']]})
])
put('education','教育培训 · 学习进度',[
 part('question','怎么知道学习有没有进展',{title:'怎样复盘学习计划',data:[['只看用时','只看天数','再看完成质量']]}),
 part('track','这一周有五天完成目标',{hero:true}),
 part('recipe','找出中断原因再定目标',{title:'下一周如何调整',data:[['找原因','记录中断原因'],['定目标','每天只留一项'],['抽查','周末再复测']]}),
 end('还要看质量','次数只是记录','用实际测验检验掌握度')
])
put('workflow','职场管理 · 团队效率',[
 part('equation','把总产出除以总人天',{title:'什么是人均产出',data:[['完成单量','÷','总人天','人均每日单量']]}),
 part('efficiency','十二人做七天人均每日四十单',{hero:true}),
 part('fork','先查订单难度和出勤记录',{title:'效率下降时先查什么',data:[['订单复杂','先分组比较'],['缺人轮休','核对实际人天']]}),
 end('别漏掉返工','统计验收通过的产出','还要剔除重复计数')
])
put('delivery','生活服务 · 时间与路线',[
 part('chapter','看看一批货怎么到店',{img:'码头',title:'追一趟配送',data:[['01','从仓库到门店']]}),
 part('maplist','货物在中转站换了一次车',{hero:true}),
 part('clock','一共九小时二十五分钟',{data:[['08:20','17:45']],title:'从装货到签收'}),
 end('总时长包括什么','含中转等待','不等于车辆行驶时间')
])
put('strategy','经营策略 · 渠道与集中度',[
 part('share','自营渠道在样本中超过一半',{title:'先按渠道拆开'}),
 part('pareto','北区和南区合计六成九',{hero:true,title:'再按区域汇总',unit:'单'}),
 part('matrix','根据资源给任务排优先级',{title:'任务价值和难度'}),
 end('两个维度要分开','渠道与区域分别统计','不要把比例直接相加')
])
put('comparegoods','产品测评 · 按需求做选择',[
 part('aside','同样价钱怎么挑',{title:'两双鞋同价',data:[['通勤？','旅行？']]}),
 part('duo','跑鞋和帆布鞋的需求不同',{hero:true}),
 part('venn','舒适可能是两边的共同需求',{title:'看看重合需求',data:[['通勤需求','穿着舒适','旅行需求']]}),
 end('下决定前','试穿再比较','脚型和步行距离都重要')
])
put('research','行业研究 · 数据与情景',[
 part('spark','三条产线这一月表现不同'),
 part('scatter','再看不同车间的时长和产量',{hero:true,title:'产量与开工时长',axes:['时长 / 小时','产量 / 件']}),
 part('sigma','下限和上限来自不同假设',{title:'四季产出情景',unit:'万件'}),
 end('读图的边界','相关性不能说明因果','情景区间没有附带概率')
])
put('qa','答疑澄清 · 评论到证据',[
 part('answer','什么时候能收到货款',{title:'常见提问',data:[['能不能马上结算？','先翻回合同']]}),
 part('proofread','提前结算需要双方书面同意',{hero:true}),
 part('chat','签收和验收的时间还要确认'),
 end('核对两处','找生效条款','再确认书面约定')
])
put('workshop','产业观察 · 全景和三个工位',[
 ['roll',{title:'生产线突然变慢了',data:[['工厂']],says:'哪里会卡住这条线'}],
 ['cutins',{title:'从生产到发货',data:[['工厂','仓库','码头']],says:'看看入库和发货的节奏'}],
 ['freeze',{hero:true}],['hostcut',{says:'实际速度还要看每道工序'}]
])
put('pressroom','公司公告 · 从原文到进度',[
 ['headline',{title:'扩产计划有进展吗',data:[['工厂','进度追踪','先看原文']],says:'怎么判断项目到了哪一步'}],
 ['browser',{title:'打开公告',data:[['assets/studio/webshot-sample.png','先看措辞']],says:'找到原文里的关键表述'}],
 ['evidence',{hero:true}],['rest',{says:'再看后续披露的实际产量'}]
])
put('channels','经营观察 · 比较两个销售渠道',[
 'printpair',['dualscreen',{title:'两个渠道一起看',data:[['商品','线上'],['街景','线下']],says:'成本结构可能不同'}],
 ['check',{title:'比较同一套口径',data:[['订单','是否扣除退款'],['获客','计入哪些费用'],['履约','由谁承担运费']],hero:true,says:'先把订单、获客和履约分开'}],
 ['rest',{says:'这样才知道差别在哪儿'}]
])
put('roaster','单店分析 · 从生产到保本',[
 'dissolve','objectcut',['price',{says:'假如每杯二十元，卖五百杯'}],
 'contact',['even',{hero:true,says:'固定成本四千八，每杯贡献十二元'}],
 ['roll',{title:'保本线在哪里',data:[['街景']],says:'先看销量能不能超过四百杯'}]
])
put('port','物流链路 · 场地和节拍',[
 ['softwide',{title:'先看仓库',says:'库存多不代表运得快'}],'relay',
 ['wipe',{title:'从工厂到码头',data:[['工厂','码头','生产端','出货端']],says:'交付还要看航线的节奏'}],
 ['bottle',{hero:true}]
])
// Six linked editorial sequences. Their data is local, editable and independent of timing.
put('f-cashbook','F · 从最后一行扩成半年账本',[
 'f-ledger',['f-trend',{hero:true}],'f-matrix','f-duet',['f-cross',{says:'进货时付出去，卖货后收回来'}]
])
put('f-lending','F · 从三方借款到期限错配',[
 ['f-cover',{title:'货款还没到账',data:[['仓库','谁先到期']],says:'供货商最怕遇到什么情况'}],
 'f-flow',['f-flow',{direction:'down',hold:true,data:[['企业','融资平台','资金方','还款','兑付']],says:'还款的时候，方向刚好反过来'}],
 ['f-lock',{hero:true}],'f-term'
])
put('f-release','F · 网页、原件和会场',[
 ['f-orbit',{title:'从哪里核对进度',says:'先看这一段交付画面'}],'f-print',
 ['f-brief',{hero:true}],'f-doc',['f-screen',{title:'回到实际进展',data:[['工厂']],says:'再看计划有没有按时落地'}]
])
put('f-brands','F · 品牌、产品列与价格变化',[
 ['f-cover',{title:'卖的到底是什么',data:[['黄金','定价权']],says:'原料变贵，售价就一定更高吗'}],
 'f-chapters',['f-spot',{title:'细看工艺',data:[['街景','黄金','原料与成品']],says:'先分清原料和成品'}],
 ['f-quote',{hero:true}],['f-screen',{title:'销量也要看',data:[['街景']],says:'还要看实际卖了多少'}]
])
put('f-logistics','F · 实景连剪和交付链',[
 'f-reel','f-pins',['f-link',{hero:true}],['f-term',{says:'把两端期限放在一起来看'}]
])
put('f-channels','F · 渠道拆解与换位',[
 ['f-strip',{title:'哪些品类卖得好',says:'先看门店里在卖什么'}],
 ['f-rank',{hero:true}],['f-share',{says:'接下来换个角度看支出构成'}],
 ['f-screen',{title:'回到门店',data:[['街景']],says:'销量和成本得分开看'}]
])
// The same host stays in frame throughout. These sample jobs never become real transcript data.
put('h-parcel','H · 从发货讲到回款',[
 ['h-cut',{data:[['工厂'],['仓库']],cuts:[.4],returnAt:.77,says:'货已经发出去了，钱呢'}],
 ['h-receipt',{hero:true}],['h-pause',{says:'这六十天，谁来垫钱？'}]
])
put('h-field','H · 从现场讲到账期',[
 ['h-inset',{data:[['仓库']],says:'货已经入库了'}],['h-interval',{hero:true}],['h-pause',{says:'中间的时间差需要资金周转'}]
])
put('h-discount','H · 真人算单杯降价',[
 'h-question',['h-reveal',{data:[['萃取']],says:'拿一杯咖啡来说'}],'h-change',
 ['h-figure',{says:'假设每杯变动成本固定在十二元'}],['h-volume',{hero:true}],
 ['h-verdict',{title:'维持贡献总额',data:[['销量要翻倍']],says:'销量得翻倍才行'}]
])
put('h-collection','H · 发货与回款时间差',[
 ['h-question',{title:'货发出去了',data:[['钱哪天能回来？']],says:'货发了钱就到账了吗'}],
 'h-pair','h-contrast',['h-term',{hero:true}],'h-verdict'
])
put('h-earnings','H · 真人拆报表',[
 ['h-question',{title:'毛利率变动',data:[['口径变了吗？']],says:'先看计算口径有没有变'}],
 'h-record',['h-figure',{title:'重分类影响',data:[['1.9个百分点','主营业务']],says:'其中重分类影响一点九个百分点',hero:true}],
 ['h-verdict',{title:'对比之前',data:[['先对齐口径']],says:'先把口径对齐再比较'}]
])
put('h-ledger','H · 两笔收付款',[
 'h-window',['h-contrast',{title:'先区分两个概念',data:[['现金流','净利润']],says:'现金流与净利润口径不同'}],
 ['h-cash',{hero:true}],['h-verdict',{title:'这两笔合起来',data:[['净流入十四万']],says:'这两笔的净流入是十四万元'}]
])
put('h-evidence','H · 财报两处原文',[
 ['h-question',{title:'毛利率的变动',data:[['都来自经营吗？']],says:'毛利率的变动都来自经营吗'}],
 ['h-proof',{says:'先看报表里的分析'}],['h-quote',{hero:true,data:[['assets/studio/docpage-sample.png',.543,.504,.79,'重分类影响1.9个百分点']],says:'其中重分类影响一点九个百分点'}],
 ['h-pause',{says:'还要进一步核实统计口径'}]
])
put('h-pricecut','H · 从现场看到标价',[
 'h-contact',['h-pricetag',{hero:true}],['h-pause',{says:'单价变了，其他成本有变化吗'}],
 ['h-wipe',{data:[['采摘','原料','萃取','成品',.5]],says:'还得看看原料和制作这两环'}]
])
put('h-margin','H · 一杯生意的账',[
 ['h-strip',{says:'从咖啡豆到一杯咖啡'}],['h-waterfall',{title:'每杯售价'}],['h-breakeven',{hero:true}],['h-pause',{says:'这还没有考虑客流波动'}]
])
put('h-repay','H · 到期与年息',[
 ['h-coverage',{hero:true}],['h-pause',{says:'再算一笔固定本金的利息账'}],['h-interest',{says:'假设本金一百万元，年利率从百分之三点五降到三点一'}]
])
put('h-service','H · AI 调用怎么收费',[
 ['h-question',{title:'一次模型调用',data:[['要花多少钱？']],says:'一次模型调用要花多少钱'}],
 ['h-usage',{hero:true}],['h-pause',{says:'实际账单还要看折扣和缓存'}]
])
put('h-shipment','H · 仓库和在手订单',[
 ['h-track',{says:'先看仓库里这一批货'}],
 ['h-fulfill',{says:'这一批约好交付100台，交了64台'}],
 ['h-pause',{says:'再换一家公司，看整个季度'}],
 ['h-backlog',{hero:true,says:'期初90台，新增60台，取消10台，完成40台'}]
])
put('h-stages','H · 合同到回款',[
 ['h-inset',{data:[['工厂']],says:'签了合同就收到全部货款了吗'}],
 ['h-installments',{says:'三成首款，五成进度款，余下是尾款'}],
 ['h-milestones',{hero:true,says:'这笔尾款在交付60天后才收到'}],
 ['h-pause',{says:'约定计划与实际收款要分开核对'}]
])
put('h-subscriber','H · 续约和预付服务',[
 ['h-question',{title:'本期续约率',data:[['新签也算吗？']],says:'新签客户算不算续约'}],
 ['h-renewal',{hero:true,says:'到期100家，82家续约，另外24家新签'}],
 ['h-prepaid',{says:'假设其中一家预付1200元，服务期12个月'}],
 ['h-pause',{says:'这里按月均摊，只比较服务价格'}]
])
// Each recipe has a primary visual and an explicit return to the argument.
put('h-at-port','H · 货物离港和回款',[
 ['h-wings',{data:[['工厂','生产'],['码头','出港']],says:'生产完成，货也出了港'}],
 ['h-twin',{hero:true}],['h-receipt'],['h-contrast',{data:[['货物出港','货款到账']],says:'货物出港不等于货款到账'}]
])
put('h-retail','H · 一只包能留下多少钱',[
 ['h-showcase'],['h-stack',{data:[['皮包','外观'],['钱包','配件']],says:'顾客还会比较配件'}],
 ['h-unit',{title:'每件贡献',data:[[480,320]],hero:true,says:'每件卖480元，变动成本320元'}],
 ['h-pause',{says:'房租还没有扣掉'}]
])
put('h-coffee-line','H · 从咖啡豆到一杯咖啡',[
 ['h-passes'],['h-pause',{says:'做成一杯，成本有哪些'}],['h-waterfall',{hero:true}],
 ['h-detail',{says:'一杯接着一杯，才能把房租摊开'}]
])
put('h-compare-notes','H · 摘要和限制条件',[
 ['h-newsroom'],['h-pause',{says:'只看摘要还不够'}],
 ['h-headlines',{hero:true}],['h-verdict',{title:'读公告',data:[['别漏掉限定词']],says:'原文里的限定词也得一起读'}]
])
put('h-bill','H · 服务套餐与实际用量',[
 ['h-handset',{says:'电脑和手机上看到的服务套餐是一份'}],
 ['h-prepaid',{hero:true}],['h-pause',{says:'要是另外按用量收费呢'}],['h-usage',{says:'假设一次输入8万，输出1.2万'}]
])
put('h-supply-route','H · 一笔订单的三道工序',[
 ['h-chain'],['h-pause',{says:'到哪一步才能确认交付'}],
 ['h-fulfill',{hero:true}],['h-verdict',{title:'核对进度',data:[['先看交付条件']],says:'合同里约定的交付条件也要核对'}]
])
put('h-floor','H · 产能与库存分开看',[
 ['h-studio',{data:[['工厂','工厂'],['仓库','仓库']],says:'工厂和仓库分别怎么看'}],
 ['h-iris'],['h-backlog',{hero:true}],
 ['h-contrast',{data:[['订单','库存']],says:'订单和库存是两件事情'}]
])
put('h-briefing','H · 一页报表与生产现场',[
 ['h-float',{data:[['工厂']],says:'先到生产现场看一眼'}],['h-tear',{hero:true}],
 ['h-pause',{says:'这个表里说的是百分点'}],
 ['h-rate',{says:'再举个例子，毛利率从20%升到23%'}]
])
put('h-harbor','H · 港口周转与仓储',[
 ['h-fieldnotes'],['h-routepic',{hero:true}],
 ['h-pause',{says:'货走得快，款收得快吗'}],['h-term',{says:'假设同日起算，30天还款，90天收款'}]
])
put('h-network','H · 门店和上游的定价',[
 ['h-depth',{data:[['街景','萃取']],says:'进一家咖啡店看这杯咖啡'}],['h-diptych'],
 ['h-question',{title:'降价以后',data:[['要卖多少杯？']]}],['h-volume',{hero:true}]
])
// The speaker names the inputs before presenting a calculated conclusion.
put('h-tagchange','H · 调价后的单店实收',[
 ['h-tickets'],['h-pause',{says:'再看调价当天卖了多少杯'}],
 ['h-storeday',{data:[['街景','萃取',320,'杯',26]],hero:true,says:'卖出320杯，按每杯26元实收'}],
 ['h-verdict',{title:'算利润之前',data:[['还要扣成本']],says:'这只是实收，成本还没扣'}]
])
put('h-ordersplit','H · 两个渠道和一张小票',[
 ['h-channel'],['h-pause',{says:'单独挑一笔外送订单看看'}],
 ['h-crossbill',{hero:true}],['h-contrast',{title:'同一张订单',data:[['顾客实付','商家扣费前']],says:'平台补的这笔钱，别再从商家收入里扣一次'}]
])
put('h-freightday','H · 从出库到钱到账',[
 ['h-float',{data:[['仓库']],says:'货在五月二十四号出库'}],
 ['h-turntime',{hero:true}],['h-pause',{says:'算算这一笔还剩多少'}],
 ['h-filmledger']
])
put('h-production','H · 交付增加和现金消耗',[
 ['h-filmline'],['h-pause',{says:'交付多，能不能说明手上有钱'}],
 ['h-burn',{hero:true}],['h-verdict',{title:'判断资金压力',data:[['还得看回款节奏']],says:'如果回款提速，每个月的净流出也会变'}]
])
put('h-catalogue','H · 价格带和两类业务',[
 ['h-shelf'],['h-pause',{says:'这三款分属两条业务线，哪条增长更快？'}],
 ['h-race',{data:[['水杯','杯具',80,92],['手袋','箱包',50,48]],hero:true,says:'杯具从80万到92万，箱包从50万到48万'}],
 ['h-verdict',{title:'比较收入增速',data:[['先看各自的基数']],says:'两个增速，用的是各自的上期收入'}]
])
// Compact storyboards. Use a format instead when one edit must feed many shots.
function sequence(id,label,opening,one,hinge,two){
 put('h-'+id,label,[['h-pause',{says:opening}],...[
  typeof one==='string'?['h-'+one]:['h-'+one[0],one[1]],
  ['h-pause',{says:hinge}],
  typeof two==='string'?['h-'+two,{hero:true}]:['h-'+two[0],{...two[1],hero:true}]
 ]])
}
sequence('sharemap','竞争 · 先看自己再看对手','这家公司在行业里排在哪里？','biz-share',
 '再把头部两家放在一起','biz-concentration')
sequence('repeatvisit','门店 · 一次买多少，还会再来吗','先看这个月下单的顾客','biz-ticket',
 '平均一单多少钱，和回头客多少，是两件事','biz-repeat')
sequence('currentassets','财报 · 两种偿债口径','流动资产能覆盖多少流动负债？','report-current',
 '再剔除三百万元不容易快速变现的项目',['report-quick',{data:[['仓库',570,300,300]],says:'同样三百万流动负债，现在速动资产只剩两百七十万'}])
sequence('dayslocked','财报 · 钱被压在哪','货发出去之前，钱已经压在仓库里','report-stockdays',
 '加上四十天应收，还要考虑供应商给的账期','report-cycle')
sequence('bidbook','并购 · 报价与支付方式','收购价格比消息出来前高多少？','deal-premium',
 '报价是一回事，怎么付是另一回事','deal-payment')
sequence('tworights','股权 · 经济权益与表决权','一条持股链穿到底，有多少间接权益？','deal-lookthrough',
 '再看另一家公司，同样是股份，票数可能不同','deal-vote')
sequence('yieldgap','利率 · 从政策到曲线','利率少了零点二五个百分点，是多少基点？','macro-policy',
 '同样用基点，看看另一组市场利率','macro-yieldcurve')
sequence('tradebook','贸易 · 金额和价格分开看','出口比进口多多少？','macro-trade',
 '金额有顺差，再把价格单独拿出来比','macro-terms')
sequence('backtop','行情 · 跌幅和回本涨幅','从一百跌到八十，跌了多少？',
 ['market-drawdown',{data:[['街景','笔记',100,80]],unit:'元',says:'从一百元跌到八十元，回撤两成'}],
 '要涨回去，分母变成了八十元','market-recover')
sequence('distribution','分红 · 公司和股东的两个分母','公司拿出多少利润分给股东？','market-payout',
 '换个视角，股东拿到的分红还要对照股价','market-dividend')
sequence('founding','人物 · 从第一家店开始','她一开始并没有计划做连锁','story-founder',
 '开第一家店之前，她只做了一个决定','story-quote')
sequence('buildout','事件 · 计划不等于交付','扩建的时候，先弄清进度到了哪一步','story-proof',
 '验收之后，还有向客户交货的承诺','story-pledge')
sequence('goodchips','芯片 · 良率怎样影响单颗成本','要看每颗成本，先看这片晶圆能用几颗','tech-yield',
 '把一片晶圆的成本，分到这五百二十七颗上',
 ['tech-diecost',{data:[['工厂',21080,527]],says:'这片晶圆成本两万一千零八十元，每颗分摊四十元'}])
sequence('waiting','模型 · 等多久和跑多快','用起来快不快，先看第一个词元要等多久','tech-latency',
 '接下来再看整个批次能输出多少','tech-throughput')
function prepare(key){
 R.must(R.has(recipes,key),'请使用以下组合名称 '+Object.keys(recipes).join(' / '))
 return structuredClone(recipes[key].shots).map(shot=>({shot,seconds:R.catalog[shot.scene].seconds}))
}
// A real timeline supplies boundaries, never example durations. User-edited breakpoints are kept in the queue.
function arrange(queue,time){
 R.must(Array.isArray(queue)&&queue.length,'请先加入一个镜头')
 if(time){
  R.must(Number.isFinite(time.duration)&&time.duration>0&&time.duration<=3600,'时间轴时长应在一小时以内')
  R.must(Array.isArray(time.beats)&&new Set(time.beats.map(b=>b.id)).size===time.beats.length,'请使用不重复的字幕编号')
  R.must(time.beats?.length>=queue.length,'字幕段少于镜头数，请减少镜头')
  R.must(time.beats.every((b,i)=>typeof b.id==='string'&&/^[a-zA-Z0-9_]+$/.test(b.id)&&typeof b.text==='string'&&Number.isFinite(b.end)&&b.end>b.start&&b.end<=time.duration+.1&&Number.isFinite(b.start)&&b.start>=0&&b.start<time.duration&&(!i||b.start>time.beats[i-1].start)),'字幕起点必须递增，不能超过片长')
 }
 let total=0,last=0
 const shots=queue.map(({shot,seconds,start},i)=>{
  R.must(Number.isFinite(seconds)&&seconds>=1&&seconds<=60,'每镜时长须为 1–60 秒')
  const item=structuredClone(shot)
  delete item.until
  total=Math.round((total+seconds)*1000)/1000
  if(i<queue.length-1){
   const idx=queue[i+1].start??Math.floor((i+1)*(time?.beats.length||0)/queue.length)
   if(time){
    R.must(Number.isInteger(idx)&&idx>last&&idx<time.beats.length,'请按顺序设置每一镜的起始字幕')
    last=idx
    item.until='@'+time.beats[idx].id
   }else item.until=total
  }
  return item
 })
 return {shots,duration:time?.duration??total}
}
Object.assign(R,{recipes,prepare,arrange})
})(globalThis.Reels)
