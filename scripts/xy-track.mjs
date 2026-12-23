import fs from 'node:fs'
import path from 'node:path'
import {spawnSync} from 'node:child_process'
import {fileURLToPath,pathToFileURL} from 'node:url'
const script=fileURLToPath(import.meta.url)
const read=f=>JSON.parse(fs.readFileSync(f,'utf8').replace(/^\uFEFF/,''))
const sr=48000
const frame=s=>Math.round(sr*s)
function timer(T){
 const BT=Object.fromEntries(T.beats.map(b=>[b.id,b])),INS=Object.fromEntries((T.inserts||[]).map(i=>[i.id,i]));
 return v=>{
  if(typeof v==='number')return v;
  if(typeof v!=='string'||v[0]!=='@')throw Error(`时刻要写成 '@句id' 或 '@句id:词'，现在是 ${JSON.stringify(v)}`);
  let s=v.slice(1),off=0;const om=s.match(/^(.*?)([+-]\d*\.?\d+)$/);
  if(om&&om[1]&&!om[1].endsWith(':')){off=+om[2];s=om[1];}   // '@b03:-2780' 里的 -2780 是词，不是偏移
  let nth=1;const hm=s.match(/#(\d+)$/);if(hm){nth=+hm[1];s=s.slice(0,-hm[0].length);}
  const i=s.indexOf(':'),id=i<0?s:s.slice(0,i),w=i<0?null:s.slice(i+1);
  if(id==='title'){if(!T.title)throw Error(`timeline.json 里没有片名的位置，用不了 ${v}：script.json 里加 "title":{"after":"片名前那句的 id","len":片名停几秒}，再重跑 timeline_stub.mjs`);return (w==='END'?T.title.end:T.title.start)+off;}
  if(INS[id])return (w==='END'?INS[id].end:INS[id].start)+off;
  const b=BT[id];if(!b)throw Error(`timeline.json 里没有句子 ${id}（${v}）。有的句子：${Object.keys(BT).join(' ')}${/^bite_/.test(id)?'（原声插段写在 script.json 那一句的 bite 里，再重跑 timeline_stub.mjs）':''}`);
  if(w==null||w==='')return b.start+off;if(w==='END')return b.end+off;
  let k=-1;for(let n=0;n<nth;n++){k=b.text.indexOf(w,k+1);if(k<0)break;}
  if(k<0)throw Error(`句子 ${id} 里找不到「${w}」${nth>1?`第 ${nth} 次`:''}（${v}）。timeline.json 里这句是：${b.text}。词要照这句一字不差地抄（念法：'一百三十亿' 不是 '130亿'，'〇' 不是 '零'）`);
  return b.chars[k][1]+off;
 };
}

// ---------- 状态随时间变：set(时刻, 值, 过渡秒数)，at(t) 取值（两头缓） ----------

// PCM16 stereo source clips rendered at their approved levels. Preserve their original attack.
function clip(file){
 const b=fs.readFileSync(file)
 if(b.toString('ascii',0,4)!=='RIFF'||b.toString('ascii',8,12)!=='WAVE')throw Error('WAV '+file)
 let ok=false
 for(let i=12;i+8<=b.length;){
  const t=b.toString('ascii',i,i+4),n=b.readUInt32LE(i+4),j=i+8
  if(t==='fmt ')ok=b.readUInt16LE(j)===1&&b.readUInt16LE(j+2)===2&&b.readUInt32LE(j+4)===sr&&b.readUInt16LE(j+14)===16
  if(t==='data'&&ok&&j+n<=b.length)return b.subarray(j,j+n)
  i=j+n+n%2
 }
 throw Error('需要 48 kHz 双声道 PCM16 '+file)
}
function wav(data){
 const b=Buffer.alloc(44+data.length*2)
 b.write('RIFF');b.writeUInt32LE(b.length-8,4);b.write('WAVEfmt ',8);b.writeUInt32LE(16,16)
 b.writeUInt16LE(1,20);b.writeUInt16LE(2,22);b.writeUInt32LE(sr,24);b.writeUInt32LE(sr*4,28)
 b.writeUInt16LE(4,32);b.writeUInt16LE(16,34);b.write('data',36);b.writeUInt32LE(b.length-44,40)
 let peak=0
 for(let x of data)peak=Math.max(peak,Math.abs(x))
 const scale=Math.min(1,30000/(peak||1))
 for(let i=0;i<data.length;i++)b.writeInt16LE(Math.round(data[i]*scale),44+i*2)
 return b
}
export async function track(dir,opts={}){
 const P=f=>path.resolve(dir,f)
 const source=fs.existsSync(P('lib/xy-motion.js'))?dir:path.resolve(path.dirname(script),'../template')
 const lib=path.resolve(path.dirname(script),'../template/lib')
 await import(pathToFileURL(path.join(lib,'xy-data.js')).href)
 await import(pathToFileURL(path.join(lib,'xy-motion.js')).href)
 const {bank,settings,events}=globalThis.XYStudio
 const shots=opts.shots??read(P('shots.json')),time=opts.time??read(P('timeline.json')),at=timer(time)
 if(!Number.isFinite(time.duration)||time.duration<=0||time.duration>3600)throw Error('请核对时间轴，最长一小时')
 const cues=[]
 let start=0
 for(const [i,s] of shots.entries()){
  const end=s.until==null?time.duration:at(s.until)
  if(!Number.isFinite(end)||end<=start||end>time.duration+.000001)throw Error('请检查第 '+(i+1)+' 镜截止点')
  if(s.scene.startsWith('xy-'))settings(s)
  for(const [id,k,db] of events(s)){
   const b=bank.find(x=>x.id===id),t=start+(end-start)*k
   cues.push({shot:i+1,scene:s.scene,id,t:+t.toFixed(6),startSample:frame(t-b.lead),db,file:b.file})
  }
  start=end
 }
 if(Math.abs(start-time.duration)>.001)throw Error('镜表没有覆盖全片')
 const stem=new Float32Array(frame(time.duration)*2)
 for(const e of cues){
  const src=clip(path.resolve(source,'assets/sfx',e.file)),amp=10**(e.db/20)
  const offset=e.startSample*2,hi=Math.min(src.length/2,stem.length-offset)
  for(let j=Math.max(0,-offset);j<hi;j++)stem[j+offset]+=amp*src.readInt16LE(2*j)
 }
 const fade=Math.min(frame(.12),stem.length/2)
 for(let i=0;i<fade;i++)for(const ch of [1,2])stem[stem.length-2*i-ch]*=i/Math.max(1,fade-1)
 const root=P('out/xy-'+Date.now())
 fs.mkdirSync(root,{recursive:true})
 const file=path.join(root,'effects.wav')
 fs.writeFileSync(file,wav(stem),{flag:'wx'})
 fs.writeFileSync(path.join(root,'events.json'),JSON.stringify(cues,null,2),{flag:'wx'})
 let mix=null
 if(opts.mix){
  mix=path.join(root,'mix.wav')
  const args=['-nostdin','-v','error','-n','-i',P('mix_master.wav'),'-i',file,'-filter_complex','[0:a]aresample=48000,aformat=channel_layouts=stereo,apad[v];[1:a][v]amix=inputs=2:duration=first:normalize=0,alimiter=limit=0.81:level=0:attack=5:release=85:latency=1[out]','-map','[out]','-ar','48000','-ac','2','-c:a','pcm_s24le',mix]
  const r=spawnSync('ffmpeg',args,{encoding:'utf8'})
  if(r.error||r.status!==0)throw r.error||Error(r.stderr)
 }
 return {file,mix,count:cues.length}
}
if(process.argv[1]&&path.resolve(process.argv[1])===script){
 const dir=path.resolve(process.argv[2]||'.')
 console.log(await track(dir,{mix:process.argv.includes('--mix')}))
}
