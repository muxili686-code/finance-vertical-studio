// Local Chinese CLIP. Network and package installation are confined to
// the separate setup command. A job cannot supply code, models or URLs.
import fs from 'node:fs'
import path from 'node:path'
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
import {spawnSync} from 'node:child_process'
import {pipeline} from 'node:stream/promises'
import {fingerprint} from './material-identity.mjs'

const upstream='Xenova/chinese-clip-vit-base-patch16'
const revision='f26904860903e70e050b8f48255e5f48401816e9'
export const modelID=upstream+'@'+revision+':q8-rgb224-v1'
const base=fileURLToPath(new URL('../.models/chinese-clip-v1/',import.meta.url))
const files=[
 ['tokenizer.json',439124,'7dfbf1966ebf99d471c3796e9b457329d2b2182b817e144f1e904b957745c839'],
 ['onnx/model_quantized.onnx',190842404,'a2c2849329eafb24100acec5a9421a39f8cb445296444c5c98855b69e5e7a751']
]
const home=()=>path.resolve(process.env.STUDIO_VISION_DIR||base)
const at=(dir,s)=>path.join(dir,path.basename(s))
const runtime=dir=>createRequire(path.join(dir,'package.json'))
const available=dir=>{
 try{
  const load=runtime(dir)
  return ['onnxruntime-node','@huggingface/tokenizers'].every(x=>fs.existsSync(path.join(dir,'node_modules',x,'package.json'))&&load.resolve(x))
 }catch{return false}
}
export function visionStatus(){
 const dir=home()
 const model=files.every(([file,size])=>{
  try{const s=fs.lstatSync(at(dir,file));return s.isFile()&&s.size===size}catch{return false}
 })
 const installed=available(dir)
 return {model,runtime:installed,ready:model&&installed,engine:'Chinese-CLIP',revision:revision.slice(0,10)}
}
async function verify(dir){
 for(const [key,size,digest] of files){
  const f=at(dir,key)
  if(fs.lstatSync(f).size!==size||await fingerprint(f)!==digest)throw Error('视觉模型校验未通过 '+path.basename(key))
 }
}
function installRuntime(dir){
 const lock=fileURLToPath(new URL('./vision-runtime/',import.meta.url))
 for(const key of ['package.json','package-lock.json'])fs.copyFileSync(path.join(lock,key),path.join(dir,key))
 const cli=process.env.npm_execpath||path.join(path.dirname(process.execPath),'node_modules','npm','bin','npm-cli.js')
 const exists=fs.existsSync(cli)
 if(!exists&&process.platform==='win32')throw Error('需要 npm，请从仓库根目录运行 npm run setup:vision')
 const child=spawnSync(exists?process.execPath:'npm',[...(exists?[cli]:[]),'ci','--ignore-scripts','--no-fund','--no-audit'],
  {cwd:dir,stdio:['ignore','inherit','inherit'],windowsHide:true,timeout:900000})
 if(child.error||child.status!==0||!available(dir))throw Error('无法安装本地视觉运行环境，请检查 npm 和网络')
}
export async function setupVision(notify=()=>{}){
 const dest=home()
 if(visionStatus().ready){await verify(dest);return visionStatus()}
 if(process.env.STUDIO_VISION_DIR)throw Error('STUDIO_VISION_DIR 需指向完整模型与运行环境目录')
 if(process.env.STUDIO_OFFLINE==='1')throw Error('当前为离线模式，无法安装视觉模型')
 fs.mkdirSync(path.dirname(dest),{recursive:true})
 if(fs.existsSync(dest))throw Error('目标目录不完整，先检查 .models/chinese-clip-v1')
 const tmp=fs.mkdtempSync(path.join(path.dirname(dest),'vision-setup-'))
 try{
  notify('安装独立视觉运行环境\n')
  installRuntime(tmp)
  for(const [file,size,digest] of files){
   const out=at(tmp,file),url='https://huggingface.co/'+upstream+'/resolve/'+revision+'/'+file
   notify('准备 '+file+'\n')
   let ok=false
   try{
    const res=await fetch(url,{signal:AbortSignal.timeout(420000)})
    if(!res.ok)throw Error('HTTP '+res.status)
    await pipeline(res.body,fs.createWriteStream(out,{flags:'wx'}))
    ok=true
   }catch{
    if(fs.existsSync(out))fs.unlinkSync(out)
    const r=spawnSync(process.platform==='win32'?'curl.exe':'curl',['--proto','=https','--proto-redir','=https','--fail','--location','--silent','--max-time','420','-o',out,url],{windowsHide:true,timeout:425000})
    ok=r.status===0
   }
   const valid=async()=>fs.existsSync(out)&&fs.statSync(out).size===size&&await fingerprint(out)===digest
   if(process.platform==='win32'&&(!ok||!await valid())){
    // The desktop may only expose a proxy through Windows' system settings.
    if(fs.existsSync(out))fs.unlinkSync(out)
    const script="$ErrorActionPreference='Stop'; $ProgressPreference='SilentlyContinue'; Invoke-WebRequest -UseBasicParsing -TimeoutSec 420 -Uri $env:STUDIO_MODEL_URL -OutFile $env:STUDIO_MODEL_FILE"
    const ps=spawnSync('powershell.exe',['-NoProfile','-NonInteractive','-Command',script],{windowsHide:true,timeout:430000,env:{...process.env,STUDIO_MODEL_URL:url,STUDIO_MODEL_FILE:out}})
    ok=ps.status===0
   }
   if(!ok||!await valid())throw Error('模型下载或校验失败 '+file)
  }
  fs.renameSync(tmp,dest)
  return visionStatus()
 }finally{
  if(fs.existsSync(tmp)&&path.dirname(tmp)===path.dirname(dest)&&path.basename(tmp).startsWith('vision-setup-'))fs.rmSync(tmp,{recursive:true,force:true})
 }
}
const pixels=224*224,mean=[.48145466,.4578275,.40821073],std=[.26862954,.26130258,.27577711]
const normalize=Array.from({length:3},(_,k)=>Float32Array.from({length:256},(_,i)=>(i/255-mean[k])/std[k]))
const blank=Buffer.alloc(pixels*3,127)
export const cosine=(a,b)=>{
 let sum=0
 for(let i=0;i<a.length;i++)sum+=a[i]*b[i]
 return sum
}
export async function openVision(){
 if(!visionStatus().ready)throw Error('未安装视觉模型，请先运行 npm run setup:vision')
 const dir=home()
 await verify(dir)
 const load=runtime(dir),ort=load('onnxruntime-node')
 const tokenizer=new (load('@huggingface/tokenizers').Tokenizer)(JSON.parse(fs.readFileSync(at(dir,'tokenizer.json'),'utf8')),{})
 const session=await ort.InferenceSession.create(at(dir,files[1][0]),{executionProviders:['cpu'],intraOpNumThreads:4,interOpNumThreads:1,logSeverityLevel:3})
 async function run(images,queries,output){
  const shape=pixels*3,data=new Float32Array(images.length*shape)
  for(const [i,rgb] of images.entries()){
   if(rgb.length!==shape)throw Error('采样画面不完整')
   for(let j=0;j<pixels;j++)for(let c=0;c<3;c++)data[i*shape+c*pixels+j]=normalize[c][rgb[3*j+c]]
  }
  const rows=queries.map(x=>tokenizer.encode(x).ids)
  const length=Math.max(...rows.map(r=>r.length))
  if(length>128)throw Error('检索语句过长，请提取画面主体和动作')
  const ids=new BigInt64Array(length*rows.length),mask=new BigInt64Array(ids.length)
  rows.forEach((row,i)=>row.forEach((v,j)=>{ids[length*i+j]=BigInt(v);mask[length*i+j]=1n}))
  const outputs=await session.run({input_ids:new ort.Tensor('int64',ids,[rows.length,length]),
   attention_mask:new ort.Tensor('int64',mask,[rows.length,length]),
   pixel_values:new ort.Tensor('float32',data,[images.length,3,224,224])},[output])
  // Some ORT Node builds return a single fetch under outputNames[0].
  const result=outputs[output]??(Object.keys(outputs).length===1?Object.values(outputs)[0]:null)
  const count=output==='text_embeds'?queries.length:images.length
  if(result?.dims[1]!==512||result.dims[0]!==count)throw Error('视觉向量形状异常')
  return Array.from({length:count},(_,i)=>{
   const v=result.data.slice(i*512,i*512+512),n=Math.sqrt(cosine(v,v))
   if(!Number.isFinite(n)||n<.001)throw Error('无效的视觉向量')
   return v.map(x=>x/n)
  })
 }
 async function batch(list,limit,compute){
  const rows=[]
  for(let i=0;i<list.length;i+=limit)rows.push(...await compute(list.slice(i,i+limit)))
  return rows
 }
 return {pictures:items=>batch(items,4,images=>run(images,['照片'],'image_embeds')),
  texts:items=>batch(items,48,phrases=>run([blank],phrases,'text_embeds')),close:()=>session.release()}
}
