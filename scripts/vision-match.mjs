import {cosine} from './vision-model.mjs'
import {round} from './vision-index.mjs'
import {visualPhrases,controls,neighbours} from './vision-phrases.mjs'
import {topics} from './stock-brief.mjs'

const ids=Object.keys(visualPhrases),prompts=[...Object.values(visualPhrases),...controls]
const average=(list,fn)=>list.reduce((sum,v)=>sum+fn(v),0)/list.length
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
const timeOf=(a,b,item)=>{
 if(item.kind==='image')return [0,0]
 // Guard both sides of detected cuts against phase error in sparse sampling.
 const margin=item.step*.54+.05
 return [round(a*item.step+(a?margin:0)),round(Math.min(item.duration,b*item.step-(b<item.rows.length?margin:0)))]
}
const orientation=({w,h})=>w>h*1.12?'横屏':h>w*1.12?'竖屏':'近方形'
function groups(item,evaluate,finish){
 let group=[]
 function flush(){if(group.length)finish(group);group=[]}
 item.rows.forEach((row,index)=>{
  if(row.cut||!row.v)flush()
  if(!row.v)return
  const data=evaluate(row,index)
  if(data)group.push({row,index,...data})
  else flush()
 })
 flush()
}
export const topicFor=query=>topics.find(t=>t.words.includes(query)||visualPhrases[t.id]===query)?.id
export const phraseFor=req=>req.localQuery||visualPhrases[req.topic]||req.word

// Absolute cosine alone is unreliable on out-of-library queries. Compare a
// proposed subject to both unrelated subjects and generic negative controls.
// The numbers below are empirical gates for the pinned q8 model, not odds.
export function acceptable(similarity,margin,lead,strict=true){
 const strong=similarity>=.437&&margin>=-.002
 const separated=similarity>=(strict?.424:.417)&&margin>=(strict?.009:.002)
 const specific=similarity>=.412&&margin>=.027
 return lead>=-(strict?.015:.024)&&(strong||separated||specific)
}
export async function createMatcher(model){
 const bank=await model.texts(prompts)
 const text=new Map(prompts.map((p,i)=>[p,bank[i]]))
 const frameCache=new WeakMap()
 function analyse(row){
  if(!frameCache.has(row)){
   const scores=Float32Array.from(bank,v=>cosine(row.v,v))
   const ranked=Array.from(scores,(score,i)=>({i,score})).sort((a,b)=>b.score-a.score)
   frameCache.set(row,{best:ranked.slice(0,12),scores})
  }
  return frameCache.get(row)
 }
 function scenes(item){
  const cuts=[]
  groups(item,()=>({}),slice=>{
   const [start,end]=timeOf(slice[0].index,slice.at(-1).index+1,item)
   if(item.kind==='video'&&end-start<1.7)return
   const rows=slice.map(f=>analyse(f.row).scores)
   const [best,runner]=prompts.map((_,i)=>({i,value:average(rows,r=>r[i])})).sort((a,b)=>b.value-a.value)
   const label=ids[best.i]&&acceptable(best.value,best.value-runner.value,0,false)?prompts[best.i]:null
   cuts.push({start,end,description:label,frames:slice.length})
  })
  return {file:item.label,kind:item.kind,dimensions:[item.w,item.h],orientation:orientation(item),duration:item.duration,scenes:cuts}
 }
 async function match(items,query,{topic,strict=true,context=false,kind='all',minSeconds=1.7,preferred='mixed'}={}){
  if(!text.has(query))text.set(query,(await model.texts([query]))[0])
  const q=text.get(query),index=prompts.indexOf(query)
  // Free-text paraphrases should not compete with their own canonical label.
  const named=topic||topics.flatMap(t=>t.words.filter(w=>query.includes(w)).map(w=>({id:t.id,w}))).sort((a,b)=>b.w.length-a.w.length)[0]?.id
  const similar=new Set([index,ids.indexOf(named),...neighbours.filter(list=>list.includes(named)).flat().map(k=>ids.indexOf(k))])
  const related=context?bank.slice(0,ids.length).map(v=>cosine(q,v)):[]
  const hits=[]
  for(const item of items){
   if(kind!=='all'&&kind!==item.kind)continue
   const image=item.kind==='image'
   groups(item,row=>{
    const {best,scores}=analyse(row)
    const s=index<0?cosine(q,row.v):scores[index]
    const main=best[0]
    if(context&&(main.i>=ids.length||main.score<.412||s<.39))return null
    const other=best.find(v=>!similar.has(v.i)&&!(context&&related[v.i]>=.755))?.score??best[0].score
    const margin=s-other,lead=s-best[0].score
    if(s<.386||margin<-.039||lead<-(context?.05:.055))return null
    return {s,margin,lead,label:main.i}
   },group=>{
    // Prioritise a sustained action over one matching frame. Windows are
    // bounded (at most eight seconds) and never straddle a detected cut.
    const max=Math.max(Math.floor(8/item.step),Math.ceil((minSeconds+1.08*item.step+.1)/item.step))
    let winner
    for(let offset=0;offset<group.length;offset++){
     const slice=group.slice(offset,offset+max)
     const [start,boundary]=timeOf(slice[0].index,slice.at(-1).index+1,item)
     const end=round(Math.min(boundary,start+8)),seconds=round(end-start)
     if(!image&&(seconds<minSeconds||slice.length<2))break
     const sim=average(slice,f=>f.s),margin=average(slice,f=>f.margin),lead=average(slice,f=>f.lead)
     if(!context&&!acceptable(sim,margin,lead,strict))continue
     // Unscripted cues need two independent signals: a sustained direct
     // match and agreement with a recognisable subject in the scene.
     const anchor=slice[Math.floor(slice.length/2)].label
     const agreement=context?average(slice,f=>+(f.label===anchor)):0
     const confident=context&&sim>=.445&&lead>=-.012&&margin>=.003&&related[anchor]>=.745&&agreement>=.66
     if(context&&!confident&&(sim<.406||lead<-.042||agreement<.66))continue
     const support=average(slice,f=>+(f.s>=.406&&f.margin>=-.014&&f.lead>=-.029))
     if(support<.67&&(!context||confident))continue
     const quality=average(slice,f=>f.row.quality)
     const motion=slice.length>1?average(slice.slice(1),f=>f.row.motion):0
     const pref=image?preferred==='photo'?.045:0:preferred==='video'?.047:.014
     const grade=(context&&!confident?-.2:0)+sim+pref+.22*clamp(margin,-.01,.045)+quality*.009+
      (image?0:Math.min(seconds,5)*.003-(motion>.16?.009:motion<.002?.006:0))
     if(winner&&winner.grade>=grade)continue
     const center=slice[Math.floor(slice.length/2)].row
     const focus={x:round(average(slice,f=>f.row.x)),y:round(average(slice,f=>f.row.y))}
     const detail={kind:item.kind,dimensions:[item.w,item.h],orientation:orientation(item),start,end,seconds,
      similarity:round(sim),margin:round(margin),frames:slice.length,focus,quality:round(quality),
      motion:image?'照片':motion<.002?'近静止':motion>.13?'快速运动':'连续运动'}
     const meta={kind:item.kind,w:item.w,h:item.h,start,seconds,x:focus.x,y:focus.y,score:round(grade)}
     winner={...context?{review:!confident,anchor:ids[anchor]}:{},file:item.file,label:item.label,digest:item.digest,center,grade,detail,meta}
     if(image)break
    }
    if(winner)hits.push(winner)
   })
  }
  hits.sort((a,b)=>b.grade-a.grade||a.detail.start-b.detail.start)
  return hits
 }
 return {scenes,match,vector:query=>text.get(query)}
}
function distance(a,b){
 const left=Buffer.from(a,'hex'),right=Buffer.from(b,'hex')
 let count=0
 for(let i=0;i<8;i++){
  let v=left[i]^right[i]
  while(v){v&=v-1;count++}
 }
 return count
}
export function sameShot(a,b){
 if(a.digest===b.digest&&(a.meta.kind==='image'||b.meta.kind==='image'||
  (a.detail.start<b.detail.end+.1&&b.detail.start<a.detail.end+.1)))return true
 return distance(a.center.hash,b.center.hash)<=6&&cosine(a.center.v,b.center.v)>.952
}
export function distinct(hits,used=[],limit=5){
 const result=[]
 for(const hit of hits){
  if(!used.some(x=>sameShot(hit,x))&&!result.some(x=>sameShot(hit,x)))result.push(hit)
  if(result.length>=limit)break
 }
 return result
}
