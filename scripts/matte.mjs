// Optional local, per-frame portrait masks. The decoder and model run entirely offline.
import fs from 'node:fs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import {chromium} from 'playwright'
const root=fileURLToPath(new URL('..',import.meta.url))
const exists=fs.existsSync
export function paths(dir=process.env.STUDIO_MATTE_DIR||path.join(root,'.runtime','matte')){
 const lib=path.join(dir,'node_modules','@mediapipe','tasks-vision')
 return {lib,model:path.join(dir,'selfie_segmenter.tflite')}
}
export const hasSegmenter=dir=>{
 const {lib,model}=paths(dir)
 return [model,path.join(lib,'vision_bundle.mjs'),path.join(lib,'wasm/vision_wasm_internal.wasm')].every(exists)
}
export function requiresMatte(p){
 return p.layout==='front'&&p.avatar!==false||!!globalThis.Reels?.catalog[p.scene]?.composition?.back&&p.place!=='below'
}
export function maskFrames(plan,count){
 const frames=new Set()
 for(const {shot,t0,seconds} of plan){
  if(!requiresMatte(shot))continue
  const a=t0+seconds*(shot.presentAt||0),b=t0+seconds*(Number.isFinite(shot.returnAt)?shot.returnAt:1)
  for(let i=Math.max(1,Math.floor(a*30));i<=Math.min(count,Math.ceil(b*30)+2);i++)frames.add(i)
 }
 return [...frames].sort((a,b)=>a-b)
}
export async function makeMasks(dir,frames,local){
 if(!frames.length)return 0
 const {lib,model}=paths(local)
 if(!hasSegmenter(local))throw Error('未安装本机人像分割运行时')
 const browser=await chromium.launch().catch(()=>chromium.launch({channel:'msedge'}))
 const host=path.join(dir,'assets/clips/host'),dest=path.join(dir,'assets/clips/foreground')
 fs.mkdirSync(dest,{recursive:true})
 try{
  const page=await browser.newPage()
  await page.route('**/*',route=>{
   const u=new URL(route.request().url()),key=u.pathname
   if(u.origin!=='http://localhost')return route.abort()
   if(key==='/')return route.fulfill({contentType:'text/html',body:'<!doctype html><meta charset=utf-8>'})
   if(key==='/person')return route.fulfill({path:model})
   if(key==='/vision_bundle.mjs'||/^\/wasm\/vision_wasm_(nosimd_)?internal\.(js|wasm)$/.test(key))return route.fulfill({path:path.join(lib,key),contentType:key.endsWith('wasm')?'application/wasm':'text/javascript'})
   if(/^\/\d{4,9}\.jpg$/.test(key))return route.fulfill({path:path.join(host,key)})
   return route.abort()
  })
  await page.goto('http://localhost/')
  await page.evaluate(async()=>{
   const {FilesetResolver,ImageSegmenter}=await import('/vision_bundle.mjs')
   const vision=await FilesetResolver.forVisionTasks('/wasm')
   const model=await ImageSegmenter.createFromOptions(vision,{baseOptions:{modelAssetPath:'/person',delegate:'CPU'},runningMode:'VIDEO',outputCategoryMask:false,outputConfidenceMasks:true})
   const input=document.createElement('canvas'),canvas=document.createElement('canvas')
   canvas.width=input.width=432;canvas.height=input.height=768
   const c=input.getContext('2d',{willReadFrequently:true}),out=canvas.getContext('2d'),rgba=out.createImageData(432,768)
   let last=-20,old
   globalThis.mask=async n=>{
    const img=new Image();img.src='/'+String(n).padStart(4,'0')+'.jpg';await img.decode()
    c.drawImage(img,0,0,input.width,input.height)
    return model.segmentForVideo(input,Math.round(n*1000/30),result=>{
     const layer=result.confidenceMasks[0],buf=layer.getAsFloat32Array()
     if(layer.width!==432||layer.height!==768)throw Error('蒙版尺寸异常')
     let count=0
     for(let i=0;i<buf.length;i++){
      const m=buf[i]
      const v=last+1===n&&Math.abs(m-old[i])<.24?.69*m+.31*old[i]:m
      const q=Math.min(1,Math.max(0,(v-.19)/.62))
      rgba.data[i*4+3]=255*q*q*(3-2*q)
      if(v>.5)count++
     }
     if(!old)old=new Float32Array(buf.length)
     old.set(buf);last=n
     out.putImageData(rgba,0,0)
     globalThis.maskRatio=count/buf.length
     globalThis.maskUrl=canvas.toDataURL('image/png').split(',')[1]
    })
   }
  })
  for(const n of frames){
   const {url,ratio}=await page.evaluate(async n=>{await globalThis.mask(n);return {url:maskUrl,ratio:maskRatio}},n)
   if(ratio<.014||ratio>.987)throw Error('未能稳定分离讲者')
   fs.writeFileSync(path.join(dest,String(n).padStart(4,'0')+'.png'),Buffer.from(url,'base64'))
  }
  return frames.length
 }finally{await browser.close()}
}
