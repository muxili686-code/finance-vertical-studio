// A private library maps a local file or a whole reusable shot to phrases in the narration.
// Matching is literal and bounded. It never treats a stock filename as a financial claim.
import fs from 'node:fs'
import path from 'node:path'
import {R,lookup} from './components.mjs'
const {must,plain}=R
const still=/\.(?:png|webp|jpe?g)$/i,video=/\.(?:mov|mp4|m4v|mkv|webm)$/i
const object=o=>!!o&&typeof o==='object'&&!Array.isArray(o)
export const grouped={'对照':'rv-h-wipe','双照':'rv-h-contact','三联':'rv-h-strip',
 '叠放':'rv-h-stack','两肩':'rv-h-flanks','主辅':'rv-h-mosaic','斜切':'rv-h-diptych','叠片':'rv-h-fieldnotes',
 '双景':'rv-h-studio','穿插':'rv-h-depth','链路':'rv-h-chain','接力':'rv-h-passes','揭开':'rv-h-iris','肩后':'rv-h-wings','录屏':'rv-h-handset'}
const layouts={'肩侧':'rv-h-float','随讲':'rv-h-inset','实拍':'rv-h-cut','展开':'rv-h-reveal','回切':'rv-hostcut','横片':'rv-softwide','网页':'rv-browser','长图':'rv-pagepan','全屏':'rv-roll','上片':'rv-f-screen','圆窗':'rv-f-orbit'}
export function buildLibrary(folder,{exclude,allowEmpty=false}={}){
 const entries=fs.readdirSync(folder,{withFileTypes:true}).filter(f=>f.isFile()&&(still.test(f.name)||video.test(f.name))
  &&(!exclude||path.relative(exclude,path.join(folder,f.name))!==''))
  .map(f=>f.name).sort((a,b)=>a.localeCompare(b,'zh'))
 must(entries.length||allowEmpty,'素材目录中没有照片、截图或视频')
 const clips={},images={},broll=[],groups=new Map()
 for(const [i,file] of entries.entries()){
  const key='cut'+String(i+1).padStart(3,'0'),{name,ext}=path.parse(file)
  const match=name.match(/^(?:【([^】]+)】|\[([^\]]+)\])[_ ]*(?=\S)/)
  const mark=match?.[1]||match?.[2]||''
  const line=mark.match(/^划线(\d{1,3})-(\d{1,3})-(\d{1,3})$/)
  const scroll=mark.match(/^读报(\d{1,3})-(\d{1,3})$/)
  const layout=Object.hasOwn(layouts,mark)?layouts[mark]:null
  const focus=mark.match(/^放大(\d{1,3})-(\d{1,3})$/)
  const excerpt=mark.match(/^摘录(\d{1,3}(?:\.\d{1,2})?)-(\d{1,3}(?:\.\d{1,2})?)-(\d{1,3}(?:\.\d{1,2})?)$/)
  const multi=Object.hasOwn(grouped,mark)
  const tagged=layout||focus||excerpt||multi||line||scroll||mark==='连剪'||mark==='组接'||mark==='前景'
  const label=tagged?name.slice(match[0].length):name
  const when=[...new Set(label.split(/[_+、，,；;]+/).map(x=>x.trim()).filter(x=>x&&!/^\d+$/.test(x)))]
  const words=(when.length?when:[label]).map(x=>[...x].slice(0,32).join('')).slice(0,24)
  const rule={when:words,...(layout?{layout}:{})}
  const item=still.test(file)?'assets/img/'+key+ext:{clip:key}
  if(typeof item==='string')images[key+ext]=file
  else clips[key]={file,start:0,seconds:8}
  if(excerpt){
   const quote=label.match(/^([^_]+)_([^_]{1,14})$/)
   must(quote&&quote[1].trim()&&quote[2].trim(),'原文请命名为【摘录54.3-10-49】主题_短原文.png')
   const topic=quote[1].trim()
   plain(topic,32)
   const shot={scene:'rv-h-quote',title:'',data:[[item,...excerpt.slice(1).map(x=>+(Number(x)/100).toFixed(4)),quote[2].trim()]],cues:[.11,.54]}
   R.validate(shot)
   broll.push({when:[topic],shot})
  }else if(focus){
   const text=words[0]
   plain(text,14)
   const shot={scene:'rv-h-loupe',title:text,data:[[item,Number(focus[1])/100,Number(focus[2])/100,1.9]],cues:[.21,.5]}
   R.validate(shot)
   broll.push({...rule,shot})
  }else if(multi){
   const pack=label.match(/^([^_]+)_(\d{1,3})_([^_]{1,6})$/)
   must(pack&&pack[1].trim()&&pack[3].trim(),'素材请命名为【'+mark+'】主题_01_短标签')
   const topic=pack[1].trim(),seq=Number(pack[2]),groupKey=mark+'-'+topic
   plain(topic,32)
   if(!groups.has(groupKey))groups.set(groupKey,{rule:{when:[topic]},mark,items:new Map()})
   const group=groups.get(groupKey)
   must(!group.items.has(seq),'素材序号重复 '+label)
   group.items.set(seq,[item,pack[3].trim()])
  }else if(mark==='前景'){
   broll.push({when:words,shot:{scene:'rv-f-screen',title:'',data:[[item]],avatar:true,layout:'front',presentAt:.18}})
  }else if(mark==='连剪'||mark==='组接'){
   const seq=label.match(/^(.+?)_(\d{1,3})$/)
   must(seq&&seq[1].trim(),'连剪素材请命名为【连剪】主题_01、【连剪】主题_02')
   const groupKey=mark+'-'+seq[1]
   if(!groups.has(groupKey))groups.set(groupKey,{rule,mark,items:new Map()})
   const group=groups.get(groupKey)
   must(!group.items.has(+seq[2]),'连剪素材序号重复 '+label)
   group.items.set(+seq[2],item)
  }else if(line||scroll){
   const parts=(line||scroll).slice(1).map(x=>Number(x)/100)
   const shot={scene:line?'rv-f-brief':'rv-f-doc',title:'',data:[[item,...parts]],avatar:true,...line?{img:item}:{}}
   R.validate(shot)
   broll.push({...rule,shot})
  }else broll.push({...rule,...typeof item==='string'?{image:item}:item})
 }
 for(const [key,{rule,items,mark}] of groups){
  if(Object.hasOwn(grouped,mark)){
   const def=R.catalog[grouped[mark]]
   const need=def.composition?.slots??(mark==='三联'?3:2)
   must(items.size===need&&Array.from({length:need},(_,i)=>items.has(i+1)).every(Boolean),'【'+mark+'】需要同一主题，从 01 开始的 '+need+' 个素材 '+key)
   const rows=Array.from({length:need},(_,i)=>items.get(i+1))
   const shot=def.composition?{scene:grouped[mark],title:'',data:def.columns.includes('短注')?rows:[rows.map(([x])=>x)],cues:[...def.example.cues]}:
    {scene:grouped[mark],title:'',data:need===3?rows:[[...rows.flat(),...mark==='对照'?[.5]:[]]]}
   R.validate(shot)
   broll.push({...rule,shot})
   continue
  }
  must(items.size>=2&&items.size<=5,'连剪需要同一主题的 2–5 个素材 '+key)
  const data=Array.from(items).sort(([a],[b])=>a-b).map(([,item])=>[item])
  broll.push({...rule,shot:{scene:mark==='组接'?'rv-h-cut':'rv-f-reel',title:'',data,returnAt:.84,cuts:[],avatar:true}})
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
export function mediaRule(s,anchor=false){
 must(object(s)&&Object.keys(s).every(k=>['when','image','clip','shot','layout','maxUses','allowAdjacent'].includes(k)),'请检查 broll 规则字段')
 const when=Array.isArray(s.when)?s.when:[s.when]
 must(when.length>0&&when.length<=24,'每条规则需要 1 到 24 个口播词')
 for(const word of when)plain(word,32)
 must(s.allowAdjacent==null||typeof s.allowAdjacent==='boolean','allowAdjacent 需要布尔值')
 const max=s.maxUses??1
 must(Number.isInteger(max)&&max>0&&max<=50,'maxUses 需要 1–50 的整数')
 must([s.shot,s.image,s.clip].filter(v=>v!=null).length===1,'每条规则只填 shot、image 或 clip 之一')
 let shot=s.shot
 if(shot){
  must(!s.layout&&object(shot)&&lookup(shot.scene)?.media,'shot 需要带素材位的媒体组件')
  must(['start','until','seconds','says'].every(k=>!Object.hasOwn(shot,k)),'broll 中的镜头沿用本片口播和切点，请删去时间和 says')
 }else{
  const scene=s.layout||(anchor?'rv-h-cut':'rv-roll')
  must(Object.values(layouts).includes(scene),'请选择肩侧、实拍、全屏、横片、回切、随讲、展开、网页、长图、上片或圆窗，多素材可填写 shot')
  const item=s.clip!=null?{clip:s.clip}:s.image
  shot={scene,title:'',data:[scene==='rv-browser'?[item,'']:scene==='rv-pagepan'?[item,0,1,'']:[item]]}
  if(scene==='rv-h-reveal')shot.cues=[.12,.76]
  if(scene==='rv-h-inset')shot.cues=[.085,.81]
  if(scene==='rv-h-float')shot.cues=[.06,.82]
  if(scene==='rv-h-cut')Object.assign(shot,{cuts:[],returnAt:.81})
  if(scene==='rv-hostcut')Object.assign(shot,{img:'街景',cues:[.19,.76]})
 }
 return {when,shot,max,used:0,allowAdjacent:s.allowAdjacent===true}
}
export function insertMedia(shots,rules,hasHost,anchor=false){
 must(Array.isArray(rules)&&rules.length<=1000,'broll 需要最多 1000 条素材规则')
 const pool=rules.map(s=>mediaRule(s,anchor)),hits=[]
 let last=-2
 const result=shots.map((shot,i)=>{
  if(!['rv-rest','rv-cueword','rv-aside','rv-bookmark','rv-hook','rv-answer'].includes(shot.scene))return shot
  const line=shot.says.toLowerCase().replace(/\s+/g,'')
  const choices=pool.flatMap(q=>q.used<q.max&&(i-last!==1||q.allowAdjacent)?q.when.filter(w=>line.includes(w.toLowerCase().replace(/\s+/g,''))).map(w=>[w,q]):[])
  choices.sort(([a,x],[b,y])=>b.length-a.length||x.used-y.used)
  if(!choices.length)return shot
  const [word,match]=choices[0]
  const p={...structuredClone(match.shot),says:shot.says}
  for(const k of ['start','hero'])if(shot[k]!=null)p[k]=shot[k]
  if(!hasHost&&p.scene==='rv-h-contact'){p.scene='rv-h-wipe';p.data[0].push(.5);p.cues=[.09,.47]}
  if(!hasHost&&['rv-hostcut','rv-h-reveal','rv-h-inset'].includes(p.scene)){p.scene='rv-roll';delete p.img;delete p.cues}
  if(hasHost&&['rv-softwide','rv-browser','rv-f-screen','rv-f-orbit'].includes(p.scene))p.avatar??=true
  if(!hasHost&&['rv-f-reel','rv-h-cut'].includes(p.scene))p.returnAt=1
  if(!hasHost&&p.scene==='rv-f-brief'&&JSON.stringify(p.img)===JSON.stringify(p.data[0][0])){
   const [v,row]=p.data[0];p.scene='rv-f-doc';p.data=[[v,row,row]];delete p.img
  }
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
