#!/usr/bin/env node
import fs from 'node:fs'
import path from 'node:path'
import {pathToFileURL,fileURLToPath} from 'node:url'
import {catalog,counts,detail,example,recipe,overview} from './scripts/components.mjs'
import {doctor,compile,render,openJob,editable,inspect,summary,root} from './scripts/production.mjs'
import {buildLibrary} from './scripts/materials.mjs'
export {buildLibrary}
import {installModel} from './scripts/transcribe.mjs'

export {catalog,counts,detail,example,recipe,doctor,compile,render,openJob,editable,inspect,summary}
export {expand} from './scripts/formats.mjs'
const script=fileURLToPath(import.meta.url)
const say=data=>process.stdout.write(JSON.stringify(data,null,2)+'\n')
async function main(argv){
 if(argv.includes('--help')||argv.includes('-h'))return say(overview())
 const args=[],opts={}
 for(let i=0;i<argv.length;i++){
  if(!argv[i].startsWith('--')){args.push(argv[i]);continue}
  const k=argv[i].slice(2)
  if(!['out','size','root','srt','name','sound','theme','brand','language','sfx-db','library','pace','media-mode','pool','find-media','when','mark','selector'].includes(k)||!argv[i+1]||argv[i+1].startsWith('--'))throw Error('请检查参数 --'+k)
  opts[k]=argv[++i]
 }
 const [action,key,q,n]=args
 switch(action){
 case undefined:case 'help':return say(overview())
 case 'doctor':return say(await doctor())
 case 'setup-asr':await installModel();return say(await doctor())
 case 'catalog':return say(key?catalog(key,q,n==null?500:Number(n)):overview())
 case 'show':return say(detail(key,q))
 case 'example':{
  const data=catalog('formats').some(x=>x.id===key)?detail(key,'formats').example:recipe(key||'coffee')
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
 case 'render':case 'inspect':case 'validate':case 'scout':{
  if(!key)throw Error('请给出视频、音频、SRT 或 JSON 任务文件路径')
  const {job,dir}=openJob(key)
  for(const k of ['name','theme','brand','language','sound'])if(opts[k])job[k]=opts[k]
  if(opts.pace)job.direction={...job.direction,pace:opts.pace}
  if(opts['media-mode'])job.direction={...job.direction,mediaMode:opts['media-mode']}
  if(opts.size)job.size=Number(opts.size)
  if(opts['sfx-db'])job.sfxDb=Number(opts['sfx-db'])
  if(opts.srt)job.srt=path.resolve(opts.srt)
  if(opts.library)job.library=path.resolve(opts.library)
  if(opts.pool)job.pool=path.resolve(opts.pool)
  if(opts['find-media'])job.findMedia=opts['find-media']
  else if(action==='scout')job.findMedia=opts.pool?'local':'plan'
  const options={dir,allowStockNetwork:opts['find-media']==='web',onProgress:m=>process.stderr.write(m)}
  if(action==='render')return say(await render(job,{...options,out:opts.out}))
  const plan=await compile(job,options)
  if(action==='scout'){
   if(!plan.sourcing)throw Error('请使用 --find-media plan、local 或 web')
   const report={...plan.sourcing,shots:summary(plan).shots.map(({n,scene,start,seconds})=>({n,scene,start,seconds}))}
   if(opts.out)fs.writeFileSync(path.resolve(opts.out),JSON.stringify(report,null,2)+'\n',{flag:'wx'})
   return say(report)
  }
  if(action==='inspect'&&opts.out){
   const dest=path.resolve(opts.out)
   fs.writeFileSync(dest,JSON.stringify(editable(plan,job,path.dirname(dest)),null,2)+'\n',{flag:'wx'})
   return say({...inspect(plan),draft:dest})
  }
  return say(action==='inspect'?inspect(plan):summary(plan))
 }
 default:throw Error('运行 node agent.mjs help 查看命令')
 }
}
if(process.argv[1]&&pathToFileURL(path.resolve(process.argv[1])).href===import.meta.url){
 main(process.argv.slice(2)).catch(e=>{say({ok:false,error:e.message});process.exitCode=1})
}
