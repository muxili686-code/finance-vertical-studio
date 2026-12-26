// A private library maps a local file or a whole reusable shot to phrases in the narration.
// Matching is literal and bounded. It never treats a stock filename as a financial claim.
import fs from 'node:fs'
import path from 'node:path'
import {R,lookup} from './components.mjs'
const {must,plain}=R
const still=/\.(?:png|webp|jpe?g)$/i,video=/\.(?:mov|mp4|m4v|mkv|webm)$/i
const object=o=>!!o&&typeof o==='object'&&!Array.isArray(o)
const layouts={'回切':'rv-hostcut','横片':'rv-softwide','网页':'rv-browser','长图':'rv-pagepan','全屏':'rv-roll'}
export function buildLibrary(folder,{exclude,allowEmpty=false}={}){
 const entries=fs.readdirSync(folder,{withFileTypes:true}).filter(f=>f.isFile()&&(still.test(f.name)||video.test(f.name))
  &&(!exclude||path.relative(exclude,path.join(folder,f.name))!==''))
  .map(f=>f.name).sort((a,b)=>a.localeCompare(b,'zh'))
 must(entries.length||allowEmpty,'素材目录中没有照片、截图或视频')
 const clips={},images={},broll=[]
 for(const [i,file] of entries.entries()){
  const key='cut'+String(i+1).padStart(3,'0'),{name,ext}=path.parse(file)
  const tag=name.match(/^(?:【(回切|横片|网页|长图|全屏)】|\[(回切|横片|网页|长图|全屏)\])[_ ]*(?=\S)/)
  const label=tag?name.slice(tag[0].length):name
  const when=[...new Set(label.split(/[_+、，,；;]+/).map(x=>x.trim()).filter(x=>x&&!/^\d+$/.test(x)))]
  const words=(when.length?when:[label]).map(x=>[...x].slice(0,32).join('')).slice(0,24)
  const rule={when:words,...(tag?{layout:layouts[tag[1]||tag[2]]}:{})}
  if(still.test(file)){images[key+ext]=file;broll.push({...rule,image:'assets/img/'+key+ext})}
  else {clips[key]={file,start:0,seconds:8};broll.push({...rule,clip:key})}
 }
 return {clips,images,broll}
}
export function readLibrary(file,options={}){
 const folder=fs.statSync(file).isDirectory()
 const dir=folder?file:path.dirname(file)
 const data=folder?buildLibrary(file,{...options,allowEmpty:true}):JSON.parse(fs.readFileSync(file,'utf8').replace(/^\uFEFF/,''))
 must(object(data)&&Object.keys(data).every(k=>['images','clips','broll'].includes(k))&&Array.isArray(data.broll),'素材库只包含 clips、images 和 broll')
 const full=x=>{
  must(typeof x==='string'&&!/^(?:https?:|data:|file:|\\\\|\/\/)/i.test(x),'素材库只接受本地素材路径')
  return path.resolve(dir,x)
 }
 const images=Object.fromEntries(Object.entries(data.images||{}).map(([k,v])=>[k,full(v)]))
 const clips=Object.fromEntries(Object.entries(data.clips||{}).map(([k,v])=>[k,typeof v==='string'?full(v):{...v,file:full(v.file)}]))
 return {...data,images,clips}
}
function rule(s){
 must(object(s)&&Object.keys(s).every(k=>['when','image','clip','shot','layout','maxUses'].includes(k)),'请检查 broll 规则字段')
 const when=Array.isArray(s.when)?s.when:[s.when]
 must(when.length>0&&when.length<=24,'每条规则需要 1 到 24 个口播词')
 for(const word of when)plain(word,32)
 const max=s.maxUses??1
 must(Number.isInteger(max)&&max>0&&max<=50,'maxUses 需要 1–50 的整数')
 must([s.shot,s.image,s.clip].filter(v=>v!=null).length===1,'每条规则只填 shot、image 或 clip 之一')
 let shot=s.shot
 if(shot){
  must(!s.layout&&object(shot)&&lookup(shot.scene)?.media,'shot 需要带素材位的媒体组件')
  must(['start','until','seconds','says'].every(k=>!Object.hasOwn(shot,k)),'broll 中的镜头沿用本片口播和切点，请删去时间和 says')
 }else{
  const scene=s.layout||'rv-roll'
  must(Object.values(layouts).includes(scene),'请选择全屏、横片、回切、网页或长图组件，多素材可填写 shot')
  const item=s.clip!=null?{clip:s.clip}:s.image
  shot={scene,title:'',data:[scene==='rv-browser'?[item,'']:scene==='rv-pagepan'?[item,0,1,'']:[item]]}
  if(scene==='rv-hostcut')Object.assign(shot,{img:'街景',cues:[.19,.76]})
 }
 return {when,shot,max,used:0}
}
export function insertMedia(shots,rules,hasHost){
 must(Array.isArray(rules)&&rules.length<=1000,'broll 需要最多 1000 条素材规则')
 const pool=rules.map(rule),hits=[]
 let last=-2
 const result=shots.map((shot,i)=>{
  if(i-last===1||!['rv-rest','rv-cueword','rv-aside','rv-bookmark','rv-hook','rv-answer'].includes(shot.scene))return shot
  const line=shot.says.toLowerCase().replace(/\s+/g,'')
  const choices=pool.flatMap(q=>q.used<q.max?q.when.filter(w=>line.includes(w.toLowerCase().replace(/\s+/g,''))).map(w=>[w,q]):[])
  choices.sort(([a,x],[b,y])=>b.length-a.length||x.used-y.used)
  if(!choices.length)return shot
  const [word,match]=choices[0]
  const p={...structuredClone(match.shot),says:shot.says}
  for(const k of ['start','hero'])if(shot[k]!=null)p[k]=shot[k]
  if(!hasHost&&p.scene==='rv-hostcut'){p.scene='rv-roll';delete p.img;delete p.cues}
  if(hasHost&&['rv-softwide','rv-browser'].includes(p.scene))p.avatar??=true
  match.used++;last=i
  hits.push({n:i+1,word,scene:p.scene,clips:R.mediaRefs(p).map(x=>x.clip)})
  return p
 })
 return {shots:result,hits}
}
export function usedMedia(shots){
 const keys=new Set(),images=new Set()
 for(const s of shots){
  for(const ref of R.mediaRefs(s))keys.add(ref.clip)
  if(Array.isArray(s.clip))keys.add(s.clip[0])
  const visit=v=>{
   if(typeof v==='string'&&v.startsWith('assets/img/'))images.add(v.slice(11))
   else if(v&&typeof v==='object')Object.values(v).forEach(visit)
  }
  visit(s)
 }
 return {clips:keys,images}
}
