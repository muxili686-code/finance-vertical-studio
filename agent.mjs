#!/usr/bin/env node
import fs from 'node:fs'
import path from 'node:path'
import {pathToFileURL,fileURLToPath} from 'node:url'
import {catalog,counts,detail,example,taskExample,recipe,overview} from './scripts/components.mjs'
import {doctor,compile,render,sheet,openJob,editable,inspect,summary,root} from './scripts/production.mjs'
import {buildLibrary} from './scripts/materials.mjs'
import {findFootage,catalogFootage} from './scripts/vision-search.mjs'
export {findFootage,catalogFootage}
import {outline} from './scripts/outline.mjs'
export {buildLibrary}
export {revise} from './scripts/revise.mjs'
import {installModel} from './scripts/transcribe.mjs'

export {catalog,counts,detail,example,taskExample,recipe,doctor,compile,render,sheet,openJob,editable,inspect,summary}
export {expand} from './scripts/formats.mjs'
const script=fileURLToPath(import.meta.url)
const say=data=>process.stdout.write(JSON.stringify(data,null,2)+'\n')
async function main(argv){
 if(argv.includes('--help')||argv.includes('-h'))return say(overview())
 const args=[],opts={}
 for(let i=0;i<argv.length;i++){
  if(!argv[i].startsWith('--')){args.push(argv[i]);continue}
  const k=argv[i].slice(2)
  if(!['out','outline','size','root','srt','name','sound','theme','brand','language','sfx-db','library','pace','media-mode','pool','find-media','media-dir','board','limit','kind','min-seconds','when','mark','selector','director','profile','surface','topic','focus'].includes(k)||!argv[i+1]||argv[i+1].startsWith('--'))throw Error('请检查参数 --'+k)
  opts[k]=argv[++i]
 }
 const [action,key,q,n]=args
 if(opts.board&&(!['find','scout'].includes(action)||!/[.]html$/i.test(opts.board)))throw Error('--board 仅用于 find 或 scout，请指定新 HTML 文件')
 if((opts.kind||opts.limit||opts['min-seconds'])&&action!=='find')throw Error('--kind、--limit、--min-seconds 仅用于 find')
 if(opts['media-dir']&&!['render','sheet','inspect','validate','scout'].includes(action))throw Error('--media-dir 仅用于自动编排')
 if((opts.topic||opts.focus)&&!['render','sheet','inspect','validate','scout'].includes(action))throw Error('--topic 和 --focus 仅适用于自动编排')
 if(opts.surface!==undefined&&!['show','example'].includes(action))throw Error('--surface 仅用于 show 或 example，请在任务镜头中指定 surface')
 if(opts.outline&&(action!=='inspect'||!/\.md$/i.test(opts.outline)))throw Error('--outline 仅用于 inspect，请指定 .md 文件')
 switch(action){
 case undefined:case 'help':return say(overview())
 case 'doctor':return say(await doctor())
 case 'revise':return say(await (await import('./scripts/revise.mjs')).reviseFile(key,q,opts.out))
 case 'compare':{
  if(!key||!q||n||Object.keys(opts).length)throw Error('用法为 node agent.mjs compare 上轮工程目录 本轮工程目录')
  return say(await (await import('./scripts/compare-sheets.mjs')).compareSheets(key,q))
 }
 case 'setup-vision':return say(await (await import('./scripts/vision-model.mjs')).setupVision(m=>process.stderr.write(m)))
 case 'index-media':case 'find':{
  const find=action==='find'
  if(!key||find&&!q||!find&&q||n||Object.keys(opts).some(k=>!['limit','kind','min-seconds','out','board'].includes(k)))throw Error('用法为 index-media 素材目录 或 find 素材目录 "画面描述"')
  if(opts.out&&(!/\.json$/i.test(opts.out)||fs.existsSync(opts.out)))throw Error('--out 请指定新 JSON 文件')
  const options={onProgress:m=>process.stderr.write(m),board:opts.board}
  const data=find?await findFootage({mediaDir:key,query:q,limit:Number(opts.limit??5),kind:opts.kind,minSeconds:Number(opts['min-seconds']??1.7)},options):await catalogFootage(key,options)
  if(opts.out)fs.writeFileSync(path.resolve(opts.out),JSON.stringify(data,null,2)+'\n',{flag:'wx'})
  return say(data)
 }
 case 'setup-asr':await installModel();return say(await doctor())
 case 'catalog':return say(key?catalog(key,q,n==null?500:Number(n)):overview())
 case 'show':return say(detail(key,q,opts.surface))
 case 'example':{
  if(n!==undefined)throw Error('用法为 example 组件编号 [scenes|layers|recipes|formats] [--surface type] [--out 任务.json]')
  const data=taskExample(key,q,opts.surface)
  if(opts.out){fs.writeFileSync(opts.out,JSON.stringify(data,null,2)+'\n',{flag:'wx'});return say({saved:path.resolve(opts.out)})}
  return say(data)
 }
 case 'capture':return say(await (await import('./scripts/stock-page.mjs')).captureArticle(key,opts))
 case 'library':{
  const folder=path.resolve(key||'.'),data=buildLibrary(folder)
  if(opts.out){
   const dest=path.resolve(opts.out),relative=file=>path.relative(path.dirname(dest),path.join(folder,file))
   for(const clip of Object.values(data.clips))clip.file=relative(clip.file)
   for(const k of Object.keys(data.images))data.images[k]=relative(data.images[k])
   fs.writeFileSync(dest,JSON.stringify(data,null,2)+'\n',{flag:'wx'})
   return say({saved:dest,items:data.broll.length})
  }
  return say(data)
 }
 case 'mcp-config':return say({mcpServers:{'vertical-studio':{command:process.execPath,args:[script,'mcp','--root',path.resolve(opts.root||root)]}}})
 case 'mcp':return (await import('./scripts/bridge.mjs')).serve(path.resolve(opts.root||root))
 case 'render':case 'sheet':case 'inspect':case 'validate':case 'scout':{
  if(!key)throw Error('请给出视频、音频、SRT 或 JSON 任务文件路径')
  const {job,dir}=openJob(key)
  if(opts.profile)job.profile=path.resolve(opts.profile)
  if(opts.director)job.director=opts.director
  for(const k of ['name','theme','brand','language','sound'])if(opts[k])job[k]=opts[k]
  for(const key of ['pace','topic','focus'])if(opts[key])job.direction={...job.direction,[key]:opts[key]}
  if(opts.outline&&job.direction===undefined&&!job.video&&!job.shots&&!job.recipe&&!job.format&&job.speakerFirst!==false)job.direction={}
  if(opts['media-mode'])job.direction={...job.direction,mediaMode:opts['media-mode']}
  if(opts.size)job.size=Number(opts.size)
  if(opts['sfx-db'])job.sfxDb=Number(opts['sfx-db'])
  if(opts.srt)job.srt=path.resolve(opts.srt)
  if(opts.library)job.library=path.resolve(opts.library)
  if(opts['media-dir'])job.mediaDir=path.resolve(opts['media-dir'])
  if(opts.pool)job.pool=path.resolve(opts.pool)
  if(opts['find-media'])job.findMedia=opts['find-media']
  else if(action==='scout'&&!job.findMedia)job.findMedia=job.pool||job.mediaDir||job.mediaHints?'local':'plan'
  const options={dir,allowStockNetwork:opts['find-media']==='web',onProgress:m=>process.stderr.write(m)}
  if(action==='render')return say(await render(job,{...options,out:opts.out}))
  if(action==='sheet')return say(await sheet(job,{...options,out:opts.out}))
  const plan=await compile(job,options)
  if(action==='scout'){
   if(!plan.sourcing)throw Error('请使用 --find-media plan、local 或 web')
   const report={...plan.sourcing,shots:summary(plan).shots.map(({n,scene,start,seconds})=>({n,scene,start,seconds}))}
   if(opts.board)report.board=(await import('./scripts/vision-board.mjs')).productionBoard(opts.board,plan)
   if(opts.out)fs.writeFileSync(path.resolve(opts.out),JSON.stringify(report,null,2)+'\n',{flag:'wx'})
   return say(report)
  }
  if(action==='inspect'){
   const result=inspect(plan)
   if(opts.outline){
    result.outline=path.resolve(opts.outline)
    fs.writeFileSync(result.outline,outline(plan),{flag:'wx'})
   }
   if(opts.out){
    result.draft=path.resolve(opts.out)
    fs.writeFileSync(result.draft,JSON.stringify(editable(plan,job,path.dirname(result.draft)),null,2)+'\n',{flag:'wx'})
   }
   return say(result)
  }
  return say(summary(plan))
 }
 default:throw Error('运行 node agent.mjs help 查看命令')
 }
}
if(process.argv[1]&&pathToFileURL(path.resolve(process.argv[1])).href===import.meta.url){
 main(process.argv.slice(2)).catch(e=>{say({ok:false,error:e.message});process.exitCode=1})
}
