// Conservative patterns for local one-file mode. The agent may replace any proposed shot.
// Values are captured from one passage. No extrapolation across companies or adjacent stories.
import {R} from './components.mjs'
const cn='零〇一二两三四五六七八九十百千'
const digits=String.raw`(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d{1,4})?|[${cn}]+(?:点[零〇一二三四五六七八九]{1,4})?`
const num='('+digits+')'
const money='(亿元|万元|美元|元)'
const any='(亿元|万元|美元|元|万件|万吨|万单|件|单|人|台|杯|个|吨|次|份|辆)'
const pc='(?:百分之('+digits+')|('+digits+')[%％])'
const decimal=t=>'零一二三四五六七八九'.indexOf(t.replace('两','二').replace('〇','零'))
export function amount(s){
 if(typeof s!=='string')return NaN
 if(/^\d/.test(s))return Number(s.replaceAll(',',''))
 const [whole,tail]=s.split('点')
 const unit={十:10,百:100,千:1000}
 let out=0,val=null,prev=10000
 for(const x of whole){
  if(unit[x]){
   if(unit[x]>=prev||val==null&&x!=='十')return NaN
   prev=unit[x];out+=(val??1)*prev;val=null
  }else if(decimal(x)>=0){
   if(val>0)return NaN
   val=decimal(x)
  }else return NaN
 }
 // 一百二 is ambiguous in colloquial use.
 if(prev>10&&prev!==10000&&val&&whole.at(-2)!=='零'&&whole.at(-2)!=='〇')return NaN
 const f=tail?Number('0.'+[...tail].map(decimal).join('')):0
 return out+(val??0)+f
}
const opt='(?:为|是|有|达到|等于|卖|到|共|共计|只有|只剩|一共|单价为|价格为|：|:)?'
const join='[，,、。；]?'
const to='(?:上涨到|增长到|提高到|回落到|下降到|降至|跌至|涨至|增至|升至|升到|变成|变为|涨到|降到|跌到|到|至)'
const short=x=>x.length<=16?x:null
function clock(period,h,m){
 let k=amount(h)
 if(!Number.isInteger(k)||k>23||k<0||period&&k>12)return null
 if(/下午|晚上|傍晚/.test(period)&&k<12)k+=12
 if(period==='中午'&&k<10)k+=12
 if(period==='凌晨'&&k===12)k=0
 const mm=m==='半'?30:m?amount(m):0
 if(!Number.isInteger(mm)||mm>59)return null
 return String(k).padStart(2,'0')+':'+String(mm).padStart(2,'0')
}
export function grounded(text){
 const s=text.replace(/\s+/g,'')
 const re=body=>s.match(new RegExp(body,'u'))
 const observation=/假设|假如|如果|举个例子|比如/.test(s)?'口播假设 · 示意':'根据口播数据'
 const scene=(id,title,data,extra={})=>{
  const p={scene:'rv-'+id,title,data,source:observation,...extra}
  try{R.validate(p);return p}catch{return null}
 }
 let m
 if(/[0-9一二三四五六七八九十%]/.test(s)&&/不[到足满]|至少|最多|超过|超出|低于|高于|少于|约|将近|预计|近似|左右|上下|可能|或许|并非|不等于|不是|多于|以上|以下|大概|差不多|未达|大于|小于|不超过|负(?=[0-9零一二两三四五六七八九十])|[−﹣]|[-–—]\d/.test(s))return null
// Strict, anchored patterns. An amount cannot slip from an adjacent story into a calculation.
 const opening='^(?:假设|假如|举个例子|比如)?[，,]?',ending='[，。！？!?；,]*$'
 if((m=re(opening+'(本期|本月|当月|当季|本季|本季度|今天|当天|[一二三四五六七八九十]{1,2}月|[1-9]月|1[012]月)?[，,]?(?:收款|现金流入)'+opt+num+money+join+'(?:付款|现金流出)'+opt+num+money+ending))&&m[3]===m[5]){
  return scene('f-ledger','收付款净额',[[m[1]||'本次',amount(m[2]),-amount(m[4])]],{img:'街景',unit:m[3],axes:['收款','付款','净额'],hold:false})
 }
 if((m=re(opening+'(?:从同一天起算|同日起算|同一天开始)(?:[，,])?(?:应收账期|货款账期)'+opt+num+'天'+join+'(?:借款期限|贷款期限)'+opt+num+'天'+ending))){
  return scene('f-term','期限差几天',[['应收货款',amount(m[1]),'借款',amount(m[2])]])
 }
 if((m=re(opening+'本金'+opt+num+money+join+'每期利率'+opt+pc+join+'(?:按复利计算|按复利计|复利计息|复利)'+num+'期'+ending))){
  return scene('f-rollup','利息滚入本金',[[amount(m[1]),amount(m[3]||m[4]),amount(m[5])]],{unit:m[2]})
 }
 if((m=re(opening+'(?:本期|今天|本月)?(?:付出|支付)'+num+money+join+'(?:收到|收回)'+num+money+ending))&&m[2]===m[4]){
  return scene('f-duet','付出和收回',[['付出',amount(m[1])],['收回',amount(m[3])]],{unit:m[2],img:'街景',hold:false})
 }
 const currency=(key,words,unit=money)=>key+opt+num+unit+words
 const match=(lhs,rhs,e=money)=>{
  const a=re(currency('(?:'+lhs+')','',e)),b=re(currency('(?:'+rhs+')','',e))
  if(!a||!b||a[2]!==b[2]||a.index===b.index)return null
  return [amount(a[1]),amount(b[1]),a[2]]
 }
 if((m=re('(毛利率|净利率|利润率|复购率|转化率|收入占比|市场份额|占比|渗透率|同比增速|增速)(?:从|由)'+pc+join+to+pc))){
  return scene('margin',m[1]+'变化',[['之前',amount(m[2]||m[3])],['现在',amount(m[4]||m[5])]])
 }
 if((m=re('(?:从)?(去年同期|去年|上年同期)(营收|收入|销量|利润|订单量|产量|客流)?'+opt+num+any+join+'(今年同期|今年|本期)(营收|收入|销量|利润|订单量|产量|客流)?'+opt+num+any))){
  if(m[4]===m[8]&&(!m[2]||!m[6]||m[2]===m[6]))return scene('change',(m[2]||m[6]||'同期')+'变化',[[m[1],amount(m[3])],[m[5],amount(m[7])]],{unit:m[4]})
 }
 if((m=re('(?:每杯|一杯|单价)(?:咖啡)?(?:是|为|卖|售价|售价为)?'+num+'元'+join+'(?:一天|每天|当天|今天|一共)?(?:能|共)?(?:卖出|卖了|卖|售出|销售)'+num+'杯'))&&s.includes('咖啡')){
  return scene('price','这些咖啡卖了多少钱',[[amount(m[1]),amount(m[2])]],{unit:'元',prop:'咖啡'})
 }
 if((m=match('净利润','经营(?:活动)?现金流(?:净额)?')))return scene('cash','利润和现金流',[[m[0],m[1]]],{unit:m[2]})
 if((m=match('营业收入|销售收入|营收','营业成本|销售成本')))return scene('gross','收入扣掉营业成本',[[m[0],m[1]]],{unit:m[2]})
 if((m=match('总资产|资产总额','总负债|负债合计|负债总额')))return scene('debt','负债与权益',[[m[0],m[1]]],{unit:m[2]})
 if((m=match('额外投入|多花|差价','每月节省|每个月省|每月省')))return scene('saving','差价多久能省回来',[[m[0],m[1]]],{unit:m[2],source:observation+' · 未折现'})
 if((m=match('事先预期|预期|预算收入','实际收入|实际值|实际')))return scene('surprise','实际和预期差多少',[['预期',m[0]],['实际',m[1]]],{unit:m[2]})
 if((m=match('当前库存|现有库存|库存','日均销量|每天卖|日销',any)))return scene('inventory','按现有销量可售多久',[[m[0],m[1]]],{unit:m[2],source:observation+' · 假设不补货'})
 if((m=match('已经完成|已完成|实际完成','目标|目标是',any)))return scene('distance','离目标还差多少',[[m[0],m[1]]],{unit:m[2]})
 if((m=re('(?:共有|合计|一共|总共|总计)'+num+any+join+'其中(?:有)?'+num+any))&&m[2]===m[4]){
  const part=amount(m[3]),total=amount(m[1])
  return scene('grid','部分占总量多少',[[part,total]],{source:observation+' · 单位为'+m[2]})
 }
 if((m=re('原价'+opt+num+'元'+join+'(?:先)?打'+num+'折'+join+'(?:再)?(?:减|用券减)'+num+'元'))){
  const rate=amount(m[2])
  if(rate>0&&rate<=10)return scene('discount','打折再减券',[[amount(m[1]),rate*10,amount(m[3])]],{unit:'元'})
 }
 if((m=re('(?:触达|曝光)'+opt+num+'人'+join+'点击'+opt+num+'人'+join+'(?:成交|下单)'+opt+num+'人'))){
  return scene('funnel','从触达到下单',[['触达',amount(m[1])],['点击',amount(m[2])],['下单',amount(m[3])]])
 }
 if((m=re('(?:开盘价?)'+opt+num+'元'+join+'最高价?'+opt+num+'元'+join+'最低价?'+opt+num+'元'+join+'收盘价?'+opt+num+'元'))){
  return scene('candle','开盘和收盘',[[1,2,3,4].map(i=>amount(m[i]))],{unit:'元'})
 }
 if((m=re('(?:可用现金|账上现金)'+opt+num+money+join+'每月流出'+opt+num+money+join+'每月流入'+opt+num+money))&&m[2]===m[4]&&m[2]===m[6]){
  return scene('runway','现金还能用多久',[[amount(m[1]),amount(m[3]),amount(m[5])]],{unit:m[2],source:observation+' · 恒定净流出'})
 }
 if((m=re('(?:单价|售价)'+opt+num+'元'+join+'(?:每件|单件|单位)变动成本'+opt+num+'元'+join+'固定成本'+opt+num+'元'))){
  return scene('even','保本需要多少件',[[amount(m[1]),amount(m[2]),amount(m[3])]],{unit:'件',source:observation+' · 金额为元'})
 }
 if((m=re('(?:最低|下限)'+opt+num+any+join+'(?:最高|上限)'+opt+num+any+join+'(?:当前|现在)'+opt+num+any))&&m[2]===m[4]&&m[2]===m[6]){
  return scene('range','当前位置',[[amount(m[1]),amount(m[5]),amount(m[3])]],{unit:m[2]})
 }
 const point='(凌晨|早上|上午|中午|下午|晚上|傍晚)?'+num+'点(半|(?:[0-9]{1,2}|[一二三四五六七八九十]+)(?=分))?分?'
 if((m=re(point+'(?:至|到)'+point))&&/开放时间|营业时间|工作时间|上班|值班|开门|工作时长/.test(s)){
  const a=clock(m[1],m[2],m[3]),b=clock(m[4],m[5],m[6])
  if(a&&b&&a!==b&&(!!m[1]===!!m[4]||+m[5]>12))return scene('clock','一共多长时间',[[a,b]],{source:'口播起止时间 · 未扣除间休'})
 }
 if((m=re('(?:首先|第一步)[，,、]?([^，。；,]{2,12})[，,。；](?:然后|第二步)[，,、]?([^，。；,]{2,12})[，,。；](?:最后|第三步)[，,、]?([^，。；,]{2,12})'))){
  return scene('recipe','分三步看',[['01',m[1]],['02',m[2]],['03',m[3]]],{img:'书桌',source:'口播步骤'})
 }
 if((m=re('(?:所谓|什么是)([\\p{Script=Han}A-Za-z]{2,8})[，,？?](?:就是|是指)([^，。；,]{3,16})[，,。；](?:比如|例如)([^，。；,]{2,16})'))){
  return scene('term','什么是'+m[1],[[m[1],m[2],m[3]]],{img:'书桌',source:'口播释义'})
 }
 if((m=re('(?:有两种情况|分两种情况)?如果([^，。；,]{2,10})[，,](?:就|则)([^，。；,]{2,12})[，。；,]如果([^，。；,]{2,10})[，,](?:就|则)([^，。；,]{2,12})'))){
  return scene('fork','分两种情况看',[[m[1],m[2]],[m[3],m[4]]],{source:'按口播条件推演'})
 }
 if((m=re('(?:与其说|并非|别把)([^，。；,]{2,10})[，,](?:不如说|应当说)([^，。；,]{2,10})'))){
  return scene('pivot','换个说法',[[m[1],m[2]]],{img:'街景',source:'口播表述'})
 }
 if((m=re('(?:第([一二三四五六七八九十]|\\d{1,2})(?:部分|章|节|个问题|点))[,，、：:]?([^，。；,]{2,15})'))&&short(m[2])){
  return scene('bookmark','第'+m[1]+'部分',[[String(amount(m[1])).padStart(2,'0'),m[2]]],{img:'街景',source:'口播章节'})
 }
 return null
}
