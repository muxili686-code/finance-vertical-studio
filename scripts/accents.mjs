// Choose a single, speech-relative transient for a visual beat. The existing
// mixer offsets the file by its measured peak (lead), so k is the *impact*.
import {R} from './components.mjs'
import {paces,round,bounded} from './story.mjs'

const ink=['rv_ink','xy21_pen','xy12_dot']
const punch=['rv_lock','xy05_tap','rv_glass']
const paper=['xy23_paper','rv_paper','rv_turn']
const ticks=['rv_counter','rv_key','xy05_tap']
const dot=['xy12_dot','rv_glass','xy05_tap']
const table=new Map(R.bank.map(b=>[b.id,b]))
const same=(a,b)=>Math.abs(a.t-b.t)
function candidate(q,row,events){
 const p=q.shot,scene=p.scene,role=row.role
 if(row.review||role==='turn'||role==='hold'||scene==='rv-h-pause')return
 const last=events.at(-1),first=events[0]
 const start=p.cues?.[0],onset=Number.isFinite(start)?q.t0+q.seconds*start:first?.t
 const mark=(t,ids,target,rank,note)=>Number.isFinite(t)?{
  t,ids,target,note,rank:rank+(p.hero?24:0)+(row.marked?4:0),q,row
 }:null
 if(scene==='rv-h-verdict')return role==='close'
  ?mark(onset,ink,-22,52,'收束时只跟一句重点')
  :mark(onset,row.replyTo?punch:dot,-18,86,'答案出现时落点')
 if(scene==='rv-h-question')return mark(onset,ink,-23,31,'提问时轻划关键词')
 if(scene==='rv-h-figure')return mark(onset,ticks,-19,66,'跟着读数出现')
 if(scene==='rv-h-contrast')return mark(last?.t,ink,-21,68,'第二项出现时强调区别')
 if(row.match&&R.compositionTypes[scene]){
  const when=p.cues?.[1]??.46
  const single=scene==='rv-h-float'
  const load=/newsroom|headlines|tear/.test(scene)?ink:/chain|detail|twin|routepic/.test(scene)?dot:paper
  return mark(single?onset:q.t0+q.seconds*when,load,-23,41,single?'单幅入场轻带过':'后一份材料入场，只强调一次')
 }
 if(row.match){
  if(scene==='rv-h-cut'||role==='action')return
  return mark(first?.t,paper,-22,36,'原件入画时轻翻页')
 }
 if(!last)return
 const arithmetic=/receipt|breakeven|interval|commission|installments|coverage|term|unit|renewal|backlog|prepaid/.test(scene)
 return mark(last.t,arithmetic?punch:dot,arithmetic?-18:-20,arithmetic?82:64,arithmetic?'计算结果出现时轻扣':'后一组数字出现时点一下')
}
export function planAccents(before,direction,profile){
 const limits=paces[direction.stats.pace],selected=[],candidates=[],rows=new Map(),byShot=new Map()
 for(const c of before.cues){
  if(!byShot.has(c.shot))byShot.set(c.shot,[])
  byShot.get(c.shot).push(c)
 }
 for(const [i,q] of before.plan.entries()){
  const row=direction.log[i],events=byShot.get(i+1)||[]
  if(q.shot._audio!=null){
   selected.push(...events);row.soundNote='沿用指定音效'
   continue
  }
  rows.set(i,[])
  const c=candidate(q,row,events)
  if(c)candidates.push({...c,i})
  row.soundNote=c?'为附近更重要的落点留白':row.role==='turn'?'转折留静，等下句揭晓':'只留原声'
 }
 // Prefer the payoff over an incidental event just before it. Respect all
 // explicit cues even when they fall on the other side of a shot boundary.
 for(const c of candidates.sort((a,b)=>b.rank-a.rank||a.t-b.t)){
  const near=selected.filter(b=>same(b,c)<8)
  if(near.some(b=>same(b,c)<limits.space))continue
  const times=near.map(b=>b.t).concat(c.t).sort((a,b)=>a-b)
  if(times.some((t,i)=>times[i+limits.cap]-t<8))continue
  const {q,t,row,i}=c
  const id=c.ids.find(id=>{
   const b=table.get(id)
   return b&&t-b.lead>=q.t0-.0001&&t+b.duration-b.lead<=q.t0+q.seconds-.018&&
    !near.some(other=>other.id===id&&same(c,other)<7.98)
  })
  if(!id)continue
  const b=table.get(id)
  let target=c.target
  if(profile){
   const level=profile.levelAt(t-.14,t+.18)
   if(level<-58){row.soundNote='原声停顿处不加重音';continue}
   // Preserve intelligibility at a loud syllable or a very soft aside.
   if(level>profile.highDb-2)target-=3
   target-=bounded(profile.highDb-7-level,0,8)
  }
  const k=round((t-q.t0)/q.seconds)
  if(k<0||k>=1)continue
  const gain=+bounded(target-b.peak,-32,2).toFixed(2)
  rows.set(i,[[id,k,gain]])
  row.soundNote=c.note
  selected.push({id,t})
 }
 return rows
}
export function recordAccents(direction,schedule,mode){
 if(!direction)return
 for(const [i,q] of schedule.plan.entries()){
  const row=direction.log[i]
  row.from=round(q.t0);row.to=round(q.t0+q.seconds);row.audio=[]
  if(mode==='off')row.soundNote='已关闭音效'
  if(mode==='auto')row.soundNote='沿用组件的默认音效'
 }
 for(const e of schedule.cues){
  const b=table.get(e.id)
  direction.log[e.shot-1].audio.push({at:e.t,id:e.id,name:b.name,db:e.db})
 }
 Object.assign(direction.stats,{sound:mode,accents:schedule.cues.length,duration:round(schedule.duration)})
}
