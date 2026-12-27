// Offline and CLI exports share sample-accurate scheduling, trimming and gain.
(function(g){
'use strict'
const rate=48000,frame=s=>Math.round(rate*s)
function schedule(shots,duration,at=value=>value){
 if(!Number.isFinite(duration)||duration<=0||duration>3600)throw Error('请核对时间轴，最长一小时')
 const cues=[],plan=[]
 let start=0
 for(const [i,s] of shots.entries()){
  const end=s.until==null?duration:at(s.until)
  if(!Number.isFinite(end)||end<=start||end>duration+.000001)throw Error('请检查第 '+(i+1)+' 镜截止点')
  if(s.scene.startsWith('xy-'))g.XYStudio.settings(s)
  const ctx={at,t0:start,d:end-start}
  const useReel=s.scene.startsWith('rv-')||s._audio!=null
  const events=useReel?g.Reels.events(s,ctx):g.XYStudio.events(s)
  for(const [id,k,db] of events){
   const b=g.Reels.sounds.get(id),t=start+(end-start)*k
   cues.push({shot:i+1,scene:s.scene,id,t:+t.toFixed(6),startSample:frame(t-b.lead),db,file:b.file})
  }
  plan.push({shot:s,t0:start,seconds:end-start})
  start=end
 }
 if(Math.abs(start-duration)>.001)throw Error('镜表没有覆盖全片')
 return {plan,cues,duration}
}
function pcm(bytes){
 const v=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength)
 const tag=i=>String.fromCharCode(...bytes.subarray(i,i+4))
 if(tag(0)!=='RIFF'||tag(8)!=='WAVE')throw Error('请使用 WAV 音效')
 let ok=false
 for(let i=12;i+8<=bytes.length;){
  const t=tag(i),n=v.getUint32(i+4,true),j=i+8
  if(j+n>bytes.length)break
  if(t==='fmt '&&n>=16)ok=v.getUint16(j,true)===1&&v.getUint16(j+2,true)===2&&v.getUint32(j+4,true)===rate&&v.getUint16(j+14,true)===16
  if(t==='data'&&ok&&n>0&&n%4===0)return new DataView(bytes.buffer,bytes.byteOffset+j,n)
  i=j+n+n%2
 }
 throw Error('需要 48 kHz 双声道 PCM16')
}
function wav(stem){
 const b=new Uint8Array(44+stem.length*2)
 const v=new DataView(b.buffer),set16=(i,n)=>v.setUint16(i,n,true),set32=(i,n)=>v.setUint32(i,n,true)
 const set=(t,i)=>b.set(new TextEncoder().encode(t),i)
 set('RIFF',0);set32(4,b.length-8);set('WAVEfmt ',8);set32(16,16)
 set16(20,1);set16(22,2);set32(24,rate);set32(28,rate*4)
 set16(32,4);set16(34,16);set('data',36);set32(40,b.length-44)
 let peak=0
 for(let i=0;i<stem.length;i++)peak=Math.max(peak,Math.abs(stem[i]))
 const scale=Math.min(1,30000/(peak||1))
 for(let i=0;i<stem.length;i++)v.setInt16(44+i*2,Math.round(stem[i]*scale),true)
 return b
}
async function mix({cues,duration},read){
 if(!Number.isFinite(duration)||duration<=0||duration>3600)throw Error('音效导出时长越界')
 const src=new Map()
 for(const e of cues)if(!src.has(e.file))src.set(e.file,pcm(await read(e.file,e.id)))
 const stem=new Float32Array(frame(duration)*2)
 for(const e of cues){
  const data=src.get(e.file),amp=10**(e.db/20)
  const offset=e.startSample*2,hi=Math.min(data.byteLength/2,stem.length-offset)
  for(let j=Math.max(0,-offset);j<hi;j++)stem[j+offset]+=amp*data.getInt16(2*j,true)
 }
 const fade=Math.min(frame(.12),stem.length/2)
 for(let i=0;i<fade;i++)for(const ch of [1,2])stem[stem.length-2*i-ch]*=i/Math.max(1,fade-1)
 return wav(stem)
}
g.ReelMix={schedule,mix,pcm,rate}
})(globalThis)
