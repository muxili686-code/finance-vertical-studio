// Compare only local files that pass the same path and scope checks as a
// render. A renamed file has the same identity. A recut needs a visual check.
import fs from 'node:fs'
import {createHash} from 'node:crypto'
import {usedMedia} from './materials.mjs'

export async function fingerprint(file){
 const h=createHash('sha256')
 for await(const b of fs.createReadStream(file))h.update(b)
 return h.digest('hex')
}
export async function identities(assets,resolve,host,cache=new Map()){
 const rows=[],sizes=new Map()
 for(const kind of ['images','clips','host']){
  const items=kind==='host'?(host?{host}:{}):assets[kind]
  for(const [name,val] of Object.entries(items||{})){
   const raw=val?.file??val
   if(typeof raw!=='string')continue
   let file
   try{file=resolve(raw)}catch{continue} // Missing used items still fail normal preflight.
   const size=fs.statSync(file).size
   if(!sizes.has(size))sizes.set(size,new Set())
   sizes.get(size).add(file)
   rows.push({kind,name,file,size})
  }
 }
 const keys={clips:new Map(),images:new Map(),ranges:new Map()}
 for(const {kind,name,file,size} of rows){
  if(!cache.has(file)&&sizes.get(size).size>1)cache.set(file,await fingerprint(file))
  const id=cache.has(file)?'bytes/'+cache.get(file):'path/'+file
  if(kind==='host')keys.host=id
  else{
   keys[kind].set(name,id)
   const clip=assets.clips?.[name]
   if(kind==='clips'&&Number.isFinite(clip?.seconds)&&clip.seconds>0){
    const start=clip.start??0
    if(Number.isFinite(start)&&start>=0)keys.ranges.set(name,[start,start+clip.seconds])
   }
  }
 }
 return keys
}
export function sourceReview(shots,keys){
 const groups=new Map()
 for(const [i,shot] of shots.entries()){
  for(const [kind,names] of Object.entries(usedMedia([shot]))){
   for(const name of names){
    const id=keys[kind].get(name)
    if(!id)continue
    if(!groups.has(id))groups.set(id,{kind,host:id===keys.host,aliases:new Set(),shots:new Set(),again:false})
    const g=groups.get(id)
    if(g.aliases.has(name))g.again=true
    g.aliases.add(name)
    g.shots.add(i+1)
   }
  }
 }
 const repeated=[]
 for(const {kind,aliases,shots,host,again} of groups.values()){
  // Two different sections of one source reel are not duplicate shots.
  // Preserve the stricter warning for overlap, reused aliases and the host.
  if(kind==='clips'&&!host&&!again&&aliases.size>1){
   const windows=[...aliases].map(a=>keys.ranges?.get(a)).filter(Boolean).sort((a,b)=>a[0]-b[0])
   if(windows.length===aliases.size&&windows.every((v,i)=>!i||v[0]>=windows[i-1][1]-.00001))continue
  }
  if(shots.size>1||aliases.size>1||host)repeated.push({kind,host,aliases:[...aliases],shots:[...shots]})
 }
 return {method:'exact-file',unique:groups.size,repeated}
}
