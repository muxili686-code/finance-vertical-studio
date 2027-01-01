// Attach verified readouts to complete passages, never to a loose keyword.
// The numeric path reads every input AND checks the speaker's final result.
import {R} from './components.mjs'
import {amount} from './intent.mjs'
import {positionOf,caution,round} from './story.mjs'

const {must,plain}=R
const definitions=Object.entries(R.catalog).filter(([,d])=>d.analysis)
const line=s=>s.replace(/\s+/gu,'')
const literal=s=>line(s).replace(/[，。；、,;.!！]+$/u,'')
const token=/^([负正+−-]?)(百分之)?((?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d{1,4})?|[零〇一二两三四五六七八九十百千]+(?:点[零〇一二两三四五六七八九]{1,4})?)/u
const scale=/^(?:万亿|亿|万|千)?(?:美元|港元|欧元|日元|元|人民币|件|杯|股|台|家|单|吨|辆|份|套|个|点|度|颗|片|部|张)|^(?:万亿|亿|万)(?![元股美元件])/
const safe=field=>!['t','d'].includes(field.kind)
const correction=/^(?:[，,。！!]*)?(?:(?:刚才|刚刚|前面|上面|这里|我|刚才我|这个|那个|这些|上述)?(?:说的|给的|的)?(?:这组|那个|这个)?(?:数据|数字|金额|结果|比例|说法|口径)?(?:说错|讲错|写错|算错|记错|报错|搞错|弄错|错了|有误|不对|不准确)|(?:但|但是|不过)?(?:这|那|这组数据|这些数字)?(?:并非|不是|只是|仅仅是|是去年|是上一期|是个假设|是假设)|更正|纠正|预计|如果|假如|其实|没有|不到|也不对|还得|也可能|未必|才对|吗|[？?])/
export const changesConclusion=next=>!!next&&correction.test(line(next.text))
const equivalents={
 'rv-h-report-gross':{'营业收入':['营收','本期营业收入','本期营收'],'营业成本':['销售成本'],'毛利率':['销售毛利率']},
 'rv-h-report-opmargin':{'营业收入':['营收'],'营业利润率':['经营利润率']},
 'rv-h-report-rd':{'营业收入':['营收']},
 'rv-h-report-fcf':{'经营净流量':['经营现金流量净额','经营现金流净额','经营活动现金流量净额','经营活动产生的现金流量净额'],'现金资本支出':['现金资本开支']},
 'rv-h-report-cycle':{'存货周转':['存货周转天数'],'应收周转':['应收账款周转天数','应收周转天数'],'应付周转':['应付账款周转天数','应付周转天数'],'现金周期':['现金转换周期','现金周转周期']},
 'rv-h-deal-post':{'新增投资':['新投进来的钱','这轮新增投资']},
 'rv-h-market-pe':{'滚动市盈率':['市盈率']},
 'rv-h-market-ps':{'滚动市销率':['市销率']},
 'rv-h-macro-flow':{'资金净流入':['净流入资金']},
 'rv-h-tech-rental':{'计费卡时':['计费的卡时数'],'每卡时价':['每卡时的租金','每卡时租金'],'租卡账单':['租金合计','租卡总费用']}
}
// Only consume known connective words at a field boundary. Do not remove
// words from the source. Both caption splits and cues index the original
// whitespace-free sentence, even when a value precedes its label.
const prefixes=/^(?:这期|这一期|本期|这个季度|本季度|这家公司的|这家公司|公司的|公司)[，,]?/u
const heads=new Map()
const names=(id,x)=>[line(x.name),...(equivalents[id]?.[x.name]||[])].sort((a,b)=>b.length-a.length)
for(const [id,d] of definitions){
 if(!d.analysis.inputs.every(safe))continue
 for(const key of names(id,d.analysis.inputs[0])){
  if(!heads.has(key[0]))heads.set(key[0],new Set())
  heads.get(key[0]).add(id)
 }
}
export function readingCandidates(src){
 const rest=src.replace(prefixes,'')
 if(rest===src)return heads.get(src[0])||[]
 return new Set([...(heads.get(src[0])||[]),...(heads.get(rest[0])||[])])
}
const connecting=/^(?:呢|啊)?[，,：:]?(?:正好是|一共是|加起来是|算出来是|合起来是|也就是|就是|只有|只剩下|只剩|还剩下|还剩|剩下|一共|总共|合计|共计|达到|等于|为|是|有)?[：:]?/u
const outcome=/^(?:这么算下来|这样算下来|算下来|算出来|合在一起|加在一起|换算下来|最后算下来|这么一算|也就是说|所以|那么|结果)[，,：:]?/u
const subtract={
 'rv-h-report-fcf':'现金资本支出',
 'rv-h-report-gross':'营业成本',
 'rv-h-macro-flow':'流出',
 'rv-h-macro-trade':'进口额',
 'rv-h-report-netdebt':'可抵现金'
}
export function parseReading(scene,phrase,aliases=false,oral=aliases){
 const spec=R.catalog[scene].analysis
 if(!spec.inputs.every(safe))return
 const src=literal(phrase)
 let unit='',rest=src,values=[],points=[],spoken=[],lateLabel
 for(const [k,field] of [...spec.inputs,spec.measure].entries()){
  if(k)rest=rest.replace(/^[，。；、,;：:]?/,'')
  const options=aliases?names(scene,field):[line(field.name)]
  if(oral){
   if(!k&&!options.some(label=>rest.startsWith(label)))rest=rest.replace(prefixes,'')
   if(k===spec.inputs.length)rest=rest.replace(outcome,'')
  }
  points.push(src.length-rest.length)
  const minus=oral&&subtract[scene]===field.name&&/^(?:再)?(?:减去|减掉|扣除|扣掉)/.test(rest)
  if(minus)rest=rest.replace(/^(?:再)?(?:减去|减掉|扣除|扣掉)/,'')
  const key=options.find(name=>rest.startsWith(name))
  if(!key&&!minus)return
  if(key){
   rest=rest.slice(key.length).replace(oral?connecting:/^(?:为|是|有|等于|达到|共计|合计|：|:)?/,'')
   if(oral&&field.unit==='天')rest=rest.replace(/^(?:需要|得|要)/,'')
  }
  spoken.push(src.length-rest.length)
  const m=rest.match(token)
  if(!m||minus&&m[1])return
  rest=rest.slice(m[0].length)
  const value=amount(m[3])*(/[-−负]/.test(m[1])?-1:1)
  if(!Number.isFinite(value))return
  if(field.unit==='$'&&!unit)unit=rest.match(scale)?.[0]
  const u=field.unit==='$'?unit:field.unit
  if(u==null)return
  if(m[2]){
   if(u!=='%')return
  }else{
   if(!rest.startsWith(u)&&!(u==='%'&&rest.startsWith('％')))return
   rest=rest.slice(u.length)
  }
  if(!key){
   rest=rest.replace(/^的/,'')
   const trailing=options.find(name=>rest.startsWith(name))
   if(!trailing)return
   lateLabel={slot:k,index:src.length-rest.length}
   rest=rest.slice(trailing.length)
  }
  values.push(value)
 }
 if(rest)return
 const answer=values.pop()
 if(spec.visual==='matrix'){points=[points[0],points[2],points[4]];spoken=[spoken[1],spoken[3],spoken[4]]}
 return {unit,values,answer,points,spoken,...(lateLabel?{lateLabel}:{})}
}
export function applyReading(scene,read,media,preferences){
 const {values,unit,answer}=read
 const p={scene,title:'',data:[[...media,...values]],...unit?{unit}:{},...preferences}
 R.validate(p)
 const {result}=R.analysisRead(p)
 must(typeof result.value==='number'&&R.fmt(answer)===R.fmt(result.value)&&
  !(answer===0&&Math.abs(result.value)>1e-10),'口播结论与计算结果不符，请复核 '+R.catalog[scene].label)
 return p
}
function indices(src,anchors){
 const clean=line(src)
 return anchors.map(anchor=>{
  plain(anchor,32)
  const part=line(anchor),i=clean.indexOf(part)
  must(i>=0&&clean.lastIndexOf(part)===i,'口播锚点必须在原句中唯一出现 '+anchor)
  return i
 })
}
export function attachReading(shot,group,t,d,points,spoken=points,lateLabel){
 const phrase=group.map(q=>q.text).join(''),src=line(phrase)
 const positions=offsets=>offsets.map((index,i)=>{
  must(index>=0&&(i===0||index>offsets[i-1]),'原话落点需要按时间顺序填写')
  const clock=positionOf(group,src.slice(index,index+1),index)
  must(clock!=null,'找不到原话的字级时间')
  return round(Math.max(0,(clock-t)/d))
 })
 const labels=positions(points),at=positions(spoken)
 must(at.every((k,i)=>k<1&&(!i||(k-at[i-1])*d>=.38))&&(1-at.at(-1))*d>=(spoken===points ? .82 : .5),
  '连续读数间距不足或结论停留不足，请扩大原话范围并复核落点')
 const item={...shot,says:phrase.slice(0,116),cues:at.slice(0,2),thirdAt:at.at(-1),...at.length===4?{factAt:at[2]}:{}}
 if(lateLabel&&shot.surface!=='type'&&lateLabel.slot<R.catalog[shot.scene].composition.slots){
  const media=R.analysisBeats(item,R.compositionCues(item)).mediaAt
  const show=positions([lateLabel.index])[0]
  must((at[lateLabel.slot+1]-show)*d>=.38&&(1-show)*d>=1.05,'素材名出现太晚，请改为纯图解')
  media[lateLabel.slot]=Math.max(media[lateLabel.slot],show)
  item.mediaCues=media
 }
 R.validate(item)
 // Keep the original full captions and their IDs. Only preview/export
 // segmentation changes when two measurements share the same source cue.
 const splits=[]
 for(let i=1;i<points.length;i++){
  let remaining=points[i]
  for(const u of group){
   const size=line(u.text).length
   if(remaining>=size){remaining-=size;continue}
   let j=0
   for(;j<u.text.length;j++){
    if(/\s/.test(u.text[j]))continue
    if(!remaining)break
    remaining--
   }
   const offset=(u.offset||0)+j
   if(offset)splits.push([u.id,offset,round(t+d*labels[i])])
   break
  }
 }
 return {shot:item,splits}
}
const opts=['surface','edge','place','theme']
const directKeys=['scene','media','from',...opts]
const fixedKeys=['quote','shot','anchors','from']
export function reserveFinance(rules,units,duration,normalize){
 const selected=new Map()
 for(const [n,request] of rules.entries()){
  const fixed=request.shot!==undefined
  const scene=fixed?request.shot?.scene:request.scene
  const d=Object.hasOwn(R.catalog,scene)&&R.catalog[scene]
  must(d?.analysis,'第 '+(n+1)+' 条 finance 需要高级财经组件编号')
  for(const k of Object.keys(request))must((fixed?fixedKeys:directKeys).includes(k),'不支持的 finance 字段 '+k)
  if(request.from!=null)plain(request.from,48)
  let fixedShot
  if(fixed){
   plain(request.quote,116)
   must(Array.isArray(request.anchors)&&request.anchors.length===d.analysis.shown+1,'请按顺序为每组读数和结论各填一个原话锚点')
   fixedShot=normalize(request.shot,n)
   for(const key of ['start','until','seconds','cues','thirdAt','factAt','mediaCues','says','_audio','reads'])must(!Object.hasOwn(fixedShot,key),'原声联动镜头自动设置 '+key+'，请删除该字段')
   R.validate(fixedShot)
  }else{
   must(d.analysis.inputs.every(safe),'人物、原话或日期请填写 quote、shot 和 anchors')
   must(Array.isArray(request.media)&&request.media.length===d.composition.slots,'请提供完整素材 '+d.media.slots.join('、'))
  }
  const matches=[]
  for(let lo=0;lo<units.length;lo++){
   if(request.from&&request.from.replace(/^@/,'')!==units[lo].id)continue
   const key=fixed?literal(request.quote):line(d.analysis.inputs[0].name)
   if(fixed&&!line(units[lo].text).startsWith(key.slice(0,1)))continue
   let phrase=''
   for(let end=lo+1;end<=Math.min(units.length,lo+8);end++){
    const u=units[end-1]
    if(u.risk||u.unsure||u.condition||u.mark&&u.mark!=='number'||end>lo+1&&u.start-units[end-2].end>1.05)break
    phrase+=u.text
    const t=units[lo].cut,span=round((units[end]?.cut??duration)-t)
    if(phrase.length>116||span>16)break
    if(span<d.composition.min||changesConclusion(units[end])||/[?？]/.test(phrase)||caution(phrase.replaceAll('出货上限','出货能力')))continue
    let shot,points,spoken,lateLabel
    if(fixed){
     if(literal(phrase)!==literal(request.quote))continue
     shot=fixedShot
     points=indices(phrase,request.anchors)
     if(scene==='rv-h-story-choice'){
      const src=line(phrase),decision=/(前者|后者)[。！!]?$/.exec(src)
      if(decision){
       must(shot.data[0].at(-1)===(decision[1]==='前者'?1:2),'口播所选方案与指定序号不一致')
       spoken=[...points.slice(0,2),Math.max(points.at(-1),decision.index)]
      }
     }
     const read=parseReading(scene,phrase,true)
     if(read){
      const row=shot.data[0],slots=d.composition.slots
      must(read.values.every((value,i)=>value===row[slots+i])&&read.unit===(shot.unit||''),'原话与指定读数不一致')
      applyReading(scene,read,row.slice(0,slots),{surface:shot.surface})
      spoken=read.spoken;lateLabel=read.lateLabel
     }
    }else{
     const read=parseReading(scene,phrase,true)
     if(!read)continue
     const preferences=Object.fromEntries(opts.filter(k=>Object.hasOwn(request,k)).map(k=>[k,request[k]]))
     shot=applyReading(scene,read,request.media,preferences)
     points=read.points;spoken=read.spoken;lateLabel=read.lateLabel
    }
    const pinned=attachReading(shot,units.slice(lo,end),t,span,points,spoken,lateLabel)
    matches.push([lo,{end,...pinned,protected:true}])
    break
   }
  }
  must(matches.length===1,matches.length?'多处匹配，请用 from 指定起始字幕编号':'没有可安全匹配的完整原话，请核对名称、单位、结论、停顿和字幕时长 '+scene)
  const [lo,block]=matches[0]
  for(const [start,other] of selected)must(start>=block.end||other.end<=lo,'finance 原话区间重叠，请保留一个解释')
  selected.set(lo,block)
 }
 return selected
}
// Inspection returns field names and media roles, never demo amounts.
const terms=definitions.map(([scene,d])=>[scene,d,d.analysis.terms.map(k=>[k,k.toLowerCase()])])
export function financeHints(beats){
 const hints=[]
 for(const b of beats){
  if(hints.length>=48)break
  const src=line(b.text).toLowerCase()
  let best
  for(const [scene,d,aliases] of terms){
   let match=''
   for(const [term,key] of aliases){
    const found=/^[a-z]+$/.test(key)?new RegExp('(?:^|[^a-z])'+key+'(?:[^a-z]|$)').test(src):src.includes(key)
    if(found&&term.length>match.length)match=term
   }
   if(match.length>(best?.match.length||0))best={match,scene,d}
  }
  if(best){
   const {scene,d,match}=best
   hints.push({from:b.id,match,scene,label:d.label,fields:d.analysis.inputs.map(x=>x.name),media:d.media.slots})
  }
 }
 return hints
}
