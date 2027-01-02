// Plan on private reading units. The source subtitle rows, their IDs, and
// word timestamps remain untouched, including when a sentence spans rows.
import {R} from './components.mjs'
import {presenterSections,onCamera} from './presenter.mjs'
import {grounded} from './intent.mjs'
import {breathBoundary,speakingRate} from './cadence.mjs'
import {reserveReadings} from './director-pro.mjs'
import {topicNames} from './episode.mjs'
import {readSentences} from './sentences.mjs'

export const paces={
 calm:{span:5.6,min:1.95,leave:2,space:2.35,reuse:10.5,cap:2},
 balanced:{span:4.25,min:1.55,leave:3,space:1.55,reuse:7,cap:3},
 brisk:{span:3.35,min:1.35,leave:4,space:1.21,reuse:5.5,cap:4}
}
export const roles={setup:'铺垫',question:'提问',turn:'转折',evidence:'原件',action:'动作',number:'读数',explain:'解释',answer:'揭晓',close:'收束',hold:'原声留白'}
const obj=x=>x&&typeof x==='object'&&!Array.isArray(x)
const check=R.must
export function directions(value={}){
 check(obj(value)&&Object.keys(value).every(k=>['pace','marks','mediaMode','topic','focus'].includes(k)),'direction 仅支持 pace、marks、mediaMode、topic 和 focus')
 const pace=value.pace??'balanced',marks=value.marks??[]
 check(typeof pace==='string'&&(pace==='classic'||Object.hasOwn(paces,pace)),'pace 选 calm、balanced、brisk 或 classic')
 check(Array.isArray(marks)&&marks.length<=1000,'marks 为口播提示数组，最多 1000 条')
 check(pace!=='classic'||!marks.length,'classic 不使用语义提示，切换节奏后重试')
 const map=new Map()
 for(const m of marks){
  check(obj(m)&&Object.keys(m).every(k=>['at','role'].includes(k)),'每条提示只填 at 和 role')
  check(typeof m.at==='string'&&/^@b\d+$/.test(m.at),'提示位置使用字幕编号，例如 @b03')
  check(typeof m.role==='string'&&Object.hasOwn(roles,m.role),'提示作用可选 '+Object.keys(roles).join('、'))
  check(!map.has(m.at.slice(1)),'重复的提示位置 '+m.at)
  map.set(m.at.slice(1),m.role)
 }
 const mediaMode=value.mediaMode??'auto'
 check(mediaMode==='auto'||mediaMode==='single','mediaMode 可选 auto 或 single')
 if(value.focus!==undefined)check(typeof value.focus==='string'&&/^@b\d+$/.test(value.focus),'focus 使用字幕编号，例如 @b05')
 if(value.topic!==undefined)check(topicNames.includes(value.topic),'topic 选 '+topicNames.join('、'))
 return {pace,marks:map,mediaMode,topic:value.topic,focus:value.focus?.slice(1)}
}
export const bounded=(x,a,b)=>Math.max(a,Math.min(b,x))
export const round=x=>+x.toFixed(6)
export const trimmed=s=>s.replace(/^[\s，,。？！?！!；;：:]+|[\s，,。？！?！!；;：:]+$/gu,'')
const stop=/[。？！?!；;][”’」》]?$/
const pivot=/^(?:(?:可是|但是|不过|可|但|然而|那|接下来)[，,]?)?(?:你(?:再)?猜(?:怎么着|怎么了|结果呢|到了吗|呢)?|猜猜看|万万没想到|你有没有想过|你可能会问|问题(?:却)?来了|重点来了|转折来了|注意听|先别急|先等等|等一下|奇怪的是|有意思的是|关键在(?:哪|这|于)|事情没那么简单|结果呢|然后呢|钱呢|可为什么)[呢吗啊]?$/u
const shift=/^(?:但(?:是)?|可(?:是|偏偏|问题是)|不过|然而|反过来|恰恰相反|没想到|偏偏|相反|实际上|事实上|结果却|结果呢|答案是|真相是|真正的|说到底)/
const explain=/^(?:因为|原因|换句话说|举个例子|比如|打个比方|先看|再看|具体来说|这里面|什么意思|拆开来看)/
const closing=/^(?:所以|说到底|归根结底|也就是说|这(?:才|就)是为什么|总结一下|记住|最后一句|重点是|结论是|说白了|这意味着|关键是|总之|归根到底)/
const ask=/[？?]|为什么|怎么(?:办|会|算|看|做|来|走|回事|赚钱|可能|理解)|能不能|究竟|到底|要不要|多少|有没有|谁来|哪(?:儿|里|个|家)|是否|吗[。！!]?$/u
const action=/开工|生产线|工厂|仓库|打包|发货|货船|装运|离港|装机|装箱|入库|送货|送到|出货|配送|下单|结账|门店|咖啡店|开店|萃取|装杯|烘焙|提货|装车|出库|收货|生产|流水线|芯片|机房|服务器|发布会|按下|点击|演示|实测|启动|运行模型|握手|签字|签约|签合同|核对账目|挑选商品|搬运|卸货|装货|刷卡|装船|卸船|相握|签名|递给|堆满|挑选/
const proof=/原件|原文|财报|报表|公告|发布的报告|招股书|年报|季报|半年报|官网|凭证|合同里|合同上|协议里|披露|截图|这张表|表格下面|表格上|表格里|报告里|表下注|这张图|屏幕上|新闻里|订单页|价格表/
const number=/\d|百分之|[一二两三四五六七八九十百千万亿]+(?:个亿|[亿万美欧]?元|杯|台|件|倍|%|个百分点|基点|天|成|万|亿)/
const reveal=/其实|居然|竟然|不等于|并不|还没|没有收到|没钱|没收到|没到账|却|根本没有|反倒|原来|不仅没有/
const uncertain=/未必|假设|大约|预计|可能|比如|假如|需要核实|传闻|如果|不是说|不一定|不到|超过|左右|并非|大概|不代表|接近|恐怕|或许|约(?!定|束|会|款)|上限|下限|将近|至少|最多|以上|以下|听说/
const negate=/(?:可能是|估计是|预计是|预计为|大概是|如果是|并非|不是|如果|大约|可能|预计|别以为|不确定|比如|假设|假如|不等于|不到|超过|约|未必|传闻)[\s，,：:]*$/
const reverse=/^(?:(?:但|但是|不过|然而)?(?:这|那)?(?:还)?(?:只是|仅仅是|也许是|是)(?:个|一个)?(?:预测|预计|猜测|估计|传闻|传言|假设|预估)|左右|上下|以上|以下|而已|不到|吗|也不对|是错|并不|不对|并非|还得看|不准确|纯属|只是传言|只是个假设)/
export const caution=s=>uncertain.test(s.replaceAll('续约','续签'))
const clean=s=>s.replace(/\s+/gu,'')
// A visible action may be followed immediately by a negative outcome.
// Only the affirmative first clause is eligible for a cutaway.
export function actionThenResult(s){
 const m=s.match(/^([^，,。；;！？?!]{2,20})[，,。；;]\s*([^，,。；;！？?!]{2,18})[。！!]?$/u)
 if(!m||!action.test(m[1])||/不|没|未|别|若|假|并非|没有|怎么|可能/.test(m[1])||
  !/还没|没有|没收|没到|未到|未收|却没|尚未|但是|并不|可是/.test(m[2]))return null
 return {visible:m[1],rest:m[2]}
}
function roleOf(s){
 const line=trimmed(clean(s))
 if(pivot.test(line))return 'turn'
 if(ask.test(s))return 'question'
 if(closing.test(line))return 'close'
 if(!shift.test(line)&&actionThenResult(line))return 'action'
 if(shift.test(line)||reveal.test(line))return 'answer'
 if(proof.test(line))return 'evidence'
 // A classifier in a visible subject is not a financial reading by itself.
 // Keep actual prices, quantities and comparisons in the number pass.
 if(number.test(line.replace(/一(台|杯|个|件)\1/g,'').replace(/一杯(?=咖啡)/g,'')))return 'number'
 if(action.test(line))return 'action'
 if(explain.test(line))return 'explain'
 return 'setup'
}
function startOf(b,k){
 return b.chars?.[k]?.[1]??(b.start+(b.end-b.start)*k/b.text.length)
}
function slices(b,marked){
 const n=b.text.length
 if(marked||b.end-b.start<2.45)return [[0,n]]
 const breaks=new Set([0,n])
 for(const m of b.text.matchAll(/[。！？?!；;]+[”’」]?/gu))breaks.add(m.index+m[0].length)
 // Distinguish a spoken bridge from the payoff, even in unpunctuated ASR.
 for(const m of b.text.matchAll(/(?:但是|可是|不过|然而|但)?(?:你猜怎么着|万万没想到|问题来了|重点来了|转折来了|先别急|有意思的是|奇怪的是|结果呢|然后呢)|(?:没想到|可问题是|但是|然而|反过来|所以说|归根结底|答案是|说到底)/gu)){
  if(m.index>=4)breaks.add(m.index)
  if(pivot.test(m[0]))breaks.add(m.index+m[0].length)
 }
 for(const m of b.text.matchAll(/[，,：:]/gu)){
  const next=m.index+1
  // A second, named rate can share a single SRT row with the first.
  if(/[%％]\s*$/.test(b.text.slice(0,m.index))&&/^\s*(?:年化|年|月|实际)?(?:收益率|利率|回报率|转化率|复购率|毛利率|净利率|储蓄率|占比)/.test(b.text.slice(next)))breaks.add(next)
  if(next>=3&&(shift.test(b.text.slice(next))||closing.test(b.text.slice(next))||pivot.test(trimmed(b.text.slice(0,m.index)))))breaks.add(next)
 }
 const out=[]
 let i=0
 for(let k of [...breaks].sort((a,b)=>a-b)){
  if(k<=i)continue
  while(k<n&&/[\s，。！？?!：:、,；;]/.test(b.text[k]))k++
  if(k<n&&(startOf(b,k)-startOf(b,i)<.82||b.end-startOf(b,k)<.88))continue
  if(trimmed(b.text.slice(i,k)))out.push([i,k])
  i=k
 }
 return out.length?out:[[0,n]]
}
function unitsOf(time,doubt,marks,profile,readTogether){
 const out=[],seen=new Set()
 for(const b of time.beats){
  const mark=marks.get(b.id)
  if(mark)seen.add(b.id)
  // Keep the introduction and the quoted words together in one short
  // evidence cue. Otherwise neither half can hold a readable excerpt.
  const documentCue=readTogether?.has(b.id)&&roleOf(b.text)==='evidence'&&b.end-b.start<=9
  for(const [a,k] of slices(b,mark||documentCue)){
   const start=a?startOf(b,a):b.start,end=k<b.text.length?startOf(b,k):b.end
   const text=b.text.slice(a,k),item={id:b.id,start,end,text,chars:b.chars?.slice(a,k),offset:a,mark,role:mark||roleOf(text)}
   Object.assign(item,breathBoundary(out.at(-1),item,profile))
   if(!out.length)item.cut=0
   out.push(item)
  }
 }
 for(const key of marks.keys())check(seen.has(key),'找不到提示字幕 @'+key)
 for(const issue of doubt){
  const until=Number.isFinite(issue.until)?issue.until:null
  for(const b of out){
   if(b.start>=(until??issue.at+1.2))break
   if(b.end<=issue.at+.0001)continue
   b.unsure=true
   if(until===null)break
  }
 }
 let pending=-1
 for(const [i,b] of out.entries()){
  const prev=out[i-1],next=out[i+1]
  b.rate=speakingRate(b.text,b.end-b.start)
  b.risk=!!(b.unsure||negate.test((prev?.text||'').replaceAll('续约','续签'))||reverse.test(next?.text||''))
  if(pending>=0&&(b.start-out[pending].end>11||i-pending>4))pending=-1
  if(['question','turn'].includes(b.role)){pending=i;continue}
  if(pending>=0&&!['hold','action','evidence'].includes(b.role)){
   b.replyTo=out[pending].id
   if(!b.mark&&b.role==='setup')b.role='answer'
   pending=-1
  }
 }
 return out
}
export function positionOf(units,word,from=0){
 if(!word)return null
 // Character-time pairs can be ASR timestamps or interpolated SRT positions.
 let line=''
 const times=[]
 for(const b of units)for(let i=0;i<b.text.length;i++){
  if(/\s/.test(b.text[i]))continue
  line+=b.text[i];times.push(startOf(b,i))
 }
 const index=line.indexOf(clean(word),from)
 return index===-1?null:times[index]
}
const startsAt=(units,duration,i)=>units[i]?.cut??duration
const full=(all,lo,hi)=>all.slice(lo,hi).map(k=>k.text).join('')
const blocked=b=>b.mark==='hold'||b.role==='turn'||b.risk
export function toLine(units){return units.map(b=>b.text).join('')}

// Keep validated formulas together, including a result disclosed several
// captions later. Don't force a computation across a topic switch or a caveat.
const twoValues=/^(?:净利润|经营(?:活动)?现金流(?:净额)?|营业收入|营收|营业成本|销售成本|总资产|总负债)(?:为|是|有|达到|：|:)?(?:\d+(?:,\d{3})*(?:\.\d+)?|[零〇一二两三四五六七八九十百千点]+)(?:亿元|万元|美元|元)[，,、]?(?:经营(?:活动)?现金流(?:净额)?|营业成本|销售成本|总负债|负债合计|负债总额)(?:为|是|有|达到|：|:)?(?:\d+(?:,\d{3})*(?:\.\d+)?|[零〇一二两三四五六七八九十百千点]+)(?:亿元|万元|美元|元)$/u
const continuation=/^(?:单位变动成本|每(?:件|杯|单|份|台)变动成本|每(?:天|周|月|年)固定成本|服务期|已(?:经)?(?:用|使用)|其中|另有|本期新增|新增|取消|完成|首款|进度款|平台抽佣|平台佣金率|本(?:期|月|周|季|年)到期|(?:实际|已|已经)交付|年利率|按一年单利|经营(?:活动)?现金流|营业成本|销售成本|总负债|负债合计|负债总额)/
function softStop(b,next){
 if(!next||next.start-b.end>.68||blocked(b)||blocked(next)||next.mark||!continuation.test(clean(next.text)))return b
 return /。[ \t]*$/.test(b.text)?{...b,text:b.text.replace(/。[ \t]*$/,'，')}:b
}
function protectedSpans(units,duration,doubt,warnings){
 const at=i=>startsAt(units,duration,i)
 const selected=new Map()
 const math=units.map((u,i)=>softStop(u,units[i+1]))
 for(const g of presenterSections({beats:math,duration},doubt,warnings)){
  const part=units.slice(g.lo,g.hi)
  if(part.some(b=>b.mark&&b.mark!=='number'))continue
  const shot=part.some(blocked)?null:g.shot
  selected.set(g.lo,{end:g.hi,shot,protected:true})
 }
 for(let i=0;i<units.length;i++){
  if(selected.has(i)){i=selected.get(i).end-1;continue}
  const u=units[i]
  if(blocked(u)||u.mark&&u.mark!=='number'||u.role==='question'||!/(?:单价|每杯|价格|售价|每件|净利润|总资产|毛利|占比|率|收入|营收|折扣|账期|期限|去年|上年|收款|现金流|共有|合计|一共|总共|总计|占总|本月|市场份额|增速|渗透)/.test(u.text))continue
  let accepted
  for(let end=i+1;end<=Math.min(i+4,units.length);end++){
   const last=units[end-1],d=at(end)-at(i)
   if(end>i+1&&last.start-units[end-2].end>1.05)break
   if(d>11.5||end>i+1&&(selected.has(end-1)||stop.test(math[end-2].text)||last.mark||last.role==='turn'||last.role==='question'))break
   if(blocked(last))break
   if(d<2.7)continue
   const s=full(math,i,end),cleaned=trimmed(clean(s))
   if(caution(s)||s.length>116||ask.test(s)||!number.test(s))continue
   // Both metrics must be explicit and unqualified. A name, changed period,
   // or any other extra clause rejects a match across subtitle rows.
   if(d>=3.4&&twoValues.test(cleaned)){
    const match=grounded(cleaned)
    if(match&&['rv-cash','rv-gross','rv-debt'].includes(match.scene)){
     const {source,...fields}=match
     accepted={end,shot:{...fields,says:s,avatar:true},protected:true}
     break
    }
   }
   if(!/^(?:单价|每杯|价格|售价|每件|毛利率|净利率|利润率|复购率|转化率|收入占比|市场份额|占比|渗透率|同比增速|增速|去年|上年|收款|共有|合计|一共|总共|总计|现金流入|今天|本月|本期|同日起算|从同一天起算|同一天开始|当季|本季|当天)/.test(cleaned))continue
   const passage=math.slice(i,end)
   const removePause=text=>text.replace(/([%％零〇一二两三四五六七八九十百千])[,，](?=(?:上涨到|增长到|提高到|回落到|下降到|降至|跌至|涨至|增至|升至|升到|变成|变为|涨到|降到|跌到|到|至))/, '$1')
   const prepared=passage.map(b=>({...b,text:removePause(b.text)}))
   const p=grounded(toLine(prepared))??{scene:'rv-rest',data:[],title:''}
   const shot=onCamera({...p,says:s},prepared,at(i),d,null,false)
   if(!shot||!['change','rate','unit','volume','receipt','term','cash','share','breakeven','commission','target','coverage','interest'].includes(shot.scene.slice(5)))continue
   // A partial match returned by the legacy parser is never extended to cover
   // an extra metric, a different subject or an unspoken operand.
   if(['rv-h-rate','rv-h-change'].includes(shot.scene)){
    const numbers=cleaned.match(/\d+(?:,\d{3})*(?:\.\d+)?/g)||[]
    if(numbers.length>2||(/[。；;？?]/.test(cleaned)))continue
    if(shot.scene==='rv-h-rate'&&!/(?:百分之[零〇一二三四五六七八九十百千点\d.]+|[%％])$/.test(cleaned))continue
    if(p.scene==='rv-change'&&!/^(?:从)?(?:去年同期|去年|上年同期)(?:营收|收入|销量|利润|订单量|产量|客流)?(?:为|是|有|达到|等于|共|共计|：|:)?[\d,.零〇一二两三四五六七八九十百千点]+(?:亿元|万元|美元|元|万件|万吨|万单|件|单|人|台|杯|个|吨|次|份|辆)[，,、]?(?:今年同期|今年|本期)(?:营收|收入|销量|利润|订单量|产量|客流)?(?:为|是|有|达到|等于|共|共计|：|:)?[\d,.零〇一二两三四五六七八九十百千点]+(?:亿元|万元|美元|元|万件|万吨|万单|件|单|人|台|杯|个|吨|次|份|辆)$/.test(cleaned))continue
   }
   if(i&&at(i)<1.2)continue
   if(end<units.length&&duration-at(end)<1.18)continue
   if(!accepted||shot.scene==='rv-h-volume')accepted={end,shot,protected:true}
   if(shot.scene!=='rv-h-change')break
  }
  if(accepted){selected.set(i,accepted);i=accepted.end-1}
 }
 return selected
}

function spanRole(slice,locked){
 if(slice.some(b=>b.mark))return slice.find(b=>b.mark).mark
 if(slice.some(b=>b.unsure))return 'hold'
 if(locked)return 'number'
 const order=['turn','question','close','answer','evidence','action','number','explain']
 return order.find(r=>slice.some(b=>b.role===r))||'setup'
}
function breakScore(prev,b){
 const left=prev.role,right=b.role
 if(left==='turn'||right==='turn')return 6
 if(b.link)return -3.5
 if(b.newIdea)return 4.5
 if(left==='question'&&right!=='question')return 4.8
 if(right==='close'||right==='answer'||right==='question')return 3.2
 if(left!==right&&[left,right].some(x=>['action','evidence','number'].includes(x)))return 2.75
 if(b.rest>=.36)return 2.35
 if(stop.test(prev.text))return 1.65
 if(left!==right&&right==='explain')return 1.25
 return -.15
}

// Dynamic programming scores complete runs instead of cutting every N seconds.
// A pause, a changed visual subject, or an unanswered question rewards a cut.
// Reading time, dialogue rate and orphan fragments penalise it.
function segment(units,lo,hi,duration,pace){
 if(lo===hi)return []
 const best=new Map([[hi,{cost:0}]])
 for(let i=hi-1;i>=lo;i--){
  let pick={cost:Infinity}
  const first=units[i]
  let text='',cross=0
  for(let j=i+1;j<=hi&&j<=i+12;j++){
   const b=units[j-1]
   if(j>i+1&&(first.mark||b.mark||b.unsure||first.unsure))break
   const span=startsAt(units,duration,j)-first.cut
   if(j>i+1&&(span>Math.max(7.8,pace.span*1.85)||text.length+b.text.length>110))break
   if(j>i+1)cross+=breakScore(units[j-2],b)
   text+=b.text
   const speed=speakingRate(text,span)
   const pivoting=first.role==='turn'
   const target=pivoting?2.05:pace.span*bounded(1-(speed-4.8)*.037,.82,1.15)
   const least=pivoting?1:pace.min
   const short=span<least?(least-span)*4.7+2.2:0
   const hold=span>target*1.45?(span-target*1.45)*1.6:0
   const idle=j<hi?Math.min(.82,units[j].rest)*1.4:0
   const cost=best.get(j).cost+1.05+cross+short+hold+((span-target)/target)**2*1.18-idle
   if(cost<pick.cost)pick={cost,end:j}
  }
  best.set(i,pick)
 }
 const parts=[]
 for(let i=lo;i<hi;){
  const end=best.get(i).end
  parts.push({lo:i,end})
  i=end
 }
 return parts
}
export function readStory(time,direction,doubt=[],warnings=[],profile=null,readTogether=null,reserve=null){
 const {duration}=time,pace=paces[direction.pace]
 const units=unitsOf(time,doubt,direction.marks,profile,readTogether)
 check(units.length>0,'字幕为空')
 if(direction.focus)check(units.some(b=>b.id===direction.focus),'找不到重点字幕 @'+direction.focus)
 readSentences(units)
 const blocks=protectedSpans(units,duration,doubt,warnings)
 const chosen=reserve?reserve(units,duration):new Map()
 const inferred=chosen.size&&!direction.profile?new Map():reserveReadings(units,duration,chosen,direction.profile)
 for(const choices of [chosen,inferred]){
  for(const [lo,block] of choices){
   if(choices===inferred&&[...blocks].some(([start,b])=>start<block.end&&b.end>lo&&(start<lo||b.end>block.end)))continue
   for(const [start,prior] of blocks){
    if(start>=block.end||prior.end<=lo)continue
    check(start>=lo&&prior.end<=block.end,'口播联动不能截断相邻的完整计算，请调整字幕分段')
    blocks.delete(start)
   }
   blocks.set(lo,block)
  }
 }
 const sections=[]
 let start=0
 for(const [lo,block] of [...blocks.entries()].sort((a,b)=>a[0]-b[0])){
  sections.push(...segment(units,start,lo,duration,pace),{lo,...block})
  start=block.end
 }
 sections.push(...segment(units,start,units.length,duration,pace))
 // Never emit an unrenderable single-frame sliver, even with a malformed
 // millisecond caption or an uncertain word next to a forced role.
 for(let i=0;i<sections.length&&sections.length>1;){
  const piece=sections[i]
  if(startsAt(units,duration,piece.end)-units[piece.lo].cut>=1/30){i++;continue}
  const j=i===0?0:i-1
  const range={lo:sections[j].lo,end:sections[j+1].end}
  for(let k=range.lo;k<range.end;k++)units[k].unsure=true
  sections.splice(j,2,range)
  warnings.push('过短的字幕已并到相邻真人镜头，保留原始字幕。')
  i=j
 }
 const passages=sections.map(({lo,end,shot,splits,protected:fixed,concern,skip,matched},i)=>{
  const group=units.slice(lo,end),u=units[lo],line=toLine(group)
  const t=u.cut,d=round(startsAt(units,duration,end)-t)
  const role=spanRole(group,fixed)
  const safe=!group.some(b=>b.risk||b.unsure)
  return {units:group,line,t,d,role,matched,skip,caution:concern,selected:shot,locked:!!fixed,safe,...splits?{splits}:{},
   mark:u.mark||null,replyTo:group.find(b=>b.replyTo)?.replyTo||null,
   gap:u.rest,byVoice:u.acoustic,rate:speakingRate(line,group.at(-1).end-u.start)}
 })
 return passages
}
