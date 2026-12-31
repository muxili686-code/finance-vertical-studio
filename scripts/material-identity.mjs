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
 const keys={clips:new Map(),images:new Map()}
 for(const {kind,name,file,size} of rows){
  if(!cache.has(file)&&sizes.get(size).size>1)cache.set(file,await fingerprint(file))
  const id=cache.has(file)?'bytes/'+cache.get(file):'path/'+file
  if(kind==='host')keys.host=id
  else keys[kind].set(name,id)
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
    if(!groups.has(id))groups.set(id,{kind,host:id===keys.host,aliases:new Set(),shots:new Set()})
    const g=groups.get(id)
    g.aliases.add(name)
    g.shots.add(i+1)
   }
  }
 }
 const repeated=[]
 for(const {kind,aliases,shots,host} of groups.values()){
  if(shots.size>1||aliases.size>1||host)repeated.push({kind,host,aliases:[...aliases],shots:[...shots]})
 }
 return {method:'exact-file',unique:groups.size,repeated}
}
