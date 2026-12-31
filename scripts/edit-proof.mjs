// Local comparison of independent editorial decisions. It is not a claim
// that two encodes are pixel-identical or that a scene was approved.
import {createHash} from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import {usedMedia} from './materials.mjs'
import {fingerprint} from './material-identity.mjs'
const clean=x=>Array.isArray(x)?x.map(clean):x&&typeof x==='object'?
 Object.fromEntries(Object.keys(x).sort().map(k=>[k,clean(x[k])])):typeof x==='number'?+x.toFixed(6):x
const digest=value=>createHash('sha256').update(JSON.stringify(clean(value))).digest('hex')
const labels={clock:'切点',shot:'版式和读数',effects:'音效',text:'字幕',footage:'外部素材',column:'栏目和主片',frame:'取景'}
export async function editProof(p){
 const cache=new Map()
 const file=async src=>{
  if(!cache.has(src))cache.set(src,await fingerprint(src))
  return cache.get(src)
 }
 const input=p.video||p.voice,host=p.config.host||{}
 const {compositions,...rest}=host
 const column=digest([{...p.config,host:rest},input?await file(input):null,p.size])
 let first=0
 const rows=[]
 for(const {shot,t0,seconds} of p.schedule.plan){
  const end=t0+seconds
  const {_audio,until,...visible}=shot
  const assets=[]
  for(const [kind,names] of Object.entries(usedMedia([shot]))){
   for(const key of [...names].sort()){
    const data=p[kind][key]
    if(!data)continue
    assets.push([kind,key,await file(data.file||data),data.start,data.seconds])
   }
  }
  const T=p.time,beats=[]
  while(first<T.beats.length&&T.beats[first].end<=t0+.000001)first++
  for(let j=first;j<T.beats.length&&T.beats[j].start<end-.000001;j++){
   const b=T.beats[j]
   beats.push([b.text,b.start,b.end,b.chars,T.captionBreaks?.[b.id],T.captionPages?.[b.id],T.captionGates?.[b.id],T.graphicCaptions?.[b.id]])
  }
  const lead=T.titleGates?.[Math.round(t0*T.fps)]
  rows.push({clock:digest([t0,end]),shot:digest(visible),effects:digest(_audio||[]),text:digest(lead?[beats,lead]:beats),
   footage:digest(assets),column,frame:digest(compositions?.[Math.round(t0*30)]||null)})
 }
 return {schema:'shot-proof/1',rows}
}
export function compareProofs(left,right,pairs){
 const load=dir=>{
  const src=path.join(dir,'out','shot-proof.private.json')
  if(!fs.existsSync(src))return null
  const data=JSON.parse(fs.readFileSync(src,'utf8'))
  return data?.schema==='shot-proof/1'&&Array.isArray(data.rows)?data.rows:null
 }
 const a=load(left),b=load(right)
 if(!a||!b)return {verified:false,reason:'旧工程缺少逐镜记录，仅生成并排对照图'}
 const changes=[],same=[]
 for(const [i,j] of pairs){
  const prior=i==null?null:i+1,now=j==null?null:j+1
  if(prior==null||now==null){changes.push({prior,now,fields:[prior?'删镜或移位':'新增或移位']});continue}
  const diff=[]
  for(const [k,label] of Object.entries(labels)){
   if(!a[i]?.[k]||!b[j]?.[k])return {verified:false,reason:'逐镜记录缺项，请逐帧对照'}
   if(a[i][k]!==b[j][k])diff.push(label)
  }
  if(!diff.length)same.push([prior,now])
  else changes.push({prior,now,fields:diff})
 }
 return {verified:true,changes,same}
}
