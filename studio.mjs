import fs from 'node:fs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import {spawnSync} from 'node:child_process'
import {cue,id,parseSrt} from './scripts/timing.mjs'
import './template/lib/finance-fx.js'
import './template/lib/finance-geo-doc.js'
const root=path.dirname(fileURLToPath(import.meta.url))
const [action,name=process.argv[2]==='story'?'story':'demo',...args]=process.argv.slice(2)
if(!/^[\p{L}0-9_-]+$/u.test(name))throw Error('工程名使用中文、字母、数字、连字符或下划线')
const dir=path.join(root,'projects',name),P=f=>path.join(dir,f)
const read=f=>JSON.parse(fs.readFileSync(P(f),'utf8').replace(/^\uFEFF/,''))
const write=(file,obj)=>fs.writeFileSync(P(file),JSON.stringify(obj,null,2)+'\n',{flag:'wx'})
const mkdir=f=>fs.mkdirSync(P(f),{recursive:true})
function run(cmd,a,capture=false){
 const r=spawnSync(cmd,a.map(String),{stdio:capture?['ignore','pipe','pipe']:'inherit',maxBuffer:32*1024*1024})
 if(r.error||r.status!==0)throw r.error||Error(cmd+' '+(r.stderr?.toString()||'失败'))
 return r.stdout
}
const probe=f=>JSON.parse(run('ffprobe',['-v','error','-show_streams','-show_format','-of','json',f],true))
const ff=(...a)=>run('ffmpeg',['-hide_banner','-loglevel','error','-n',...a])
const render=(...a)=>run(process.execPath,[path.join(root,'scripts/render.mjs'),'--dir',dir,...a])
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
function init(demo,story=false){
 if(fs.existsSync(dir))throw Error('工程已存在，请用新名称')
 let duration,beats,shots,host,video
 if(action==='series'){
  const doc=f=>JSON.parse(fs.readFileSync(path.join(root,'docs',f),'utf8'))
  shots=doc('series-shots.json')
  const t=doc('series-timeline.json')
  beats=t.beats
  duration=t.duration
 }else if(demo){
  const secs=3.5
  shots=FinanceFX.examples()
  if(story)shots=shots.filter(s=>['fx-object','fx-stages','fx-ticket','fx-receipt','fx-overlay','fx-duet','fx-pass'].includes(s.scene))
  duration=shots.length*secs
  beats=shots.map((s,i)=>{if(i<shots.length-1)s.until='@'+id(i+1)
    return cue(story?['这杯咖啡卖三十元','从原料到门店都要花钱','同一杯也能有两个价格','先算一笔原价订单','再看看销量怎么变','顾客又是怎么选的','看看优惠有什么条件'][i]:FinanceFX.list[s.scene].label,i*secs,(i+1)*secs,i)})
 }else{
  if(!args[0])throw Error('init 名称 粗剪.mp4 字幕.srt')
  video=path.resolve(args[0]);const meta=probe(video),stream=meta.streams.find(s=>s.codec_type==='video')
  if(!stream||!meta.streams.some(s=>s.codec_type==='audio'))throw Error('需要含口播的音视频')
  const rotated=(stream.side_data_list||[]).some(s=>Math.abs(s.rotation)%180===90)
  if(Math.abs((rotated?stream.height/stream.width:stream.width/stream.height)-9/16)>.01)throw Error('请先按 9:16 构图，避免自动裁掉人脸')
  duration=Number(stream.duration||meta.format.duration)
  let subs=args[1]
  if(!subs){
   const tmp=fs.mkdtempSync(path.join(root,'projects-asr-'))
   run('whisper',[video,'--language','zh','--model',process.env.WHISPER_MODEL||'small','--output_format','srt','--output_dir',tmp])
   subs=path.join(tmp,path.parse(video).name+'.srt')
   console.log('自动转写仅作初稿，请校对',subs)
  }
  beats=parseSrt(fs.readFileSync(subs,'utf8'),duration)
  host={name:'host',fps:30,w:1080,h:1920,cx:540,faceY:480,bright:1}
  shots=[{scene:'v-host',zoom:1.25,says:'真人主画面，请按口播插入图解'}]
 }
 copyTree(path.join(root,'template'),dir)
 fonts();for(const f of ['assets/clips/host','assets/cut/host','assets/img','assets/sfx','out'])mkdir(f)
 let counts={}
 if(!demo){
  ff('-i',video,'-vf','fps=30,scale=1080:1920,setsar=1','-q:v',3,'-start_number',1,P('assets/clips/host/%04d.jpg'))
  const count=fs.readdirSync(P('assets/clips/host')).length
  if(!count||Math.abs(count-duration*30)>2)throw Error('抽帧数异常，请核对时长')
  counts={host:count,avatar:count};duration=count/30
  ff('-i',video,'-vn','-ac',2,'-ar',48000,P('mix_master.wav'))
  ff('-i',P('assets/clips/host/0001.jpg'),'-vf','drawgrid=w=100:h=100:t=2:c=orange@0.6',P('out/face-grid.jpg'))
 }
 write('assets/clips/counts.json',counts);write('assets/cut/host/box.json',null)
 write('config.json',{brand:demo?'FINANCE STUDIO':'',theme:'gold',host,accent:'#edb95a'})
 write('timeline.json',{fps:30,duration,pre:0,beats,inserts:[]})
 write('shots.json',shots);write('sfx_plan.json',[])
 console.log(dir,beats.length+' 个字幕段，编辑 shots.json 和 config.json')
}
function soundtrack(out){
 const sfx=read('sfx_plan.json'),inputs=['-i',P('mix_master.wav')]
 let g='[0:a]volume=0.8[a0];',labels='[a0]'
 for(const [i,e] of sfx.entries()){
  if(!/^[\p{L}\d _-]+\.(wav|mp3|m4a)$/iu.test(e.file)||!Number.isFinite(e.t)||e.t<0||e.t>=read('timeline.json').duration)throw Error('请检查音效文件名、落点')
  const offset=e.offset??0,len=e.length??2,target=e.target??.045
  if(![offset,len,target].every(Number.isFinite)||offset<0||len<=0||target<.02||target>.09)throw Error('音效区间或 target 有误')
  const input=['-ss',offset,'-t',len,'-i',P('assets/sfx/'+e.file)]
  const buf=run('ffmpeg',['-v','error',...input,'-ac',1,'-ar',48000,'-f','f32le','-'],true)
  let sum=0;for(let j=0;j<buf.length;j+=4)sum+=buf.readFloatLE(j)**2
  const rms=Math.sqrt(sum/(buf.length/4));if(!(rms>.0001))throw Error(e.file+' 音段为空或过静')
  inputs.push(...input);const ms=Math.round(e.t*1000)
  g+='['+(i+1)+':a]aformat=sample_rates=48000:channel_layouts=stereo,adelay='+ms+'|'+ms+',volume='+target/rms+'[a'+(i+1)+'];'
  labels+='[a'+(i+1)+']'
 }
 if(!sfx.length)return P('mix_master.wav')
 g+=labels+'amix=inputs='+(sfx.length+1)+':duration=first:normalize=0,alimiter=limit=0.99:latency=1[out]'
 ff(...inputs,'-filter_complex',g,'-map','[out]','-ar',48000,'-ac',2,out)
 return out
}
function qc(file){
 const meta=probe(file),v=meta.streams.find(s=>s.codec_type==='video')
 const result={width:v.width,height:v.height,fps:v.avg_frame_rate,duration:+meta.format.duration,size:meta.format.size,black:[],edges:[]}
 if(![720,1080].includes(v.width)||v.height*9!==v.width*16||Math.abs(result.duration-read('timeline.json').duration)>.1||Math.abs(v.avg_frame_rate.split('/').reduce((a,b)=>+a/+b)-30)>.001)throw Error('输出规格或时长异常')
 const audio=meta.streams.find(s=>s.codec_type==='audio')
 if(read('config.json').host&&!audio)throw Error('缺少人声')
 if(audio){
  if(Math.abs(+audio.duration-result.duration)>.12)throw Error('音轨与画面时长不一致')
  const r=spawnSync('ffmpeg',['-i',file,'-vn','-af','volumedetect','-f','null','-'],{encoding:'utf8'})
  result.levels=r.stderr.match(/(?:mean|max)_volume: [^\n\r]+/g)
  if(r.status||!result.levels||/mean_volume: -(?:inf|9[0-9])/.test(result.levels[0]))throw Error('音轨为空或响度检测失败')
 }
 // Each sampled frame becomes three 32x56 panels: full frame, left edge, right edge.
 const buf=run('ffmpeg',['-v','error','-i',file,'-filter_complex','[0:v]select=not(mod(n\\,60)),format=gray,split=3[f][l][r];[f]scale=32:56[a];[l]crop=8:ih:0:0,scale=32:56[b];[r]crop=8:ih:iw-8:0,scale=32:56[c];[a][b][c]vstack=3[o]','-map','[o]','-fps_mode','vfr','-f','rawvideo','-pix_fmt','gray','-'],true)
 const N=32*56
 if(!buf.length)throw Error('未取得抽检帧')
 for(let j=0;j<buf.length;j+=N*3){
  const mean=i=>buf.subarray(j+i*N,j+(i+1)*N).reduce((a,b)=>a+b,0)/N
  if(mean(0)<4)result.black.push(j/N/3*2)
  if(Math.min(mean(1),mean(2))<5)result.edges.push(j/N/3*2)
 }
 console.log(result)
 fs.writeFileSync(file+'.qc.json',JSON.stringify(result,null,2))
 if(result.black.length||result.edges.length)throw Error('有疑似黑帧或黑边，请按时间点复核')
}
async function exportFilm(final){
 if(final&&!args.includes('--approved'))throw Error('先确认 720p 预览，再传 --approved')
 const size=final?1080:720,version=args[0]||'v1'
 if(!/^v[1-9]\d*$/.test(version))throw Error('版本示例 v1')
 const out=P('out/'+version+'-'+size),file=P('out/'+name+'-'+version+'-'+size+'p.mp4')
 if(fs.existsSync(file)||fs.existsSync(out))throw Error('版本已存在，请另存新版')
 const host=read('config.json').host
 const snapshot=()=>['config.json','shots.json','timeline.json'].map(f=>fs.readFileSync(P(f),'utf8')).join('\n')
 if(final){
  const preview=P('out/'+name+'-'+version+'-720p.mp4'),record=P('out/'+version+'-720/preview.txt')
  if(!fs.existsSync(preview)||!fs.existsSync(record)||fs.readFileSync(record,'utf8')!==snapshot())throw Error('请先预览同版本、同镜表的 720p')
 }
 render('--check')
 fs.mkdirSync(out)
 render('--video','--h',size,'--workers','1','--out',out)
 const visual=path.join(out,'visual_'+size+'.mp4')
 if(host){
  const wav=args.includes('--xy')?(await (await import('./scripts/xy-track.mjs')).track(dir,{mix:true})).mix:final?soundtrack(path.join(out,'mix_sfx.wav')):P('mix_master.wav')
  ff('-i',visual,'-i',wav,'-c:v','copy','-c:a','aac','-b:a','192k','-af','apad','-shortest',file)
 }else fs.copyFileSync(visual,file,fs.constants.COPYFILE_EXCL)
 qc(file)
 if(!final)fs.writeFileSync(path.join(out,'preview.txt'),snapshot())
 console.log(file)
}
switch(action){
 case 'clip':{
  const [key,src,start='0',len='8']=args
  if(!src||!/^[a-zA-Z0-9_-]+$/.test(key)||!fs.existsSync(P('config.json'))||fs.existsSync(P('assets/clips/'+key)))throw Error('clip 工程 新素材名 文件 [起始秒] [时长秒]')
  if(!(+len>0&&+start>=0))throw Error('检查区间')
  const folder='assets/clips/'+key;mkdir(folder)
  ff('-ss',start,'-i',path.resolve(src),'-t',len,'-vf','fps=30,scale=1440:-2','-q:v',3,'-start_number',1,P(folder+'/%04d.jpg'))
  const count=fs.readdirSync(P(folder)).length
  if(!count)throw Error('没有读到视频帧')
  const counts=read('assets/clips/counts.json')
  fs.writeFileSync(P('assets/clips/counts.json'),JSON.stringify({...counts,[key]:count}))
  console.log(JSON.stringify({clip:[key,30,count]}));break
 }
 case 'story':case 'demo':if(!fs.existsSync(dir))init(true,action==='story');else if(read('config.json').host||read('shots.json').length!==(action==='story'?7:FinanceFX.examples().length))throw Error('同名工程已存在');render('--check');render('--sheet');break
 case 'series':init(true);render('--check');render('--sheet');break
 case 'init':init(false);break
 case 'check':render('--check');render('--sheet');break
 case 'still':render('--stills',args[0]||'0');break
 case 'mix':{
  const out=P('out/mix-audition-'+Date.now()+'.wav')
  console.log(soundtrack(out));break
 }
 case 'xy-demo':{
  if(fs.existsSync(dir))throw Error('请使用新的演示工程名')
  const shots=JSON.parse(fs.readFileSync(path.join(root,'docs/xy/series.json'),'utf8'))
  const time={duration:226.3,beats:[]}
  mkdir('out')
  write('shots.json',shots)
  write('timeline.json',time)
  console.log(await (await import('./scripts/xy-track.mjs')).track(dir))
  break
 }
 case 'xy-sfx':console.log(await (await import('./scripts/xy-track.mjs')).track(dir,{mix:args.includes('--mix')}));break
 case 'preview':await exportFilm(false);break
 case 'final':await exportFilm(true);break
 case 'qc':qc(path.resolve(args[0]));break
 default:console.log('node studio.mjs xy-demo NAME | xy-sfx NAME [--mix] | demo | init NAME MP4 SRT | check NAME | still NAME 1,5 | preview NAME v1 | final NAME v1 --approved | qc NAME FILE')
}
