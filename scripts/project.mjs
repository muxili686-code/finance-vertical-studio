import fs from 'node:fs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import {spawnSync} from 'node:child_process'
const root=fileURLToPath(new URL('..',import.meta.url))
const runtime=path.join(root,'.runtime')
if(fs.existsSync(runtime)&&!process.env.PATH?.split(path.delimiter).includes(runtime))process.env.PATH=runtime+path.delimiter+(process.env.PATH||'')
function run(cmd,a,capture=false){
 const r=spawnSync(cmd,a.map(String),{stdio:capture?['ignore','pipe','pipe']:'inherit',maxBuffer:32*1024*1024})
 if(r.error||r.status!==0)throw r.error||Error(cmd+' '+(r.stderr?.toString()||'失败'))
 return r.stdout
}
const probe=f=>JSON.parse(run('ffprobe',['-v','error','-show_streams','-show_format','-of','json',f],true))
const ff=(...a)=>run('ffmpeg',['-hide_banner','-loglevel','error','-n',...a])
export {run,ff,probe}
export function createBase(dir,{video,voice,duration,preserveAudio=false}){
 const P=f=>path.join(dir,f),mkdir=f=>fs.mkdirSync(P(f),{recursive:true})
 const write=(file,obj)=>fs.writeFileSync(P(file),JSON.stringify(obj,null,2)+'\n',{flag:'wx'})
// Use the regular Unicode file APIs on every platform, including Chinese project paths.
function copyTree(src,dst){
 fs.mkdirSync(dst,{recursive:true})
 for(const e of fs.readdirSync(src,{withFileTypes:true})){
  const a=path.join(src,e.name),b=path.join(dst,e.name)
  if(e.isDirectory())copyTree(a,b)
  else if(e.isFile())fs.copyFileSync(a,b,fs.constants.COPYFILE_EXCL)
 }
}
function fonts(){
 mkdir('fonts');let css=''
 const local=process.env.STUDIO_FONTS
 if(local){
  for(const [family,file,weight,style] of [['Mi','MiSans-Regular',400],['Mi','MiSans-Medium',500],['Mi','MiSans-Semibold',600],['Mi','MiSans-Bold',700],['Shu','MiSans-Bold',700],['Num','Montserrat-VF','100 900'],['Mont','Montserrat-VF','100 900'],['Mont','Montserrat-Italic-VF','100 900','italic']]){
   fs.copyFileSync(path.join(local,file+'.ttf'),P('fonts/'+file+'.ttf'))
   css+='@font-face{font-family:'+family+';font-weight:'+weight+';font-style:'+(style||'normal')+';src:url(./'+file+'.ttf)}\n'
  }
  fs.writeFileSync(P('fonts/index.css'),css)
  return
 }
 for(const [pkg,names] of [['noto-sans-sc',['Mi','Shu']],['montserrat',['Mont','Num']]]){
  const base=path.join(root,'node_modules/@fontsource-variable',pkg)
  copyTree(path.join(base,'files'),P('fonts/files'))
  fs.copyFileSync(path.join(base,'LICENSE'),P('fonts/'+pkg+'-LICENSE.txt'))
  for(const family of names)for(const file of family==='Mont'?['index.css','wght-italic.css']:['index.css']){
   css+=fs.readFileSync(path.join(base,file),'utf8').replace(/font-family: [^;]+;/g,'font-family: '+family+';')+'\n'
  }
 }
 fs.writeFileSync(P('fonts/index.css'),css)
}
 copyTree(path.join(root,'template'),dir)
 fonts();for(const f of ['assets/clips/host','assets/cut/host','assets/img','assets/sfx','out'])mkdir(f)
 let counts={}
 if(video){
  // A stream-copy cut can retain a trailing reordered frame whose PTS
  // exceeds the declared edit. Bound extraction to the planned timeline.
  ff('-i',video,'-map','0:V:0','-an','-frames:v',Math.round(duration*30),'-vf','fps=30,scale=1080:1920,setsar=1','-q:v',3,'-start_number',1,P('assets/clips/host/%04d.jpg'))
  const count=fs.readdirSync(P('assets/clips/host')).length
  if(!count||Math.abs(count-duration*30)>2)throw Error('抽帧数异常，请核对时长')
  counts={host:count,avatar:count};duration=count/30

  ff('-i',P('assets/clips/host/0001.jpg'),'-vf','drawgrid=w=100:h=100:t=2:c=orange@0.6',P('out/face-grid.jpg'))
 }
 const original=video||voice
 if(original){
  const streams=preserveAudio?probe(original).streams:[]
  const input=streams.find(s=>s.codec_type==='audio')
  const visual=streams.find(s=>s.codec_type==='video'&&!s.disposition?.attached_pic)
  const channels=input?.channels===1?1:2
  ff('-i',original,'-map','0:a:0','-ac',channels,'-ar',48000,P('mix_master.wav'))
  // Copy an already synchronized AAC track without re-encoding, limiting,
  // padding or trimming. Everything else uses the decoded master.
  if(input?.codec_name==='aac'&&Math.abs((+input.start_time||0)-(+visual?.start_time||0))<.001&&
   Math.abs(+input.duration-duration)<.06){
   ff('-i',original,'-map','0:a:0','-map_metadata','-1','-c:a','copy',P('source-audio.m4a'))
  }
 }
 write('assets/clips/counts.json',counts);write('assets/cut/host/box.json',null)
 return duration
}
