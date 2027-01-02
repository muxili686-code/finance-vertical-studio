// Local stdio only. No transport port or client credentials are needed.
import fs from 'node:fs'
import {topicNames} from './episode.mjs'
import {createInterface} from 'node:readline'
import {randomUUID} from 'node:crypto'
import {fork} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {catalog,counts,detail,surfaces} from './components.mjs'
import {doctor} from './production.mjs'
import {roles,paces} from './story.mjs'

const tool=(name,description,properties={},required=[],readOnly=true)=>({
 name,description,inputSchema:{type:'object',properties,required,additionalProperties:false},
 annotations:{readOnlyHint:readOnly,destructiveHint:false,openWorldHint:false,idempotentHint:readOnly}
})
const type={type:'string',enum:Object.keys(counts)}
const job={type:'object',description:'竖屏任务。自动真人 video 默认专业导演，可直接转写和编排。路径相对素材根目录，可选 srt、shots、voice、name、brand、size、images、clips、library、broll、corrections。',properties:{
 director:{type:'string',enum:['pro','standard'],description:'专业导演统一包装，缺实拍时保留真人和已核对的读数。'},
 profile:{oneOf:[{type:'object'},{type:'string'}],description:'director/1 栏目偏好对象或获准目录中的本地 JSON。'},
 findMedia:{type:'string',enum:['off','plan','local'],description:'按口播列检索清单或在允许的素材根目录筛选。联网仅在命令行显式开启。'},
 finance:{type:'array',minItems:1,maxItems:120,description:'高级财经原话联动。按完整读数选择 scene 和 media，或提交经过核对的 quote、anchors 和 shot。只用于自动真人任务。',items:{type:'object',properties:{
  scene:{type:'string'},media:{type:'array',minItems:1,maxItems:3},from:{type:'string'},place:{type:'string'},surface:{type:'string',enum:surfaces},edge:{type:'string'},theme:{type:'string'},
  quote:{type:'string'},anchors:{type:'array',items:{type:'string'},minItems:3,maxItems:4},shot:{type:'object'}
 },additionalProperties:false}},
 mediaDir:{type:'string',description:'授权目录内的实拍素材子目录。按内容找画面和可用起止时间。'},
 mediaHints:{type:'array',maxItems:24,items:{type:'object',additionalProperties:false,required:['at','word','query'],properties:{at:{type:'string',pattern:'^@b[0-9]+$'},word:{type:'string'},query:{type:'string',maxLength:80}}},description:'本地查找用的原话和画面描述。仅在对应字幕生效。'},
 pool:{type:'string',description:'stock/1 素材池 JSON。未指定时 local 读取素材根目录 stock.private.json。'},
 video:{type:'string'},voice:{type:'string'},srt:{type:'string'},srtText:{type:'string'},name:{type:'string'},recipe:{type:'string'},format:{type:'string'},values:{type:'object'},
 size:{type:'integer',enum:[720,1080]},theme:{type:'string',enum:['gold','jade','blue']},brand:{type:'string'},
 direction:{type:'object',additionalProperties:false,description:'自动真人编排。默认 balanced。可按字幕编号指定转折、揭晓或留白。',properties:{
  pace:{type:'string',enum:[...Object.keys(paces),'classic']},
  topic:{type:'string',enum:topicNames,description:'指定整片选题，用于排序和审片提示。省略时按原文和镜头推断。'},
  focus:{type:'string',pattern:'^@b[0-9]+$',description:'希望重点呈现的字幕编号。不能覆盖留白和事实限制。'},
  mediaMode:{type:'string',enum:['auto','single'],description:'自动组合本句不同素材，或仅自动匹配第一份。明确指定的组合始终保留。'},
  marks:{type:'array',maxItems:1000,items:{type:'object',additionalProperties:false,required:['at','role'],properties:{
   at:{type:'string',pattern:'^@b[0-9]+$'},role:{type:'string',enum:Object.keys(roles)}
  }}}
 }},
 silentDemo:{type:'boolean',description:'仅用于经检测全静音的样片，不能关闭真人口播。'},autoFrame:{type:'boolean'},speakerFirst:{type:'boolean'},captions:{type:'boolean'},sound:{type:'string',enum:['smart','auto','off']},sfxDb:{type:'number'},
 library:{type:'string',description:'指定素材子目录或 JSON 素材库。文件名支持【回切】【横片】【网页】【长图】【全屏】【组接】【对照】【双照】【三联】【肩侧】【叠放】【两肩】【主辅】【链路】【接力】【斜切】【双景】【穿插】【叠片】【录屏】【肩后】【揭开】【放大45-38】【摘录54.3-9.8-49】等前缀。'},broll:{type:'array',items:{type:'object'}},images:{type:'object'},clips:{type:'object'},corrections:{type:'object'},captionBreaks:{type:'object'},characterStarts:{type:'object'},host:{type:'object'},shots:{type:'array',items:{type:'object'}}
}}
const tools=[
 tool('vertical_doctor','检查本机视频导出依赖、语音模型与素材根目录。'),
 tool('vertical_search','按叙事用途搜索财经组合 formats、场景、挂件、音效、镜头组合、图片或物件。',{type,q:{type:'string'},limit:{type:'integer',minimum:1,maximum:500}}),
 tool('vertical_describe','返回组件字段、示例及音效。单镜和图层的 job 可直接预览，正式出片须替换数据与素材。财经图解可用 surface=type 生成纯图解。',{id:{type:'string'},type,surface:{type:'string',enum:surfaces}},['id']),
 tool('vertical_find_media','用中文在授权目录内按真实画面检索。返回 task，调用 vertical_status 到完成，读取相对 mediaDir 的文件名、起止秒和相似度。不能据此确认身份或事件。',{mediaDir:{type:'string'},query:{type:'string',maxLength:80},kind:{type:'string',enum:['all','image','video']},limit:{type:'integer',minimum:1,maximum:20},minSeconds:{type:'number',minimum:1.7,maximum:7}},['mediaDir','query'],false),
 tool('vertical_plan','检查任务，返回全片选题、问答衔接、候选镜头、缺少原件的镜号、读数与音效时点和待复核转写。不会生成视频。',{job},['job']),
 tool('vertical_sheet','生成本地逐镜三帧联系表、项目概况和固定镜表。用 vertical_status 查询进度，本步骤不导出 MP4。',{job},['job'],false),
 tool('vertical_render','用本地素材自动出片。立即返回 task，随后一直用 vertical_status 检查到完成，读取成片路径和质检结果。',{job},['job'],false),
 tool('vertical_revise','按镜号和原组件编号检查并修改固定镜表，返回新 job 和保留镜号，不写文件。路径相对于授权素材目录。',{job,notes:{type:'object',required:['changes'],properties:{changes:{type:'array',items:{type:'object',required:['n','expectScene'],properties:{n:{type:'integer',minimum:1},expectScene:{type:'string'},set:{type:'object'},replace:{type:'object'}}}},images:{type:'object'},clips:{type:'object'}}}},['job','notes']),
 tool('vertical_status','查询同一连接内的审片或渲染任务。done 时读取 result.kind、brief、sheet 和 manifest，渲染任务另有 mp4 和 qc。',{task:{type:'string'}},['task'])
]
const versions=['2025-11-25','2025-06-18','2025-03-26','2024-11-05']
export function serve(base){
 const dir=fs.realpathSync(base)
 if(!fs.statSync(dir).isDirectory())throw Error('需要本地素材目录')
 const jobs=new Map()
 function start(data,action){
  if(!data||Array.isArray(data)||typeof data!=='object')throw Error('请给出 job 对象')
  if([...jobs.values()].some(x=>x.state==='running'))throw Error('请先等待当前任务完成')
  while(jobs.size>=32)jobs.delete(jobs.keys().next().value)
  const task=randomUUID(),item={task,state:'running',stage:'正在检查素材'}
  jobs.set(task,item)
  const child=fork(fileURLToPath(new URL('agent-worker.mjs',import.meta.url)),[],{stdio:['ignore','ignore','pipe','ipc'],windowsHide:true})
  let tail=''
  child.stderr.setEncoding('utf8');child.stderr.on('data',chunk=>tail=(tail+chunk).slice(-800))
  const ready=new Promise(resolve=>{
   const fail=msg=>{if(item.state==='running'){item.state='failed';item.error=msg;delete item.stage;resolve(item)}}
   child.on('error',e=>fail(e.message))
   child.on('exit',code=>fail('工作进程退出 '+code+' '+tail))
   child.on('message',data=>{
    if(data.progress){item.stage=data.progress;return}
    if(data.error){fail(data.error);return}
    item.state='done';item.result=data.result;delete item.stage
    resolve(item)
   })
  })
  child.send({dir,action,data})
  if(!['plan','revise'].includes(action))return {task,state:item.state}
  return ready.then(r=>{if(r.error)throw Error(r.error);return r.result})
 }
 async function call(name,x){
  switch(name){
  case 'vertical_doctor':return {...await doctor(),mediaRoot:dir}
  case 'vertical_search':return {counts,results:catalog(x.type||'scenes',x.q||'',x.limit??12)}
  case 'vertical_describe':return detail(x.id,x.type,x.surface)
  case 'vertical_find_media':return start(x,'find')
  case 'vertical_plan':return start(x.job,'plan')
  case 'vertical_sheet':return start(x.job,'sheet')
  case 'vertical_render':return start(x.job,'render')
  case 'vertical_revise':return start({job:x.job,notes:x.notes},'revise')
  case 'vertical_status':if(!jobs.has(x.task))throw Error('找不到本次连接的任务');return jobs.get(x.task)
  default:throw Error('未知工具')
  }
 }
 const send=o=>process.stdout.write(JSON.stringify({jsonrpc:'2.0',...o})+'\n')
 const error=(id,code,message)=>send({id,error:{code,message}})
 const input=createInterface({input:process.stdin,crlfDelay:Infinity})
 let initialized=false
 input.on('line',async line=>{
  let rpc
  try{rpc=JSON.parse(line)}catch{return error(null,-32700,'Invalid JSON')}
  if(!rpc||rpc.jsonrpc!=='2.0'||typeof rpc.method!=='string')return error(rpc?.id??null,-32600,'Invalid request')
  const {method,id,params={}}=rpc
  if(id===undefined)return
  const reply=result=>send({id,result})
  try{
   if(method==='initialize'){
    initialized=true
    return reply({protocolVersion:versions.includes(params.protocolVersion)?params.protocolVersion:versions[0],serverInfo:{name:'finance-vertical-studio',version:'2.6.1'},capabilities:{tools:{listChanged:false}}})
   }
   if(method==='ping')return reply({})
   if(!initialized)return error(id,-32002,'Initialize first')
   if(method==='tools/list')return reply({tools})
   if(method!=='tools/call')return error(id,-32601,'Unknown method')
   const def=tools.find(t=>t.name===params.name)
   const args=params.arguments??{}
   if(!def||typeof args!=='object'||Array.isArray(args)||def.inputSchema.required.some(k=>!Object.hasOwn(args,k))||Object.keys(args).some(k=>!Object.hasOwn(def.inputSchema.properties,k)))return error(id,-32602,'Invalid tool or arguments')
   try{
    const r=await call(params.name,args)
    return reply({content:[{type:'text',text:JSON.stringify(r)}]})
   }catch(e){return reply({isError:true,content:[{type:'text',text:e.message}]})}
  }catch(e){return error(id,-32603,e.message)}
 })
}
