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
const equivalents={
 'rv-h-report-gross':{'营业收入':['营收','本期营业收入','本期营收'],'营业成本':['销售成本'],'毛利率':['销售毛利率']},
 'rv-h-report-fcf':{'经营净流量':['经营现金流量净额','经营现金流净额','经营活动现金流量净额'],'现金资本支出':['现金资本开支']},
 'rv-h-market-pe':{'滚动市盈率':['市盈率']},
 'rv-h-market-ps':{'滚动市销率':['市销率']}
}
export function parseReading(scene,phrase,aliases=false){
 const spec=R.catalog[scene].analysis
 if(!spec.inputs.every(safe))return
 const src=literal(phrase)
 let unit='',rest=src,values=[],points=[],spoken=[]
 for(const [k,field] of [...spec.inputs,spec.measure].entries()){
  if(k)rest=rest.replace(/^[，。；、,;：:]?/,'')
  const key=[line(field.name),...(aliases?equivalents[scene]?.[field.name]||[]:[])].find(name=>rest.startsWith(name))
  if(!key)return
  points.push(src.length-rest.length)
  rest=rest.slice(key.length).replace(/^(?:为|是|有|等于|达到|共计|合计|：|:)?/,'')
  spoken.push(src.length-rest.length)
  const m=rest.match(token)
  if(!m)return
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
  values.push(value)
 }
 if(rest)return
 const answer=values.pop()
 if(spec.visual==='matrix'){points=[points[0],points[2],points[4]];spoken=[spoken[1],spoken[3],spoken[4]]}
 return {unit,values,answer,points,spoken}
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
export function attachReading(shot,group,t,d,points,spoken=points){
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
   for(const key of ['start','until','seconds','cues','thirdAt','factAt','says','_audio','reads'])must(!Object.hasOwn(fixedShot,key),'原声联动镜头自动设置 '+key+'，请删除该字段')
   R.validate(fixedShot)
  }else{
   must(d.analysis.inputs.every(safe),'人物、原话或日期请填写 quote、shot 和 anchors')
   must(Array.isArray(request.media)&&request.media.length===d.composition.slots,'请提供完整素材 '+d.media.slots.join('、'))
  }
  const matches=[]
  for(let lo=0;lo<units.length;lo++){
   if(request.from&&request.from.replace(/^@/,'')!==units[lo].id)continue
   const key=fixed?literal(request.quote):line(d.analysis.inputs[0].name)
   if(!line(units[lo].text).startsWith(key.slice(0,1)))continue
   let phrase=''
   for(let end=lo+1;end<=Math.min(units.length,lo+8);end++){
    const u=units[end-1]
    if(u.risk||u.unsure||u.mark&&u.mark!=='number'||end>lo+1&&u.start-units[end-2].end>1.05)break
    phrase+=u.text
    const t=units[lo].cut,span=round((units[end]?.cut??duration)-t)
    if(phrase.length>116||span>16)break
    if(span<d.composition.min||/[?？]/.test(phrase)||caution(phrase.replaceAll('出货上限','出货能力')))continue
    let shot,points,spoken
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
      applyReading(scene,read,row.slice(0,slots),{})
      spoken=read.spoken
     }
    }else{
     const read=parseReading(scene,phrase,true)
     if(!read)continue
     const preferences=Object.fromEntries(opts.filter(k=>Object.hasOwn(request,k)).map(k=>[k,request[k]]))
     shot=applyReading(scene,read,request.media,preferences)
     points=read.points;spoken=read.spoken
    }
    const pinned=attachReading(shot,units.slice(lo,end),t,span,points,spoken)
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
