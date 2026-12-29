// Speech timing for automatic presenter edits. We measure energy, not speaker
// identity or inferred feelings. No resynthesis or changes to the media clock.
import {spawnSync} from 'node:child_process'
const frame=.02
const snap=x=>+x.toFixed(4)
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
const db=x=>20*Math.log10(Math.max(1e-6,x))

export function measureSpeech(samples,rate,scale=1){
 const hop=Math.round(frame*rate)
 if(!Number.isInteger(hop)||hop<1||samples.length<hop*15)return null
 const levels=new Float32Array(Math.ceil(samples.length/hop))
 for(let i=0;i<levels.length;i++){
  const lo=i*hop,end=Math.min(lo+hop,samples.length)
  let power=0
  for(let j=lo;j<end;j++)power+=samples[j]*samples[j]
  levels[i]=Math.sqrt(power/(end-lo))/scale
 }
 const sorted=levels.slice().sort(),percent=q=>sorted[Math.floor(q*(sorted.length-1))]
 const high=percent(.935)
 // A single short pause can occupy less than 8% of an otherwise steady voice.
 const floor=high>=percent(.085)*1.8?percent(.085):percent(.01)
 if(!Number.isFinite(high)||high<.001||high<floor*1.8)return null
 const gate=clamp(Math.max(floor*1.85,.00035),high*.038,high*.19)
 const intervals=[]
 // Ignore a single noisy frame within a pause. Do not use a sustained bed as silence.
 for(let i=0;i<levels.length;){
  if(levels[i]>=gate){i++;continue}
  const start=i++
  while(i<levels.length&&(levels[i]<gate||(levels[i+1]<gate&&levels[i]<gate*2.6)))i++
  if(i-start>=8)intervals.push({from:snap(start*frame),to:snap(i*frame),length:snap((i-start)*frame)})
 }
 const pauseAt=t=>{
  let lo=0,hi=intervals.length
  while(lo<hi){
   const mid=(lo+hi)>>1
   if(intervals[mid].to<t-.22)lo=mid+1
   else hi=mid
  }
  let closest=null
  for(let j=lo;j<intervals.length&&intervals[j].to<=t+.25;j++){
   const gap=intervals[j]
   if(gap.from<t+.045&&(!closest||Math.abs(gap.to-t)<Math.abs(closest.to-t)))closest=gap
  }
  return closest
 }
 const levelAt=(a,b)=>{
  const l=Math.max(0,Math.floor(a/frame)),r=Math.min(levels.length,Math.ceil(b/frame))
  if(l>=r)return -120
  let total=0
  for(let i=l;i<r;i++)total+=levels[i]**2
  return db(Math.sqrt(total/(r-l)))
 }
 return {highDb:snap(db(high)),pauseCount:intervals.length,pauseAt,levelAt}
}

export function decodeSpeech(file,duration){
 // A supplied SRT bypasses ASR. In that case use a downsampled mono probe.
 const pcm=spawnSync('ffmpeg',['-nostdin','-hide_banner','-loglevel','error','-i',file,'-map','0:a:0','-t',String(duration),
  '-ac','1','-ar','8000','-af','highpass=f=65','-f','s16le','pipe:1'],{windowsHide:true,maxBuffer:64*1024*1024})
 if(pcm.status!==0||!pcm.stdout?.length)return null
 const bytes=pcm.stdout
 const values=new Int16Array(bytes.buffer,bytes.byteOffset,Math.floor(bytes.length/2))
 // Compute RMS directly in short blocks; keep only the envelope for long recordings.
 return measureSpeech(values,8000,32768)
}

// A cut can move slightly into an existing silence, never into the preceding
// sentence. The original audio, subtitles, and word times remain unchanged.
export function breathBoundary(previous,beat,profile){
 const t=beat.start
 const gap=profile?.pauseAt(t)
 const visibleGap=previous?Math.max(0,t-previous.end):0
 const duration=Math.max(visibleGap,gap?.length??0)
 let cut=t
 if(previous&&gap&&visibleGap>.045){
  const desired=Math.min(t,gap.to-.055)
  cut=clamp(desired,Math.max(previous.end+.002,t-.16),t)
 }
 return {cut:snap(cut),rest:snap(duration),acoustic:!!gap}
}

export function speakingRate(text,duration){
 if(duration<=0)return 0
 const spoken=text.replace(/[a-zA-Z]+/g,'AA').replace(/[^\p{L}\p{N}]/gu,'')
 return +([...spoken].length/duration).toFixed(2)
}
