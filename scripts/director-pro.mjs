// Professional presenter mode. A pair of field names is a search hint,
// never enough to infer a price, a company, a currency or an outcome.
import {R} from './components.mjs'
import {parseReading,applyReading,attachReading,readingCandidates,changesConclusion} from './analysis-fit.mjs'
import {drivers} from './drivers.mjs'
import {amount} from './intent.mjs'
import {round,positionOf,caution} from './story.mjs'

const {must}=R
const compact=s=>s.replace(/\s+/gu,'')
const choices=Object.entries(R.catalog).filter(([,d])=>d.analysis?.inputs.every(f=>!['d','t'].includes(f.kind)))
const starters=new Map()
for(const [scene,d] of choices){
 const head=d.analysis.inputs[0].name[0]
 if(!starters.has(head))starters.set(head,[])
 starters.get(head).push(scene)
}
const defaults={schema:'director/1',theme:'gold',sound:'off',pace:'balanced',footer:'studio',media:'mixed',push:true,avoid:[],prefer:[]}
export function preferences(user={}){
 must(user&&typeof user==='object'&&!Array.isArray(user),'profile 需要栏目对象或本地 JSON')
 must(Object.keys(user).every(k=>Object.hasOwn(defaults,k)||k==='brand'),'栏目配置含未知字段')
 const p={...defaults,...user}
 must(p.schema==='director/1','栏目配置请使用 director/1')
 must(['gold','blue','jade'].includes(p.theme)&&['off','smart','auto'].includes(p.sound)&&
  ['balanced','brisk','calm'].includes(p.pace),'请检查栏目配色、节奏和声音设置')
 must(['source','studio'].includes(p.footer)&&['mixed','photo','video','none'].includes(p.media),'footer 选 studio 或 source，media 选 mixed、photo、video 或 none')
 must(typeof p.push==='boolean','push 只接受布尔值')
 if(p.brand!=null)R.plain(p.brand,25,true)
 for(const list of [p.avoid,p.prefer]){
  must(Array.isArray(list)&&list.length<=400&&list.every(k=>typeof k==='string'&&Object.hasOwn(R.catalog,k)),'偏好列表需要已注册的 rv- 组件编号')
  must(new Set(list).size===list.length,'请移除偏好中的重复编号')
 }
 must(!p.avoid.includes('rv-h-pause')&&!p.avoid.some(k=>p.prefer.includes(k)),'需要保留真人备用镜头，偏好与排除不能冲突')
 return p
}
export function program(job,user){
 const automaticHost=job.video&&!job.shots&&!job.format&&!job.recipe&&job.speakerFirst!==false&&job.direction?.pace!=='classic'
 const brief=job.direction?.topic!==undefined||job.direction?.focus!==undefined
 must(!brief||job.director!=='standard','topic 和 focus 需要专业导演')
 const pro=job.director==='pro'||job.profile!=null||brief||job.director==null&&automaticHost
 if(!pro)return null
 must(job.director!=='standard','standard 不加载栏目偏好')
 const prefs=preferences(user)
 job.director='pro'
 job.sound??=prefs.sound
 job.theme??=prefs.theme
 job.brand??=prefs.brand
 if(!job.shots&&!job.format&&!job.recipe){
  must(job.direction?.pace!=='classic'&&job.speakerFirst!==false,'专业导演使用真人编排，传统任务选 standard')
  job.direction={...job.direction,pace:job.direction?.pace??prefs.pace}
 }
 return {...prefs,theme:job.theme,sound:job.sound,pace:job.direction?.pace??prefs.pace,...job.brand!==undefined?{brand:job.brand}:{}}
}

// Conversational variants have a closed list of units and full-line matches.
// Preserve the spelling and scale heard in the recording.
const N='([0-9]+(?:,[0-9]{3})*(?:[.][0-9]+)?|[零一二两三四五六七八九十百千点]+)'
const forms=[
 ['tech-cluster','^@组机架[，,]?每架@台[，,]?每台@张卡[，,]?(?:一共|合计|共)@张卡$'],
 ['tech-gpu','^@张卡(?:一起跑|同时运行)[，,]?每张(?:跑|工作)@个?小时[，,]?(?:合计|共)@卡时$'],
 ['tech-rental','^@卡时[，,]?每卡时@元[，,]?(?:租金合计|合计租金|租卡账单)@元$'],
 ['deal-stake','^这@(亿|万元|亿元|元|万)新钱[，,]?放进投后@\\2里[，,]?新股东持股@[%％]$'],
 ['market-pe','^和这@(亿|万元|亿元|元|万)相比[，,]?滚动归母利润@\\2[，,]?(?:滚动)?市盈率@倍$']
].map(([k,x])=>['rv-h-'+k,new RegExp(x.replaceAll('@',N),'du')])
function idiom(src){
 for(const [scene,pattern] of forms){
  const m=pattern.exec(src.replace(/[，,。！!]+$/u,''))
  if(!m)continue
  const scale=m[2]&&/^(亿|万元|亿元|元|万)$/.test(m[2])
  const keys=m.slice(1).map((_,j)=>j+1).filter(k=>!scale||k!==2)
  const values=keys.map(k=>amount(m[k])),points=keys.map(k=>m.indices[k][0])
  if(!values.every(Number.isFinite))continue
  return {scene,read:{unit:scale?m[2]:'',answer:values.pop(),values,points,spoken:[...points]}}
 }
}
// Qualitative frames quote complete clauses. Never infer a calendar year
// from a relative date, or pick the winning alternative from its order.
const lines=[
 ['choice',/^((?:再|先|选择|继续|新建|扩建|购买|扩大|加大|开设|增加|减少|自建|投向)[\p{L}]{2,6})[，,、]((?:再|先|选择|继续|新建|扩建|购买|扩大|加大|开设|增加|减少|自建|投向)[\p{L}]{2,6})[，,。](?:她|他|他们|公司|团队|最终|最后){0,3}选择?了(前者|后者)$/du],
 ['incident',/^([\p{L}\d]{1,4}(?:答应交付|承诺交付|宣布投产|计划交货))[，,]([\p{L}\d]{1,5}(?:才完成|完成交付|才交货|才投产))[，,]((?:晚了|延期|推迟|提前)[零一二三四五六七八九十百两\d]{1,5}天)$/du],
 ['incident',/^先(?:是)?([\p{L}]{2,8})[，,]随后([\p{L}]{2,8})[，,](?:现在|目前|最后)([\p{L}]{2,11})$/du],
 ['path',/^第一站(?:是)?([\p{L}]{2,8})[，,]第二站(?:是)?([\p{L}]{2,8})[，,]第三站(?:是)?([\p{L}]{2,8})$/du],
 ['proof',/^原计划([\p{L}]{2,8})[，,]实际(?:上)?([\p{L}]{2,8})[，,]仍需([\p{L}]{2,10})$/du],
 ['pivot',/^从前([\p{L}]{2,8})[，,]后来([\p{L}]{2,8})[，,]转折点是([\p{L}]{2,11})$/du]
]
function storyReading(src){
 for(const [id,pattern] of lines){
  const m=pattern.exec(src.replace(/[。！!]$/u,''))
  if(!m||m[1]===m[2])continue
  const points=m.indices.slice(1).map(x=>x[0]),spoken=[...points]
  if(id==='incident'&&/天$/.test(m[3]))spoken[2]+=2
  const values=[m[1],m[2],id==='choice'?(m[3]==='前者'?1:2):m[3]]
  return {scene:'rv-h-story-'+id,read:{values,points,spoken,quoted:true}}
 }
}
const special=/^(?:营收|净利|出口额|实付额|股价|经营现金流|总市值|本期营收|本期营业收入)/
function detect(text,strict){
 const src=compact(text)
 if(/[?？]|假定|假如|如果|并非|曾经|传闻|不是|未必|不一定|可能|据说|大概|接近|少于|多于|超过|约为|左右|预计|只是|按理|测算|预估/.test(src))return
 const pool=strict?readingCandidates(src):['rv-h-report-gross']
 for(const scene of pool){
  const read=parseReading(scene,src,true,strict)
  if(read)return {scene,read}
 }
 if(!strict)return
 return idiom(src)||storyReading(src)
}
const noMedia=scene=>Array(R.catalog[scene].composition.slots).fill(null)
const review=(end,note)=>({end,protected:true,concern:note})
const timeout=(k,units,duration)=>units[k]?.cut??duration
const overlaps=(map,lo,hi)=>[...map].some(([i,b])=>i<hi&&b.end>lo)
const safeUnit=u=>!u.risk&&!u.unsure&&!u.condition&&(!u.mark||u.mark==='number')&&!['hold','turn','question'].includes(u.role)
// Bind only an unambiguous, contiguous record. Explicit user choices take
// priority, including hold, a marked phrase and a fixed finance request.
export function reserveReadings(units,duration,prior,profile){
 const selected=new Map()
 for(let lo=0;lo<units.length;lo++){
  const first=units[lo],t=first.cut
  if(!safeUnit(first)||overlaps(prior,lo,lo+1))continue
  if(profile&&lo+2<units.length&&units.slice(lo,lo+3).every(safeUnit)&&!overlaps(prior,lo,lo+3)){
   const change=drivers(units,lo,duration,profile.avoid)
   if(change){
    const end=lo+3
    if(changesConclusion(units[end]))selected.set(lo,review(end,'下一句可能改变结论，先听完整上下文'))
    else if(change.concern||change.skip)selected.set(lo,{...change,end,protected:true})
    else{
     selected.set(lo,{end:lo+2,shot:change.pair,matched:'drivers',protected:true})
     selected.set(lo+2,{end,shot:change.result,matched:'total',protected:true})
    }
    lo=end-1
    continue
   }
  }
  const opening=compact(first.text)
  if(!profile&&!starters.has(opening[0])&&!special.test(opening)&&!/^[\d零一二两三四五六七八九十百千这和]/u.test(opening))continue
  let text=''
  for(let end=lo+1;end<=Math.min(lo+8,units.length);end++){
   const u=units[end-1],span=round(timeout(end,units,duration)-t)
   if(!safeUnit(u)||end>lo+1&&u.start-units[end-2].end>.68||overlaps(prior,lo,end))break
   text+=u.text
   if(text.length>116||span>16)break
   const found=detect(text,!!profile)
   if(!found)continue
   const {scene,read}=found,d=R.catalog[scene]
   let block
   if(profile?.avoid.includes(scene))block={end,protected:true,skip:'本栏目已排除此组件'}
   else if(changesConclusion(units[end]))block=review(end,'下一句可能改变结论，先听完整上下文')
   else if(caution(text.replaceAll('出货上限','出货能力')))block=review(end,'有条件或近似语，保留原话')
   else if(span<Math.min(3.1,d.composition.min))block=review(end,'数字间隔过短，保留原话')
   else{
    try{
     const p=read.quoted?{scene,title:'',data:[[...noMedia(scene),...read.values]],surface:'type'}:
      applyReading(scene,read,noMedia(scene),{surface:'type'})
     const cues=attachReading(p,units.slice(lo,end),t,span,read.points,read.spoken)
     block={end,protected:true,...cues,matched:read.quoted?'quoted':'checked'}
    }catch(e){
     block=review(end,'请回听并核对'+d.label+'。'+e.message)
    }
   }
   selected.set(lo,block)
   lo=end-1
   break
  }
 }
 return selected
}

// Restrict older derived charts to literal statements. In particular a
// question about profit must never be answered by the preceding cost shot.
export function literalPair(s,shot){
 const id=shot.scene
 const labels={
  'rv-gross':['收入与成本','营业收入','营业成本'],'rv-cash':['利润和现金','净利润','经营现金流'],
  'rv-debt':['资产与负债','总资产','总负债']
 }[id]
 if(!labels||!shot.reads)return
 const [x,y]=shot.data[0]
 const texts=[x,y].map(n=>R.fmt(n)+(shot.unit||''))
 if(texts.some(t=>t.length>10))return
 const p={scene:'rv-numberpair',title:labels[0],data:texts.map((v,k)=>[labels[k+1],v]),spoken:true,cues:shot.reads.slice(0,2),says:shot.says}
 try{R.validate(p);return p}catch{}
}
export function pairProblem(s,shot){
 if(shot?.scene!=='rv-numberpair')return
 const [,right]=shot.data
 const n=/^连续(\d+)个?[天周月年](?:总共|合计|累计|总计)$/.exec(right[0])
 if(!n)return
 const values=shot.data.map(([,x])=>amount(x.replace(/(?:个?亿|万|(?:万|亿)?(?:元|美元|块钱?|件|单|份|杯))$/u,'')))
 if(values.every(Number.isFinite)&&Math.abs(values[0]*Number(n[1])-values[1])>1e-7)
  return '单期金额、期数与合计不一致，未替口播改数'
}
export function financialMedia(s,p,pool,memory,profile){
 if(!s.matched||p.surface!=='type'||profile?.media==='none'||!profile||!pool.length)return
 const d=R.catalog[p.scene],slots=d.composition.slots
 if(s.d<d.composition.min||slots>1&&memory.mediaMode==='single')return
 const chosen=[],used=new Set(),src=compact(s.line).toLowerCase()
 const times=R.analysisBeats({...p,surface:'auto'},R.compositionCues(p)).mediaAt
 for(let i=0;i<slots;i++){
  const earliest=i?chosen[i-1].show+.01:s.t-.2
  const due=times[i]*s.d+s.t,limit=(times[i+1]??p.thirdAt)*s.d+s.t
  // An amount may precede the noun it describes. Wait for that noun
  // without moving the amount, or borrowing a noun from the next clause.
  const latest=Math.min(limit-.38,s.t+s.d-1.05)
  const matches=[]
  for(const r of pool){
   if(!r.implicit||r.stock||r.used>=r.max||r.files.some(f=>used.has(f)||!r.allowAdjacent&&memory.lastSeen.has(f)))continue
   const item=r.shot.data[0][0],movie=!!item?.clip
   const pref=profile.media==='mixed'?(chosen.length?!chosen.at(-1).movie:memory.photo>memory.movie):profile.media==='video'
   for(const word of r.when){
    const k=compact(word).toLowerCase(),offset=src.indexOf(k)
    if(offset<0||k.length<2||/[\d%％]/.test(k)||offset!==src.lastIndexOf(k))continue
    const at=positionOf(s.units,compact(s.line).slice(offset,offset+k.length),offset)
    if(at==null||at<earliest||at>latest)continue
    if(at>due+.001){
     const clause=src.slice(0,offset).split(/[，。；,;]/u).at(-1)
     if(!/(?:减去|减掉|扣掉|扣除)[^，。；,;]{1,16}$/.test(clause))continue
    }
    matches.push({rule:r,word,at,show:Math.max(at,due),movie,item,score:k.length+(pref===movie?1:0)})
   }
  }
  const best=matches.sort((a,b)=>b.score-a.score||a.rule.i-b.rule.i)[0]
  if(!best)return
  chosen.push(best)
  for(const name of best.rule.files)used.add(name)
 }
 const asset={...p,surface:'auto',data:[[...chosen.map(q=>structuredClone(q.item)),...p.data[0].slice(slots)]]}
 const mediaCues=chosen.map((q,i)=>Math.max(times[i],round((q.show-s.t)/s.d)))
 if(mediaCues.some((t,i)=>t>times[i]))asset.mediaCues=mediaCues
 R.validate(asset)
 return {asset,rules:chosen.map(q=>q.rule),finance:true,word:chosen[0].word,at:chosen[0].at,details:chosen.map(q=>({word:q.word,at:round(q.at),show:round(q.show)}))}
}

export function arc(log,shots){
 const sections=[],follow=[],seen=new Map()
 for(const r of log){
  const shot=shots[r.n-1],d=R.catalog[r.scene]
  const kind=r.marked&&r.role==='hold'?'留白':r.review?'核对':r.role==='question'?'提问':r.role==='turn'?'转折':
   d?.analysis?'拆解':r.role==='evidence'?'原件':r.match?'现场':r.role==='close'?'收束':r.hero?'回答':r.view==='图解'?'解释':'讲者'
  r.purpose=kind
  const previous=sections.at(-1)
  if(previous&&previous.purpose===kind&&r.to-previous.from<15){previous.to=r.to;previous.last=r.n}
  else sections.push({purpose:kind,first:r.n,last:r.n,from:r.from,to:r.to})
  if(r.review||r.advice)follow.push({n:r.n,from:r.from,reason:r.review?r.reason:r.advice})
  if(r.scene!=='rv-h-pause'){
   const id=JSON.stringify([r.scene,shot.data])
   if(seen.has(id))follow.push({n:r.n,from:r.from,reason:'与第 '+seen.get(id)+' 镜重复，请确认是否有意回扣'})
   seen.set(id,r.n)
  }
 }
 return {sections,follow}
}
