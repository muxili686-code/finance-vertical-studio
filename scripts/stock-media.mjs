import fs from 'node:fs'
import path from 'node:path'
import {spawnSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {publicSearch} from './stock-net.mjs'
import {brief,stockScope,topics} from './stock-brief.mjs'

export const mediaExt=/\.(?:mp4|mov|m4v|webm|mkv|jpe?g|png|webp)$/i
const photo=/\.(?:jpe?g|png|webp)$/i
const shortHash=key=>createHash('sha256').update(key).digest('hex').slice(0,18)
const must=(x,msg)=>{if(!x)throw Error(msg)}
const local=(cmd,args)=>{
 const r=spawnSync(cmd,args,{windowsHide:true,timeout:24000,maxBuffer:3200000,stdio:['ignore','pipe','pipe']})
 must(!r.error&&r.status===0,'无法解码')
 return r.stdout
}
const ff=(...args)=>local('ffmpeg',['-nostdin','-v','error','-n','-protocol_whitelist','file,pipe','-threads','2',...args].map(String))
const round=x=>Math.round(x*1000)/1000
const metadata=f=>JSON.parse(local('ffprobe',['-v','error','-protocol_whitelist','file,pipe','-select_streams','v:0','-show_entries','stream=codec_name,width,height,duration:format=duration:stream_side_data=rotation','-of','json',f]))
export function quality(file,start=0){
 const img=photo.test(file)
 must(mediaExt.test(file)&&Number.isFinite(start)&&start>=0&&(img?start===0:true),'无效的素材或起点')
 const info=metadata(file),s=info.streams?.[0]
 must(s?.width>0&&s.height>0,'没有画面')
 let w=s.width,h=s.height
 if(s.side_data_list?.some(x=>Math.abs(x.rotation)%180===90))[w,h]=[h,w]
 must(Math.min(w,h)>=360&&Math.max(w,h)>=640&&w*h<=36000000,'分辨率不合适')
 const available=img?0:(Number(s.duration)||Number(info.format?.duration))-start
 must(img||Number.isFinite(available)&&available>=1.7,'可用时长不足')
 const trial=img?[0]:[.11,.47,.8].map(t=>round(start+Math.min(available,7)*t))
 const stats=[]
 for(const at of trial){
  const bytes=ff(...img?[]:['-ss',at],'-i',file,'-map','0:v:0','-frames:v','1','-an','-vf','scale=96:54:flags=area,format=gray','-f','rawvideo','pipe:1')
  must(bytes.length===96*54,'空白或不完整的取样')
  let sum=0,squares=0,edges=0
  const zones=[0,0,0,0,0]
  for(let i=0;i<bytes.length;i++){
   const v=bytes[i],x=i%96
   sum+=v;squares+=v*v
   if(x>0&&i>=96){
    const gradient=Math.abs(v-bytes[i-1])+Math.abs(v-bytes[i-96])
    edges+=gradient;zones[Math.floor(x*5/96)]+=gradient
   }
  }
  const brightness=sum/bytes.length,contrast=Math.sqrt(Math.max(0,squares/bytes.length-brightness**2))
  stats.push({brightness,contrast,edge:edges/bytes.length,x:edges?zones.reduce((a,v,k)=>a+v*(k+.5)/5,0)/edges:.5})
 }
 const valid=stats.filter(s=>s.brightness>=11&&s.brightness<=244&&s.contrast>=12&&s.edge>=1.8)
 must(valid.length>=(img?1:2),'过暗、过曝或缺少有效细节')
 const avg=k=>valid.reduce((a,x)=>a+x[k],0)/valid.length
 const score=round((img?0:2)+Math.min(2,Math.min(w,h)/630)+Math.min(1,avg('edge')/23)+Math.min(1,avg('contrast')/60))
 return {kind:img?'image':'video',w,h,start,seconds:round(Math.min(available,12)),x:round(Math.max(.34,Math.min(.66,avg('x')))),score}
}
// Decode only the media types verified by their headers. Discard audio, metadata
// and original names. Store one new canonical clip for repeated local projects.
export function cacheFile(folder,entry){
 const segment=shortHash(entry.source+'-'+entry.id+'-'+entry.url)
 return path.join(folder,segment+(entry.kind==='video'?'.mp4':'.jpg'))
}
export async function cacheItem(folder,v,network){
 const dest=cacheFile(folder,v)
 fs.mkdirSync(folder,{recursive:true})
 must(!fs.lstatSync(folder).isSymbolicLink(),'缓存位置异常')
 if(fs.existsSync(dest)){
  must(fs.lstatSync(dest).isFile(),'缓存项异常')
  return {file:dest,meta:quality(dest),cached:true}
 }
 const bytes=await network.download(v),isVid=v.kind==='video'
 const sig=bytes.subarray(0,12)
 must(isVid?sig.toString('ascii',4,8)==='ftyp':
  sig.subarray(0,3).equals(Buffer.from([255,216,255]))||sig.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]))||sig.subarray(0,4).toString()==='RIFF'&&sig.subarray(8,12).toString()==='WEBP','下载项与素材类型不符')
 const tmp=fs.mkdtempSync(path.join(folder,'read-'))
 const input=path.join(tmp,isVid?'raw.mp4':'raw.img'),output=path.join(tmp,path.basename(dest))
 try{
  fs.writeFileSync(input,bytes,{flag:'wx'})
  const video=metadata(input).streams?.[0]
  must(video?.width*video?.height>0&&video.width*video.height<=36000000,'素材尺寸异常')
  ff('-i',input,'-map','0:v:0','-an','-sn','-dn','-map_metadata','-1','-map_chapters','-1','-vf',"scale='min(1920,iw)':-2",...isVid?
    ['-t','12','-c:v','libx264','-crf','19','-pix_fmt','yuv420p','-movflags','+faststart']:['-frames:v','1','-q:v','2'],output)
  const meta=quality(output)
  fs.copyFileSync(output,dest,fs.constants.COPYFILE_EXCL)
  return {file:dest,meta,cached:false}
 }finally{
  for(const f of [input,output])if(fs.existsSync(f))fs.unlinkSync(f)
  fs.rmdirSync(tmp)
 }
}
function getPool(pool){
 if(!pool)return []
 const x=JSON.parse(fs.readFileSync(pool,'utf8').replace(/^\uFEFF/,''))
 must(x.schema==='stock/1'&&Array.isArray(x.items)&&x.items.length<=1000,'素材池应使用 stock/1，最多 1000 项')
 return x.items.map((v,i)=>{
  must(v&&typeof v==='object'&&typeof v.file==='string'&&mediaExt.test(v.file)&&topics.some(t=>t.id===v.topic),'请检查素材池第 '+(i+1)+' 项的主题或文件')
  must(v.start==null||Number.isFinite(v.start)&&v.start>=0,'素材起点需要非负秒数')
  for(const key of ['x','y'])must(v[key]==null||Number.isFinite(v[key])&&v[key]>=0&&v[key]<=1,'焦点坐标应在 0–1')
  return {...v,order:i}
 })
}
const keyOf=f=>process.platform==='win32'?f.toLowerCase():f
export async function sourceMedia({mode,pool,resolve,video,beats,rules,exclude,marks,cache,occupied=[],search=publicSearch,notify}){
 must(['local','web','plan'].includes(mode),'findMedia 支持 plan、local 或 web')
 const report={mode,...brief(beats,{rules,exclude,marks}),selected:[],skippedFiles:[],gaps:[]}
 const lib={images:{},clips:{},broll:[]}
 if(mode==='plan')return {report,lib}
 const inputs=getPool(pool),seen=new Set([video,...occupied].filter(Boolean).map(keyOf))
 const media=new Map()
 let network,lookups=0
 try{
  for(const t of report.requests){
   if(report.selected.length>=12||lib.broll.length+rules.length>=1000){report.gaps.push({topic:t.topic,reason:'已达到本片自动素材限额'});continue}
   const files=[]
   for(const v of inputs.filter(s=>s.topic===t.topic).slice(0,8)){
    try{
     const file=resolve(v.file)
     if(seen.has(keyOf(file)))continue
     const id=file+'@'+(v.start||0)
     if(!media.has(id))media.set(id,quality(file,v.start||0))
     const meta=media.get(id)
     files.push({file,meta,x:v.x,y:v.y,record:{source:'local',item:v.order+1}})
    }catch(e){
     report.skippedFiles.push({item:v.order+1,topic:t.topic,reason:/无法解码|分辨率|可用时长|过暗/.test(e.message)?e.message:'文件不可用或超出素材目录'})
    }
   }
   let match=files.sort((a,b)=>b.meta.score-a.meta.score)[0],reason=mode==='web'?'未找到符合条件的公开素材':'本地素材池没有合适的素材'
   if(!match&&mode==='web'&&lookups<5){
    lookups++
    network??=search()
    notify?.('检索通用实拍 '+t.word+'\n')
    try{
     const results=await network.find(t.topic)
     for(const v of results.slice(0,3)){
      if(seen.has(keyOf(cacheFile(cache,v))))continue
      try{
       const result=await cacheItem(cache,v,network)
       const {title,source,page,license,creator}=v
       match={...result,record:{title,source,page,license,creator,cached:result.cached}}
       break
      }catch{reason='公开素材未通过解码或画质检查'}
     }
    }catch{reason='检索服务暂不可用'}
   }else if(!match&&mode==='web')reason='已达到五次公开检索限额'
   if(!match){report.gaps.push({topic:t.topic,reason});continue}
   const {file,meta,record}=match
   seen.add(keyOf(file))
   const base='stock'+shortHash(file),isImg=meta.kind==='image',id=isImg?base+path.extname(file).toLowerCase():base
   const focus={x:match.x??meta.x,y:match.y??.5}
   const rule={when:[...new Set(t.spots.map(s=>s.word))],...isImg?{image:'assets/img/'+id}:{clip:id}}
   rule[stockScope]={spots:t.spots,focus,aspect:meta.w/meta.h}
   if(isImg)lib.images[id]=file
   else lib.clips[id]={file,start:meta.start,seconds:meta.seconds}
   lib.broll.push(rule)
   report.selected.push({id,topic:t.topic,word:t.word,kind:meta.kind,dimensions:[meta.w,meta.h],focus,score:meta.score,...record})
  }
 }finally{network?.close()}
 return {report,lib}
}
export function sourceUsage(report,used){
 for(const entry of report.selected)entry.used=used[entry.kind==='image'?'images':'clips'].has(entry.id)
 return report
}
