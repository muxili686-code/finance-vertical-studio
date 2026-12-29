// Pack the same editor for offline use outside of the source folder.
import fs from 'node:fs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import {execFileSync} from 'node:child_process'
import '../template/lib/xy-data.js'
import '../template/lib/reel-sounds.js'
const root=fileURLToPath(new URL('..',import.meta.url))
const dest=path.resolve(process.argv[2]||'out/vertical-studio.html')
const read=f=>fs.readFileSync(path.join(root,f),'utf8')
const assets={}
for(const folder of ['assets/studio','assets/studio/xy']){
 for(const file of fs.readdirSync(path.join(root,'template',folder)).filter(x=>x.endsWith('.png'))){
  const key=folder+'/'+file
  const bytes=execFileSync(process.env.FFMPEG||'ffmpeg',['-nostdin','-v','error','-i',path.join(root,'template',key),'-vf',"scale='min(iw,1280)':-2",'-quality','88','-frames:v','1','-c:v','libwebp','-f','webp','pipe:1'],{maxBuffer:12*1024*1024})
  assets[key]=bytes.toString('base64')
 }
}
for(const {file} of [...XYData.bank,...ReelSounds]){
 assets['assets/sfx/'+file]=fs.readFileSync(path.join(root,'template/assets/sfx',file)).toString('base64')
}
// Optional local portrait and cutaway footage are embedded without audio.
let demo=''
if(process.argv[3]){
 const clip=path.resolve(process.argv[3])
 const pack=process.argv[4]?JSON.parse(fs.readFileSync(path.resolve(process.argv[4]),'utf8').replace(/^\uFEFF/,'')):{}
 const n=pack.portraitFrames??240
 if(!Number.isInteger(n)||n<15||n>900)throw Error('示例主讲时长为 0.5 至 30 秒')
 const output=(args)=>execFileSync(process.env.FFMPEG||'ffmpeg',['-nostdin','-v','error',...args],{maxBuffer:18*1024*1024})
 const silent=output(['-i',clip,'-map','0:v:0','-an','-t',String(n/30),'-vf','fps=30,scale=540:960','-pix_fmt','yuv420p','-c:v','libx264','-crf','23','-g','8','-movflags','frag_keyframe+empty_moov','-f','mp4','pipe:1'])
 const thumb=output(['-ss','0.45','-i',clip,'-frames:v','1','-vf','scale=270:480','-q:v','2','-f','image2pipe','-vcodec','mjpeg','pipe:1'])
 const data={url:'data:video/mp4;base64,'+silent.toString('base64'),poster:'data:image/jpeg;base64,'+thumb.toString('base64'),duration:n/30}
 // Optional, deliberately selected demo material. Do not use a personal project to build a shareable page.
 if(process.argv[4]){
  const config=path.resolve(process.argv[4]),base=path.dirname(config)
  const {file,maskDir,title,says,start=0,y=.5,cx,cy,fh,media,samples,screening,board,alternate,variants=[],includeMixedEffects,takeTitle}=pack
  const insert=output(['-ss',String(start),'-i',path.resolve(base,file),'-map','0:v:0','-an','-t','6','-vf',"fps=30,scale='min(iw,720)':-2",'-pix_fmt','yuv420p','-c:v','libx264','-crf','21','-g','8','-movflags','frag_keyframe+empty_moov','-f','mp4','pipe:1'])
  data.insert={url:'data:video/mp4;base64,'+insert.toString('base64'),file:path.basename(file),frames:180,title,says,y,fileStart:start}
  Object.assign(data,{cx,cy,fh,samples,board,takeTitle,takeId:pack.takeId})
  // Only files deliberately named in the local demo pack enter this HTML.
  const aspect=bytes=>{
   const [w,h]=execFileSync(process.env.FFPROBE||'ffprobe',['-v','error','-select_streams','v:0','-show_entries','stream=width,height','-of','csv=p=0','-i','pipe:0'],{input:bytes,encoding:'utf8'}).trim().split(',').map(Number)
   if(!(w>0&&h>0))throw Error('无法读取预览素材尺寸')
   return w/h
  }
  data.stillAspects={}
  for(const [name,src] of Object.entries(pack.stills||{})){
   if(!/^[\p{L}\p{N} _-]{1,80}\.(?:png|jpe?g|webp)$/iu.test(name))throw Error('示例图片请使用单一文件名')
   const key='assets/img/'+name
   const photo=output(['-i',path.resolve(base,src),'-frames:v','1','-vf',"scale='min(iw,1280)':-2",'-quality','88','-c:v','libwebp','-f','webp','pipe:1'])
   data.stillAspects[key]=aspect(photo)
   assets[key]=photo.toString('base64')
  }
  data.media={}
  for(const [key,v] of Object.entries(media||{})){
   if(!/^[a-zA-Z0-9_-]{1,60}$/.test(key)||!Number.isFinite(v.seconds)||v.seconds<.5||v.seconds>30)throw Error('演示片段配置有误')
   const mediaFile=path.resolve(base,v.file),previewWidth=v.previewWidth??588
   if(!Number.isInteger(previewWidth)||previewWidth%2||previewWidth<320||previewWidth>1440)throw Error('预览宽度请用 320 至 1440 之间的偶数')
   const clipVideo=output(['-ss',String(v.start||0),'-i',mediaFile,'-map','0:v:0','-an','-t',String(v.seconds),'-vf',"fps=30,scale='min(iw,"+previewWidth+")':-2",'-pix_fmt','yuv420p','-c:v','libx264','-crf','22','-g','8','-movflags','frag_keyframe+empty_moov','-f','mp4','pipe:1'])
   const img=output(['-ss',String((v.start||0)+Math.min(v.seconds*.42,1.41)),'-i',mediaFile,'-frames:v','1','-vf',"scale='min(iw,480)':-2",'-q:v','2','-f','image2pipe','-vcodec','mjpeg','pipe:1'])
   data.media[key]={aspect:aspect(img),url:'data:video/mp4;base64,'+clipVideo.toString('base64'),poster:'data:image/jpeg;base64,'+img.toString('base64'),file:path.basename(v.file),fileStart:v.start||0,frames:Math.round(v.seconds*30)}
  }
  const width=pack.screeningWidth??540
  if(![360,432,540,720].includes(width))throw Error('样片预览宽度需要匹配 9∶16')
  const show=f=>{
   // Imported demonstration source clips and portraits are always silent. The curated
   // final preview may contain previously mixed effects, only by explicit opt-in.
   const audio=includeMixedEffects===true?['-map','0:a:0?','-c:a','aac','-b:a','128k']:['-an']
   const sample=output(['-i',path.resolve(base,f),'-t','30','-map','0:v:0',...audio,'-vf','scale='+width+':'+width*16/9,'-pix_fmt','yuv420p','-c:v','libx264','-crf','20','-g','24','-movflags','frag_keyframe+empty_moov','-f','mp4','pipe:1'])
   return 'data:video/mp4;base64,'+sample.toString('base64')
  }
  if(screening)data.screening=show(screening)
  data.variants=[...(alternate?[alternate]:[]),...variants].map(v=>{
   if(!v.screening||!Array.isArray(v.board)||v.board.length<1)throw Error('缺少样片或镜表')
   return {screening:show(v.screening),board:v.board,takeTitle:v.takeTitle,takeId:v.takeId}
  })
  if(maskDir)data.masks=Array.from({length:n},(_,i)=>'data:image/png;base64,'+fs.readFileSync(path.resolve(base,maskDir,String(i+1).padStart(4,'0')+'.png')).toString('base64'))
 }
 demo='window.HStudio='+JSON.stringify(data).replaceAll('<','\\u003c')+';'
}
const page=read('vertical.html').replace(/<link rel="stylesheet" href="([^"]+)">/g,(_,f)=>'<style>'+read(f)+'</style>')
 .replace(/<script src="([^"]+)"><\/script>/g,(_,f)=>{
  const source=read(f).replace(/<\/script/gi,'<\\/script')
  return '<script>'+(f==='scripts/vertical.js'?demo+'window.ReelFiles='+JSON.stringify(assets)+';\n':'')+source+'</script>'
 })
fs.mkdirSync(path.dirname(dest),{recursive:true})
fs.writeFileSync(dest,page)
console.log(dest,Object.keys(assets).length,'assets')
