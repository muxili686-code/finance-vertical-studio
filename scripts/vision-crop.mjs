import {cosine} from './vision-model.mjs'
import {features,cropSamples,round} from './vision-index.mjs'

// A recognisable hand or chip may still be too soft to enlarge. Measure
// fine detail in the actual crop, independently from semantic similarity.
export function sharpness(rgb){
 const y=new Float32Array(224*224)
 for(let i=0;i<y.length;i++)y[i]=rgb[3*i]*.299+rgb[3*i+1]*.587+rgb[3*i+2]*.114
 let sum=0
 for(let i=225;i<y.length-225;i++){
  if(i%224&&i%224!==223)sum+=Math.abs(4*y[i]-y[i-224]-y[i+224]-y[i-1]-y[i+1])
 }
 return round(sum/y.length)
}
export async function checkCrop(model,hit,vector){
 const {w,h}=hit.meta
 const horizontal=w/h>9/16
 const coverage=Math.min(w/h*16/9,9/16*h/w)
 const failed={safe:false,coverage:round(coverage),reason:'保留原构图'}
 if(!vector||coverage<.18)return failed
 if(coverage>=.965)return {safe:true,coverage:round(coverage),focus:hit.detail.focus,reason:'原生竖屏'}
 const positions=[.5,.27,.73].map(z=>horizontal?{x:z,y:hit.detail.focus.y}:{x:hit.detail.focus.x,y:z})
 try{
  const {out,count,width,height}=cropSamples(hit,positions)
  const vectors=await model.pictures(out)
  const ranked=positions.map((focus,i)=>{
   const scores=vectors.slice(i*count,(i+1)*count).map((v,j)=>features(out[i*count+j]).data.quality?cosine(v,vector):0)
   const avg=scores.reduce((a,b)=>a+b,0)/count,worst=Math.min(...scores)
   const detail=out.slice(i*count,(i+1)*count).map(sharpness).sort((a,b)=>a-b)[Math.floor(count/2)]
   return {focus,avg,worst,detail,rank:avg*.65+worst*.35-(i?.006:0)-(detail<3?.025:0)}
  }).sort((a,b)=>b.rank-a.rank)
  const {focus,avg,worst,detail}=ranked[0]
  const safe=width>=400&&detail>=3&&avg>=Math.max(.423,hit.detail.similarity-.026)&&worst>=.405
  return {safe,detail,coverage:round(coverage),width,height,similarity:round(avg),minimum:round(worst),
   ...safe?{focus,reason:'竖裁后主体持续可见'}:{reason:width<400?'竖裁后像素不足':detail<3?'画面偏软，保留小景':'竖裁可能丢失主体'}}
 }catch{return failed}
}
