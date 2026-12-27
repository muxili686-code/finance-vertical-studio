// Sample a handful of frames for composition only. No face matching or identity data.
import path from 'node:path'
import fs from 'node:fs'
import {createRequire} from 'node:module'
const require=createRequire(import.meta.url)
const median=values=>[...values].sort((a,b)=>a-b)[Math.floor(values.length/2)]
export async function detectFrames(files){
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
   if(!/^tiny_face_detector_model(?:-weights_manifest\.json|\.bin)$/.test(file))return route.abort()
   return route.fulfill({path:path.join(dist,'../model',file)})
  })
  await page.goto('http://frame.local/')
  await page.addScriptTag({path:path.join(dist,'face-api.js')})
  await page.evaluate(async()=>{
   await faceapi.tf.setBackend('cpu')
   await faceapi.tf.ready()
   await faceapi.nets.tinyFaceDetector.loadFromUri('/model')
  })
  const hit=[]
  for(const file of files){
   const boxes=await page.evaluate(async src=>{
    const img=new Image();img.src=src;await img.decode()
    const nodes=await faceapi.detectAllFaces(img,new faceapi.TinyFaceDetectorOptions({scoreThreshold:.53,inputSize:320}))
    return nodes.map(({box,score})=>({score,x:(box.x+box.width/2)/img.width,y:(box.y+box.height/2)/img.height,w:box.width/img.width,h:box.height/img.height}))
   },'data:image/jpeg;base64,'+fs.readFileSync(file).toString('base64'))
   hit.push(boxes)
  }
  return hit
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
export async function positionHost(dir){
 const folder=path.join(dir,'assets/clips/host')
 const files=fs.readdirSync(folder).filter(x=>x.endsWith('.jpg')).sort((a,b)=>parseInt(a)-parseInt(b))
 const indices=new Set([Math.min(10,files.length-1),...[.12,.26,.42,.60,.74,.88].map(k=>Math.floor(files.length*k))])
 const paths=Array.from(indices,i=>path.join(folder,files[i]))
 return framing(await detectFrames(paths))
}
