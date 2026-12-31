// Apply a bounded note to a frozen edit. Never reopen automatic selection,
// retime a neighbouring cut, reuse an alias, or rewrite the previous job.
import fs from 'node:fs'
import path from 'node:path'
import {isDeepStrictEqual as same} from 'node:util'
import {compile,editable,openJob} from './production.mjs'
import {R} from './components.mjs'
const {must}=R
const object=x=>x&&typeof x==='object'&&!Array.isArray(x)
const owns=(x,keys)=>object(x)&&Object.keys(x).every(k=>keys.includes(k))
const read=f=>JSON.parse(fs.readFileSync(f,'utf8').replace(/^\uFEFF/,''))
const tags=['scene','until','start','seconds','says']
export async function revise(job,notes,options={}){
 const dir=options.dir||process.cwd()
 const output=options.outputDir||dir
 must(job.shots?.length&&(job.srtText||job.srt)&&!job.recipe&&!job.format,'请传入上轮生成的固定镜表 edit.agent.json')
 must(owns(notes,['changes','images','clips'])&&Array.isArray(notes.changes)&&notes.changes.length,'请提交非空的 changes 逐镜修改表')
 const before=await compile(job,options)
 const draft=editable(before,job,dir)
 const touched=new Set()
 for(const kind of ['images','clips']){
  if(!Object.hasOwn(notes,kind))continue
  must(object(notes[kind]),'新增素材需要别名表')
  draft[kind]??={}
  for(const [key,value] of Object.entries(notes[kind])){
   must(!Object.hasOwn(draft[kind],key)&&!['constructor','prototype','__proto__'].includes(key),'请给新增素材单独取名 '+key)
   draft[kind][key]=structuredClone(value)
  }
 }
 for(const row of notes.changes){
  must(owns(row,['n','expectScene','set','replace'])&&Number.isInteger(row.n)&&row.n>0&&row.n<=draft.shots.length,'修改镜号超出范围或包含不支持的字段')
  const {n,expectScene}=row,i=n-1,s=draft.shots[i]
  must(!touched.has(n),'同一镜的意见请合并填写 '+n)
  must(s.scene===expectScene,'第 '+n+' 镜与 expectScene 不一致，请确认版本')
  const full=Object.hasOwn(row,'replace')
  must(full!==Object.hasOwn(row,'set'),'set 和 replace 选其一')
  const change=full?row.replace:row.set
  must(object(change)&&Object.keys(change).length&&(!full||typeof change.scene==='string'),'请给出修改字段或完整替换镜头')
  must(!tags.some(t=>Object.hasOwn(change,t)&&!(full&&t==='scene')),'请保留原镜时间和口播，换组件使用 replace')
  const next=full?{...change,says:s.says,...s.until!=null?{until:s.until}:{}}:{...s,...change}
  if(change.sfx!=null&&change._audio==null)delete next._audio
  if(change.layers!=null&&change._layers==null)delete next._layers
  draft.shots[i]=next
  touched.add(n)
 }
 const after=await compile(draft,options)
 const frozen=[]
 for(const [i,step] of before.schedule.plan.entries()){
  const q=after.schedule.plan[i]
  must(q&&Math.abs(step.t0-q.t0)<1e-6&&Math.abs(step.seconds-q.seconds)<1e-6,'修改影响了原来的时间线')
  if(!touched.has(i+1)){
   must(same(step.shot,q.shot),'未指定镜头发生变化 '+(i+1))
   frozen.push(i+1)
  }else must(!same(step.shot,q.shot),'第 '+(i+1)+' 镜没有实际修改')
 }
 const result=editable(after,draft,output)
 const ok=await compile(result,{...options,dir:output})
 must(same(after.shots,ok.shots)&&same(after.images,ok.images)&&same(after.clips,ok.clips)&&
  ok.video===before.video&&ok.voice===before.voice&&same(before.time.beats,ok.time.beats),'请核对输出目录与原始镜表')
 return {ok:true,changed:[...touched].sort((a,b)=>a-b),frozen,warnings:ok.warnings,job:result}
}

export async function reviseFile(input,patch,out){
 must(input&&patch&&/\.json$/i.test(out||''),'revise 需要固定镜表、修改表和 --out 新 JSON 路径')
 const dest=path.resolve(out),outputDir=path.dirname(dest)
 must(!fs.existsSync(dest),'修改表输出已存在，请另存为新版本')
 const {job,dir}=openJob(input),notes=read(patch)
 // New source paths are relative to the notes, original paths to the manifest.
 for(const name of ['images','clips'])for(const [key,v] of Object.entries(notes?.[name]||{})){
  const resolve=file=>path.resolve(path.dirname(path.resolve(patch)),file)
  if(typeof v==='string')notes[name][key]=resolve(v)
  else if(typeof v?.file==='string')v.file=resolve(v.file)
 }
 const {job:result,...review}=await revise(job,notes,{dir,outputDir,allowDownload:false})
 fs.mkdirSync(outputDir,{recursive:true})
 fs.writeFileSync(dest,JSON.stringify(result,null,2)+'\n',{flag:'wx'})
 return {...review,saved:dest}
}
