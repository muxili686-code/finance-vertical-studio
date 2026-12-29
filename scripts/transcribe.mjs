// Speech stays local. The only network request is a pinned model download on first use.
import fs from 'node:fs'
import path from 'node:path'
import {spawnSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {fileURLToPath} from 'node:url'
import {pipeline} from 'node:stream/promises'
import {createRequire} from 'node:module'
import {cue} from './timing.mjs'
const require=createRequire(import.meta.url)
const cache=fileURLToPath(new URL('../.models/',import.meta.url))
const base='sherpa-onnx-sense-voice-zh-en-ja-ko-yue-2024-07-17'
const digests={
 'tokens.txt':'f449eb28dc567533d7fa59be34e2abca8784f771850c78a47fb731a31429a1dc',
 'model.int8.onnx':'c71f0ce00bec95b07744e116345e33d8cbbe08cef896382cf907bf4b51a2cd51'
}
const sr=16000
export function modelFiles(){
 const folder=process.env.STUDIO_ASR_DIR||path.join(cache,base)
 const tokens=path.join(folder,'tokens.txt')
 const model=['model.int8.onnx','model.onnx'].map(f=>path.join(folder,f)).find(x=>fs.existsSync(x))
 return model&&fs.existsSync(tokens)?{model,tokens}:null
}
export function asrReady(){
 try{return {native:!!require('sherpa-onnx-node').OfflineRecognizer,model:!!modelFiles()}}
 catch{return {native:false,model:!!modelFiles()}}
}
export async function installModel(){
 if(modelFiles())return modelFiles()
 if(process.env.STUDIO_ASR_DIR)throw Error('STUDIO_ASR_DIR 中缺少 model.int8.onnx 或 tokens.txt')
 if(process.env.STUDIO_OFFLINE==='1')throw Error('本地尚未安装转写模型，离线模式请提供 SRT 或已有模型')
 fs.mkdirSync(cache,{recursive:true})
 const folder=path.join(cache,base)
 fs.mkdirSync(folder,{recursive:true})
 const origins=['https://huggingface.co','https://hf-mirror.com']
 for(const [file,digest] of Object.entries(digests)){
  const dest=path.join(folder,file)
  if(fs.existsSync(dest))continue
  let failure
  for(const origin of origins){
   const url=origin+'/csukuangfj/'+base+'/resolve/main/'+file
   const tmp=dest+'-'+process.pid+'-'+Date.now()+'.part'
   try{
    const controller=new AbortController()
    const timeout=setTimeout(()=>controller.abort(),25000)
    let res
    try{res=await fetch(url,{signal:controller.signal})}finally{clearTimeout(timeout)}
    if(!res.ok)throw Error('HTTP '+res.status)
    const hash=createHash('sha256')
    await pipeline(res.body,async function*(chunks){for await(const data of chunks){hash.update(data);yield data}},fs.createWriteStream(tmp,{flags:'wx'}))
    if(hash.digest('hex')!==digest)throw Error('模型文件校验未通过')
    if(!fs.existsSync(dest))fs.renameSync(tmp,dest)
    break
   }catch(e){failure=e}finally{fs.rmSync(tmp,{force:true})}
  }
  if(!fs.existsSync(dest))throw Error('语音模型下载失败。可设置 STUDIO_ASR_DIR 指向本地模型，或传入 SRT。'+failure?.message)
 }
 return modelFiles()
}
// Groups speech into roughly 15 second windows, cutting at gaps instead of a fixed character count.
export function windows(samples){
 const step=320,levels=[]
 for(let i=0;i<samples.length;i+=step){
  let ss=0
  for(let j=i;j<Math.min(samples.length,i+step);j++)ss+=samples[j]**2
  levels.push(Math.sqrt(ss/step))
 }
 const sorted=[...levels].sort((a,b)=>a-b),at=p=>sorted[Math.floor(p*sorted.length)]||0
 const gate=Math.max(.00045,at(.92)*.025,Math.min(at(.92)*.16,at(.1)*2.2+.0006))
 const chunks=[]
 let i=0
 while(i<levels.length){
  while(i<levels.length&&(levels[i]<gate||Math.max(levels[i+1]??0,levels[i+2]??0)<gate))i++
  if(i>=levels.length)break
  const start=Math.max(0,i-16)
  let end=i+1,quiet=0,cut=0,low=Infinity
  for(;end<levels.length&&end-start<1100;end++){
   const level=levels[end]
   quiet=level<gate?quiet+1:0
   if(quiet>=26&&end-start>=90||quiet>=10&&end-start>570)break
   if(end-start>650&&level<low){cut=end;low=level}
  }
  if(end-start>=1100&&cut)end=cut
  if(end-start>10)chunks.push([start*step,Math.min(samples.length,(end+3)*step)])
  i=end
 }
 return chunks.map(([a,b],i)=>[i?Math.max(a,chunks[i-1][1]):a,b]).filter(([a,b])=>b-a>sr*.12)
}
const trim=t=>t.replace(/\s*([，。！？；、,.!?;])\s*/gu,'$1').replace(/^[，。！？；、,.!?; ]+/u,'').trim()
function toCues(result,t0,t1,beats){
 const text=trim(result.text.replace(/<\|[^>]+\|>/g,'').replace(/[<>]/g,''))
 if(!text||!/[\p{L}\p{N}]/u.test(text))return
 let timed=[]
 for(let i=0;i<(result.tokens||[]).length;i++){
  const tok=result.tokens[i].replace(/▁/g,' ').replace(/<\|[^>]+\|>/g,'')
  const sec=result.timestamps?.[i]
  for(const ch of tok.split(''))timed.push([ch,t0+sec])
 }
 const raw=timed.map(t=>t[0]).join(''),where=raw.indexOf(text)
 const actual=where>=0&&timed.length&&timed.every((x,i)=>Number.isFinite(x[1])&&x[1]<t1+.08&&(!i||x[1]>=timed[i-1][1]))
 timed=actual?timed.slice(where,where+text.length):text.split('').map((c,j)=>[c,t0+(t1-t0)*j/text.length])
 const spans=[]
 for(let i=0;i<text.length;){
  let j=i
  for(;j<text.length;j++){
   const c=text[j],next=text[j+1]
   if(/[。！？!?；]/.test(c)||j-i>=7&&/[，,、]/.test(c)||j-i>=5&&timed[j+1]?.[1]-timed[j][1]>.42){j++;break}
   if(j-i>=5&&/^(?:但是|可是|不过|然而|但)?(?:你猜怎么着|问题来了|万万没想到|先别急)/.test(text.slice(j,j+10)))break
   if(j-i>=14){
    if(next&&/[\d.]/.test(c)&&/[\d.]/.test(next)){
     while(j>i+6&&/[\d.]/.test(text[j]))j--
    }
    j++;break
   }
  }
  if(j===i)j++
  if(/[\p{L}\p{N}]/u.test(text.slice(i,j)))spans.push([i,j])
  i=j
 }
 let latest=beats.at(-1)?.end||0
 for(const [j,[a,b]] of spans.entries()){
  const s=trim(text.slice(a,b))
  if(!s)continue
  const start=Math.max(t0,latest,timed[a][1]-.045)
  const end=j===spans.length-1?Math.min(t1,timed[b-1][1]+.42):Math.min(t1,timed[spans[j+1][0]][1]-.045)
  if(end-start<.06){
   if(beats.length&&beats.at(-1).text.length+s.length<=16){
    beats[beats.length-1]=cue(beats.at(-1).text+s,beats.at(-1).start,Math.max(latest,end),beats.length-1)
    latest=beats.at(-1).end
   }
   continue
  }
  const q=cue(s,start,end,beats.length)
  if(actual&&q.text===text.slice(a,b))q.chars=timed.slice(a,b).map(([ch,t])=>[ch,Math.max(start,Math.min(end-.001,t))])
  beats.push(q);latest=end
 }
}
export async function transcribe(file,duration,{language='zh',allowDownload=true,uncertain=[],onAudio}={}){
 if(!/^(auto|zh|en|ja|ko|yue)$/.test(language))throw Error('转写语言可选 auto/zh/en/ja/ko/yue')
 if(!asrReady().native)throw Error('请运行 npm ci --include=optional 安装本地转写引擎，或传入 SRT')
 if(!allowDownload&&!modelFiles())throw Error('转写模型未安装，请运行 node agent.mjs setup-asr')
 const {model,tokens}=await installModel()
 const sh=require('sherpa-onnx-node')
 const rec=new sh.OfflineRecognizer({featConfig:{sampleRate:sr,featureDim:80},modelConfig:{senseVoice:{model,language,useInverseTextNormalization:1},tokens,numThreads:4,debug:0,provider:'cpu'}})
 const raw=spawnSync('ffmpeg',['-nostdin','-v','error','-i',file,'-map','0:a:0','-t',String(duration),'-ar',String(sr),'-ac','1','-af','highpass=f=65','-f','f32le','pipe:1'],{maxBuffer:264*1024*1024,windowsHide:true})
 if(raw.status!==0)throw raw.error||Error(raw.stderr.toString())
 const samples=new Float32Array(raw.stdout.buffer,raw.stdout.byteOffset,Math.floor(raw.stdout.length/4))
 onAudio?.(samples,sr)
 const beats=[]
 for(const [start,end] of windows(samples)){
  const read=skip=>{
   const stream=rec.createStream()
   stream.acceptWaveform({sampleRate:sr,samples:samples.subarray(start+skip,end)})
   rec.decode(stream)
   const r=rec.getResult(stream)
   if(r.timestamps)r.timestamps=r.timestamps.map(x=>x+skip/sr)
   return r
  }
  // Compare only low-energy lead-ins. Never skip the beginning of a word.
  const safe=start>0&&end-start>sr*.65&&samples.subarray(start,start+1920).every(x=>Math.abs(x)<.012)
  let a=read(0),b=safe?read(1920):a
  if(a.text!==b.text){
   const c=read(960)
   uncertain.push({at:+(start/sr).toFixed(3),until:+Math.min(duration,end/sr).toFixed(3),choices:[...new Set([a.text,b.text,c.text])]})
   if(c.text===b.text||!a.text)a=b.text?b:c
  }
  toCues(a,start/sr,Math.min(duration,end/sr),beats)
 }
 if(!beats.length)throw Error('未识别到清晰的语音，请核对源音轨或提供字幕')
 return beats
}
export function toSrt(beats){
 const stamp=t=>new Date(Math.round(t*1000)).toISOString().slice(11,23).replace('.',',')
 return beats.map((b,i)=>(i+1)+'\n'+stamp(b.start)+' --> '+stamp(b.end)+'\n'+b.text+'\n').join('\n')
}
