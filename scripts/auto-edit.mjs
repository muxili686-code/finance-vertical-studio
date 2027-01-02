// Deterministic presenter-first selection. Director annotations can ask for
// a role on a caption; all displayed claims still come from the transcript.
import {R} from './components.mjs'
import {arc,literalPair,financialMedia,pairProblem} from './director-pro.mjs'
import {stockScope,needsOriginal} from './stock-brief.mjs'
import {mediaRule,usedMedia} from './materials.mjs'
import {briefFor,connect,priority} from './episode.mjs'
import {planMedia,documentShot,supportsEvidence} from './shot-plan.mjs'
import {alignCalculation} from './spoken.mjs'
import {sentenceLog,suggestion} from './sentences.mjs'
import {actionThenResult,bounded,caution,paces,positionOf,readStory,roles,round,trimmed} from './story.mjs'

const clipped=s=>[...s].slice(0,116).join('')
const literal=s=>trimmed(s.replace(/\s+/gu,''))
const count=s=>[...s].length
const range=(x,lo,hi)=>Number.isFinite(x)&&x>=lo&&x<=hi
const short=(s,n)=>s&&count(s)<=n
const numeric=/\d|百分之|[一二两三四五六七八九十百千]+(?:亿|万元|元|倍|%|成)/
const quiet=s=>({scene:'rv-h-pause',title:'',data:[],says:clipped(s.line)})
const valueAt=(s,word)=>positionOf(s.units,word)
function locate(s,word,room=.6){
 const at=valueAt(s,word)
 return at!=null&&range(at-s.t,-.001,s.d-room)?round(Math.max(0,(at-s.t)/s.d)):null
}
const make=(s,id,title,data,cues)=>{
 const p={scene:'rv-h-'+id,title,data,says:clipped(s.line),spoken:true,cues}
 try{R.events(p);return p}catch{return null}
}
function highlight(s,kind,lead,emphasis){
 const a=trimmed(lead),b=trimmed(emphasis)
 if(!short(a,14)||!short(b,kind==='question'?12:13))return null
 const t=locate(s,b,.7)
 if(t==null)return null
 const k=bounded(t,.035,.91)
 return make(s,kind,a,[[b+(kind==='question'?'？':'')]],[k,round(Math.min(.96,k+.34/s.d))])
}
function question(s){
 if(s.d<1.85)return null
 const line=literal(s.line)
 const choice=line.match(/^(.{0,7}(?:两个选择|两个选项|两个方案|二选一))[，,：:]?((?:你|您)?(?:会|想|要)?(?:选哪(?:一)?个|怎么选|选哪种))$/u)
 if(choice)return highlight(s,'question',choice[1],choice[2])
 if(s.units.length===2&&s.units.every(b=>b.intent==='choice')&&/选哪|怎么选|你选/.test(s.units[1].text))
  return highlight(s,'question',s.units[0].text,s.units[1].text)
 const term=line.match(/^((?:那|所以|那么)?(?:到底|究竟)?什么是)([\u4e00-\u9fffA-Za-z]{2,8})$/u)
 if(term)return highlight(s,'question',term[1],term[2])
 if(s.d<2.18)return null
 const match=line.match(/^(.{2,14}?)[，,：:](.{2,12})$/u)||line.match(/^(.{2,13}?)(为什么.{1,9}|怎么.{1,10}|到底.{1,10}|能不能.{1,8}|值不值.{0,8}|谁来.{1,9}|要卖多少.{1,8})$/u)
 if(match&&!/[。？！?！]/.test(line))return highlight(s,'question',match[1],match[2])
 if(s.units.length===2&&!/[?？]/.test(s.units[0].text)&&/[?？]|为什么|怎么|能不能/.test(s.units[1].text))return highlight(s,'question',s.units[0].text,s.units[1].text)
 return null
}
const measurement=/^(.{1,18}?)([+\-−]?(?:(?:\d+(?:,\d{3})*(?:\.\d+)?)|(?:[零〇一二两三四五六七八九十百千]+(?:点[零〇一二三四五六七八九]+)?))(?:(?:个?万亿|个?亿|千万|百万|万)?(?:美元|欧元|港元|日元|人民币|元|部|台|辆|家|件|次|单|杯|吨|股|人|户)|个亿|万亿|亿|万|个百分点|个基点|%|％|倍|天))$/u
const metric=/营业收入|营收|净利润|毛利润|利润|营业额|销售额|市值|估值|股价|年薪|赚了|亏了|卖了|实收|实际到账|余额|现金流|现金|营运资金|售价|单价|变动成本|固定成本|毛利率|净利率|资产负债率|净资产收益率|市盈率|市净率|增长率|增速|份额|期末库存|总资产|订单量|销量|交付量|用户数|订阅数|单笔金额|客单价|总额|回款|账期|净额|成本|每(?:杯|件|单|台|份)/
function figure(s){
 if(s.d<2.04)return null
 const line=literal(s.line)
 const m=line.match(measurement)
 if(!m||!metric.test(m[1])||!short(m[2],14)||caution(line))return null
 if(/不|别|未|没|假|[，,。:：；;!?？]|同比|环比|下滑|增加|下降|增长|下降|涨|跌|减少|降低|从|负|[0-9%％]|百分之|[零一二两三四五六七八九十百千]+(?:万|亿|美元|元|件|倍)/.test(m[1]))return null
 // Keep the action, time basis, units and any sign together. Do not relabel
 // "赚了" as net profit, or silently turn a colloquial 亿 into a currency.
 const verb=m[1]
 let label=verb,detail=verb
 if(count(verb)>7){
  const at=verb.search(metric)
  if(at<1||at>7||count(verb)>14)return null
  detail=verb.slice(0,at)
 }
 const start=locate(s,m[2],.54)
 if(start==null)return null
 const k=bounded(start,.035,.91)
 return make(s,'figure',label,[[m[2],detail]],[k,round(Math.min(.963,k+.32/s.d))])
}
function phrase(s){
 const line=literal(s.line)
 if(s.d<1.82||caution(line)||numeric.test(line)||/[。？！?!；;]/.test(line))return null
 const contrast=line.match(/^([\u4e00-\u9fa5A-Za-z]{2,7})[，,]?(?:并)?不等于([\u4e00-\u9fa5A-Za-z]{2,7})$/)
 if(contrast&&s.d>=2.42){
  const a=locate(s,contrast[1]),b=locate(s,contrast[2],.57)
  if(a!=null&&b!=null&&b-a>.16)return make(s,'contrast','分开看',[[contrast[1],contrast[2]]],[Math.max(.035,a),b])
 }
 if(!['answer','close','explain'].includes(s.role))return null
 const m=line.match(/^(.{1,14}?)[，,：:](.{2,13})$/u)||
  line.match(/^(.{1,13}?)(其实|竟然|居然|根本|反而|还没|没钱|却|不是|并不|不等于|不代表|才是|只剩|没有|更重要)(.{1,11})$/u)||
  line.match(/^(所以|说到底|记住|总结一下|答案是|结果是|归根结底|也就是说|关键是|真正的问题是|这意味着|说白了|因为)(.{2,13})$/u)
 if(!m||/[，,]/.test(m[2]))return null
 return highlight(s,'verdict',m[1],m[2]+(m[3]||''))
}

// A spoken pair quotes two readings. It never fills in a missing total or
// projects the next day. Both labels wait for the corresponding value.
function quotedPair(s){
 const line=s.line.replace(/\s+/gu,'').replace(/[。！!，,；;]+$/u,'')
 const terms=line.match(/^(?:选项|方案)?([AB甲乙])(?:选项|方案)?[，、：:]?(每(天|周|月|年)(?:拿|领|收|付|存|投入?))(.+?)[，,]?(连续\d+个?\3[，,]?(?:总共|合计|累计|总计))(.+)$/diu)
 const series=line.match(/^(第[一二两三四五六七八九十百\d]+(天|周|个月|年)(拿|领|收|付|存|投入?))(.+?)[，,]?(第[一二两三四五六七八九十百\d]+\2\3)(.+?)(?:[，,]?每[天周月年]翻倍(?:[，,]?连续\d+(?:天|周|个月|年))?)?$/du)
 const m=terms||series
 if(!m)return
 const title=terms?m[1].toUpperCase()+' 选项':'按'+m[2].replace('个','')+'看'
 const first=terms?m[2]:m[1],x=m[4],second=m[5].replace(/[，,]/,''),y=m[6]
 const amount=/^(?:\d+(?:,\d{3})*(?:\.\d+)?|[零一二两三四五六七八九十百千]+)(个?亿|万|(?:万|亿)?(?:元|美元|块钱?|件|单|份|杯))$/u
 const unit=x.match(amount)?.[1]
 if(!unit||unit!==y.match(amount)?.[1]||first===second||!short(first,9)||!short(second,9)||!short(x,10)||!short(y,10))return
 return stagePair(s,title,[[first,x],[second,y]],positionOf(s.units,x,m.indices[4][0]),positionOf(s.units,y,m.indices[6][0]))
}
function stagePair(s,title,data,one,two){
 if(one==null||two==null||one<s.t||two-one<.64||s.t+s.d-two<.68)return
 const p={scene:'rv-numberpair',title,data,spoken:true,says:clipped(s.line),
  cues:[one,two].map(t=>round((t-s.t)/s.d))}
 R.events(p)
 return p
}

const contribution=/^(每[月周年](?:固定)?(?:拿出|存下|投入|用))?(工资|收入|薪水|本金|预算|销售额)的(\d+(?:\.\d+)?[%％])(?:来?(?:买|购买|用于|投入|投资|存入)[\u4e00-\u9fff]{2,8})?$/u
const returnRate=/^((?:年化|年|月|实际)?(?:收益率|年化收益|利率|回报率|转化率|复购率|毛利率|净利率|储蓄率|占比))((?:大概|大约|约)?(?:为|是|在)?(\d+(?:\.\d+)?[%％])(?:左右|上下)?)$/u
function pairedRates(s){
 if(s.units.length<2)return
 const last=s.units.at(-1),prior=s.units.slice(0,-1)
 const first=literal(prior.map(b=>b.text).join(''))
 const b=literal(last.text).match(returnRate)
 if(!b||!short(b[2],10))return
 const other=first.match(returnRate)
 if(other&&other[1]!==b[1]&&short(other[2],10))
  return stagePair(s,'两项指标',[[other[1],other[2]],[b[1],b[2]]],
   positionOf(prior,other[3]),positionOf([last],b[3]))
 const a=first.match(contribution)
 if(!a?.[1]||!/收益率|年化收益|利率|回报率/.test(b[1])||!short(a[2]+'的'+a[3],10))return
 return stagePair(s,'投入与回报',[[a[1],a[2]+'的'+a[3]],[b[1],b[2]]],
  positionOf(prior,a[3]),positionOf([last],b[3]))
}

// Additional literal forms for conversational scripts. Anchor numbers to
// their own word, even when SRT wrapped a phrase onto the following line.
function spokenDetail(s){
 if(s.d<1.75||s.d>7.8||s.units.some(b=>b.condition||b.intent==='question'||b.role==='evidence')||
    /传闻|预计|据说|听说|不一定|未必|或许|可能|估计|并非|否认|不是|不到|并不|不对|谣言|假的|错误|还没|不代表|超过|少于|低于|高于|至少|至多|左右就|上下就|远超|[？?]/.test(s.line))return
 const line=literal(s.line)
 const read=(title,value,word=value)=>{
  const k=locate(s,word,.64)
  if(k==null||!short(title,14)||!short(value,14))return
  const t=Math.max(.035,k)
  return make(s,'figure',title,[[value,title.slice(0,7)]],[t,round(Math.min(.965,t+.3/s.d))])
 }
 const combined=pairedRates(s)
 if(combined)return combined
 const rate=line.match(returnRate)
 if(rate)return read(rate[1],rate[2],rate[3])
 if(caution(line))return
 const pair=quotedPair(s)
 if(pair)return pair
 const result=line.match(/^(?:实际上|结果|最后|最终)?((?:选项|方案)?[AB甲乙](?:选项|方案)?(?:\d+(?:天|周|个月|年)(?:之?后)?)?(?:总共|一共|累计|合计|能拿到|拿到|能领到|要付|实付|共计|每天拿|每月存))[，：:]?(\d+(?:,\d{3})*(?:\.\d+)?(?:个?亿|万|[万亿]?元|块钱?))$/iu)
 if(result)return read(result[1].replace(/^[ab]/,c=>c.toUpperCase()),result[2])
 // Only quote an explicit share with its denominator, never a growth rate.
 const share=line.match(contribution)
 if(share)return read(share[2]+'的',share[3])
 const group=literal(s.units[0].text).match(/^(?:但|但是|其实|其中)?(\d{1,2}(?:\.\d+)?[%％]的(?:人|用户|家庭|消费者|企业|客户))(?:都|只|还|在|会|选择|认为|表示|愿意|把|觉得)/u)
 if(group&&s.units.flatMap(b=>b.values).length===1)return read('占比',group[1])
 const habit=literal(s.units[0].text).match(/^(?:甚至)?(每[天周月年](?:就|只|固定|坚持)?(?:读|阅读|跑步|运动|锻炼|学习|训练|储蓄|存下|存|投入|投资|支付|花费))(\d+(?:,\d{3})*(?:\.\d+)?(?:分钟|小时|页|元|块钱?|万元))(?:书)?$/u)
 if(habit&&s.units.flatMap(b=>b.values).length===1)return read(habit[1],habit[2])
 const hook=line.match(/^(?:哎|诶|先|停一下|等一下|用|给我)*(\d+分钟)((?:带你|让你|帮你)?(?:看清|看懂|弄懂|读懂|讲清|了解))([\u4e00-\u9fffA-Za-z]{2,8})$/u)
 if(s.t<3&&hook)return highlight(s,'verdict',hook[1]+hook[2],hook[3])
 if(numeric.test(line)&&!/[两二三四五六七八]个字/.test(line))return
 const concept=line.match(/^(?:这|这个|那)?((?:核心|关键|秘诀|答案|本质|重点|真正的|所谓)[\u4e00-\u9fff]{0,6}?(?:就是|是|在于|叫做)(?:[两二三四五六七八]个字)?)[，：:]?([\u4e00-\u9fffA-Za-z]{2,8})$/u)
 if(concept)return highlight(s,'verdict',concept[1],concept[2])
 if(s.units.length===2&&s.units[0].intent==='concept'&&/个字$/.test(trimmed(s.units[0].text)))
  return highlight(s,'verdict',s.units[0].text,s.units[1].text)
 const last=s.units.at(-1)
 if(last.intent==='concept'){
  const definition=literal(last.text).match(/^([\u4e00-\u9fff]{1,4}的[\u4e00-\u9fff]{2,4}是)([\u4e00-\u9fff]{2,6})$/u)
  if(definition)return highlight(s,'verdict',definition[1],definition[2])
 }
 const contrast=line.match(/^(前期[\u4e00-\u9fff]{2,7})[，,]?(后期[\u4e00-\u9fff]{2,7})$/u)
 if(contrast)return highlight(s,'verdict',contrast[1],contrast[2])
 if(s.units.length>1&&s.replyTo&&/^[\u4e00-\u9fffA-Za-z]{2,7}$/u.test(last.text)){
  const keyword=s.units.at(-2).text.match(/(?:底层逻辑|答案|概念|原理|关键词|原因|秘诀|道理)$/u)
  if(keyword)return highlight(s,'verdict',keyword[0],last.text)
 }
}
function visual(s,program,next){
 if(s.safe&&R.catalog[s.selected?.scene]?.analysis)return s.selected
 if(!s.safe||s.role==='hold'||s.role==='turn')return null
 if(s.locked){
  if(!s.selected||s.selected.scene==='rv-h-pause')return null
  const aligned=alignCalculation(s,{...s.selected,says:clipped(s.line)})
  if(!aligned)s.caution='核对金额、增减方向、单位与结果停留时间，已保留原话'
  if(aligned?.reads&&!(aligned.scene==='rv-h-receipt'&&s.selected.resultAt!=null)){
   const asks=next&&(/毛利|差额|净额|现金差|资产负债率/.test(next.line)||['question','turn'].includes(next.role))
   if((asks||program)&&['rv-cash','rv-gross','rv-debt'].includes(aligned.scene)){
    const q=literalPair(s,aligned)
    if(!q){s.caution='原话未明确给出可核对的结果，保留真人';return}
    return q
   }
  }
  return aligned
 }
 if(program&&s.role==='question'&&!s.mark&&/^(?:那|那么|所以)?(?:这|这又)?(?:到底|究竟)?(?:是)?(?:为什么|怎么回事|怎么可能|怎么办|凭什么|然后呢|结果呢|你猜呢)$/.test(literal(s.line)))return null
 if(s.role==='question'||s.units.some(b=>b.intent==='choice'))return question(s)
 if(s.units.some(b=>b.condition&&b.values.length))return null
 return figure(s)||phrase(s)
}

function wordIndex(line,word){
 const key=word.toLowerCase().replace(/\s+/g,'')
 if(!key)return -1
 let index=line.indexOf(key)
 while(index!==-1){
  const boundary=/[a-z0-9]/.test(key[0])&&/[a-z0-9]/.test(line[index-1]||'')||
   /[a-z0-9]/.test(key.at(-1))&&/[a-z0-9]/.test(line[index+key.length]||'')
  if(!boundary)return index
  index=line.indexOf(key,index+1)
 }
 return -1
}
const assetsOf=(shot,assets)=>{
 const use=usedMedia([shot]),keys=[]
 for(const [kind,ids] of Object.entries(use))for(const key of ids){
  const file=assets?.[kind]?.[key]
  keys.push(assets?.identities?.[kind]?.get(key)??String(file?.file??file??(kind+'/'+key)).replaceAll('\\','/').toLowerCase())
 }
 return keys.length?[...new Set(keys)]:[JSON.stringify(shot.data)]
}
function choices(rules,assets){
 R.must(Array.isArray(rules)&&rules.length<=1000,'最多支持 1000 条素材规则')
 return rules.map((source,i)=>{
  const r=mediaRule(source,true)
  const stock=source[stockScope]
  if(stock){
   const ref=r.shot.data[0][0]
   r.shot.data[0][0]={...typeof ref==='string'?{image:ref}:ref,...stock.focus}
  }
  let files=assetsOf(r.shot,assets)
  // Only content-checked, non-overlapping windows may share a source.
  if(stock?.range)files=files.map(key=>key===assets?.identities?.host?key:key+'@'+stock.range.join('-'))
  return {...r,i,stock,implicit:!source.layout&&!source.shot,custom:!!source.shot,files}
 })
}
// Two independent phrases can support one composition. Never pair aliases
// of the same file, overlapping words, or an extra detail that arrives too late.
function layeredHit(s,options,memory){
 if(memory.mediaMode==='single'||s.d<3.25||!options[0]?.rule.implicit||
   /不再|不是|不含|未经|如果|或许|可能|未必|假如|不代表|不一定|而非/.test(s.line))return
 const candidates=options.filter(x=>(!x.rule.stock?.seconds||x.rule.stock.seconds>=s.d-.04)&&x.rule.implicit&&x.exact&&x.length>=2&&Number.isFinite(x.at)&&
  x.at>=s.t-.05&&x.at<=s.t+s.d-1.05&&
  !/[\d%％]|网页|官网|年报|报告|公告|声明|文件|截图|条款|表格|原文|录屏|合同|政策/.test(x.word))
 // Longest matching phrase wins over a nested alias such as 车间 / 生产车间.
 candidates.sort((a,b)=>b.length-a.length||a.at-b.at||a.rule.i-b.rule.i)
 const keep=[]
 for(const x of candidates){
  if(keep.some(y=>x.pos<y.pos+y.length&&y.pos<x.pos+x.length||
   x.rule===y.rule||x.rule.files.some(f=>y.rule.files.includes(f))))continue
  keep.push(x)
 }
 keep.sort((a,b)=>a.at-b.at)
 const chosen=[]
 for(const x of keep){
  if(!chosen.length||x.at-chosen.at(-1).at>=.94)chosen.push(x)
  if(chosen.length===(s.d>=4.55?3:2))break
 }
 if(chosen.length<2)return
 const [a,b,c]=chosen,rel=x=>round(bounded((x.at-s.t)/s.d,.006,.945))
 const both=/两边|两种|对比|一边|另一边|相比|分别|对照|一个是|另一个是/.test(s.line)
 const list=/从.{1,11}到|先.{1,14}再|然后|最后/.test(s.line)
 const timedFirst=a.at-s.t<.27
 let kind=c?list&&timedFirst?(memory.lastLayout==='rv-h-chain'?'passes':'chain'):'mosaic':
  both||memory.lastLayout==='rv-h-stack'?'flanks':'stack'
 const available=c?(list&&timedFirst?['chain','passes','mosaic']:['mosaic']):['stack','flanks']
 if(memory.profile){
  const eligible=available.filter(k=>!memory.profile.avoid.includes('rv-h-'+k))
  if(!eligible.length)return
  kind=eligible.find(k=>memory.profile.prefer.includes('rv-h-'+k)&&memory.lastLayout!=='rv-h-'+k)||
   (eligible.includes(kind)?kind:eligible[0])
 }
 const shortName=word=>/^[\u3400-\u9fffA-Za-z]{2,4}$/u.test(word)?word:''
 const tile=({rule,word})=>{
  const ref=structuredClone(rule.shot.data[0][0])
  const info=rule.stock
  // Wide tiles otherwise turn a round wafer or a small product into an
  // unrecognisable strip. Preserve its outline using the existing framing.
  if(info?.crop&&ref.image&&info.aspect<1.24&&
    ['wafer','chip','board','card','bag','cup','battery','receipt','handset','gold'].includes(info.topic))ref.fit='contain'
  return [ref,shortName(word)]
 }
 const shot={scene:'rv-h-'+kind,title:'',data:chosen.map(tile),
  cues:kind==='chain'||kind==='passes'?[rel(b),rel(c)]:[rel(a),rel(b)],says:clipped(s.line)}
 if(kind==='mosaic')shot.thirdAt=rel(c)
 R.validate(shot)
 return {asset:shot,rule:a.rule,rules:chosen.map(x=>x.rule),word:a.word,at:a.at,
  details:chosen.map(x=>({word:x.word,at:round(x.at)}))}
}
// Preserve wide context for locations, screens and groups. For a tested
// close-up, one short full frame is clearer than another small overlay.
const locations=new Set(['port','containers','ship','grid','warehouse','assembly','works','steel','solar','wind','fields','loading','driving','rail','air'])
const closeActions=new Set(['handshake','contract','receipt','packing','cashier','card','accounts','chip','espresso','brew','roast','keyboard','beans','robot','loading','notes','gold'])
function chooseMedia(s,pool,memory,index,pace){
 if(!s.safe||s.locked||s.d<1.52||!['setup','action','evidence','explain'].includes(s.role))return null
 const split=actionThenResult(s.line)
 const line=(split?.visible||s.line).toLowerCase().replace(/\s+/g,'')
 if(/\b(?:not|never)\b|不是|没有|别看|并未|还没|并非|假装|没去|没开|没发|没装|没打|未发|未装|未打|不用看|先不看|不要看/i.test(line))return null
 const options=[]
 for(const rule of pool){
  if(rule.used>=rule.max)continue
  for(const word of rule.when){
   const at=wordIndex(line,word)
   if(at<0)continue
   const recent=rule.files.some(key=>s.t-(memory.lastSeen.get(key)??-Infinity)<pace.reuse)
   if(memory.profile&&!rule.allowAdjacent&&rule.files.some(k=>memory.lastSeen.has(k)))continue
   if(!rule.allowAdjacent&&(index-memory.lastMedia===1||recent)){s.deferred='相邻插片或相同素材刚刚出现，回到讲者';continue}
   const doc=documentShot(rule.shot.scene)
   if(memory.profile&&s.role==='evidence'&&!supportsEvidence(rule,word)){
    s.deferred='缺少与原话对应的原件，普通实拍不能证明这一句'
    continue
   }
   const timed=positionOf(s.units,s.line.replace(/\s+/g,'').slice(at,at+word.replace(/\s+/g,'').length))
   if(rule.stock&&(needsOriginal(s.line)||timed==null||!rule.stock.spots.some(p=>p.word===word&&timed>=p.at-.01&&timed<p.end)))continue
   const preferred=memory.profile?.prefer.includes(rule.shot.scene)
   const kind=memory.profile?.media
   const balanced=kind==='mixed'?memory.photo>memory.movie:kind==='video'
   const tilt=memory.profile&&balanced===!!R.mediaRefs(rule.shot).length?2:0
   const score=word.length*6+(preferred?5:0)+tilt+(doc&&s.role==='evidence'?7:0)+(rule.custom?1:0)-rule.used*2-(rule.shot.scene===memory.lastLayout?1.1:0)
   options.push({rule,word,score,at:timed??s.t,exact:timed!=null,pos:at,length:word.replace(/\s+/g,'').length})
  }
 }
 options.sort((a,b)=>b.score-a.score||a.at-b.at||a.rule.i-b.rule.i)
 if(!split){const multiple=layeredHit(s,options,memory);if(multiple)return multiple}
 for(const choice of options){
  const {word,rule}=choice
  const asset=structuredClone(rule.shot)
  if(split&&(asset.scene!=='rv-h-cut'||rule.custom||asset.data.length!==1))continue
  // Untagged material can alternate between a clean cut and a held print.
  // An explicitly named layout is never silently exchanged for another.
  const crop=rule.stock?.crop
  const establishing=locations.has(rule.stock?.topic)&&s.d>=3.25&&crop?.detail>=8&&memory.movie===0&&memory.photo===0
  const close=crop?.safe&&rule.stock.seconds&&s.role!=='evidence'&&memory.lastLayout!=='rv-h-cut'&&
   (establishing||closeActions.has(rule.stock.topic)||rule.stock.aspect<.78||memory.profile?.prefer.includes('rv-h-cut'))
  const keepWide=crop&&!crop.safe
  if(!split&&rule.implicit&&!close&&(!rule.stock?.seconds||rule.stock.seconds>=s.d-.04)&&(memory.lastLayout==='rv-h-cut'||s.role==='evidence'||rule.stock?.aspect>1.15||keepWide)&&s.d>=2.62){
   asset.scene=memory.mediaMode==='single'||rule.stock?.range&&memory.lastLayout==='rv-h-float'?'rv-h-inset':'rv-h-float';delete asset.cuts;delete asset.returnAt;asset.cues=[.09,.83]
  }
  if(crop&&asset.scene==='rv-h-cut'){
   // No duplicate presenter thumbnail inside a short live cutaway.
   asset.avatar=false
   if(crop.safe)Object.assign(asset.data[0][0],crop.focus)
   else if(keepWide){
    if(split||s.d<2.15){s.deferred='竖裁会丢失画面主体，保留讲者';continue}
    asset.scene='rv-h-float';delete asset.cuts;delete asset.returnAt;asset.cues=[.09,.83]
    if(rule.stock.seconds)asset.cues[1]=round(Math.min(.83,(Math.max(.09*s.d,choice.at-s.t)+rule.stock.seconds-.45)/s.d))
   }
  }
  if(['rv-softwide','rv-browser','rv-f-screen','rv-f-orbit'].includes(asset.scene))asset.avatar??=true
  const wait=bounded(choice.at-s.t,0,s.d)
  const n=asset.data?.length??1
  if(asset.scene==='rv-h-cut'){
   if(s.d<Math.max(1.45,n*.67)){s.deferred='镜长不足以看完这组动作';continue}
   const standard=!rule.custom||!asset.cuts?.length&&asset.returnAt===.84
   if(standard){
    if(wait>s.d-1.1){s.deferred='动作落在镜尾，避免提前插片';continue}
    const lead=memory.profile?wait:Math.max(0,wait-.06)
    if(n===1&&lead>(memory.profile?0:.16))asset.cutIn=round(lead/s.d)
    const start=asset.cutIn??0
    const span=(1-start)*s.d
    const tail=span>3.2 ? .62 : 0
    asset.returnAt=round(1-tail/s.d)
    if(split){
     const t=positionOf(s.units,split.rest,count(split.visible))
     if(t==null||t-(s.t+start*s.d)<.9||s.t+s.d-t<.5)continue
     asset.returnAt=round((t-s.t)/s.d)
    }
    if(rule.stock?.seconds&&n===1){
     // Leave early instead of looping, freezing or straying past a cut.
     const finish=Math.floor((start+(rule.stock.seconds-.05)/s.d)*1000)/1000
     asset.returnAt=Math.min(asset.returnAt,finish)
     if((asset.returnAt-start)*s.d<.9)continue
    }
    if(n>1){
     const points=s.units.slice(1).map(b=>round((b.start-s.t)/s.d))
     if(points.length===n-1&&[...points,asset.returnAt].every((v,i)=>(v-(points[i-1]||0))*s.d>.6))asset.cuts=points
    }
   }
  }else if((asset.scene==='rv-h-inset'||asset.scene==='rv-h-float')&&!rule.custom&&wait>.18){
   if(wait>s.d-1.18){s.deferred='引入词太晚，等下一次匹配';continue}
   if(memory.profile&&wait/s.d>=.86){s.deferred='词位太晚，避免提前展示素材';continue}
   asset.cues=[round(memory.profile?wait/s.d:Math.min(.66,wait/s.d)),.89]
  }
  if(rule.stock?.seconds&&['rv-h-inset','rv-h-float'].includes(asset.scene)){
   const latest=asset.cues[0]+(rule.stock.seconds-.55)/s.d
   asset.cues[1]=round(Math.min(asset.cues[1],latest))
   if((asset.cues[1]-asset.cues[0])*s.d<.85)continue
  }
  if(asset.scene==='rv-h-newsroom'&&asset.cues&&wait>asset.cues[1]*s.d)asset.cues[1]=round(Math.min(.78,wait/s.d))
  if((asset.scene==='rv-h-strip'||asset.scene==='rv-h-filepair')&&s.d<2.9){s.deferred='多份材料需要更长的阅读时间';continue}
  const layers=R.compositionTypes[asset.scene]
  if(layers&&s.d<layers.min){s.deferred='镜长不足以逐份看清素材，保留讲者';continue}
  asset.says=clipped(s.line)
  return {asset,rule,word,at:choice.at,split}
 }
 return null
}
const strengths={breakeven:99,receipt:97,installments:95,prepaid:87,backlog:89,renewal:90,commission:88,coverage:90,volume:92,unit:81,rate:86,change:82,term:88,share:85,cash:88,contrast:84,verdict:67,question:41,figure:71}
function weight(s,p,hit){
 if(!p||p.scene==='rv-h-pause')return 0
 if(s.matched==='total')return 108
 if(hit?.finance)return 106
 if(p.scene==='rv-h-figure'&&p.title==='占比'&&!s.mark)return 0
 const base=p.scene==='rv-numberpair'&&p.spoken?79:strengths[p.scene.slice(5)]??(hit?44:84)
 return base+(s.replyTo?14:0)+(s.role==='answer'?11:0)+(s.mark?7:0)
}
function explanation(s,p,hit){
 if(s.skip||s.caution)return s.skip||s.caution
 if(s.matched==='drivers')return '单价和用量分别跟随原话，先不展示总额变化'
 if(s.matched==='total')return '量价变化与总额变化相符，听到变化幅度再揭晓'
 if(s.matched==='quoted')return '按原话呈现经过，等说到选择或进展再揭晓'
 if(s.matched&&p?.surface==='type')return '输入和结论均已核对，按原话逐项揭晓'
 if(hit?.finance)return '按已核对的原话位置展示输入与结论'
 if(s.mark==='hold')return '按提示只留真人和原声'
 if(s.role==='turn')return '停下图解，留出转折和表情'
 if(!s.safe)return '有转写疑点、否定或跨句限制，保留完整原话'
 if(hit?.split)return '只在“'+hit.word+'”这一段切实拍，后半句回到讲者'
 if(hit?.details)return hit.details.map(x=>x.word).join('、')+'按原话逐项入画'
 if(hit)return '听到“'+hit.word+'”时配入已匹配的素材'
 if(p?.scene==='rv-h-contrast')return '原话明确区分两个概念，分拍呈现'
 if(p?.scene==='rv-numberpair')return '两项各自跟随口播出现，保留标签和单位，不推算差额'
 if(p?.scene==='rv-h-question')return '提问与答案分开，先不透露结果'
 if(p?.scene==='rv-h-figure')return '只强调原话中的数字和单位'
 if(p?.scene==='rv-h-verdict')return '等讲者说到重点才出字'
 if(s.caution)return s.caution
 if(s.locked&&(!p||p.scene==='rv-h-pause'))return '计算条件需复听，保留原话'
 if(p&&p.scene!=='rv-h-pause')return '数字同组展示，口径和条件随原话保留'
 if(s.deferred)return s.deferred
 if(s.role==='action'||s.role==='evidence')return '缺少可用的对应素材，保留讲者'
 if(s.role==='question')return '让讲者自己提出问题'
 if(s.role==='answer')return '回到讲者听答案'
 if(numeric.test(s.line))return '上下文或阅读时间不足，只保留原话'
 if(s.role==='close')return '末句留给讲者'
 return '保留原景和讲话节奏'
}
function limitDecorations(rows,pace){
 let run=0,previous='',lastWord=''
 const recent=new Map()
 for(const [i,row] of rows.entries()){
  const {s,p}=row
  if(!p||p.scene==='rv-h-pause'||row.hit){previous='';run=0;lastWord='';continue}
  const identity=JSON.stringify([p.scene,p.scene==='rv-h-verdict'?'':p.title,p.data,p.unit])
  const sameContent=s.t-(recent.get(identity)??-Infinity)<18
  const soft=['rv-h-figure','rv-h-question','rv-h-verdict'].includes(p.scene)
  const repeated=p.scene===previous&&(soft||lastWord===p.title&&p.scene==='rv-h-contrast')
  const next=rows[i+1]
  if(!s.mark&&(sameContent||repeated||soft&&(run>=pace.leave||next?.s.locked&&s.d<2.35&&run))){
   row.p=null
   row.note=sameContent?'刚强调过同一内容，保留原声':repeated?'相邻同类图解过密，回到讲者':'为后续信息留出阅读间隔'
   previous='';run=0;lastWord=''
   continue
  }
  recent.set(identity,s.t)
  run++;previous=p.scene;lastWord=p.title
 }
}
export function direct(time,direction,{doubt=[],warnings=[],profile=null,rules=[],assets={},reserve=null}={}){
 const program=direction.profile
 const pool=choices(rules,assets).filter(q=>!program||q.custom||program.media!=='none'&&!program.avoid.includes(q.shot.scene))
 if(program&&assets.identities?.host){
  for(const q of pool)if(q.files.includes(assets.identities.host))q.max=0
  if(pool.some(q=>q.max===0))warnings.push('已略过与主片内容相同的候选插片。')
 }
 const originals=pool.filter(q=>q.custom&&['rv-h-newsroom','rv-h-headlines','rv-h-quote','rv-h-tear'].includes(q.shot.scene))
 const readTogether=new Set()
 if(originals.length)for(const b of time.beats){
  if(originals.some(q=>q.when.some(word=>wordIndex(b.text.toLowerCase().replace(/\s+/g,''),word)>=0)))readTogether.add(b.id)
 }
 const pace=paces[direction.pace],passages=readStory(time,direction,doubt,warnings,profile,readTogether,reserve)
 const brief=program?briefFor(passages,direction.topic):null
 if(program&&direction.focus)for(const s of passages)s.focus=s.units.some(u=>u.id===direction.focus)
 const seeds=passages.map((s,i)=>({s,p:visual(s,program,passages[i+1])}))
 const planned=planMedia(seeds,pool,program,direction.mediaMode,(s,p,available,memory,i)=>
  p?financialMedia(s,p,available,memory,program):chooseMedia(s,available,memory,i,pace))
 const rows=planned.map(({s,p,hit,alternatives,deferred},i)=>{
  const attached=R.catalog[p?.scene]?.analysis
  if(deferred)s.deferred=deferred
  if(!p&&!hit&&s.safe&&!s.locked&&!['hold','turn','question','evidence','action'].includes(s.role))p=spokenDetail(s)
  const mismatch=pairProblem(s,p)
  if(mismatch){s.caution=mismatch;p=null}
  const selected=hit?.asset||p
  if(program?.avoid.includes(selected?.scene)&&!hit?.rule?.custom&&(!attached||s.matched)){
   p=null;hit=null;s.skip='按栏目偏好保留讲者'
  }
  if(s.caution)warnings.push('第 '+(i+1)+' 镜 '+s.caution)
  if(hit)p=hit.asset
  const note=explanation(s,p,hit)
  return {s,p,hit,alternatives,note:alternatives&&!hit&&p?note+'，'+deferred:note}
 })
 limitDecorations(rows,pace)
 const insertions=[],shots=[],log=[],captionBreaks={}
 let best=0,hero=null,lastPush=-Infinity
 for(const [i,row] of rows.entries()){
  const {s,hit}=row,p=row.p??quiet(s)
  const b=s.units[0]
  if(b.offset)(captionBreaks[b.id]??=[]).push([b.offset,s.t])
  for(const [id,offset,clock] of s.splits||[])(captionBreaks[id]??=[]).push([offset,clock])
  if(hit?.split&&s.units.length===1){
   const offset=b.text.lastIndexOf(hit.split.rest)
   if(offset>0)(captionBreaks[b.id]??=[]).push([b.offset+offset,round(s.t+p.returnAt*s.d)])
  }
  delete p.hero
  if(i)p.start=s.t
  if(program?.push!==false&&p.scene==='rv-h-pause'&&['turn','question'].includes(s.role)&&s.safe&&s.d>=1.15&&s.d<=6.5&&s.t-lastPush>6){
   p.push=s.role==='turn' ? .058 : .035
   lastPush=s.t
  }
  if(p.reads)row.note='各项数字按口播顺序出现，最后揭晓结果'
  const score=priority(s,p,weight(s,p,hit),brief)
  if(score>best){best=score;hero=i}
  if(hit)insertions.push({n:i+1,word:hit.word,...(hit.details?{items:hit.details}:{}),scene:p.scene,clips:R.mediaRefs(p).map(x=>x.clip)})
  shots.push(p)
  const needsReview=!s.skip&&(!s.safe||!!s.caution||s.locked&&(!s.selected||s.selected.scene==='rv-h-pause'))
  const effect=p.push?'推近':hit&&!hit.finance?'配图视频':p.scene==='rv-h-pause'?'原景':'图解'
  let advice=p.scene==='rv-h-pause'?suggestion(s):p.scene==='rv-h-figure'&&p.title==='占比'?'核对群体、分母和口播依据，修辞性数字可用 hold 保留真人':null
  const holdSeconds=program&&R.catalog[p.scene]?.analysis?round((1-p.thirdAt)*s.d):null
  if(holdSeconds!==null&&holdSeconds<.82)advice='结论停留 '+holdSeconds.toFixed(2)+' 秒，已缩短入场动画，复核是否看清'
  if(program&&!hit&&s.role==='evidence'&&s.safe&&!s.locked&&!p.push&&p.scene==='rv-h-pause')advice='按原话补对应原件，核对日期、主体和原文位置'
  const paired=['rv-numberpair','rv-h-contrast'].includes(p.scene)
  const lettered=paired||['rv-h-figure','rv-h-question','rv-h-verdict'].includes(p.scene)
  const onsets=p.spoken&&lettered&&p.cues?.every(Number.isFinite)?p.cues.slice(0,paired?2:1).map(t=>round(s.t+t*s.d)):null
  log.push({n:i+1,from:s.t,to:round(s.t+s.d),scene:p.scene,role:s.role,label:roles[s.role],view:effect,
   sentences:s.units.map(b=>sentenceLog(b,roles)),...(advice?{advice}:{}),...(row.alternatives?{alternatives:row.alternatives}:{}),
   ...(onsets?{onsets}:{}),...(holdSeconds!==null?{holdSeconds}:{}),
   ...(['total','drivers'].includes(s.matched)?{comparison:s.matched}:{}),
   ...(R.catalog[p.scene]?.analysis?{reads:[...p.cues,...(p.factAt!=null?[p.factAt]:[])].map(k=>round(s.t+k*s.d)),resultAt:round(s.t+p.thirdAt*s.d),calculation:s.matched||'specified'}:{}),
   beatIds:[...new Set(s.units.map(b=>b.id))],text:s.line,reason:row.note,rate:s.rate,rest:s.gap,acoustic:s.byVoice,
   ...(p.reads?{reads:p.reads.slice(0,-1).map(k=>round(s.t+k*s.d)),resultAt:round(s.t+p.reads.at(-1)*s.d)}:{}),
   ...(s.mark?{marked:true}:{}),...(s.replyTo?{replyTo:s.replyTo}:{}),
   ...(hit?{match:{word:hit.word,at:round(hit.at),...(hit.details?{items:hit.details}:{}),...(p.scene==='rv-h-cut'?{from:round(s.t+(p.cutIn??0)*s.d),to:round(s.t+(typeof p.returnAt==='number'?p.returnAt:1)*s.d)}:{})}}:{}),...(needsReview?{review:true}:{})})
 }
 if(hero!=null){
  shots[hero].hero=true
  log[hero].hero=true
 }
 if(pool.length&&!insertions.length)warnings.push('没有能安全匹配的素材位置，已保留讲者或原有图解。')
 const revisit=log.filter(r=>r.advice).map(r=>r.n)
 if(revisit.length&&log.every(r=>r.scene==='rv-h-pause'))
  warnings.push('全片只有真人原景或推近，建议复核第 '+revisit.slice(0,6).join('、')+' 镜'+(revisit.length>6?'等':'')+'，查看逐句分析后决定是否补图。')
 const stats={pace:direction.pace,acoustic:!!profile,pauses:profile?.pauseCount??0,
  beats:time.beats.length,fragments:passages.reduce((n,s)=>n+s.units.length,0),revisit,
  hero:hero==null?null:hero+1,marked:direction.marks.size,shots:shots.length,
  camera:log.filter(r=>['原景','推近'].includes(r.view)).length,media:insertions.length,
  graphics:log.filter(r=>r.view==='图解').length,illustrated:log.filter(r=>r.view==='图解'&&r.match).length,review:log.filter(r=>r.review).map(r=>r.n)}
 const story=program?{...arc(log,shots),...connect(log,brief,direction.focus)}:null
 if(story?.brief.requested&&!story.brief.applied)warnings.push('指定的重点字幕 @'+direction.focus+' 没有合适画面，保留原镜。')
 return {shots,insertions,captionBreaks,direction:{stats,log,...(story?{story}:{})}}
}
