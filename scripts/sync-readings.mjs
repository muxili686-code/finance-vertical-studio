// A fixed format has its own numbers. Anchor them to the actual subtitle
// clock before mixing. Repeated facts can carry over inside a named sequence.
// A separate explicit shot list always keeps the editor's timings.
import {R} from './components.mjs'
import {characterAt,readings} from './reading-clock.mjs'
import {parseReading} from './analysis-fit.mjs'
import {amount} from './intent.mjs'

function readingToken({text,at}){
 const m=/^([负正+−-]?)(百分之)?([0-9]+(?:,[0-9]{3})*(?:\.[0-9]+)?|[零〇一二两三四五六七八九十百千]+(?:点[零〇一二两三四五六七八九]+)?)(.*)$/u.exec(text.replace(/\s+/gu,''))
 if(!m)return
 const value=amount(m[3])*(/[-负−]/.test(m[1])?-1:1)
 return {value,unit:m[2]?'%':m[4].replace('％','%').replace(/^个(小时|亿)/,'$1'),at}
}
// An abbreviated spoken scale is valid only against the very same scale
// explicitly denominated in yuan. Never infer a currency from an abbreviation.
function sameUnit(spoken,declared){
 return spoken===declared||/^(万|亿|万亿)$/.test(spoken)&&spoken+'元'===declared
}
function compatible(x,y){
 return typeof y.value==='number'&&Number.isFinite(x.value)&&R.fmt(x.value)===R.fmt(y.value)&&sameUnit(x.unit,y.unit)
}

// Reuse the planner's strict grammar before scanning isolated numbers.
// For example, 两年期 is a label, 1.35 can be a dimensionless PUE, and
// the two API subtotals are ready only when their respective prices arrive.
function labelled(p,rows,refs){
 const read=parseReading(p.scene,rows.map(b=>b.text).join(''),true)
 if(!read)return null
 const d=R.catalog[p.scene],values=p.data[0].slice(d.composition.slots)
 const actual=refs.at(-1).value
 if(!sameUnit(read.unit,p.unit||'')||read.values.some((x,k)=>x!==values[k])||
    R.fmt(actual)!==R.fmt(read.answer)||(read.answer===0&&Math.abs(actual)>1e-10))return refs.map(()=>null)
 // parseReading offsets skip whitespace. Retain the original SRT/ASR clock.
 const clock=[]
 for(const b of rows)for(let k=0;k<b.text.length;k++)if(!/\s/u.test(b.text[k]))clock.push(characterAt(b,k))
 return read.spoken.map(k=>({at:clock[k]}))
}

export function syncReadings(shots,time,at,{format,manual,warnings}){
 const tokens=time.beats.flatMap(readings).map(readingToken).filter(Boolean)
 const links=[],known=[]
 let t=0,first=0,row=0
 for(const [i,p] of shots.entries()){
  const start=t
  t=p.until==null?time.duration:at(p.until)
  const d=t-start,def=R.catalog[p.scene]
  if(!def?.analysis||!(d>0))continue
  const {facts,result}=R.analysisRead(p)
  if(typeof result.value!=='number'||facts.some(f=>typeof f.value!=='number'))continue
  while(first<tokens.length&&tokens[first].at<start-.00001)first++
  while(row<time.beats.length&&time.beats[row].end<=start+.00001)row++
  let end=row,j=first
  while(end<time.beats.length&&time.beats[end].start<t-.00001)end++
  const refs=[...facts,result]
  const exact=end>row&&time.beats[row].start>=start-.00001&&time.beats[end-1].end<=t+.00001?
   labelled(p,time.beats.slice(row,end),refs):null
  const matrix=def.analysis.visual==='matrix'
  const times=exact??refs.map((r,k)=>{
   if(matrix)return null
   if(j<tokens.length&&tokens[j].at<t-.00001&&compatible(tokens[j],r)){
    const s=tokens[j++].at
    return {at:s}
   }
   if(k===facts.length||!format&&!manual)return null
   const previous=known.findLast(row=>row.s<start&&start-row.s<24&&compatible(row.r,r)&&row.r.name===r.name)
   if(previous)return {from:previous.s}
   return null
  })
  if(!matrix)times.forEach((q,k)=>{if(q?.at!=null)known.push({s:q.at,r:refs[k]})})
  const planned=()=>{const c=R.compositionCues(p,{t0:start,d,at})
   if(facts.length===3)c.splice(2,0,R.analysisBeats(p,c).factAt)
   return c.map(k=>start+k*d)}
  const baseline=planned(),next=times.map((q,k)=>q?.at??baseline[k])
  const complete=times.every(Boolean)&&(exact!==null||!(tokens[j]?.at<t-.00001))
  const ok=complete&&next.every((x,k)=>x>=start-.00001&&x<=t-.45&&(!k||x-next[k-1]>=.23))
  if(format&&ok){
   const marks=next.map(x=>+Math.max(0,(x-start)/d).toFixed(7))
   p.cues=marks.slice(0,2)
   if(marks.length===4)p.factAt=marks[2]
   p.thirdAt=marks.at(-1)
  }
  const chosen=planned()
  const early=chosen.some((v,k)=>times[k]?.at>v+.001)
  if(format&&!ok||manual&&(!complete||early)){
   const why=!complete?'未能逐项对应字幕里的金额、单位和结论':early?'读数早于字幕对应字':'结论停留或读数间距过短'
   warnings.push('第 '+(i+1)+' 镜 '+why+'。保留指定镜头，请核对 '+def.label+'。')
  }
  if(format||manual||complete)links.push({shot:i+1,mode:format&&ok?'aligned':manual?'locked':format?'review':'spoken',
   complete,early,items:refs.map((q,k)=>({text:q.text,at:+chosen[k].toFixed(5),...times[k]?.at!=null?{spoken:times[k].at}:times[k]?{previous:times[k].from}:{}}))})
 }
 return links
}
