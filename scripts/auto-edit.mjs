// Deterministic presenter-first selection. Director annotations can ask for
// a role on a caption; all displayed claims still come from the transcript.
import {R} from './components.mjs'
import {stockScope,needsOriginal} from './stock-brief.mjs'
import {mediaRule,usedMedia} from './materials.mjs'
import {alignCalculation} from './spoken.mjs'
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
 if(s.d<2.18)return null
 const line=literal(s.line)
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

function visual(s){
 if(!s.safe||s.role==='hold'||s.role==='turn')return null
 if(s.locked){
  if(!s.selected||s.selected.scene==='rv-h-pause')return null
  const aligned=alignCalculation(s,{...s.selected,says:clipped(s.line)})
  if(!aligned)s.caution='核对金额、增减方向、单位与结果停留时间，已保留原话'
  return aligned
 }
 if(s.role==='question')return question(s)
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
  keys.push(String(file?.file??file??(kind+'/'+key)).replaceAll('\\','/').toLowerCase())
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
  return {...r,i,stock,implicit:!source.layout&&!source.shot,custom:!!source.shot,files:assetsOf(r.shot,assets)}
 })
}
// Two independent phrases can support one composition. Never pair aliases
// of the same file, overlapping words, or an extra detail that arrives too late.
function layeredHit(s,options,memory){
 if(memory.mediaMode==='single'||s.d<3.25||!options[0]?.rule.implicit||
   /不再|不是|不含|未经|如果|或许|可能|未必|假如|不代表|不一定|而非/.test(s.line))return
 const candidates=options.filter(x=>x.rule.implicit&&x.exact&&x.length>=2&&Number.isFinite(x.at)&&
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
 const kind=c?list&&timedFirst?(memory.lastLayout==='rv-h-chain'?'passes':'chain'):'mosaic':
  both||memory.lastLayout==='rv-h-stack'?'flanks':'stack'
 const shortName=word=>/^[\u3400-\u9fffA-Za-z]{2,4}$/u.test(word)?word:''
 const shot={scene:'rv-h-'+kind,title:'',data:chosen.map(x=>[structuredClone(x.rule.shot.data[0][0]),shortName(x.word)]),
  cues:kind==='chain'||kind==='passes'?[rel(b),rel(c)]:[rel(a),rel(b)],says:clipped(s.line)}
 if(kind==='mosaic')shot.thirdAt=rel(c)
 R.validate(shot)
 return {asset:shot,rule:a.rule,rules:chosen.map(x=>x.rule),word:a.word,at:a.at,
  details:chosen.map(x=>({word:x.word,at:round(x.at)}))}
}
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
   if(!rule.allowAdjacent&&(index-memory.lastMedia===1||recent)){s.deferred='相邻插片或相同素材刚刚出现，回到讲者';continue}
   const doc=/quote|browser|doc|brief|pagepan|record/.test(rule.shot.scene)
   const timed=positionOf(s.units,s.line.replace(/\s+/g,'').slice(at,at+word.replace(/\s+/g,'').length))
   if(rule.stock&&(needsOriginal(s.line)||timed==null||!rule.stock.spots.some(p=>p.word===word&&timed>=p.at-.01&&timed<p.end)))continue
   const score=word.length*6+(doc&&s.role==='evidence'?7:0)+(rule.custom?1:0)-rule.used*2-(rule.shot.scene===memory.lastLayout?1.1:0)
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
  if(!split&&rule.implicit&&(memory.lastLayout==='rv-h-cut'||s.role==='evidence'||rule.stock?.aspect>1.15)&&s.d>=2.62){
   asset.scene=memory.mediaMode==='single'?'rv-h-inset':'rv-h-float';delete asset.cuts;delete asset.returnAt;asset.cues=[.09,.83]
  }
  if(['rv-softwide','rv-browser','rv-f-screen','rv-f-orbit'].includes(asset.scene))asset.avatar??=true
  const wait=bounded(choice.at-s.t,0,s.d)
  const n=asset.data?.length??1
  if(asset.scene==='rv-h-cut'){
   if(s.d<Math.max(1.45,n*.67)){s.deferred='镜长不足以看完这组动作';continue}
   const standard=!rule.custom||!asset.cuts?.length&&asset.returnAt===.84
   if(standard){
    if(wait>s.d-1.1){s.deferred='动作落在镜尾，避免提前插片';continue}
    const lead=Math.max(0,wait-.06)
    if(n===1&&lead>.16)asset.cutIn=round(lead/s.d)
    const start=asset.cutIn??0
    const span=(1-start)*s.d
    const tail=span>3.2 ? .62 : 0
    asset.returnAt=round(1-tail/s.d)
    if(split){
     const t=positionOf(s.units,split.rest,count(split.visible))
     if(t==null||t-(s.t+start*s.d)<.9||s.t+s.d-t<.5)continue
     asset.returnAt=round((t-s.t)/s.d)
    }
    if(n>1){
     const points=s.units.slice(1).map(b=>round((b.start-s.t)/s.d))
     if(points.length===n-1&&[...points,asset.returnAt].every((v,i)=>(v-(points[i-1]||0))*s.d>.6))asset.cuts=points
    }
   }
  }else if((asset.scene==='rv-h-inset'||asset.scene==='rv-h-float')&&!rule.custom&&wait>.18){
   if(wait>s.d-1.18){s.deferred='引入词太晚，等下一次匹配';continue}
   asset.cues=[round(Math.min(.66,wait/s.d)),.89]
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
 const type=p.scene.slice(5)
 return (strengths[type]??(hit?44:84))+(s.replyTo?14:0)+(s.role==='answer'?11:0)+(s.mark?7:0)
}
function explanation(s,p,hit){
 if(s.mark==='hold')return '按提示只留真人和原声'
 if(s.role==='turn')return '停下图解，留出转折和表情'
 if(!s.safe)return '有转写疑点、否定或跨句限制，保留完整原话'
 if(hit?.split)return '只在“'+hit.word+'”这一段切实拍，后半句回到讲者'
 if(hit?.details)return hit.details.map(x=>x.word).join('、')+'按原话逐项入画'
 if(hit)return '听到“'+hit.word+'”时配入已匹配的素材'
 if(p?.scene==='rv-h-contrast')return '原话明确区分两个概念，分拍呈现'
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
  const identity=JSON.stringify([p.scene,p.title,p.data,p.unit])
  const sameContent=s.t-(recent.get(identity)??-Infinity)<18
  const soft=['rv-h-figure','rv-h-question','rv-h-verdict'].includes(p.scene)
  const repeated=p.scene===previous&&(soft||lastWord===p.title&&p.scene==='rv-h-contrast')
  const next=rows[i+1]
  if(!s.mark&&(sameContent||repeated||soft&&(run>=pace.leave||next?.s.locked&&s.d<2.35&&run))){
   row.p=null
   row.note=sameContent?'刚讲过同一组数据，保留原声':repeated?'相邻同类图解过密，回到讲者':'为后续信息留出阅读间隔'
   previous='';run=0;lastWord=''
   continue
  }
  recent.set(identity,s.t)
  run++;previous=p.scene;lastWord=p.title
 }
}
export function direct(time,direction,{doubt=[],warnings=[],profile=null,rules=[],assets={}}={}){
 const pool=choices(rules,assets)
 const originals=pool.filter(q=>q.custom&&['rv-h-newsroom','rv-h-headlines','rv-h-quote','rv-h-tear'].includes(q.shot.scene))
 const readTogether=new Set()
 if(originals.length)for(const b of time.beats){
  if(originals.some(q=>q.when.some(word=>wordIndex(b.text.toLowerCase().replace(/\s+/g,''),word)>=0)))readTogether.add(b.id)
 }
 const pace=paces[direction.pace],passages=readStory(time,direction,doubt,warnings,profile,readTogether)
 const memory={mediaMode:direction.mediaMode,lastMedia:-2,lastLayout:'',lastSeen:new Map()}
 const rows=passages.map((s,i)=>{
  let p=visual(s)
  const hit=p?null:chooseMedia(s,pool,memory,i,pace)
  if(hit){
   p=hit.asset
   memory.lastMedia=i;memory.lastLayout=p.scene
   for(const rule of hit.rules||[hit.rule]){
    rule.used++
    for(const key of rule.files)memory.lastSeen.set(key,s.t+s.d)
   }
  }
  return {s,p,hit,note:explanation(s,p,hit)}
 })
 limitDecorations(rows,pace)
 const insertions=[],shots=[],log=[],captionBreaks={}
 let best=0,hero=null,lastPush=-Infinity
 for(const [i,row] of rows.entries()){
  const {s,hit}=row,p=row.p??quiet(s)
  const b=s.units[0]
  if(b.offset)(captionBreaks[b.id]??=[]).push([b.offset,s.t])
  if(hit?.split&&s.units.length===1){
   const offset=b.text.lastIndexOf(hit.split.rest)
   if(offset>0)(captionBreaks[b.id]??=[]).push([b.offset+offset,round(s.t+p.returnAt*s.d)])
  }
  delete p.hero
  if(i)p.start=s.t
  if(p.scene==='rv-h-pause'&&['turn','question'].includes(s.role)&&s.safe&&s.d>=1.15&&s.d<=6.5&&s.t-lastPush>6){
   p.push=s.role==='turn' ? .058 : .035
   lastPush=s.t
  }
  if(p.reads)row.note='各项数字按口播顺序出现，最后揭晓结果'
  const score=weight(s,p,hit)
  if(score>best){best=score;hero=i}
  if(hit)insertions.push({n:i+1,word:hit.word,...(hit.details?{items:hit.details}:{}),scene:p.scene,clips:R.mediaRefs(p).map(x=>x.clip)})
  shots.push(p)
  const needsReview=!s.safe||!!s.caution||s.locked&&(!s.selected||s.selected.scene==='rv-h-pause')
  const effect=p.push?'推近':hit?'配图视频':p.scene==='rv-h-pause'?'原景':'图解'
  log.push({n:i+1,from:s.t,to:round(s.t+s.d),scene:p.scene,role:s.role,label:roles[s.role],view:effect,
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
 const stats={pace:direction.pace,acoustic:!!profile,pauses:profile?.pauseCount??0,
  hero:hero==null?null:hero+1,marked:direction.marks.size,shots:shots.length,
  camera:log.filter(r=>['原景','推近'].includes(r.view)).length,media:insertions.length,
  graphics:log.filter(r=>r.view==='图解').length,review:log.filter(r=>r.review).map(r=>r.n)}
 return {shots,insertions,captionBreaks,direction:{stats,log}}
}
