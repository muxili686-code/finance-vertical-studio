import fs from 'node:fs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import {createHash,randomUUID} from 'node:crypto'
import {spawnSync} from 'node:child_process'
import {fingerprint} from './material-identity.mjs'
import {cosine,modelID} from './vision-model.mjs'

export const visualExt=/\.(?:mov|mp4|m4v|webm|mkv|png|jpe?g|webp)$/i
const photo=/\.(?:png|jpe?g|webp)$/i
const cacheRoot=fileURLToPath(new URL('../out/vision-cache/',import.meta.url))
const revision=modelID+'-cut2-v1'
const limits={files:400,entries:12000,depth:12,frames:1800,total:36000}
const bytes=224*224*3
const must=(ok,msg)=>{if(!ok)throw Error(msg)}
const bounded=(x,lo,hi)=>Math.min(hi,Math.max(lo,x))
export const round=x=>Math.round(x*1000)/1000
const key=f=>process.platform==='win32'?f.toLowerCase():f
const inside=(root,file)=>{
 const rel=path.relative(root,file)
 return rel!=='..'&&!rel.startsWith('..'+path.sep)&&!path.isAbsolute(rel)
}
export function mediaFolder(folder,{dir=process.cwd(),allowRoot}={}){
 must(typeof folder==='string'&&folder.trim()&&!/^(?:[a-z]+:|\\\\|\/\/)/i.test(folder.replace(/^[a-z]:[\\/]/i,''))&&!folder.includes('\0'),'请提供本地素材目录')
 const full=path.resolve(dir,folder)
 const root=allowRoot&&fs.realpathSync(allowRoot)
 if(root)must(inside(root,full),'文件超出已配置的素材目录')
 must(!fs.lstatSync(full).isSymbolicLink(),'请直接选择素材目录，不能使用链接')
 const real=fs.realpathSync(full)
 if(root)must(inside(root,real),'文件超出已配置的素材目录')
 must(fs.statSync(real).isDirectory()&&path.dirname(real)!==real,'请指定一个素材子目录')
 return real
}
function list(folder){
 let count=0,ignored=0,truncated=false
 const files=[]
 function visit(parent,depth){
  if(depth>limits.depth){truncated=true;return}
  let entries
  try{entries=fs.readdirSync(parent,{withFileTypes:true})}catch{ignored++;return}
  entries.sort((a,b)=>a.name<b.name?-1:a.name>b.name?1:0)
  for(const e of entries){
   if(++count>limits.entries||files.length>=limits.files){truncated=true;return}
   if(e.name.startsWith('.')||e.isSymbolicLink()){ignored++;continue}
   const child=path.join(parent,e.name)
   if(e.isDirectory()){
    if(!/^(?:node_modules|out|projects|cache|dist|build|\$recycle\.bin|system volume information)$/i.test(e.name))visit(child,depth+1)
   }else if(e.isFile()&&visualExt.test(e.name))files.push(child)
  }
 }
 visit(folder,0)
 return {files,ignored,truncated}
}
function decode(exe,args,maxBuffer){
 const r=spawnSync(exe,['-v','error','-protocol_whitelist','file,pipe','-threads','2',...args].map(String),
  {windowsHide:true,stdio:['ignore','pipe','pipe'],maxBuffer,timeout:65000})
 must(!r.error&&r.status===0,'无法解码或读取超时')
 return r.stdout
}
function probe(file){
 const image=photo.test(file)
 // Reject masquerading playlists / concatenation scripts before ffprobe.
 const header=Buffer.alloc(16),fd=fs.openSync(file,'r')
 try{fs.readSync(fd,header,0,16,0)}finally{fs.closeSync(fd)}
 const magic=header.readUInt32BE(0)
 const valid=image?(/\.png$/i.test(file)?magic===0x89504e47:/\.webp$/i.test(file)?
  header.toString('ascii',0,4)==='RIFF'&&header.toString('ascii',8,12)==='WEBP':(magic>>>8)===0xffd8ff):
  /\.(mkv|webm)$/i.test(file)?magic===0x1a45dfa3:['ftyp','moov','mdat','free','wide','skip'].includes(header.toString('ascii',4,8))
 must(valid,'无法解码，扩展名和文件格式不一致')
 const data=JSON.parse(decode('ffprobe',['-select_streams','v:0','-show_entries','format=duration:stream=codec_name,width,height,duration:stream_side_data=rotation:stream_disposition=attached_pic','-of','json',file],262144))
 const s=data.streams?.[0]
 must(s?.width&&s.height&&!s.disposition?.attached_pic,'缺少可用画面')
 let {width:w,height:h}=s
 if(s.side_data_list?.some(x=>Math.abs(x.rotation)%180===90))[w,h]=[h,w]
 must(Math.min(w,h)>=360&&Math.max(w,h)>=640&&w*h<=36000000,'分辨率不合适')
 const duration=image?0:Number(s.duration)||Number(data.format?.duration)
 must(image||Number.isFinite(duration)&&duration>=1.7,'可用时长不足')
 const step=duration<=120?.5:duration<=600?1:2
 const count=image?1:Math.floor(duration/step)
 must(count<=limits.frames,'长片超过一小时，请分段后再试')
 return {kind:image?'image':'video',w,h,duration:round(duration),step,count}
}
// Read the entire clip, not only the opening. One bounded group of frames
// at a time. No audio, filename, captions or other side channels go to CLIP.
function sample(file,meta,first,count){
 const {kind,step}=meta,image=kind==='image'
 const scale='scale=224:224:flags=bicubic,format=rgb24'
 const raw=decode('ffmpeg',['-nostdin',...image?[]:['-ss',round(first*step)],'-i',file,'-map','0:v:0','-an','-sn','-dn','-frames:v',count,
  '-vf',image?scale:'fps=1/'+step+','+scale,'-f','rawvideo','pipe:1'],(count+1)*bytes)
 must(raw.length&&raw.length%bytes===0,'取样不完整')
 return Array.from({length:raw.length/bytes},(_,i)=>raw.subarray(i*bytes,(i+1)*bytes))
}
export function previewFrame(file,at){
 return decode('ffmpeg',['-nostdin',...photo.test(file)?[]:['-ss',round(at)],'-i',file,'-map','0:v:0','-frames:v','1','-an',
  '-vf','scale=384:256:force_original_aspect_ratio=decrease,setsar=1','-q:v','3','-c:v','mjpeg','-f','image2pipe','pipe:1'],524288)
}
// Low-resolution luma, edge centroid, exposure, motion and perceptual hash.
export function features(rgb,prev){
 const luma=new Uint8Array(56*56),grid=new Float32Array(64)
 let sum=0,sq=0,edge=0,sx=0,sy=0,delta=0
 for(let i=0;i<luma.length;i++){
  const x=i%56,y=Math.floor(i/56),j=((y*4+2)*224+x*4+2)*3
  const v=luma[i]=(rgb[j]*77+rgb[j+1]*150+rgb[j+2]*29)>>8
  sum+=v;sq+=v*v
  grid[Math.floor(y/7)*8+Math.floor(x/7)]+=v/49
  if(prev)delta+=Math.abs(v-prev[i])
  if(x&&y){
   const g=Math.abs(v-luma[i-1])+Math.abs(v-luma[i-56])
   edge+=g;sx+=g*x/56;sy+=g*y/56
  }
 }
 const mean=sum/luma.length,sd=Math.sqrt(Math.max(0,sq/luma.length-mean**2)),detail=edge/luma.length
 const good=mean>10&&mean<245&&sd>=12&&detail>=2
 const quality=good?round(.55*bounded(detail/29,0,1)+.45*bounded(sd/60,0,1)):0
 const focus=v=>round(bounded(edge?v/edge:.5,.31,.69))
 const hash=Buffer.alloc(8)
 grid.forEach((v,i)=>{if(v>=mean)hash[i>>3]|=1<<(i%8)})
 return {luma,data:{quality,x:focus(sx),y:focus(sy),motion:round(delta/luma.length/255),hash:hash.toString('hex')}}
}
async function analyze(file,meta,model){
 let prev
 const rows=[]
 for(let first=0;first<meta.count;first+=48){
  const frames=sample(file,meta,first,Math.min(48,meta.count-first))
  const data=frames.map(rgb=>{
   const {luma,data}=features(rgb,prev);prev=luma
   return data
  })
  const embeddings=await model.pictures(frames.filter((_,i)=>data[i].quality))
  for(const f of data){
   const v=f.quality?embeddings.shift():null
   const last=rows.at(-1)?.v
   const cut=!v||!last||f.motion>.26||cosine(last,v)<.82||f.motion>.11&&cosine(last,v)<.92
   rows.push({...f,cut,v})
  }
  if(frames.length<48)break
 }
 must(rows.some(f=>f.v),'过暗、过曝或缺少有效细节')
 return {...meta,rows}
}

// Cache is private, content-addressed and independent of the source path.
// Always bind files, types and timing to the current folder and probe.
function cacheName(root,digest,kind){
 return path.join(root,createHash('sha256').update(revision+'|'+kind+'|'+digest).digest('hex')+'.json')
}
function readCache(file,meta){
 try{
  const info=fs.lstatSync(file)
  if(!info.isFile()||info.size>meta.count*3500+1024)return
  const {rows,version}=JSON.parse(fs.readFileSync(file,'utf8'))
  if(version!==revision||!rows.length||rows.length>meta.count)return
  for(const f of rows){
   if(![f.x,f.y,f.quality,f.motion].every(n=>Number.isFinite(n)&&n>=0&&n<=1)||
     typeof f.cut!=='boolean'||!/^[0-9a-f]{16}$/.test(f.hash)||!!f.v!==!!f.quality)return
   if(f.v){
    const buf=Buffer.from(f.v,'base64')
    if(buf.length!==2048)return
    const v=new Float32Array(Uint8Array.from(buf).buffer)
    if(!(Math.abs(cosine(v,v)-1)<.001))return
    f.v=v
   }
  }
  if(!rows.some(x=>x.v))return
  return {...meta,rows}
 }catch{return}
}
function saveCache(file,item){
 const temp=file+'.'+randomUUID()+'.tmp'
 try{
  const rows=item.rows.map(f=>({...f,v:f.v?Buffer.from(f.v.buffer,f.v.byteOffset,f.v.byteLength).toString('base64'):null}))
  fs.writeFileSync(temp,JSON.stringify({version:revision,rows}),{flag:'wx',mode:0o600})
  fs.renameSync(temp,file)
  return true
 }catch{return false}
 finally{try{fs.unlinkSync(temp)}catch{}}
}
export function openIndex(model,{cache=cacheRoot,notify}={}){
 let writable=!!cache
 if(cache){
  try{
   fs.mkdirSync(cache,{recursive:true})
   writable=fs.lstatSync(cache).isDirectory()&&fs.realpathSync(cache)===path.resolve(cache)
  }catch{writable=false}
 }
 const stats={files:0,indexed:0,reused:0,duplicates:0,excluded:0,ignored:0,frames:0,truncated:false,cache:writable}
 const skipped=[],items=[],seen=new Set()
 const skip=(file,reason)=>{if(skipped.length<50)skipped.push({file,reason})}
 async function add(file,label){
  if(stats.frames>=limits.total){stats.truncated=true;return}
  const before=fs.statSync(file)
  const digest=await fingerprint(file)
  if(seen.has(digest)){stats.duplicates++;return}
  const meta=probe(file)
  if(meta.count+stats.frames>limits.total){stats.truncated=true;skip(label,'已达到本次索引帧数上限');return}
  const dest=writable&&cacheName(cache,digest,meta.kind)
  let item=dest&&readCache(dest,meta)
  const reused=!!item
  if(!item){
   notify?.('本地识别第 '+(items.length+1)+' 份素材，取样 '+meta.count+' 帧\n')
   item=await analyze(file,meta,model)
  }
  const after=fs.statSync(file)
  must(before.size===after.size&&before.mtimeMs===after.mtimeMs,'索引过程中源文件发生变化')
  if(!reused&&dest&&!saveCache(dest,item))stats.cache=false
  seen.add(digest)
  stats[reused?'reused':'indexed']++
  stats.frames+=item.rows.length
  const full={...item,file,label,digest}
  items.push(full)
  return full
 }
 async function scan(folder,exclude=[]){
  const {files,ignored,truncated}=list(folder)
  Object.assign(stats,{files:files.length,ignored,truncated})
  const banned=new Set(),sizes=new Map()
  for(const raw of exclude.filter(Boolean)){
   try{
    const f=fs.realpathSync(raw),size=fs.statSync(f).size
    banned.add(key(f))
    if(!sizes.has(size))sizes.set(size,[])
    sizes.get(size).push(f)
   }catch{}
  }
  // Only hash a host or manual input if a same-size candidate exists.
  for(const raw of files){
   const name=path.relative(folder,raw).split(path.sep).join('/')
   try{
    const file=fs.realpathSync(raw)
    must(inside(folder,file)&&visualExt.test(file)&&fs.lstatSync(file).isFile(),'文件超出素材目录')
    if(banned.has(key(file))){stats.excluded++;continue}
    const size=fs.statSync(file).size
    if(sizes.has(size)){
     for(const f of sizes.get(size))seen.add(await fingerprint(f))
     sizes.delete(size)
    }
    await add(file,name)
   }catch(e){
    skip(name,/^(无法解码|取样|缺少|分辨率|可用时长|长片|过暗|文件超出|索引过程中)/.test(e.message)?e.message:'文件不可用或本地识别失败')
   }
  }
  return items
 }
 return {scan,add,stats,items,skipped}
}

// Three actual 9:16 crops at the same timestamps, arranged side by side.
// x/y are CSS object-position fractions, consistent with the renderer.
export function cropSamples(hit,positions){
 const {file,meta:{kind,w,h,start,seconds}}=hit
 const img=kind==='image',count=img?1:3
 const width=Math.floor(Math.min(w,h*9/16)/2)*2,height=Math.floor(Math.min(h,w*16/9)/2)*2
 const branches=positions.map(({x,y},i)=>'[s'+i+']crop='+[width,height,Math.floor((w-width)*x/2)*2,Math.floor((h-height)*y/2)*2].join(':')+
  ',scale=224:224:flags=bicubic,setsar=1[c'+i+']')
 const graph=(img?'':'fps=3/'+seconds+',')+'split=3[s0][s1][s2];'+branches.join(';')+';[c0][c1][c2]hstack=inputs=3,format=rgb24'
 const raw=decode('ffmpeg',['-nostdin',...img?[]:['-ss',start],'-i',file,'-map','0:v:0','-an','-sn','-frames:v',count,'-vf',graph,'-f','rawvideo','pipe:1'],(count+1)*3*bytes)
 must(raw.length===count*3*bytes,'裁切样本不完整')
 const out=[]
 for(let p=0;p<3;p++){
  for(let f=0;f<count;f++){
   const target=Buffer.allocUnsafe(bytes)
   for(let y=0;y<224;y++){
    const line=224*3,offset=((f*224+y)*3+p)*line
    raw.copy(target,y*line,offset,offset+line)
   }
   out.push(target)
  }
 }
 return {out,count,width,height}
}
