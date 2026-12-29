// Sample a handful of frames for composition only. No face matching or identity data.
import path from 'node:path'
import fs from 'node:fs'
import {createRequire} from 'node:module'
const require=createRequire(import.meta.url)
const median=values=>[...values].sort((a,b)=>a-b)[Math.floor(values.length/2)]
// A hand or microphone can look like a second face low in a vertical
// shot. Ask the independent local detector to resolve ambiguous frames.
// Keep the wider envelope for the primary face, and retain any plausible
// second speaker if the passes disagree about the upper part of the shot.
export function verifiedBoxes(passes){
 const near=(a,b)=>Math.abs(a.x-b.x)<Math.min(.13,a.w*.5)&&Math.abs(a.y-b.y)<Math.min(.11,a.h*.6)
 return passes.map(({first,second=[],ssd=[]})=>{
  const quick=first.length?first:second
  if(!ssd.length)return quick
  if(!quick.length||ssd.length>1)return ssd
  const [main]=ssd
  if(main.score<.82||main.y>.61)return quick
  const other=quick.filter(box=>!near(main,box))
  if(other.some(box=>box.y<.61||box.y<main.y+.19||box.score>.9))return quick
  return [quick.find(box=>near(main,box))||main]
 })
}
export async function detectFrames(files,retry=false){
 if(!files.length)return []
 const dist=path.dirname(require.resolve('@vladmandic/face-api'))
 const {chromium}=await import('playwright')
 const browser=await chromium.launch().catch(()=>chromium.launch({channel:'msedge'}))
 try{
  const page=await browser.newPage()
  await page.route('**/*',route=>{
   const url=new URL(route.request().url())
   if(url.origin!=='http://frame.local')return route.abort()
   if(url.pathname==='/')return route.fulfill({contentType:'text/html',body:'<!DOCTYPE html><body></body>'})
   const file=path.basename(url.pathname)
   if(!/^(?:tiny_face_detector|ssd_mobilenetv1)_model(?:-weights_manifest\.json|\.bin)$/.test(file))return route.abort()
   const local=path.join(dist,'../model',file)
   return fs.existsSync(local)?route.fulfill({path:local}):route.abort()
  })
  await page.goto('http://frame.local/')
  await page.addScriptTag({path:path.join(dist,'face-api.js')})
  const fast=await page.evaluate(async mixed=>{
   if(!mixed||!await faceapi.tf.setBackend('webgl').catch(()=>false))await faceapi.tf.setBackend('cpu')
   await faceapi.tf.ready()
   await faceapi.nets.tinyFaceDetector.loadFromUri('/model')
   return faceapi.tf.getBackend()==='webgl'
  },retry)
  const hit=[]
  // The large detector is much more expensive on machines without WebGL.
  let checks=fast?48:8
  for(const file of files){
   const boxes=await page.evaluate(async ([src,retry,verify])=>{
    const img=new Image();img.src=src;await img.decode()
    const detect=inputSize=>faceapi.detectAllFaces(img,new faceapi.TinyFaceDetectorOptions({scoreThreshold:.53,inputSize}))
    const map=nodes=>nodes.map(({box,score})=>({score,x:(box.x+box.width/2)/img.width,y:(box.y+box.height/2)/img.height,w:box.width/img.width,h:box.height/img.height}))
    const first=map(await detect(320))
    const second=retry&&!first.length?map(await detect(416)):[]
    const quick=first.length?first:second
    if(verify&&(!quick.length||quick.some(box=>box.y>=.61))){
     try{
      const net=faceapi.nets.ssdMobilenetv1
      if(!net.isLoaded)await net.loadFromUri('/model')
      const ssd=map(await faceapi.detectAllFaces(img,new faceapi.SsdMobilenetv1Options({minConfidence:.46})))
      return {first,second,ssd}
     }catch{return {first,second,missing:true}}
    }
    return {first,second}
   },['data:image/jpeg;base64,'+fs.readFileSync(file).toString('base64'),retry,retry&&checks>0])
   if(boxes.ssd)checks--
   if(boxes.missing)checks=0
   hit.push(boxes)
  }
  return verifiedBoxes(hit)
 }finally{await browser.close()}
}
export function framing(boxes){
 const solo=boxes.filter(x=>x.length===1&&x[0].h>=.065&&x[0].w>.08).map(x=>x[0])
 const fallback={mode:'default',samples:boxes.length,hits:solo.length}
 if(!solo.length||solo.length<Math.ceil(boxes.length*.38))return fallback
 const x=median(solo.map(b=>b.x)),y=median(solo.map(b=>b.y)),height=median(solo.map(b=>b.h))
 if(x<.12||x>.88||y>.7||y<.06)return fallback
 const movement=Math.max(...solo.map(b=>Math.abs(b.x-x)+Math.abs(b.y-y)))
 return {mode:'sampled',samples:boxes.length,hits:solo.length,variable:movement>.21,
  cx:Math.round(1080*x),faceY:Math.round(1920*y),faceH:Math.round(1920*height)}
}
// Reserve the entire swept face area in source coordinates. All samples of a
// shot agree on one placement, even when the presenter turns or leans.
export function faceGuard(groups){
 const faces=groups.flatMap(g=>g.filter(b=>b.w>.054&&b.h>=.05))
 const single=groups.filter(g=>g.length===1&&g[0].h>=.065&&g[0].w>.08)
 const none={known:false,moving:true,l:.16,t:.06,r:.84,b:.495}
 if(!faces.length)return none
 const hits=single.length,known=hits>=Math.ceil(groups.length*.5)
 const limits=values=>Math.max(...values)-Math.min(...values)
 const moving=!known||groups.some(g=>g.length>1)||limits(faces.map(b=>b.x))>.125||limits(faces.map(b=>b.y))>.075
 const n=x=>Math.round(Math.max(0,Math.min(1,x))*1e5)/1e5
 return {known,moving,l:n(Math.min(...faces.map(b=>b.x-b.w*.615))),
  t:n(Math.min(...faces.map(b=>b.y-b.h*.78))),
  r:n(Math.max(...faces.map(b=>b.x+b.w*.615))),
  b:n(Math.max(...faces.map(b=>b.y+b.h*.60)))}
}
export async function positionHost(dir,sections=[]){
 const folder=path.join(dir,'assets/clips/host')
 const files=fs.readdirSync(folder).filter(x=>x.endsWith('.jpg')).sort((a,b)=>parseInt(a)-parseInt(b))
 const base=[...new Set([Math.min(10,files.length-1),...[.12,.26,.42,.60,.74,.88].map(k=>Math.floor(files.length*k))])]
 const indices=new Set(base)
 const groups=sections.map(({t0,seconds})=>{
  const first=Math.round(t0*30),last=Math.min(files.length-1,Math.max(first,Math.round((t0+seconds)*30)-1))
  const slots=sections.length>60?1:sections.length>28?3:5
  const group=indices.size>=189?[]:Array.from({length:slots},(_,j)=>Math.min(files.length-1,Math.round(first+(last-first)*(j+.25)/(slots-.5))))
  group.forEach(i=>indices.add(i))
  return [first,group]
 })
 const nums=[...indices]
 const boxes=await detectFrames(nums.map(i=>path.join(folder,files[i])),groups.length>0)
 const lookup=new Map(nums.map((i,k)=>[i,boxes[k]]))
 const info=framing(base.map(i=>lookup.get(i)))
 if(groups.length)info.guards=Object.fromEntries(groups.map(([f,ids])=>[f,faceGuard(ids.map(i=>lookup.get(i)))]))
 return info
}
