import fs from 'node:fs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import {spawnSync,spawn} from 'node:child_process'
import {R,lookup,recipe,counts} from './components.mjs'
import {program} from './director-pro.mjs'
import {editProof} from './edit-proof.mjs'
import {identities,sourceReview} from './material-identity.mjs'
import {syncReadings} from './sync-readings.mjs'
import {reserveFinance,financeHints} from './analysis-fit.mjs'
import {cue,id,parseSrt} from './timing.mjs'
import {selectShots,sequence,fromScript,suggest} from './director.mjs'
import {timer} from './xy-track.mjs'
import {keepPresenter,presenterSections} from './presenter.mjs'
import {transcribe,asrReady,toSrt} from './transcribe.mjs'
import {createBase,probe} from './project.mjs'
import {positionHost} from './framing.mjs'
import {compositions,stageCompositions,clipSeconds} from './composition.mjs'
import {makeMasks,hasSegmenter,maskFrames,requiresMatte} from './matte.mjs'
import {sourceMedia,sourceUsage,mediaExt} from './stock-media.mjs'
import {visionStatus} from './vision-model.mjs'
import {mediaFolder} from './vision-index.mjs'
import {readLibrary,insertMedia,usedMedia} from './materials.mjs'
import {expand} from './formats.mjs'
import {measureSpeech,decodeSpeech} from './cadence.mjs'
import {directions} from './story.mjs'
import {direct} from './auto-edit.mjs'
import {subtitleClock,readingPages,titleClock} from './reading-clock.mjs'
import {graphicCaptions} from './graphic-captions.mjs'
import {makeReview} from './review.mjs'
import {outline,projectBrief} from './outline.mjs'
import {planAccents,recordAccents} from './accents.mjs'

export const root=fileURLToPath(new URL('../',import.meta.url))
const projects=path.join(root,'projects')
const isObject=x=>!!x&&typeof x==='object'&&!Array.isArray(x)
const read=file=>JSON.parse(fs.readFileSync(file,'utf8').replace(/^\uFEFF/,''))
const write=(file,data)=>fs.writeFileSync(file,typeof data==='string'?data:JSON.stringify(data,null,2)+'\n',{flag:'wx'})
const {must,plain}=R
function audit(x){
 if(typeof x==='string')must(!/[<>\u0000]/.test(x),'只接受纯文本，请移除尖括号')
 if(typeof x==='number')must(Number.isFinite(x),'数值无效')
 if(Array.isArray(x))x.forEach(audit)
 else if(isObject(x))for(const [k,v] of Object.entries(x)){
  must(!['constructor','prototype','__proto__','_hostSrc'].includes(k),'不支持的参数 '+k)
  audit(v)
 }
}
function resolve(file,dir,allow,ext,orFolder=false){
 must(typeof file==='string'&&file.trim()&&(orFolder||ext.test(file))&&!file.includes('\0')&&!/^(?:https?:|data:|file:|\\\\|\/\/)/i.test(file),'需要本地文件 '+file)
 const p=fs.realpathSync(path.resolve(dir,file))
 if(allow){
  const k=path.relative(fs.realpathSync(allow),p)
  must(k!=='..'&&!k.startsWith('..'+path.sep)&&!path.isAbsolute(k),'文件超出已配置的素材目录')
 }
 const stat=fs.statSync(p)
 if(orFolder&&stat.isDirectory())return p
 must(stat.isFile()&&ext.test(p),orFolder?'请选择素材目录或 JSON 素材库':'请选择文件')
 return p
}
const videoType=/\.(?:mov|mp4|m4v|mkv|webm)$/i,voiceType=/\.(?:mp3|wav|m4a|flac|ogg|aac|opus)$/i
export async function doctor(){
 const status=cmd=>{
  const o=spawnSync(cmd,['-version'],{encoding:'utf8',windowsHide:true})
  return o.status===0?o.stdout.split(/\r?\n/)[0]:null
 }
 let browser=null
 try{
  const {chromium}=await import('playwright')
  const b=await chromium.launch().catch(()=>chromium.launch({channel:'msedge'}))
  browser=b.version();await b.close()
 }catch{}
 const ffmpeg=status('ffmpeg'),ffprobe=status('ffprobe')
 const fonts=['montserrat','noto-sans-sc'].every(k=>fs.existsSync(path.join(root,'node_modules/@fontsource-variable',k,'index.css')))
 const ready=!!(browser&&ffmpeg&&ffprobe&&fonts&&parseInt(process.versions.node)>=20)
 const asr=asrReady()
 return {ready,vision:visionStatus(),canTranscribe:asr.native&&asr.model,portraitMatte:hasSegmenter(),node:process.versions.node,ffmpeg,ffprobe,browser,fonts,asr,counts}
}
function details(file,video){
 const meta=probe(file),a=meta.streams.find(x=>x.codec_type==='audio'),v=meta.streams.find(x=>x.codec_type==='video')
 must(a,'缺少口播音轨')
 if(video){
  must(v,'未找到视频')
  const rotated=(v.side_data_list||[]).some(s=>Math.abs(s.rotation)%180===90)
  must(Math.abs((rotated?v.height/v.width:v.width/v.height)-9/16)<.01,'主讲视频需为 9:16。补充横向素材可交给 rv-window')
 }
 const d=Number((video?v:a)?.duration)||Number(meta.format.duration)
 must(Number.isFinite(d)&&d>=.35&&d<=3600,'请提供 0.35 秒至一小时的有效媒体')
 return video?Math.round(d*30)/30:d
}
function hydrateJob(input){
 if(input?.format==='reel/1'&&Array.isArray(input.queue))return {shots:input.queue.map(({shot,seconds})=>({...shot,seconds}))}
 if(Array.isArray(input))return {shots:input}
 if(input?.scene)return {shots:[input]}
 return structuredClone(input)
}
export function openJob(file){
 const f=path.resolve(file)
 const simple=videoType.test(f)?'video':voiceType.test(f)?'voice':/\.srt$/i.test(f)?'srt':null
 const name=path.parse(f).name.replace(/[^\p{L}0-9_-]/gu,'_').slice(0,44)||'episode'
 return {job:simple?{name,[simple]:f}:hydrateJob(read(f)),dir:path.dirname(f)}
}
const allowedJob=new Set(['schema','name','video','voice','srt','srtText','language','recipe','shots','brand','theme','host','sound','sfxDb','images','clips','size','corrections','captions','autoFrame','format','values','library','broll','speakerFirst','direction','silentDemo','captionBreaks','characterStarts','findMedia','pool','mediaDir','mediaHints','finance','director','profile'])
function validateBase(job){
 must(isObject(job),'需要任务 JSON')
 for(const k of Object.keys(job))must(allowedJob.has(k),'未知任务字段 '+k)
 if(job.schema)must(job.schema==='vertical/1','请用 vertical/1 格式')
 must(!job.name||typeof job.name==='string'&&/^[\p{L}0-9_-]{1,64}$/u.test(job.name),'片名使用 1–64 个汉字、字母、数字、下划线或连字符')
 must(!job.theme||Object.hasOwn(R.themes,job.theme),'请选 gold / jade / blue')
 must(!job.voice||!job.video,'video 与 voice 任选其一，视频使用原声')
 must(!job.srt||!job.srtText,'srt 是文件路径，srtText 是字幕全文，任选其一')
 must([job.recipe,job.format,job.shots].filter(x=>x!=null).length<=1,'recipe、format 和 shots 任选其一')
 if(job.values!=null)must(job.format,'values 需要指定 format')
 must(job.shots==null||Array.isArray(job.shots)&&job.shots.length&&job.shots.every(isObject),'shots 需要非空镜头数组')
 must([720,1080].includes(job.size??1080),'输出短边选 720 或 1080')
 must(['smart','auto','off'].includes(job.sound??'smart'),'音效选 smart、auto 或 off')
 must(job.sfxDb==null||Number.isFinite(job.sfxDb)&&job.sfxDb>=-40&&job.sfxDb<=6,'全片音效增益为 −40 到 +6 dB')
 must(job.captions==null||typeof job.captions==='boolean','captions 只接受布尔值')
 if(job.speakerFirst!=null)must(typeof job.speakerFirst==='boolean','speakerFirst 需要布尔值')
 if(job.silentDemo!==undefined)must(typeof job.silentDemo==='boolean','silentDemo 仅接受布尔值')
 if(job.profile!==undefined)must(isObject(job.profile)||typeof job.profile==='string'&&job.profile.length>0,'profile 需要栏目对象或本地 JSON')
 if(job.director!=null)must(['standard','pro'].includes(job.director),'director 可选 standard 或 pro')
 if(job.finance!==undefined){
  must(Array.isArray(job.finance)&&job.finance.length&&job.finance.length<=120&&job.finance.every(isObject),'finance 需要 1 到 120 条原话联动规则')
  must(!job.shots&&!job.recipe&&!job.format&&job.speakerFirst!==false&&job.direction?.pace!=='classic','finance 仅限自动真人编排')
 }
 if(job.direction!==undefined)must(!job.shots&&!job.format&&!job.recipe&&job.speakerFirst!==false,'direction 仅适用于自动真人编排，请移除指定镜头、组合或 speakerFirst:false')
 if(job.findMedia!=null)must(['plan','local','web','off'].includes(job.findMedia),'findMedia 选 plan、local、web 或 off')
 if(job.pool!=null)must(typeof job.pool==='string'&&job.pool,'pool 需要本地素材池 JSON 路径')
 if(job.mediaDir!=null)must(typeof job.mediaDir==='string'&&job.mediaDir.trim(),'mediaDir 需要本地实拍素材目录')
 if(job.mediaHints!=null)must(Array.isArray(job.mediaHints)&&job.mediaHints.length&&job.mediaHints.length<=24,'mediaHints 需要 1–24 个原话和画面描述')
 if(job.pool||job.mediaDir||job.mediaHints||job.findMedia&&job.findMedia!=='off')must(!job.shots&&!job.recipe&&!job.format&&job.speakerFirst!==false&&job.direction?.pace!=='classic','找素材仅用于自动真人任务')
 if(job.autoFrame!=null)must(typeof job.autoFrame==='boolean','autoFrame 只接受布尔值')
 if(job.brand!=null)plain(job.brand,25,true)
 if(job.host!=null){
  must(isObject(job.host)&&job.video,'只有口播视频可设置 host')
  const bounds={cx:[0,1080],faceY:[0,1920],faceH:[50,1920],bright:[.45,1.8]}
  for(const [k,v] of Object.entries(job.host))must(Object.hasOwn(bounds,k)&&Number.isFinite(v)&&v>=bounds[k][0]&&v<=bounds[k][1],'host.'+k+' 设置无效')
 }
 if(job.corrections!=null){
  must(isObject(job.corrections),'corrections 填写原词与替换词的对照')
  for(const [from,to] of Object.entries(job.corrections)){plain(from,48);plain(to,48)}
 }
 if(job.broll!=null)must(Array.isArray(job.broll)&&job.broll.length>0,'broll 填写素材匹配规则数组')
 if(job.broll)must(!job.shots&&!job.recipe&&!job.format,'broll 用于自动编排，已指定镜头时请直接填写素材位')
 if(job.images!=null)must(isObject(job.images),'images 是目标文件名到本地文件路径的对照')
 if(job.clips!=null)must(isObject(job.clips),'clips 是素材名到片段配置的对照')
}
function applyStarts(beats,data){
 must(isObject(data),'characterStarts 需要按字幕编号保存的逐字时间')
 const byId=new Map(beats.map(b=>[b.id,b]))
 for(const [id,row] of Object.entries(data)){
  const b=byId.get(id)
  must(b&&isObject(row)&&b.text===row.text&&Array.isArray(row.times)&&row.times.length===b.text.length,
   '请核对 '+id+' 字幕和逐字时间。修改过的句子请移除对应 characterStarts 条目')
  b.chars=row.times.map((t,i)=>{
   must(Number.isFinite(t)&&t>=b.start-.00051&&t<=b.end+.00051&&(!i||t>=row.times[i-1]),'逐字时间应在原字幕区间内有序排列 '+id)
   return [b.text[i],Math.max(b.start,Math.min(t,b.end-.000001))]
  })
 }
}
function applyCaptionBreaks(time,breaks){
 if(breaks===undefined)return
 must(isObject(breaks),'captionBreaks 使用字幕编号作为键')
 const beats=new Map(time.beats.map(b=>[b.id,b]))
 for(const [id,rows] of Object.entries(breaks)){
  const b=beats.get(id)
  must(b&&Array.isArray(rows)&&rows.length>0&&rows.length<b.text.length,'请检查 captionBreaks 中的字幕 '+id)
  let offset=0,at=b.start
  for(const row of rows){
   must(Array.isArray(row)&&row.length===2&&Number.isInteger(row[0])&&row[0]>offset&&row[0]<b.text.length&&
    !/[\uD800-\uDBFF]/.test(b.text[row[0]-1])&&Number.isFinite(row[1])&&row[1]>at&&row[1]<b.end,'请检查第 '+id+' 条字幕的分段时间')
   ;[offset,at]=row
  }
 }
 if(Object.keys(breaks).length)time.captionBreaks=breaks
}
function checkMedia(p,images,clips){
 if(typeof p==='string'){
  if(/^assets\/img\//.test(p))must(Object.hasOwn(images,p.slice(11)),'images 缺少 '+p)
  if(/^assets\/studio\//.test(p))must(R.local(p)&&fs.existsSync(path.join(root,'template',p)),'请检查内置图 '+p)
 }else if(Array.isArray(p))p.forEach(x=>checkMedia(x,images,clips))
 else if(isObject(p))for(const [k,v] of Object.entries(p)){
  if(k==='clip')must(Object.hasOwn(clips,Array.isArray(v)?v[0]:v),'clips 缺少 '+v)
  checkMedia(v,images,clips)
 }
}
const normalize=(s,i)=>{
 const p=structuredClone(s)
 must(lookup(p.scene),'第 '+(i+1)+' 镜不在 Agent 目录中 '+p.scene)
 if(p.layers!=null){must(p._layers==null,'layers 已重复');p._layers=p.layers;delete p.layers}
 if(p.sfx!=null){must(p._audio==null,'sfx 已重复');p._audio=p.sfx;delete p.sfx}
 if(p.scene==='rv-rest'){p.img??='街景';p.title??='';p.data??=[]}
 if(p.scene.startsWith('rv-')){
  const def=lookup(p.scene),ex=def.example
  if(def.analysis)p.title??=''
  if(isObject(p.data))p.data=[p.data]
  if(Array.isArray(p.data))p.data=p.data.map(row=>{
   if(!isObject(row))return row
   const cols=def.columns.map(x=>x.name)
   must(Object.keys(row).length===cols.length&&cols.every(c=>Object.hasOwn(row,c)),'第 '+(i+1)+' 镜需要字段 '+cols.join('、'))
   return cols.map(c=>row[c])
  })
  if(ex.img&&!p.spoken&&R.hostIds.has(p.scene.slice(3)))p.img??=ex.img
  const keys=new Set([...Object.keys(ex),'brow','theme','source','zoom','avatar','clip','cues','hero','img','start','seconds','until','_audio','_layers','enter','note','host','_av','prop','axes'])
  if(R.supportsSpeech(p.scene)){keys.add('spoken');keys.add('reads')}
  if(def.analysis){keys.add('factAt');keys.add('mediaCues')}
  if(p.scene==='rv-h-pause')keys.add('push')
  if(p.scene==='rv-h-cut')keys.add('cutIn')
  if(p.scene==='rv-h-breakeven'){keys.add('priceFirst');keys.add('resultAt')}
  for(const k of Object.keys(p))must(keys.has(k),'第 '+(i+1)+' 镜不支持字段 '+k)
 }
 return p
}
function prepareAudio(shots,time,job,direction,profile){
 const mode=job.sound??'smart',at=timer(time),volume=job.sfxDb??(job.video||job.voice?-5:0)
 const before=ReelMix.schedule(shots,time.duration,at)
 const planned=direction&&mode==='smart'?planAccents(before,direction,profile):null
 const gain=db=>+Math.min(9,Math.max(-48,db+volume)).toFixed(6)
 let previous=-Infinity,lastId=''
 for(const [i,q] of before.plan.entries()){
  const p=q.shot,ctx={at,t0:q.t0,d:q.seconds}
  try{
   R.layerSettings(p._layers,ctx)
   if(p.scene.startsWith('rv-'))R.render(p,.95,{ctx})
   else if(p.scene.startsWith('xy-'))XYStudio.render(p,.95)
   else FinanceFX.frame(R.displayShot(p),q.seconds*.95,q.seconds)
  }catch(e){throw Error('第 '+(i+1)+' 镜 '+p.scene+' · '+e.message)}
  const manual=p._audio!=null
  if(mode==='off'){p._audio=[];continue}
  if(planned?.has(i)){
   p._audio=planned.get(i).map(([id,k,db])=>[id,k,gain(db)])
   continue
  }
  const data=before.cues.filter(e=>e.shot===i+1)
  const rows=[]
  for(const [j,c] of data.entries()){
   if(!manual&&mode==='smart'&&(c.t-previous<1.05||c.id===lastId&&c.t-previous<3.5||q.seconds<3.3&&j===0&&data.length>1))continue
   const db=gain(c.db)
   const instant=manual&&!p.scene.startsWith('xy-')?p._audio[j][1]:+Math.min(.9999999,Math.max(0,(c.t-q.t0)/q.seconds)).toFixed(7)
   rows.push([c.id,instant,db]);lastId=c.id;previous=c.t
  }
  p._audio=rows
 }
 const output=ReelMix.schedule(shots,time.duration,at)
 recordAccents(direction,output,mode)
 return output
}
export async function compile(input,options={}){
 const job=hydrateJob(input)
 validateBase(job)
 const dir=options.dir??process.cwd()
 const file=(name,re)=>resolve(name,dir,options.allowRoot,re)
 const mediaCache=new Map()
 const identify=assets=>identities(assets,name=>file(name,mediaExt),video,mediaCache)
 const profilePrefs=program(job,typeof job.profile==='string'?read(file(job.profile,/\.json$/i)):job.profile)
 if(profilePrefs)validateBase(job)
 if(job.silentDemo)must(profilePrefs&&job.video&&(job.srtText||job.srt)&&job.sound==='off','静音演示需要专业模式、全静音视频、字幕和关闭音效')
 const video=job.video&&file(job.video,videoType),voice=job.voice&&file(job.voice,voiceType)
 const media=video||voice
 const images=Object.create(null),clips=Object.create(null),insertions=[]
 let library=job.library?readLibrary(resolve(job.library,dir,options.allowRoot,/\.json$/i,true),{exclude:video}):null
 let parts=job.format?expand(job.format,job.values):job.recipe?recipe(job.recipe).shots:job.shots
 const prefs=directions(job.direction)
 if(profilePrefs)prefs.profile=profilePrefs
 // Only the dedicated opt-in folder is discovered. Never scan all of inbox
 // or the folder containing a presenter just because an automatic job ran.
 const defaultDir=path.join(options.allowRoot||path.join(root,'inbox'),'实拍素材')
 const discover=!parts&&video&&profilePrefs&&profilePrefs.media!=='none'&&job.findMedia==null&&!job.pool
 const consider=!job.pool&&(discover||['local','web'].includes(job.findMedia)||job.mediaHints)
 const searchDir=job.mediaDir||(consider&&fs.existsSync(defaultDir)?defaultDir:null)
 const mode=job.findMedia||(job.pool||searchDir||job.mediaHints?'local':'off')
 must(mode!=='web'||options.allowStockNetwork===true&&!options.allowRoot,'在线找素材需要显式使用命令行 --find-media web')
 must(mode!=='web'||process.env.STUDIO_OFFLINE!=='1','离线模式下不能联网找素材')
 let sourcing
 const speaker=!!(video||job.direction||job.finance||mode!=='off')&&job.speakerFirst!==false
 const active=speaker&&!parts&&prefs.pace!=='classic'
 let direction=null,profile=null
 let duration=media?details(media,!!video):undefined,beats,origin='script'
 const warnings=[],uncertain=[]
 if(job.recipe)warnings.push('当前为内置虚构组合，正式口播请按稿件改数据和来源。')
 if(job.srt||job.srtText){
  const content=job.srt?fs.readFileSync(file(job.srt,/\.srt$/i),'utf8'):job.srtText
  beats=parseSrt(content,duration??Infinity,!!profilePrefs);duration??=beats.at(-1).end;origin='srt'
 }else if(media){
  beats=await transcribe(media,duration,{language:job.language,allowDownload:options.allowDownload!==false,uncertain,
   onAudio:active?(samples,rate)=>{profile=measureSpeech(samples,rate)}:undefined})
  origin='asr';warnings.push('使用本地识别结果，重点回听人名、公司、金额和百分比。')
 }else{
  must(parts?.length,'需要视频、语音、字幕、组合名或镜头列表')
  let at=0
  parts.forEach((s,i)=>{
   s.says??=s.title;plain(s.says,120)
   const next=s.until??parts[i+1]?.start
   if(typeof next==='number'){s.seconds=next-at;at=next}
   else at+=s.seconds??lookup(s.scene)?.seconds??4
  })
  ;({beats,duration}=fromScript(parts))
 }
 must(duration>0&&duration<=3600,'请核对总长，支持最长一小时')
 if(job.characterStarts!==undefined){
  must(origin==='srt','characterStarts 需要与 srt 或 srtText 一起提供')
  applyStarts(beats,job.characterStarts)
 }
 if(job.corrections)beats=beats.map((b,i)=>{
  let s=b.text
  for(const [from,to] of Object.entries(job.corrections))s=s.replaceAll(from,()=>to)
  return s===b.text?b:cue(s,b.start,b.end,i,!!profilePrefs)
 })
 const time={beats,duration,fps:30,inserts:[],pre:0}
 if(job.captionBreaks!==undefined){
  must(job.shots&&(job.srt||job.srtText),'captionBreaks 用于可编辑工程，请同时提供镜头和字幕')
  applyCaptionBreaks(time,job.captionBreaks)
 }
 const automatic=!parts
 if(!parts){
  const manual=[...(job.broll||[]),...(library?.broll||[])]
  if(mode!=='off'){
   const defaultPool=path.join(options.allowRoot||path.join(root,'inbox'),'stock.private.json')
   const folder=mode!=='plan'&&searchDir&&profilePrefs?.media!=='none'?mediaFolder(searchDir,{dir,allowRoot:options.allowRoot}):null
   const pool=mode!=='plan'&&profilePrefs?.media!=='none'&&(job.pool||!job.mediaDir&&fs.existsSync(defaultPool))?file(job.pool||defaultPool,/\.json$/i):null
   const occupied=[...Object.values(library?.clips||{}),...Object.values(library?.images||{}),...Object.values(job.images||{}),...Object.values(job.clips||{})].map(x=>x?.file||x).filter(x=>typeof x==='string').flatMap(x=>{
    // Never hash an unvalidated path supplied by an imported job.
    try{return [file(x,mediaExt)]}catch{return []}
   })
   const stock=await sourceMedia({mode,pool,folder,hints:job.mediaHints,preferred:profilePrefs?.media,visionCache:options.visionCache,
    beats,video,rules:manual,occupied,marks:job.direction?.marks,exclude:uncertain,
    resolve:name=>resolve(name,path.dirname(pool),options.allowRoot,mediaExt),
    cache:path.join(root,'out','stock-cache'),notify:options.onProgress})
   sourcing=stock.report
   if(sourcing.vision?.reason)warnings.push(sourcing.vision.reason)
   if(sourcing.vision?.stats?.truncated)warnings.push('本地实拍目录较大，本次只检查了部分素材，建议按题材分子目录')
   if(sourcing.vision?.state==='ready'&&sourcing.vision.stats.files&&!sourcing.vision.stats.frames)warnings.push('素材目录里没有可用画面，详见 sourcing.skippedFiles')
   if(stock.lib.broll.length){
    for(const kind of ['clips','images'])for(const key in stock.lib[kind])must(!Object.hasOwn(library?.[kind]||{},key)&&!Object.hasOwn(job[kind]||{},key),'自动素材与给定别名冲突')
    library={broll:[...(library?.broll||[]),...stock.lib.broll],clips:{...library?.clips,...stock.lib.clips},images:{...library?.images,...stock.lib.images}}
   }
  }
  const rules=[...(job.broll||[]),...(library?.broll||[])]
  if(library&&!rules.length)warnings.push('素材库没有可用的匹配规则，已保留原编排。')
  if(active){
   if(media&&origin==='srt')profile=decodeSpeech(media,duration)
   const assets={images:{...library?.images,...job.images},clips:{...library?.clips,...job.clips}}
   if(profilePrefs&&rules.length)assets.identities=await identify(assets)
   const reserve=job.finance?(units,duration)=>reserveFinance(job.finance,units,duration,normalize):null
   const plan=direct(time,prefs,{doubt:uncertain,warnings,profile,rules,assets,reserve})
   if(job.finance)must(plan.shots.filter(q=>R.catalog[q.scene]?.analysis).length>=job.finance.length,'原话联动遇到过短字幕切点，请调整字幕')
   applyCaptionBreaks(time,plan.captionBreaks)
   parts=plan.shots;direction=plan.direction;insertions.push(...plan.insertions)
  }else{
   const sections=speaker?presenterSections(time,uncertain,warnings):[]
   parts=selectShots(time,speaker||!!video,sections)
   if(rules.length){
    const selection=insertMedia(parts,rules,speaker||!!video,speaker)
    parts=selection.shots;insertions.push(...selection.hits)
    if(!insertions.length)warnings.push('素材库未匹配到合适的口播片段，已保留原编排。')
   }
   if(speaker)parts=keepPresenter(parts,time,uncertain)
  }
 }
 audit(parts)
 let shots=sequence(parts.map(normalize),time,origin==='script')
 const used=usedMedia(shots)
 if(sourcing)sourceUsage(sourcing,used,shots,direction?.log)
 const inputs=type=>{
  const data={...job[type]}
  for(const k of used[type])if(!Object.hasOwn(data,k)&&Object.hasOwn(library?.[type]||{},k))data[k]=library[type][k]
  return data
 }
 for(const [name,src] of Object.entries(inputs('images'))){
  must(R.local('assets/img/'+name)&&!name.includes('/'),'图片别名应为纯文件名 '+name)
  images[name]=file(src,/\.(png|webp|jpe?g)$/i)
 }
 for(const [name,opts] of Object.entries(inputs('clips'))){
  must(/^[a-zA-Z0-9_-]+$/.test(name)&&!['host','avatar','__proto__','constructor'].includes(name),'实拍别名无效 '+name)
  const {file:src,start=0,seconds=8}=typeof opts==='string'?{file:opts}:opts
  must(Number.isFinite(start)&&start>=0&&Number.isFinite(seconds)&&seconds>0&&seconds<=600,'检查实拍时长和起点 '+name)
  const resolved=file(src,videoType),meta=probe(resolved)
  const stream=meta.streams.find(s=>s.codec_type==='video'&&!s.disposition?.attached_pic)
  must(stream,'插片没有可用视频轨 '+name)
  const length=Number(stream.duration)||Number(meta.format.duration)
  const span=Number.isFinite(length)?Math.min(seconds,length-start):seconds
  must(span>=1/30,'插片起点超出素材时长 '+name)
  clips[name]={file:resolved,start,seconds:span}
 }
 const mediaAudit=profilePrefs?sourceReview(shots,await identify({images,clips})):null
 if(mediaAudit)for(const pair of mediaAudit.repeated){
  const kind=pair.host?'插片与主片相同':pair.aliases.length>1?'不同别名引用相同内容':'重复使用同一份素材'
  warnings.push('第 '+pair.shots.join('、')+' 镜'+kind+'，请确认是否有意回扣。')
 }
 const at=timer(time)
 let t0=0
 for(const [i,p] of shots.entries()){
  const t1=p.until==null?duration:at(p.until)
  must(t1-t0>=1/30&&t1<=duration+.00001,'第 '+(i+1)+' 镜切点越界或时长不足一帧')
  const minimum=p.scene==='rv-h-pause'&&!p._layers?.length?1.15:1.5
  if(t1-t0<minimum)warnings.push('第 '+(i+1)+' 镜短于 '+minimum+' 秒，留意可读性。')
  p.says??=beats.filter(b=>b.start<t1&&b.end>t0).map(b=>b.text).join('').slice(0,116)
  plain(p.says,120);checkMedia(p,images,clips)
  for(const ref of R.mediaRefs(p)){
   const end=clips[ref.clip].seconds
   if((ref.offset||0)+clipSeconds(p,ref,{at,t0,d:t1-t0})*(ref.speed||1)>end+.05&&ref.end!=='loop'&&ref.freeze==null&&
    !['rv-freeze','rv-hostcut','rv-dissolve','rv-relay','rv-contact','rv-evidence','rv-f-reel','rv-h-cut','rv-f-cross'].includes(p.scene)){
    warnings.push('第 '+(i+1)+' 镜的 '+ref.clip+' 较短，尾部将停帧。可调整 offset、speed 或 end。')
   }
   must((ref.offset||0)<end,'第 '+(i+1)+' 镜的视频偏移超出选段 '+ref.clip)
   if(ref.freeze!=null)must(ref.freeze>=(ref.offset||0)&&ref.freeze<end,'定格位置不在所选片段内')
  }
  if(!p.scene.startsWith('xy-'))p.theme??=job.theme||'gold'
  if(media&&/示例|虚构|假设/.test(p.source||''))warnings.push('第 '+(i+1)+' 镜含假设或示例口径，请确认符合原稿。')
  t0=t1
 }
 shots=FinanceFX.resolve(shots)
 if(profilePrefs&&origin!=='script'){
  const links=syncReadings(shots,time,at,{format:job.format,manual:!!job.shots,warnings})
  if(links.length)time.readingLinks=links
 }
 const schedule=prepareAudio(shots,time,job,direction,profile)
 if(job.captions==null){
  const graphic=graphicCaptions(time,schedule)
  if(Object.keys(graphic).length)time.graphicCaptions=graphic
 }
 if(job.captions!==false&&(job.director==='pro'||shots.some(s=>s.spoken||R.catalog[s.scene]?.analysis)))subtitleClock(time,job.director==='pro')
 if(profilePrefs){
  titleClock(time,schedule)
  if(job.captions!==false)readingPages(time)
 }
 const theme=job.theme||'gold'
 const config={blend:true,...(profilePrefs?{program:{footer:profilePrefs.footer,...job.silentDemo?{silentDemo:true}:{}}}:{}),brand:job.brand??'',theme,accent:R.themes[theme][0],captions:job.captions!==false}
 if(video)config.host={name:'host',fps:30,w:1080,h:1920,cx:540,faceY:480,bright:1,...job.host}
 if(!media)warnings.push('此任务没有口播音源，使用场景画面和可选音效。')
 return {profilePrefs,mediaAudit,name:job.name||job.format||job.recipe||'episode',size:job.size??1080,time,shots,schedule,config,video,voice,origin,automatic,direction,images,clips,warnings,uncertain,insertions,...(sourcing?{sourcing}:{})}
}
function uniqueDir(name){
 fs.mkdirSync(projects,{recursive:true})
 for(let i=1;i<10000;i++){
  const key=i===1?name:name+'-'+String(i).padStart(3,'0')
  const dir=path.join(projects,key)
  try{fs.mkdirSync(dir);return {name:key,dir}}
  catch(e){if(e.code!=='EEXIST')throw e}
 }
 throw Error('请另选工程名')
}
export function summary(p){
 const {name,size,origin,automatic,warnings}=p
 return {name,size,origin,automatic,warnings,...(p.profilePrefs?{director:'pro',mediaAudit:p.mediaAudit}:{}),...(p.time.readingLinks?{readingLinks:p.time.readingLinks}:{}),...(p.sourcing?{sourcing:p.sourcing}:{}),...(p.direction?{editing:p.direction.stats}:{}),...(p.direction?.story?.brief?{directorBrief:p.direction.story.brief}:{}),insertions:p.insertions,uncertain:p.uncertain,duration:p.time.duration,beats:p.time.beats.length,
  sounds:p.schedule.cues.length,shots:p.schedule.plan.map((q,i)=>({n:i+1,start:+q.t0.toFixed(3),seconds:+q.seconds.toFixed(3),scene:q.shot.scene,says:q.shot.says,
   ...(R.catalog[q.shot.scene]?.analysis?{reading:R.analysisRead(q.shot)}:{})}))}
}
export function inspect(p){
 const suggestions=p.automatic?financeHints(p.time.beats):[]
 return {...summary(p),...(suggestions.length?{financeSuggestions:suggestions}:{}),...(p.direction?{direction:p.direction}:{}),transcript:suggest(p.time.beats),chosen:p.shots}
}
export function editable(p,job,dir=process.cwd()){
 const local=f=>path.relative(dir,f)||path.basename(f)
 const draft={schema:'vertical/1',name:p.name,theme:p.config.theme,brand:p.config.brand,size:p.size,
  ...(p.video?{video:local(p.video)}:{}),...(p.voice?{voice:local(p.voice)}:{}),...(job.host?{host:job.host}:{}),...(job.autoFrame===false?{autoFrame:false}:{}),
  ...(typeof job.captions==='boolean'?{captions:job.captions}:{}),srtText:toSrt(p.time.beats),sfxDb:0,shots:structuredClone(p.shots)}
 if(p.config.program?.silentDemo)draft.silentDemo=true
 if(p.profilePrefs)Object.assign(draft,{director:'pro',profile:p.profilePrefs,sound:p.profilePrefs.sound==='off'?'off':'auto'})
 const locked=p.time.beats.filter(b=>b.chars?.some(([,t],i)=>Math.abs(t-b.start-(b.end-b.start)*i/b.text.length)>.000001))
 if(locked.length)draft.characterStarts=Object.fromEntries(locked.map(b=>[b.id,{text:b.text,times:b.chars.map(([,t])=>t)}]))
 if(p.time.captionBreaks)draft.captionBreaks=structuredClone(p.time.captionBreaks)
 if(Object.keys(p.images).length)draft.images=Object.fromEntries(Object.entries(p.images).map(([k,v])=>[k,local(v)]))
 if(Object.keys(p.clips).length)draft.clips=Object.fromEntries(Object.entries(p.clips).map(([k,v])=>[k,{...v,file:local(v.file)}]))
 return draft
}
function studio(args,log,notify){
 return new Promise((resolve,reject)=>{
  const child=spawn(process.execPath,[path.join(root,'studio.mjs'),...args],{cwd:root,stdio:['ignore','pipe','pipe'],windowsHide:true})
  let tail=''
  for(const stream of [child.stdout,child.stderr]){
   stream.setEncoding('utf8')
   stream.on('data',data=>{
    tail=(tail+data).slice(-4800);fs.appendFileSync(log,data)
    if(notify)notify(data)
   })
  }
  child.on('error',reject)
  child.once('close',code=>code===0?resolve():reject(Error('渲染失败，日志在 '+log+'\n'+tail)))
 })
}
export async function render(input,options={}){
 return buildProject(input,options,false)
}
export async function sheet(input,options={}){
 must(options.out==null,'sheet 在新工程中生成联系表，无需指定 --out')
 return buildProject(input,options,true)
}
// Both paths use the same footage, framing and shot timings. The review
// path stops before encoding, audio mixing and final media checks.
async function buildProject(input,options,reviewOnly){
 const out=options.out?path.resolve(options.out):null
 if(out)must(/\.mp4$/i.test(out)&&!fs.existsSync(out),'输出须为新的 MP4 路径')
 const p=await compile(input,options)
 const {dir,name}=uniqueDir(p.name),P=f=>path.join(dir,f)
 const log=P('render.log')
 let framing=null
 const d=createBase(dir,{duration:p.time.duration,video:p.video,voice:p.voice,preserveAudio:!!p.profilePrefs&&!p.schedule.cues.length})
 if(Math.abs(d-p.time.duration)>.000001){
  p.time.duration=d
  p.time.beats.at(-1).end=Math.min(d,p.time.beats.at(-1).end)
  p.schedule=ReelMix.schedule(p.shots,d,timer(p.time))
  recordAccents(p.direction,p.schedule,input.sound??p.profilePrefs?.sound??'smart')
 }
 if(p.video&&input.autoFrame!==false&&input.host?.faceY==null){
  try{framing=await positionHost(dir,compositions(p.schedule).filter(q=>!R.compositionTypes[q.shot.scene].full))}catch{framing={mode:'unavailable'}}
  if(framing.mode==='sampled'){
   const {cx,faceY,faceH}=framing
   Object.assign(p.config.host,{cx,faceY,faceH},input.host)
   if(framing.variable)p.warnings.push('讲者位置变化较大，请重点检查人物两侧和画面下方的图解。')
  }else p.warnings.push('未找到稳定的单人位置，使用默认构图。可在 host 中设置 cx、faceY 和 faceH。')
 }
 if(p.video&&p.shots.some(requiresMatte)){
  // One stable render mode for the entire edit, even if a single mask fails.
  try{
   must(hasSegmenter(),'未安装本机人像分割运行时')
   const count=fs.readdirSync(P('assets/clips/host')).filter(file=>file.endsWith('.jpg')).length
   const frames=maskFrames(p.schedule.plan,count)
   if(frames.length){await makeMasks(dir,frames);p.config.host.foreground=true}
  }catch(e){
   p.warnings.push('无法分离人物，已保留真人并切换到备用构图。'+String(e.message).split('\n')[0].slice(0,110))
  }
 }
 const layoutReport=stageCompositions(p,framing,timer(p.time))
 for(const [key,file] of Object.entries(p.images))fs.copyFileSync(file,P('assets/img/'+key),fs.constants.COPYFILE_EXCL)
 write(P('shots.json'),p.shots);write(P('timeline.json'),p.time);write(P('config.json'),p.config);write(P('sfx_plan.json'),[])
 write(P('speech.srt'),toSrt(p.time.beats))
 // Keep selected public files with the edit. Clearing the search cache must
 // not destroy a finished job's ability to reopen or render offline.
 for(const v of p.sourcing?.selected||[]){
  if(v.source==='local'||!v.used)continue
  if(v.kind==='image')p.images[v.id]=P('assets/img/'+v.id)
  else{
   const copy=P('assets/'+v.id+'.mp4')
   fs.copyFileSync(p.clips[v.id].file,copy,fs.constants.COPYFILE_EXCL)
   p.clips[v.id].file=copy
  }
 }
 write(P('edit.agent.json'),editable(p,input,dir))
 for(const [key,v] of Object.entries(p.clips))await studio(['clip',name,key,v.file,v.start,v.seconds],log,options.onProgress)
 await studio(reviewOnly?['agent-sheet',name]:['agent-export',name,'v1',...(p.size===1080?['--hd']:[])],log,options.onProgress)
 const video=reviewOnly?null:P('out/'+name+'-v1-'+p.size+'p.mp4')
 const proofFile=P('out/shot-proof.private.json')
 write(proofFile,await editProof(p))
 const sheet=fs.readdirSync(P('out')).filter(f=>/^sheet(?:-\d+)?\.png$/.test(f)).sort((a,b)=>a==='sheet.png'?-1:b==='sheet.png'?1:a.localeCompare(b)).map(f=>P('out/'+f))
 const check=read(P('out/check.json'))
 p.warnings=[...new Set([...p.warnings,...(check.warns||[])])]
 const auditFile=P('out/program-review.json')
 const audit=p.profilePrefs?read(auditFile):null
 if(audit)for(const f of audit.findings)p.warnings.push('第 '+f.shot+' 镜 '+f.at+' 秒 '+f.message)
 const ready=audit?.passed!==false
 if(out&&ready){fs.mkdirSync(path.dirname(out),{recursive:true});fs.copyFileSync(video,out,fs.constants.COPYFILE_EXCL)}
 if(out&&!ready)p.warnings.push('栏目检查未通过，当前成片留在本地工程中，未写入指定交付路径。')
 const summaryData=summary(p)
 must(sheet.length>0,'未生成联系表，请检查工程日志 '+log)
 const results={ok:true,proofFile,...(audit?{ready}:{}),kind:reviewOnly?'sheet':'render',framing,project:name,dir,report:P('result.json'),srt:P('speech.srt'),sheet,manifest:P('edit.agent.json'),
  ...summaryData,...(audit?{auditFile,audit}:{}),...(layoutReport.length?{compositions:layoutReport}:{}),...(video?{mp4:ready&&out||video,qc:read(video+'.qc.json')}:{})}
 if(p.direction){
  results.directionFile=P('direction.json')
  write(results.directionFile,p.direction)
  results.outline=P('outline.private.md')
  write(results.outline,outline(p))
  if(video){
   results.reviewPage=P('direction.html')
   write(results.reviewPage,makeReview({title:p.name,video:'out/'+encodeURIComponent(path.basename(video)),direction:p.direction,
    manifest:'edit.agent.json',journal:'direction.json',warnings:p.warnings}))
  }
 }
 if(p.sourcing){
  results.sourcingFile=P('sourcing.private.json')
  write(results.sourcingFile,p.sourcing)
  if(p.sourcing.vision||p.sourcing.selected.length||p.sourcing.checks.length||p.sourcing.withheld?.length||p.sourcing.gaps.length){
   const {productionBoard}=await import('./vision-board.mjs')
   results.sourcingBoard=productionBoard(P('sourcing.private.html'),p)
  }
 }
 results.brief=P('brief.private.md')
 write(results.brief,projectBrief(p,results))
 write(results.report,results)
 return results
}
export {toSrt}
