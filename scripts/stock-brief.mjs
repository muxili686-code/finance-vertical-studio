// The public query is a closed vocabulary. Narration, company names and amounts
// are deliberately absent. An event or a claim needs a matching primary source.
export const topics=[
 ['warehouse','仓库|仓储|仓管|入库|出库|库房|货架','warehouse shelves'],
 ['sorting','包裹分拣|分拣|分选','parcel sorting'],
 ['packing','包装箱|纸箱|装箱|打包|封箱|装盒','packing boxes'],
 ['courier','配送员|快递员|配送上门|送货上门|派送|送货','parcel delivery'],
 ['ship','集装箱船|货轮|货船|海运|货运船','container ship'],
 ['port','集装箱港|集装箱码头|港口|码头|装船|卸船','container port'],
 ['containers','集装箱|货柜|堆场','shipping containers'],
 ['rail','货运列车|铁路货运|货运火车','freight train'],
 ['truck','长途运输|货运卡车|集卡|货车|卡车','freight truck'],
 ['assembly','流水线|装配线|生产线|生产车间|机器人焊接|自动化产线|组装线','assembly line'],
 ['factory','工厂|厂房|工业园区','factory building'],
 ['car','汽车组装|汽车工厂|汽车生产|整车厂|造车','automobile factory'],
 ['electric','新能源车|电动汽车|充电桩|电动车充电','electric car charging'],
 ['cashier','收银台|结账|收款机|扫码支付','cash register'],
 ['shelf','超市货架|超市|零售店|便利店','supermarket'],
 ['shop','橱窗|服装店|商店门口|逛街','shop window'],
 ['bag','手提包|手袋|皮包','handbag'],
 ['office','办公楼|写字楼|写字间|办公区','office building'],
 ['street','商圈|步行街|商业街','shopping street'],
 ['contract','签合同|签署合同|签字|签约|签订合同|盖章签字','signing contract'],
 ['cafe','咖啡馆|咖啡门店|咖啡店|吧台','coffee shop'],
 ['beans','咖啡豆|咖啡生豆|咖啡原料','coffee beans'],
 ['roast','烘焙咖啡|烘焙机|烘焙|烘豆|烘烤咖啡','coffee roasting'],
 ['espresso','萃取|磨咖啡|咖啡机|浓缩咖啡|意式咖啡','espresso machine'],
 ['brew','冲咖啡|手冲|注水|倒咖啡|冲煮','pour over coffee'],
 ['cup','一杯咖啡|咖啡杯|杯咖啡|拿铁','coffee cup'],
 ['restaurant','餐厅|餐馆|后厨|饭店|就餐','restaurant kitchen'],
 ['fields','农田|耕地|种粮|小麦|麦田','wheat field'],
 ['property','商品住宅|商品房|住宅小区|楼盘|新房','apartment buildings'],
 ['works','建筑工地|在建工程|施工现场|建筑施工','construction site'],
 ['steel','钢厂|钢铁厂|炼钢|钢卷','steel mill'],
 ['copper','铜矿|矿场|露天矿','open pit mine'],
 ['gold','金条|黄金储备|实物黄金|金砖','gold bars'],
 ['crude','油田|抽油机|石油开采|原油开采','oil pumpjack'],
 ['gas','原油加工|炼油厂|石化厂','oil refinery'],
 ['fuel','加油站|加汽油|汽油零售','gas station'],
 ['solar','光伏板|太阳能板|光伏电站|光伏组件','solar panels'],
 ['wind','风电场|风力发电|风机叶片','wind turbine'],
 ['grid','电网|输电线|高压线|电力供应','power lines'],
 ['banks','银行网点|银行柜台|银行大堂|银行大厅','bank interior'],
 ['notes','现金钞票|纸币|点钞|钞票','banknotes'],
 ['card','刷卡|信用卡|银行卡','credit card'],
 ['trading','交易屏|交易终端|看盘|交易大厅|股票大盘|交易大屏|交易员盯盘','stock exchange floor'],
 ['chip','芯片|处理器|显卡|集成电路','microchip'],
 ['wafer','硅晶圆|硅片|晶圆|芯片制造|半导体制造','silicon wafer'],
 ['board','主板|电路板|印刷电路|电子元件','circuit board'],
 ['server','服务器机柜|服务器|数据中心|机房|算力中心|服务器机架|机柜|智算中心','server racks'],
 ['cooling','散热器|散热片|冷却塔','cooling system'],
 ['fibre','光纤|光模块|光缆','optical fiber'],
 ['robot','机械臂|工业机器人|机器人手臂','robotic arm'],
 ['keyboard','键盘|敲代码|程序员|写代码','computer keyboard'],
 ['handset','手机屏幕|刷手机|用手机|智能手机','smartphone'],
 ['battery','电池包|动力电池|锂电池|电芯','battery cells'],
 ['freight','航空货运|货机|空运','cargo aircraft'],
 ['handshake','握手|握手言和|握手成交','business handshake'],
 ['receipt','购物小票|收据|小票|打印凭条','cash receipt'],
 ['accounts','算账|对账|查账|记账|核算成本|核对账目|打算盘|计算器','accounting calculator'],
 ['charts','纸质图表|纸上的图表|翻看图表|分析图表|研究图表','printed charts'],
 ['meeting','会议室|开会讨论|商务谈判|董事会开会|团队开会','business meeting'],
 ['shopper','挑选商品|购买商品|买衣服|试衣服|挑衣服|选购商品','retail shopping'],
 ['atm','自动取款机|自动柜员机|取款机','cash machine'],
 ['loading','装卸货物|装卸货|装货|卸货|叉车搬运|叉车','forklift'],
 ['driving','货车运输|公路货运|物流运输|公路运输','trucks highway'],
 ['air','机场跑道|飞机起飞|机场航站楼','airport'],
 ['railway','高铁站|高速列车|高铁列车','high speed train'],
 ['powerplant','火电站|火力发电厂|燃煤电厂','power plant'],
 ['lng','液化天然气船|天然气储罐|天然气管道','natural gas'],
 ['grain','粮仓|筒仓|粮库','grain silo'],
 ['cotton','棉花田|采棉花|棉花种植','cotton field'],
 ['foundry','无尘车间|洁净室|晶圆厂|光刻机','semiconductor cleanroom'],
 ['laptop','笔记本电脑|打开电脑|用电脑办公','laptop computer'],
 ['storefront','门店外景|店铺门口|商铺门口|门店招牌','store front']
].map(([id,words,query])=>({id,words:words.split('|'),query}))

const evidence=[
 ['filing',/财报|年报|公告|季报|招股书|中报|披露|资产负债表|现金流量表|审计报告|报表原文|表格下面|名义增速/,'交易所或发行人的原件，核对报告期、币种和限定条件','rv-h-tear'],
 ['screen',/官网|官方网站|定价页|订阅页|操作界面|录屏|演示操作|点击这里|应用页面/,'官网原页或获准的录屏，核对版本、规格、单位和时间','rv-h-handset'],
 ['person',/创始人|首席执行官|董事长|总经理|发言人|采访|记者会|发布会|公开活动|出席|CEO\b/i,'本人公开采访或活动页，核对身份、原话和日期','rv-h-float'],
 ['market',/股价|盘中|收盘|开盘|股指|行情|油价|金价|交易量|市盈率|涨停|跌停|历史高点/,'交易所或公布数据的机构，核对标的、时区、日期及复权口径','rv-h-filmline'],
 ['policy',/央行|美联储|联储局|统计局|新闻稿|法案|政策原文|财政部|监管机构/,'发布机关或统计部门原页，核对生效日期和适用范围','rv-h-newsroom'],
 ['event',/腾讯|英伟达|阿里巴巴|比亚迪|特斯拉|台积电|微软|亚马逊|华为|小米集团|苹果公司|字节跳动|谷歌|OpenAI|NVIDIA|TSMC|公司总部|事发|该公司|该厂|这家|这座|这间|它的|今日|昨天|本次|本月|本季度|现场画面|据报道|新闻现场|该企业|这家公司|集团旗下|有限公司|事发地|签约仪式|官方发布|事故|火灾|爆炸|地震|战争|裁员|破产|倒闭|停产|被查|造假|罢工|受伤|遇难|收购案|开工仪式/i,'与主体和日期对应的现场或企业发布，无法核对时保留讲者','rv-h-inset']
]
const skip=/并非|并未|从未|不曾|还没|未能|未必|假设|假如|不代表|无须|没能|没有|没在|没去|不能用|不是|没发|别放|不要|不需要|误传|辟谣|虚构|举例说明不代表/
export const needsOriginal=text=>evidence.some(([,pattern])=>pattern.test(text))||skip.test(text)
export const stockScope=Symbol('verified generic media intervals')
// Only concrete descriptions may enter the optional on-device pass. Never
// send a line, even a sanitised line, to an external provider.
const observable=/堆满|堆着|摆着|放着|排列|整齐地|叠着|伸手|相握|签名|挥手|拿起|递给|敲打|敲着|闪烁|闪着|指着|翻开|翻阅|坐在|走进|走出|驶入|驶过|开过|飞过|起降|亮起|亮着|印着|写字|写下|围坐|挑选|搬着|搬进|搬出|转动|流动|装满|拉开|推开|排队|扫码|跳动着|低头|研究着/
const unsafeDescription=/[a-zA-Z0-9%％?？]|不|没|假|如果|比如|仿佛|想象|可能|预计|传闻|据说|听说|其实|误以为|万一|好像|也许|我们|本人|这位|那个|今年|去年|今天|昨日|明天|刚刚|那天|下周|上周|公司|集团|品牌|新闻|报告|合同|股东|董事|经理|创办|某家|这家|企业|首席|官方|声明|原文|截图|调查|利润|股市|回报|现金流|成本|增长|增速|减少|上涨|下降|百万|千万|亿元|美元|损失|亏损|犯罪|警方|诉讼|纠纷|爆发|灾害/
export function visualClause(text){
 if(unsafeDescription.test(text)||needsOriginal(text))return
 return text.split(/[，,。；;！!、：:]/u).map(x=>x.trim()).find(x=>/^[\u3400-\u9fff]{5,24}$/u.test(x)&&observable.test(x))
}
export function brief(beats,{rules=[],exclude=[],marks=[],hints=[],discover=false}={}){
 const guided=new Map()
 if(!Array.isArray(hints)||hints.length>24)throw Error('mediaHints 最多 24 项')
 for(const [i,h] of hints.entries()){
  if(!h||typeof h!=='object'||Object.keys(h).some(k=>!['at','word','query'].includes(k))||
    typeof h.at!=='string'||!/^@b[0-9]+$/.test(h.at)||typeof h.word!=='string'||h.word.length<2||h.word.length>30||
    typeof h.query!=='string'||!h.query.trim()||h.query.length>80||/[<>\u0000-\u001f]/.test(h.query+h.word)||
    needsOriginal(h.query)||/https?:|www\.|\d{4}年/i.test(h.query))throw Error('mediaHints 请给出字幕编号、原词和通用画面描述，不使用特定事件或原件')
  const id=h.at.slice(1)
  if(!beats.find((b,j)=>(b.id||'b'+String(j+1).padStart(2,'0'))===id)?.text.includes(h.word))throw Error('mediaHints 的词必须出现在对应原话中')
  if(!guided.has(id))guided.set(id,[])
  guided.get(id).push({id:'local-'+(i+1),word:h.word,localQuery:h.query.trim()})
 }
 const covered=rules.flatMap(r=>[r?.when].flat()).filter(v=>typeof v==='string'&&v.length).map(t=>t.toLowerCase())
 const held=new Set(marks.filter(m=>m.role==='hold').map(m=>String(m.at).replace(/^@/,'')))
 const known=new Map(),checks=[],local=[],skipCounts={held:0,negative:0,manual:0,uncertain:0}
 for(const [i,b] of beats.entries()){
  const id=b.id||'b'+String(i+1).padStart(2,'0'),text=b.text.trim()
  const at=+b.start.toFixed(3),end=+b.end.toFixed(3)
  if(held.has(id)){skipCounts.held++;continue}
  if(exclude.some(d=>(d.at??d.start)<end&&(d.until??d.end)>at)){skipCounts.uncertain++;continue}
  if(skip.test(text)){skipCounts.negative++;continue}
  const needs=evidence.filter(([,test])=>test.test(text))
  if(needs.length){
   for(const [category,,review,scene] of needs)if(checks.length<60)checks.push({id,at,end,category,review,scene})
   continue
  }
  const picks=topics.flatMap(t=>t.words.flatMap(word=>{
   const start=text.indexOf(word)
   return start<0?[]:[{...t,word,start,stop:start+word.length}]
  })).sort((a,b)=>b.word.length-a.word.length||a.start-b.start)
  const keep=(guided.get(id)||[]).map(p=>({...p,start:text.indexOf(p.word),stop:text.indexOf(p.word)+p.word.length}))
  for(const p of picks){
   if(keep.some(k=>p.start<k.stop&&p.stop>k.start))continue
   keep.push(p)
  }
  if(discover&&!keep.length&&local.length<36&&!covered.some(w=>text.toLowerCase().includes(w))){
   const word=visualClause(text)
   if(word)local.push({topic:'context-'+id,word,localQuery:word,context:true,spots:[{id,at,end,word}]})
  }
  for(const p of keep.sort((a,b)=>a.start-b.start)){
   if(covered.some(w=>p.word.includes(w)||w.includes(p.word)&&text.toLowerCase().includes(w))){skipCounts.manual++;continue}
   if(!known.has(p.id))known.set(p.id,{topic:p.id,word:p.word,...p.localQuery?{localQuery:p.localQuery}:{query:p.query},spots:[]})
   const r=known.get(p.id)
   if(r.spots.length<8)r.spots.push({id,at,end,word:p.word})
  }
 }
 return {requests:[...known.values()].slice(0,24),checks,skipped:skipCounts,...local.length?{local}:{}}
}
