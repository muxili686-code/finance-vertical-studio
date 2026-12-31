import fs from 'node:fs'
import path from 'node:path'
import {spawnSync} from 'node:child_process'
import {fileURLToPath,pathToFileURL} from 'node:url'
const script=fileURLToPath(import.meta.url)
const read=f=>JSON.parse(fs.readFileSync(f,'utf8').replace(/^\uFEFF/,''))
import "./reel-mix.js"
export function timer(T){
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

export async function track(dir,opts={}){
 const P=f=>path.resolve(dir,f)
 const source=fs.existsSync(P('lib/xy-motion.js'))?dir:path.resolve(path.dirname(script),'../template')
 const lib=path.resolve(path.dirname(script),'../template/lib')
 await import(pathToFileURL(path.join(lib,'xy-data.js')).href)
 await import(pathToFileURL(path.join(lib,'xy-motion.js')).href)
 for(const f of ['reel-catalog','reel-sounds','reel-core','reel-topics','reel-media','reel-focus','reel-presenter','reel-desk','reel-composition','reel-finance-film','reel-analysis','reel-analysis-biz','reel-analysis-report','reel-analysis-deal','reel-analysis-macro','reel-analysis-market','reel-analysis-story','reel-analysis-tech'])await import(pathToFileURL(path.join(lib,f+'.js')).href)
 const shots=opts.shots??read(P('shots.json')),time=opts.time??read(P('timeline.json')),at=timer(time)
 const job=ReelMix.schedule(shots,time.duration,at)
 const {cues}=job
 const bytes=await ReelMix.mix(job,file=>fs.readFileSync(path.resolve(source,'assets/sfx',file)))
 const root=P('out/xy-'+Date.now())
 fs.mkdirSync(root,{recursive:true})
 const file=path.join(root,'effects.wav')
 fs.writeFileSync(file,bytes,{flag:'wx'})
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
