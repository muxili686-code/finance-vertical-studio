// Compare actual placements over the program. No trial may consume a file,
// change a cue, or mark a neighbouring shot as already used in another cut.
import {R} from './components.mjs'
import {usedMedia} from './materials.mjs'

const compact=s=>s.replace(/\s+/gu,'').toLowerCase()
const evidence=/原件|原文|财报|季报|年报|报表|公告|招股书|合同|官网|截图|价格表|声明|报道|录屏|凭证|新闻|表格|报告|协议|文件/
export const documentShot=scene=>/quote|browser|doc|brief|pagepan|record|newsroom|headlines|tear|filepair/.test(scene)
export function supportsEvidence(rule,word){
 return documentShot(rule.shot.scene)||evidence.test(word)
}
const rulesOf=hit=>hit?.rules??(hit?.rule?[hit.rule]:[])
const fallback=p=>p?.scene||'rv-h-pause'
const named=hit=>({scene:hit.asset.scene,word:hit.word,variant:hit.finance?'图解配素材':rulesOf(hit).length>1?'组合素材':'单份素材'})
function advance(prev,hit,s,i){
 if(!hit)return prev
 const refs=usedMedia([hit.asset])
 const lastSeen=new Map(prev.lastSeen),uses=new Map(prev.uses)
 for(const rule of rulesOf(hit)){
  uses.set(rule.i,rule.used+1)
  for(const key of rule.files)lastSeen.set(key,s.t+s.d)
 }
 return {...prev,uses,lastSeen,lastMedia:i,lastLayout:hit.asset.scene,
  photo:prev.photo+refs.images.size,movie:prev.movie+refs.clips.size}
}
function quality(s,hit,mem){
 if(!hit)return 0
 const rules=rulesOf(hit)
 const doc=s.role==='evidence'&&rules.some(q=>supportsEvidence(q,hit.word))
 const explicit=rules.some(r=>!r.implicit)
 const motion=R.mediaRefs(hit.asset).length>0
 const seen=hit.asset.scene===mem.lastLayout&&s.t-(mem.previousEnd??-Infinity)<12
 const desired=mem.profile.media==='mixed'?mem.photo>mem.movie:mem.profile.media==='video'
 const action=/装车|打包|装箱|发货|离港|组装|运转|开工|点击|实测|出库|装配|生产线|生产|送货|下单|结账|演示|封装|投产/.test(s.line)
 // An actual document and a precise action should beat a vague mention.
 // A nearby pair of exact subjects can support a single composition.
 return 7+(s.focus?24:0)+Math.min(7,compact(hit.word).length)*2+(doc?31:0)+(explicit?28:0)+
  (hit.finance?17:0)+(hit.split?9:0)+(s.role==='action'?5:0)+(action?9:0)+
  Math.max(0,rules.length-1)*8+(mem.profile.prefer.includes(hit.asset.scene)?6:0)+
  (motion===desired?2:0)-(seen?3:0)-rules.reduce((n,r)=>n+r.used*2,0)
}
const describe=(hit,p)=>hit?named(hit):{scene:fallback(p),variant:p?.surface==='type'?'纯图解':'真人原景'}
function explainChoice(row,rows,index){
 const {hit,options,p}=row
 if(!options.length)return
 const alternatives=options.filter(x=>x!==hit).map(x=>describe(x,p))
 if(hit)alternatives.push(describe(null,p))
 if(!hit){
  const files=new Set(options.flatMap(x=>rulesOf(x).flatMap(q=>q.files)))
  const next=rows.findIndex((r,i)=>i>index&&r.hit&&rulesOf(r.hit).some(q=>q.files.some(f=>files.has(f))))
  row.deferred=next>=0?'把同一素材留给第 '+(next+1)+' 镜的“'+rows[next].hit.word+'”':
   rows[index+1]?.hit?'第 '+(index+2)+' 镜的素材更贴近原话，前一镜留给讲者':'保留阅读间隔，避免连续插片'
 }
 row.alternatives=alternatives.slice(0,3)
}
function proposals(s,p,available,mem,index,choose){
 const options=[]
 const attempt=(pool,state=mem)=>{
  if(!pool.length)return
  const hit=choose(s,p,pool,state,index)
  if(!hit||state.profile?.avoid.includes(hit.asset.scene)&&!hit.rule?.custom)return
  if(!options.some(x=>x.asset.scene===hit.asset.scene&&JSON.stringify(x.asset.data)===JSON.stringify(hit.asset.data)))options.push(hit)
  return hit
 }
 const first=attempt(available)
 if(!first||!mem.profile)return options
 const ids=new Set(rulesOf(first).map(q=>q.i))
 if(ids.size>1&&!first.finance)attempt(available,{...mem,mediaMode:'single'})
 // Also let a different eligible clip compete when the first one may
 // be a unique match for a later sentence.
 if(ids.size<available.length)attempt(available.filter(q=>!ids.has(q.i)))
 return options
}
export function planMedia(seeds,pool,profile,mediaMode,choose){
 const initial={profile,photo:0,movie:0,mediaMode,lastMedia:-2,lastLayout:'',lastSeen:new Map(),uses:new Map()}
 let beam=[{score:0,mem:initial,path:null}]
 for(const [index,{s,p}] of seeds.entries()){
  const line=compact(s.line)
  const fixed=R.catalog[p?.scene]?.analysis&&p.surface!=='type'
  const eligible=(!p||s.matched)&&pool.length?pool.filter(q=>q.max>0&&q.when.some(w=>line.includes(compact(w)))):[]
  const next=[]
  for(const prev of beam){
   const {mem}=prev,trial={...s}
   const available=eligible.map(q=>({...q,used:mem.uses.get(q.i)||0}))
   const selected=fixed?{asset:p,word:s.line.slice(0,32),at:s.t,finance:true,rules:[]}:null
   const options=fixed?[]:proposals(trial,p,available,mem,index,choose)
   const choices=fixed?[selected]:profile?[...options,null]:[options[0]||null]
   for(const hit of choices){
    const delta=profile&&!fixed?quality(s,hit,mem):0
    const state=advance(mem,hit,s,index)
    if(hit)state.previousEnd=s.t+s.d
    const row={s,p,hit,options,deferred:trial.deferred}
    next.push({score:prev.score+delta,mem:state,path:{row,prev:prev.path}})
   }
  }
  // A bounded beam keeps long narrations tractable. Stable sort preserves
  // source order for ties. Explicit finance spans have one admissible state.
  beam=next.sort((a,b)=>b.score-a.score).slice(0,profile?8:1)
 }
 const rows=[]
 for(let q=beam[0].path;q;q=q.prev)rows.push(q.row)
 rows.reverse()
 if(profile)rows.forEach((r,i)=>explainChoice(r,rows,i))
 return rows
}
