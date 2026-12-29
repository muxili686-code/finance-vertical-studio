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
 ['contract','签合同|签署合同|签字|签约','signing contract'],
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
 ['trading','交易屏|交易终端|看盘|交易大厅','stock exchange floor'],
 ['chip','芯片|处理器|显卡|集成电路','microchip'],
 ['wafer','硅晶圆|硅片|晶圆|芯片制造|半导体制造','silicon wafer'],
 ['board','主板|电路板|印刷电路|电子元件','circuit board'],
 ['server','服务器机柜|服务器|数据中心|机房|算力中心','server racks'],
 ['cooling','散热器|散热片|冷却塔','cooling system'],
 ['fibre','光纤|光模块|光缆','optical fiber'],
 ['robot','机械臂|工业机器人|机器人手臂','robotic arm'],
 ['keyboard','键盘|敲代码|程序员|写代码','computer keyboard'],
 ['handset','手机屏幕|刷手机|用手机|智能手机','smartphone'],
 ['battery','电池包|动力电池|锂电池|电芯','battery cells'],
 ['freight','航空货运|货机|空运','cargo aircraft']
].map(([id,words,query])=>({id,words:words.split('|'),query}))

const evidence=[
 ['filing',/财报|年报|公告|季报|招股书|中报|披露|资产负债表|现金流量表|审计报告|报表原文|表格下面|名义增速/,'交易所或发行人的原件，核对报告期、币种和限定条件','rv-h-tear'],
 ['screen',/官网|官方网站|定价页|订阅页|操作界面|录屏|演示操作|点击这里|应用页面/,'官网原页或获准的录屏，核对版本、规格、单位和时间','rv-h-handset'],
 ['person',/创始人|首席执行官|董事长|总经理|发言人|采访|记者会|发布会|公开活动|出席|CEO\b/i,'本人公开采访或活动页，核对身份、原话和日期','rv-h-float'],
 ['market',/股价|盘中|收盘|开盘|股指|行情|油价|金价|交易量|市盈率|涨停|跌停|历史高点/,'交易所或公布数据的机构，核对标的、时区、日期及复权口径','rv-h-filmline'],
 ['policy',/央行|美联储|联储局|统计局|新闻稿|法案|政策原文|财政部|监管机构/,'发布机关或统计部门原页，核对生效日期和适用范围','rv-h-newsroom'],
 ['event',/腾讯|英伟达|阿里巴巴|比亚迪|特斯拉|台积电|微软|亚马逊|华为|小米集团|苹果公司|字节跳动|谷歌|OpenAI|NVIDIA|TSMC|公司总部|事发|该公司|该厂|这家|这座|这间|它的|今日|昨天|本次|本月|本季度|现场画面|据报道|事故|火灾|爆炸|地震|战争|裁员|破产|倒闭|停产|被查|造假|罢工|受伤|遇难|收购案|开工仪式/i,'与主体和日期对应的现场或企业发布，无法核对时保留讲者','rv-h-inset']
]
const skip=/并非|没有|没在|没去|不能用|不是|没发|别放|不要|不需要|误传|辟谣|虚构|举例说明不代表/
export const needsOriginal=text=>evidence.some(([,pattern])=>pattern.test(text))||skip.test(text)
export const stockScope=Symbol('verified generic media intervals')
export function brief(beats,{rules=[],exclude=[],marks=[]}={}){
 const covered=rules.flatMap(r=>[r?.when].flat()).filter(v=>typeof v==='string'&&v.length).map(t=>t.toLowerCase())
 const held=new Set(marks.filter(m=>m.role==='hold').map(m=>String(m.at).replace(/^@/,'')))
 const known=new Map(),checks=[],skipCounts={held:0,negative:0,manual:0,uncertain:0}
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
  const keep=[]
  for(const p of picks){
   if(keep.some(k=>p.start<k.stop&&p.stop>k.start))continue
   keep.push(p)
  }
  for(const p of keep.sort((a,b)=>a.start-b.start)){
   if(covered.some(w=>p.word.includes(w)||w.includes(p.word)&&text.toLowerCase().includes(w))){skipCounts.manual++;continue}
   if(!known.has(p.id))known.set(p.id,{topic:p.id,word:p.word,query:p.query,spots:[]})
   const r=known.get(p.id)
   if(r.spots.length<8)r.spots.push({id,at,end,word:p.word})
  }
 }
 return {requests:[...known.values()].slice(0,24),checks,skipped:skipCounts}
}
