import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import {spawnSync} from 'node:child_process'
import {cue,id,parseSrt} from './scripts/timing.mjs'
import './template/lib/finance-fx.js'
import './template/lib/finance-geo-doc.js'
import './template/lib/xy-data.js'
import './template/lib/reel-catalog.js'
import './template/lib/reel-sounds.js'
import './template/lib/reel-core.js'
import './template/lib/reel-topics.js'
import './template/lib/reel-media.js'
import './template/lib/reel-focus.js'
import './template/lib/reel-focus-view.js'
import './template/lib/reel-presenter.js'
import './template/lib/reel-desk.js'
import './template/lib/reel-desk-view.js'
import './template/lib/reel-composition.js'
import './template/lib/reel-finance-film.js'
import './template/lib/reel-finance-film-view.js'
import './template/lib/reel-analysis.js'
import './template/lib/reel-analysis-biz.js'
import './template/lib/reel-analysis-report.js'
import './template/lib/reel-analysis-deal.js'
import './template/lib/reel-analysis-macro.js'
import './template/lib/reel-analysis-market.js'
import './template/lib/reel-analysis-story.js'
import './template/lib/reel-analysis-tech.js'
import './template/lib/reel-analysis-view.js'
import './template/lib/reel-composition-view.js'
import './template/lib/reel-collage-view.js'
import './template/lib/reel-presenter-view.js'
import './template/lib/reel-recipes.js'
const root=path.dirname(fileURLToPath(import.meta.url))
const [action,name=process.argv[2]==='story'?'story':'demo',...args]=process.argv.slice(2)
if(!/^[\p{L}0-9_-]+$/u.test(name))throw Error('工程名使用中文、字母、数字、连字符或下划线')
const dir=path.join(root,'projects',name),P=f=>path.join(dir,f)
const read=f=>JSON.parse(fs.readFileSync(P(f),'utf8').replace(/^\uFEFF/,''))
const write=(file,obj)=>fs.writeFileSync(P(file),JSON.stringify(obj,null,2)+'\n',{flag:'wx'})
const mkdir=f=>fs.mkdirSync(P(f),{recursive:true})
import {createBase,probe,ff,run} from './scripts/project.mjs'
const render=(...a)=>run(process.execPath,[path.join(root,'scripts/render.mjs'),'--dir',dir,...a])
function init(demo,story=false){
 if(fs.existsSync(dir))throw Error('工程已存在，请用新名称')
 let duration,beats,shots,host,video
 if(action==='reel'||action==='compose'){
  let q
  if(action==='reel')q=Reels.prepare(args[0]||'coffee')
  else{
   if(!args[0])throw Error('compose 新工程 单镜.json 或 reel-draft.json [单镜秒数]')
   const data=JSON.parse(fs.readFileSync(path.resolve(args[0]),'utf8').replace(/^\uFEFF/,''))
   if(Array.isArray(data))throw Error('演示工程请用「保存草稿」或「保存单镜」的文件。shots.json 是给已有时间轴的。')
   q=data.format==='reel/1'?data.queue:[{shot:data,seconds:Number(args[1]??5)}]
   for(const {shot} of q){
    if(!/^(rv|fx|xy)-/.test(shot.scene)||!shot.says)throw Error('请选用组件库导出的配置')
    if(shot.scene.startsWith('rv-'))Reels.events(shot)
    Reels.layerSettings(shot._layers)
   }
  }
  ;({shots,duration}=Reels.arrange(q))
  beats=shots.map((s,i)=>{
   const start=i?shots[i-1].until:0
   return cue(s.says,start,s.until??duration,i)
  })
  shots.forEach((s,i)=>{if(i<shots.length-1)s.until='@'+id(i+1)})
 }else if(action==='series'){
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
 duration=createBase(dir,{video,duration})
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
function verifySilentDemo(file){
 const r=spawnSync('ffmpeg',['-nostdin','-hide_banner','-nostats','-i',file,'-vn','-af','astats=reset=0','-f','null','-'],{encoding:'utf8',windowsHide:true})
 const peaks=Array.from((r.stderr||'').matchAll(/Peak level dB: (\S+)/g),m=>m[1])
 if(r.status||!peaks.length||peaks.some(v=>v!=='-inf')||!/Number of samples: [1-9]/.test(r.stderr))
  throw Error('silentDemo 仅适用于已验证全静音的演示素材。正式视频请移除此选项。')
}
function qc(file,audioMode){
 const meta=probe(file),v=meta.streams.find(s=>s.codec_type==='video')
 const result={...(audioMode?{audioMode}:{}),width:v.width,height:v.height,fps:v.avg_frame_rate,duration:+meta.format.duration,size:meta.format.size,black:[],edges:[]}
 if(![720,1080].includes(v.width)||v.height*9!==v.width*16||Math.abs(result.duration-read('timeline.json').duration)>.1||Math.abs(v.avg_frame_rate.split('/').reduce((a,b)=>+a/+b)-30)>.001)throw Error('输出规格或时长异常')
 const audio=meta.streams.find(s=>s.codec_type==='audio')
 if(fs.existsSync(P('mix_master.wav'))&&!audio)throw Error('缺少人声')
 if(audio){
  if(Math.abs(+audio.duration-result.duration)>.12)throw Error('音轨与画面时长不一致')
  const r=spawnSync('ffmpeg',['-i',file,'-vn','-af','volumedetect','-f','null','-'],{encoding:'utf8'})
  result.levels=r.stderr.match(/(?:mean|max)_volume: [^\n\r]+/g)
  if(read('config.json').program?.silentDemo){
   verifySilentDemo(P('mix_master.wav'))
   verifySilentDemo(file)
   result.silentDemo=true
  }else if(r.status||!result.levels||/mean_volume: -(?:inf|9[0-9])/.test(result.levels[0]))throw Error('音轨为空或响度检测失败')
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
async function exportFilm(final,automated=false){
 if(final&&!args.includes('--approved'))throw Error('先确认 720p 预览，再传 --approved')
 const size=final||automated&&args.includes('--hd')?1080:720,version=args[0]||'v1'
 if(!/^v[1-9]\d*$/.test(version))throw Error('版本示例 v1')
 const out=P('out/'+version+'-'+size),file=P('out/'+name+'-'+version+'-'+size+'p.mp4')
 if(fs.existsSync(file)||fs.existsSync(out))throw Error('版本已存在，请另存新版')
 const host=fs.existsSync(P('mix_master.wav'))
 const auto=args.includes('--xy')||automated
 if(automated&&read('config.json').program?.silentDemo)verifySilentDemo(P('mix_master.wav'))
 const snapshot=()=>['config.json','shots.json','timeline.json'].map(f=>fs.readFileSync(P(f),'utf8')).join('\n')+(auto?'\n--xy':'')
 if(final){
  const preview=P('out/'+name+'-'+version+'-720p.mp4'),record=P('out/'+version+'-720/preview.txt')
  if(!fs.existsSync(preview)||!fs.existsSync(record)||fs.readFileSync(record,'utf8')!==snapshot())throw Error('请先预览同版本、同镜表的 720p')
 }
 render('--check')
 if(automated)render('--sheet','--h',432)
 fs.mkdirSync(out)
 const concurrency=automated&&os.availableParallelism()>=8&&os.freemem()>3*1024**3?2:1
 const workers=Number(process.env.STUDIO_WORKERS||concurrency)
 if(!Number.isInteger(workers)||workers<1||workers>4)throw Error('STUDIO_WORKERS 取 1 到 4')
 const quality=Number(process.env.STUDIO_CRF||18)
 if(!Number.isInteger(quality)||quality<12||quality>26)throw Error('STUDIO_CRF 取 12 到 26')
 render('--video','--h',size,'--workers',workers,'--out',out,...(automated?['--crf',quality,'--stream']:[]))
 const visual=path.join(out,'visual_'+size+'.mp4')
 const fx=auto?await (await import('./scripts/xy-track.mjs')).track(dir,{mix:!!host}):null
 const clean=host&&automated&&fx?.count===0&&!!read('config.json').program
 const original=clean&&fs.existsSync(P('source-audio.m4a'))
 if(original){
  ff('-i',visual,'-i',P('source-audio.m4a'),'-map','0:v:0','-map','1:a:0','-map_metadata','-1','-c','copy','-movflags','+faststart',file)
 }else if(host||fx?.count){
  const wav=host&&fx?.count===0?P('mix_master.wav'):fx?(fx.mix||fx.file):final?soundtrack(path.join(out,'mix_sfx.wav')):P('mix_master.wav')
  ff('-i',visual,'-i',wav,'-c:v','copy','-c:a','aac','-b:a','192k','-af','apad','-shortest','-movflags','+faststart',file)
 }else fs.copyFileSync(visual,file,fs.constants.COPYFILE_EXCL)
 qc(file,original?'aac-copy':clean?'master':undefined)
 if(!final&&size===720)fs.writeFileSync(path.join(out,'preview.txt'),snapshot())
 console.log(file)
}
switch(action){
 case 'reels':for(const [k,v] of Object.entries(Reels.recipes))console.log(k,v.name,v.shots.length+' 镜');break
 case 'reel':init(true);render('--check');render('--sheet');break
 case 'compose':init(true);console.log('有自备图片时，先将原图复制到工程 assets/img/。再运行 check 或 alpha。');break
 case 'alpha':{
  const shot=Number(args[0]??1)
  if(!Number.isInteger(shot)||shot<1)throw Error('alpha 工程名 镜头序号（从 1 起） [--layers-only]')
  render('--alpha',shot,'--h',1080,...(args.includes('--layers-only')?['--layers-only']:[]))
  break
 }
 case 'plan':{
  const q=Reels.prepare(args[0]||'coffee'),time=read('timeline.json')
  const {shots}=Reels.arrange(q,time)
  const file='out/plan-'+(args[0]||'coffee')+'-'+Date.now()+'.json'
  write(file,shots)
  console.log(P(file),'请按本片字幕调整镜表、数据及来源，原 shots.json 保留。')
  break
 }
 case 'clip':{
  const [key,src,start='0',len='8']=args
  if(!src||!/^[a-zA-Z0-9_-]+$/.test(key)||!fs.existsSync(P('config.json'))||fs.existsSync(P('assets/clips/'+key)))throw Error('clip 工程 新素材名 文件 [起始秒] [时长秒]')
  if(!(+len>0&&+start>=0))throw Error('检查区间')
  const folder='assets/clips/'+key;mkdir(folder)
  ff('-ss',start,'-i',path.resolve(src),'-t',len,'-vf','fps=30,scale=1440:1920:force_original_aspect_ratio=decrease:force_divisible_by=2,setsar=1','-q:v',3,'-start_number',1,P(folder+'/%04d.jpg'))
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
 case 'agent-sheet':render('--check');render('--sheet','--h',432);break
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
 case 'agent-export':await exportFilm(false,true);break
 case 'preview':await exportFilm(false);break
 case 'final':await exportFilm(true);break
 case 'qc':qc(path.resolve(args[0]));break
 default:console.log('node studio.mjs reels | reel NAME [coffee] | plan NAME [coffee] | compose NAME FILE [SECONDS] | alpha NAME 1 [--layers-only] | xy-demo NAME | xy-sfx NAME [--mix] | demo | init NAME MP4 SRT | check NAME | still NAME 1,5 | preview NAME v1 [--xy] | final NAME v1 --approved [--xy] | qc NAME FILE')
}
