// Conservative adaptations for a continuous talking head. Only auto jobs call this.
// An edited shot list is authoritative. No example value or sample file is ever substituted.
import {R} from './components.mjs'
import {amount} from './intent.mjs'
import {timer} from './xy-track.mjs'

const money='(亿元|万元|美元|元)'
const n='((?:[0-9]+|[零〇一二两三四五六七八九十百千]+)(?:[.点][0-9零一二三四五六七八九]{1,4})?)'
const price='(?:售价|单价|价格|每杯|每件)'
const move='(?:降到|降至|涨到|涨至|变成|变为|到|调整为|升到)'
const delta=new RegExp('^('+price+')(?:从|由)'+n+money+move+n+money+'$')
const unit=new RegExp('^'+price+'(?:是|为|卖)?'+n+money+'[，,、]?(?:每杯|每件|单位|单杯)变动成本(?:是|为|固定为|固定在)?'+n+money+'$')
const volume=new RegExp('^'+price+'(?:从|由)'+n+money+move+n+money+'[，,、]?(?:每杯|每件|单位|单杯)变动成本(?:固定在|固定为|不变[，,]?为)'+n+money+'$')
const same=(...xs)=>xs.every(x=>x===xs[0])
const t=s=>s.replace(/\s/g,'').replace(/[。，,.！？!?；;]+$/,'')
const invalid=/[?？]|假设|如果|假如|比如|不一定|可能|预计|大[约概]|约|上下|左右|不到|至少|不再|还没|尚未|多于|少于|超过|低于|最高|最多|并非|将近|将要|或许/
const risky=/净利润.*经营(?:活动)?现金流|经营(?:活动)?现金流.*净利润|营业收入.*营业成本|总资产.*总负债/
const absolute=(v)=>typeof v==='number'&&Number.isFinite(v)
// These phrases state every operand. A prefix, different currency, loose estimate or
// missing condition keeps the original voice on screen without calculating a new claim.
const separator='[，,、]?'
const is='(?:为|是|有)?'
const percent='(?:百分之'+n+'|'+n+'[%％])'
const commission=new RegExp('^(?:每单金额|一单|订单金额|每笔订单金额)'+is+n+money+separator+'平台(?:抽佣|佣金率)'+is+percent+'$')
const coverage=new RegExp('^可动用资金'+is+n+money+separator+'(本月|本周|本季|本季度|本年|今年|本期)到期(?:金额)?'+is+n+money+'$')
const delivery=new RegExp('^(全年|今年|本月|本季|本季度|本周)?计划交付'+n+'(家|台|件|辆|单|套)'+separator+'(?:实际|已经|已)交付'+n+'(家|台|件|辆|单|套)$')
const simple=new RegExp('^固定本金'+is+n+money+separator+'年利率(?:从|由)'+percent+'(降到|降至|升到|升至|调整为|变为)'+percent+separator+'(?:按|以)一年单利(?:计算|计息)?$')
const store=new RegExp('^每(杯|件|单|台|份)(?:售价|单价|卖)?'+is+n+money+separator+'(?:单位|每(?:杯|件|单|台|份))变动成本'+is+n+money+separator+'(每天|每月|每年|每周)固定成本'+is+n+money+'$')
const scheduled=new RegExp('^合同总额'+is+n+money+separator+'首款(?:比例)?'+is+percent+separator+'进度款(?:比例)?'+is+percent+'$')
const prepaid=new RegExp('^预付'+n+money+separator+'服务期'+is+n+'个月'+separator+'(?:已|已经)(?:使用|用)(?:了)?'+n+'个月$')
const renewal=new RegExp('^本期到期'+n+'(家|人|户)'+separator+'其中'+n+'(家|人|户)续约'+separator+'另有'+n+'(家|人|户)新签$')
const stock=new RegExp('^期初在手订单'+n+'(台|件|辆|套|单)'+separator+'(?:本期)?新增'+n+'(台|件|辆|套|单)'+separator+'取消'+n+'(台|件|辆|套|单)'+separator+'完成'+n+'(台|件|辆|套|单)$')
const accounting=/^(?:预付|合同总额|本期到期|期初在手订单|每单金额|一单|订单金额|每笔订单金额|可动用资金|固定本金|(?:全年|今年|本月|本季|本季度|本周)?计划交付|每(?:杯|件|单|台|份).+固定成本)/
function statement(beats,t0,d){
 const raw=beats.map(b=>b.text).join('')
 if(d<2.7||invalid.test(raw.replaceAll('续约','续签')))return null
 const line=t(raw)
 if(!accounting.test(line))return null
 const emit=(key,title,values,unit,words)=>{
  const p={scene:'rv-h-'+key,title,data:[values],says:raw,unit}
  try{R.validate(p)}catch{return null}
  return point(p,beats,t0,d,words)
 }
 let m
 if(d>=3.6&&(m=line.match(scheduled))){
  return emit('installments','约定收款计划',[amount(m[1]),amount(m[3]??m[4]),amount(m[5]??m[6])],m[2],['首款',m[5]||m[6]])
 }
 if(d>=3.6&&(m=line.match(prepaid))){
  return emit('prepaid','预付服务费',[amount(m[1]),amount(m[3]),amount(m[4])],m[2],['服务期',m[4]+'个月'])
 }
 if(d>=3.6&&(m=line.match(renewal))&&same(m[2],m[4],m[6])){
  return emit('renewal','本期续约率',[amount(m[1]),amount(m[3]),amount(m[5])],m[2],[m[3]+m[4],'另有'])
 }
 if(d>=4.5&&(m=line.match(stock))&&same(m[2],m[4],m[6],m[8])){
  return emit('backlog','期末在手订单',[amount(m[1]),amount(m[3]),amount(m[5]),amount(m[7])],m[2],[m[1]+m[2],m[7]+m[8]])
 }
 if((m=line.match(commission))){
  return emit('commission','每笔结算',[amount(m[1]),amount(m[3]??m[4])],m[2],[m[1]+m[2],m[3]?'百分之':m[4]+(line.endsWith('％')?'％':'%')])
 }
 if((m=line.match(coverage))&&m[2]===m[5]){
  return emit('coverage',m[3]+'到期',[amount(m[1]),amount(m[4])],m[2],['可动用',m[3]+'到期'])
 }
 if((m=line.match(delivery))&&m[3]===m[5]){
  const plan=amount(m[2]),done=amount(m[4])
  if(Number.isInteger(plan)&&Number.isInteger(done))return emit('target',(m[1]||'')+'交付计划',[done,plan],m[3],['计划',m[4]+m[5]])
 }
 if(d>=4.3&&(m=line.match(simple))){
  const before=amount(m[3]??m[4]),after=amount(m[6]??m[7])
  if(m[5].startsWith('降')&&before<=after||m[5].startsWith('升')&&before>=after)return null
  return emit('interest','一年利息差',[amount(m[1]),before,after],m[2],['年利率',m[5]])
 }
 if(d>=4.1&&(m=line.match(store))&&same(m[3],m[5],m[8])){
  if([...line.matchAll(/每([杯件单台份])/g)].some(match=>match[1]!==m[1]))return null
  const p=emit('breakeven',m[6]+'保本量',[amount(m[2]),amount(m[4]),amount(m[7]),m[1]],m[3],['变动成本',m[6]+'固定成本'])
  if(!p)return null
  p.priceFirst=true
  p.resultAt=Math.max(.805,(p.cues?.[1]??.61)+.12)
  return p
 }
 return null
}
const conditioned=(prev='',next='')=>/(?:不是|如果|假如|假设|预计|可能|并非|不等于|假定|比如|例如|大约|或许|不一定|并不是)[\s，,：:]*$/.test(prev)||
 /^(?:左右|以上|以下|上下|不到|吗|也不对|是错误|并不|不对|并非|是错|还得看|不准确)/.test(next)
// Protect a whole spoken example across subtitle boundaries. Both dates and
// the stated difference must exist in the same sentence, and must agree.
const days='([0-9]{1,4}|[零〇一二两三四五六七八九十百千]{1,9})'
const action='(还款|回款|付款|收款|付货款|收货款)'
const comparison=new RegExp('^(假设|假如|举个例子|比如)?(?:同日起算|从同一天算起)?(第'+days+'天)(?:先|要|就|需要)?'+action+'(第'+days+'天)(?:才|再|要|就|需要)?'+action+'((?:这中间|中间|前后|两者|这两笔)?(?:相差|差|隔|相隔|间隔)(?:了|有)?'+days+'天)$','d')
export function presenterSections(time,doubt=[],warnings=[]){
 const {beats,duration}=time,groups=[]
 const start=i=>i===0?0:beats[i]?.start??duration
 for(let i=0;i<beats.length;i++){
  const first=beats[i].text.replace(/[\s，,、。]/g,'')
  if(accounting.test(first)||/^每[杯件单台份]/.test(first)){
   const startAt=start(i),before=groups.at(-1)?.hi??0
   for(let j=i;j<Math.min(i+4,beats.length);j++){
    const end=start(j+1),d=end-startAt
    if(d>12||j>i&&/[。！？?!]$/.test(beats[j-1].text))break
    const shot=statement(beats.slice(i,j+1),startAt,d)
    if(!shot)continue
    if((i>before&&startAt-start(before)<1.5)||(end<duration&&duration-end<1.45))break
    const skip=conditioned(beats[i-1]?.text,beats[j+1]?.text)||doubt.some(x=>x.at>=startAt-.05&&x.at<end)
    groups.push({lo:i,hi:j+1,shot:skip?{scene:'rv-h-pause',title:'',data:[],says:shot.says}:shot})
    i=j;break
   }
   continue
  }
  if(!/^(假设|假如|举个例子|比如|同日起算|从同一天算起|第)/.test(first))continue
  // Do not turn fragments of a negative statement or of an unverified estimate into a claim.
  if(i&&/(不是|并非|不等于|不会|不一定|可能|预计|约|超过|如果|至少)[\s，,]*$/.test(beats[i-1].text))continue
  let text='',times=[]
  for(let j=i;j<Math.min(i+6,beats.length);j++){
   const beat=beats[j],t0=start(i),end=start(j+1),d=end-t0
   if(d>12)break
   for(let k=0;k<beat.text.length;k++){
    if(/[\s，,、。]/.test(beat.text[k]))continue
    times.push(beat.chars?.[k]?.[1]??beat.start+k*(beat.end-beat.start)/beat.text.length)
    text+=beat.text[k]
   }
   const m=text.match(comparison)
   if(!m)continue
   const before=groups.at(-1)?.hi??0
   if(d<3.5||(i>before&&t0-start(before)<1.5)||(end<duration&&duration-end<1.45))break
   const [x,y,diff]=[m[3],m[6],m[9]].map(amount)
   const a=m[4],b=m[7],inflow=s=>/^收|回/.test(s)
   if(inflow(a)===inflow(b)||![x,y,diff].every(v=>Number.isInteger(v)&&v>=0&&v<10000))break
   if(/^(?:左右|上下|不到|也不对|吗|是错误|并不|不对|并非|是错)/.test(beats[j+1]?.text||''))break
   const at=k=>+((times[m.indices[k][0]]-t0)/d).toFixed(6)
   const left=at(2),right=at(5),result=at(8)
   if((right-left)*d<.65||(result-right)*d<.65||(1-result)*d<.6)break
   const says=beats.slice(i,j+1).map(r=>r.text).join('')
   let shot={scene:'rv-h-pause',title:'',data:[],says}
   if(Math.abs(x-y)!==diff){
    warnings.push('第 '+(i+1)+' 条字幕起的账期与口述差值不一致，已保留真人，请回听。')
   }else if(!doubt.some(q=>q.at>=t0-.05&&q.at<end)){
    shot={scene:'rv-h-receipt',title:m[1]?'账期假设':'账期对照',data:[[a,x,b,y]],says,cues:[left,right],resultAt:result}
   }
   groups.push({lo:i,hi:j+1,shot})
   i=j;break
  }
 }
 return groups
}
function point(p,beats,t0,d,words){
 // Onsets follow the actual words, bounded to leave a short reading hold.
 const when=word=>{
  if(!word)return null
  const b=beats.find(b=>b.text.includes(word))
  if(!b)return null
  const i=b.text.indexOf(word),stamp=b.chars?.[i]?.[1]??(b.start+(b.end-b.start)*i/Math.max(1,b.text.length))
  return Math.min(.73,Math.max(.055,(stamp-t0)/d))
 }
 const left=when(words[0]),right=when(words[1])
 if(absolute(left)&&absolute(right)&&right-left>.1)p.cues=[left,right]
 return p
}
export function onCamera(p,beats,t0,d,last,uncertain=false){
 const raw=beats.map(x=>x.text).join(''),line=t(raw),[a,b,c]=p.data?.[0]||[]
 const make=(key,title='',data=[],opts={},words=[])=>{
  const shot={scene:'rv-h-'+key,title,data,says:p.says,...opts}
  if(p.start!=null)shot.start=p.start
  if(p.hero&&key!=='pause')shot.hero=true
  try{R.validate(shot)}catch{return null}
  return point(shot,beats,t0,d,words)
 }
 const pause=()=>make('pause')
 if(R.catalog[p.scene]?.media)return p
 if(d<1.7||uncertain)return pause()
 if(p.scene==='rv-h-receipt'||p.scene==='rv-h-pause'||R.catalog[p.scene]?.desk)return p
 if(d>=2.7&&!invalid.test(raw.replaceAll('续约','续签'))){
  const entry=statement(beats,t0,d)
  if(entry){
   if(p.start!=null)entry.start=p.start
   if(p.hero)entry.hero=true
   return entry
  }
  if(accounting.test(line))return pause()
  let m
  if((m=line.match(volume))&&same(m[2],m[4],m[6])&&d>=3.6){
   return make('volume','单位贡献',[['原价',amount(m[1]),'调整后',amount(m[3]),amount(m[5])]],{unit:m[2]},[m[1]+m[2],m[3]+m[4]])||pause()
  }
  if((m=line.match(unit))&&m[2]===m[4]){
   return make('unit','扣掉变动成本',[ [amount(m[1]),amount(m[3])] ],{unit:m[2]},[m[1]+m[2],m[3]+m[4]])||pause()
  }
  if((m=line.match(delta))&&m[3]===m[5]){
   const title=m[1].startsWith('每')?m[1]+'售价':m[1]
   return make('change',title,[['原价',amount(m[2]),'调整后',amount(m[4])]],{unit:m[3]},[m[2]+m[3],m[4]+m[5]])||pause()
  }
  if(p.scene==='rv-margin'&&/^(毛利率|净利率|利润率|复购率|转化率|收入占比|市场份额|占比|渗透率|同比增速|增速)(从|由)/.test(line)&&!/[。；，、,]/.test(line)){
   return make('rate',p.title.replace(/变化$/,''),[[a,b,p.data[1][0],p.data[1][1]]],{},[String(b),String(p.data[1][1])])||pause()
  }
  if(p.scene==='rv-f-ledger'){
   return make('cash',a+'收付款',[['收款',b,'付款',-c]],{unit:p.unit},['收款','付款'])||pause()
  }
  if(p.scene==='rv-f-term'){
   const incoming=line.includes('货款账期')?'货款账期':'应收账期',outgoing=line.includes('贷款期限')?'贷款期限':'借款期限'
   return make(d>=4.3?'receipt':'term','账期对照',[[incoming,b,outgoing,p.data[0][3]]],{},[incoming,outgoing])||pause()
  }
  if(p.scene==='rv-grid')return make('share','这部分占多少',[['其中',a,'总计',b]],{unit:p.source?.split('单位为').at(-1)||'份'})||pause()
  if(p.scene==='rv-change')return make('change',p.title,[[a,b,...p.data[1]]],{unit:p.unit},[a,p.data[1][0]])||pause()
  if(risky.test(line)&&/(去年|上年|上季度|上月|一季度|第一季).*(本年|今年|本季度|本月|二季度|第二季)/.test(line))return pause()
  if(p.scene==='rv-big'&&p.title&&line.includes(p.title)&&!/(增长|减少|降低|下滑|回落|下降|负|跌|上涨|涨幅|下跌)/.test(line)){
   const label=line.replace(a,'').replace(p.title,'').replace(/^(是|有|达到|为|共)$/,'')
   if(label&&label.length>7)return pause()
   return make('figure',p.title,[[a,label||p.title]])||pause()
  }
 }
 if(d>=2.6&&last!=='rv-h-contrast'&&!invalid.test(raw)){
  const m=line.match(/^([\u4e00-\u9fa5]{2,7})[，,]?并?不等于([\u4e00-\u9fa5]{2,7})$/)
  if(m)return make('contrast','分开看',[ [m[1],m[2]] ],{},[m[1],m[2]])
 }
 if(p.scene==='rv-hook'&&last!=='rv-h-question'&&d>=2.25&&/[?？]|为什么|多少|怎么|到底|能不能|是否/.test(raw)){
  if(beats.length===2){
   const [lead,question]=beats.map(b=>t(b.text))
   if(lead.length>=2&&lead.length<=12&&question.length>=2&&question.length<=12&&/怎么|哪|为什么|多少|到底|能不能|谁|[呢吗]$/.test(question)&&!/[?？]/.test(beats[0].text)){
    return make('question',lead,[[question+'？']],{cues:[.09,Math.max(.25,Math.min(.73,(beats[1].start-t0)/d))]})||pause()
   }
  }
  const q=line.match(/^(.{2,12})[，,。](.{2,12})$/)||line.match(/^(.{2,12}?)(为什么.{1,9}|怎么.{1,10}|能不能.{1,9}|到底.{1,10})$/)
  if(q)return make('question',q[1],[[q[2]+'？']],{cues:[.09,.48]})||pause()
 }
 if(d>=2.7&&/^所以[，,]/.test(line)&&line.length<=16&&!invalid.test(raw)){
  return make('verdict','所以',[[line.slice(3)]],{cues:[.07,.36]})||pause()
 }
 if(['rv-cueword','rv-rest','rv-hook','rv-aside','rv-big'].includes(p.scene)||invalid.test(raw))return pause()
 return p
}
export function keepPresenter(parts,time,doubt=[]){
 const at=timer(time),begins=parts.map(p=>at(p.start??0)),out=[]
 for(const [i,shot] of parts.entries()){
  const t0=begins[i],end=begins[i+1]??time.duration
  const beats=time.beats.filter(b=>b.start>=t0&&b.start<end)
  const uncertain=doubt.some(q=>q.at>=t0-.05&&q.at<end)
  out.push(onCamera(shot,beats,t0,end-t0,out.at(-1)?.scene,uncertain))
 }
 // Pick the strongest explanatory moment, not the first raw fraction or number.
 const ranked=['breakeven','installments','backlog','renewal','prepaid','volume','receipt','coverage','interest','commission','target','term','rate','unit','cash','share','change','contrast','figure','verdict','question']
 const hero=ranked.map(key=>out.find(s=>s.scene==='rv-h-'+key)).find(Boolean)||
  out.find(s=>s.hero)||out.find(s=>s.scene!=='rv-h-pause')||out[0]
 for(const s of out)if(s!==hero)delete s.hero
 if(hero)hero.hero=true
 return out
}
