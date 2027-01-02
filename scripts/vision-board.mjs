import fs from 'node:fs'
import path from 'node:path'
import {previewFrame,round} from './vision-index.mjs'
import {reviewFiles} from './stock-media.mjs'

const esc=s=>String(s??'').replace(/[&<>"']/gu,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const pad=n=>String(n).padStart(2,'0')
function time(n){
 const cs=Math.round(n*100)
 return pad(Math.floor(cs/6000))+':'+pad(Math.floor(cs/100)%60)+'.'+pad(cs%100)
}
const span=x=>x.kind==='image'?'照片':time(x.start)+' – '+time(x.end)
const css=[
 '*{box-sizing:border-box}body{margin:0;background:#f5f4f0;color:#162826;font:15px/1.65 "Microsoft Yahei","PingFang SC",sans-serif;font-variant-numeric:tabular-nums}',
 'main,header>div{max-width:990px;margin:auto;padding:32px 34px}header{background:#102d2c;color:#fdfcf7;border-top:5px solid #d5af69}',
 'small{font-size:12px;letter-spacing:.16em}header small{color:#f4d59a}h1{font-size:clamp(25px,4vw,36px);letter-spacing:.01em;line-height:1.32;margin:12px 0 15px;overflow-wrap:anywhere}',
 'header p{margin:6px 0;color:#c0d4ce}header b{color:#fff;font-size:18px}main{padding-top:16px}h2{font-size:21px;margin:0 0 5px;line-height:1.35}i{color:#9d7131;font:600 15px Georgia;margin-right:14px}',
 'article{border-bottom:1px solid #c8ccc5;padding:17px 0 24px}article:first-of-type{padding-top:10px}.head,.info{display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap}',
 'em{font:600 13px sans-serif;background:#dfece4;color:#21634e;border-radius:4px;padding:6px 10px}.unused{background:#e7e8e6;color:#54605c}',
 'p,summary{margin:6px 0;color:#53605c;overflow-wrap:anywhere}.quote{font-size:16px;color:#193e38;padding-left:12px;border-left:2px solid #c2a266}',
 '.film{display:grid;gap:5px;grid-template-columns:repeat(3,minmax(0,1fr));margin:15px 0 12px}.solo{grid-template-columns:minmax(0,1fr);max-width:455px}',
 'figure{margin:0;background:#162422;position:relative;overflow:hidden;border-radius:4px}img{display:block;width:100%;height:100%;max-height:320px;aspect-ratio:16/9;object-fit:contain}.tall img{aspect-ratio:9/14}',
 'figcaption{position:absolute;bottom:0;left:0;color:white;background:#102121b8;padding:1px 7px;font-size:12px;border-radius:0 5px 0 0}',
 '.why{font-size:14px;background:#e8efe9;padding:7px 10px;color:#214d3b;margin:12px 0 0}.info{font-size:14px;color:#4f5c59}.info b{color:#122a25}.info span,li{overflow-wrap:anywhere}li+li{margin-top:8px}.kept{background:#eef3ef;border-color:#648276}details{margin-top:10px}summary{cursor:pointer;color:#156350}ul{padding-left:19px}',
 'aside ul{list-style:none;margin:10px 0 0;padding:0}aside li+li{margin-top:12px;border-top:1px solid #273c3424;padding-top:12px}aside li span{display:block;color:#7c571f;font:600 13px/1.6 system-ui}.kept li span{color:#286550}aside li p{margin:3px 0 0;color:#495750;font-size:14px}aside li b{font-weight:600;display:block;margin:2px 0}',
 'aside{border-left:3px solid #c99443;padding:12px 18px;background:#fffaf0;margin:20px 0}footer{color:#5e6865;font-size:13px;margin:24px 0}a{color:inherit}',
 '@media(max-width:600px){main,header>div{padding:18px 16px}h2{font-size:18px}.film{gap:3px}.info,header p{font-size:13px}.head{gap:4px}.quote{font-size:14px}figcaption{font-size:10px;padding:1px 4px}em{font-size:12px}article{padding:18px 0}.info{gap:2px 8px}img{aspect-ratio:4/3}.tall img{aspect-ratio:9/16}}'
].join('\n')
function stills(item){
 const img=item.kind==='image'
 const times=img?[0]:[.11,.5,.89].map(t=>round(item.start+item.seconds*t))
 const frames=times.map(t=>{
  try{
   const bytes=previewFrame(item.file,t)
   if(!bytes.length)return ''
   return '<figure><img loading="lazy" src="data:image/jpeg;base64,'+bytes.toString('base64')+'" alt="'+esc(item.word)+'">'+
    (img?'':'<figcaption>'+time(t)+'</figcaption>')+'</figure>'
  }catch{return ''}
 })
 return '<div class="film'+(img?' solo':'')+(item.dimensions?.[0]<item.dimensions?.[1]?' tall':'')+'">'+(frames.join('')||'取样失败，请核对原文件')+'</div>'
}
function card(row,i){
 const badge=row.review?'待复核 · 未入镜':row.rank?'候选 '+pad(row.rank):row.used?'第 '+row.shots.join('、')+' 镜':'候选未用'
 const explain=(row.decisions||[]).map(d=>[
  '第 '+d.shot+' 镜',d.cueAt!=null?'口播提示 '+time(d.cueAt):'',d.reason
 ].filter(Boolean).join('　'))
 const meta=[row.orientation,row.motion,row.layout,row.inferred?'按原句匹配':'',row.crop?.reason,row.dimensions?.join(' × '),row.similarity!=null?'相似度 '+row.similarity.toFixed(3):null,row.frames?row.frames+' 帧匹配':null].filter(Boolean)
 return '<article><div class="head"><h2><i>'+pad(i+1)+'</i>'+esc(row.word)+'</h2><em class="'+(row.used||row.rank?'':'unused')+'">'+esc(badge)+'</em></div>'+
  (row.cue?'<p class="quote">'+esc(row.cue)+'</p>':'')+
  stills(row)+'<div class="info"><span><b>'+esc(row.label)+'</b>　'+span(row)+'</span><span>'+esc(meta.join(' · '))+'</span></div>'+
  explain.map(reason=>'<p class="why">'+esc(reason)+'</p>').join('')+
  (row.alternatives?.length?'<details><summary>另有 '+row.alternatives.length+' 份候选</summary><ul>'+row.alternatives.map(x=>'<li>'+esc(x.file)+'　'+span(x)+'　相似度 '+x.similarity.toFixed(3)+'</li>').join('')+'</ul></details>':'')+'</article>'
}
export function makeBoard(output,{name,rows,stats,gaps=[],checks=[],withheld=[],review}){
 const file=path.resolve(output)
 if(!/\.html$/i.test(file)||fs.existsSync(file))throw Error('请给出新的 HTML 审片路径')
 const count=rows.filter(r=>r.used).length
 const note=q=>{
  const tag=[Number.isFinite(q.at)?time(q.at):'',q.id?'@'+q.id:'',q.word].filter(Boolean).join('　')
  return '<li>'+(tag?'<span>'+esc(tag)+'</span>':'')+(q.cue?'<b>“'+esc(q.cue)+'”</b>':'')+
   '<p>'+esc(q.review||q.reason)+'</p></li>'
 }
 const items=[...review?[{reason:review}]:[],...gaps,...checks]
 const list=lines=>'<ul>'+lines.map(note).join('')+'</ul>'
 if(stats?.truncated)items.push({reason:'目录超过本次识别上限，可指定更小的素材子目录。'})
 const html='<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'+
  '<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; img-src data:; style-src \'unsafe-inline\'"><title>'+esc(name)+' · 素材审片</title><style>'+css+'</style></head><body>'+
  '<header><div><small>财经口播　/　素材审片</small><h1>'+esc(name)+'</h1><p><b>'+rows.length+'</b> 份候选'+(rows.some(r=>r.rank)?'':'　<b>'+count+'</b> 份入镜')+
  (stats?'　<b>'+stats.frames+'</b> 帧取样':'')+'　<b>'+(items.length+rows.filter(r=>r.review).length)+'</b> 项待核对</p></div></header><main>'+
  rows.map(card).join('')+(items.length?'<aside><strong>待核对</strong>'+list(items)+'</aside>':'')+
  (withheld.length?'<aside class="kept"><strong>已跳过自动配实拍 · '+withheld.length+' 句</strong>'+list(withheld)+'</aside>':'')+
  (!items.length&&!rows.length&&!withheld.length?'<p>没有待插入的素材。</p>':'')+
  '<footer>缩略图时间为原素材内的取样位置，最终入镜长度以镜表为准。相似度用于排序，不能据此确认人物、公司、日期或事件。<br>本页含本地缩略图，仅供审片，不会出现在成片里。</footer></main></body></html>'
 fs.writeFileSync(file,html,{flag:'wx',mode:0o600})
 return file
}
export function productionBoard(file,plan){
 const report=plan.sourcing
 const rows=report.selected.map(v=>{
  const src=report[reviewFiles].get(v.id)
  const spots=report.requests.find(x=>x.topic===v.topic)?.spots||[]
  const matchAt=plan.direction?.log?.[v.shots[0]-1]?.match?.at
  const beat=spots.find(x=>x.id===v.decisions?.[0]?.id)||spots.find(x=>matchAt>=x.at-.01&&matchAt<x.end)||spots[0]
  const line=plan.time.beats.find(x=>x.id===beat?.id)
  const cue=line?time(line.start)+'　'+line.text:''
  const scene=plan.shots[v.shots[0]-1]?.scene
  const layout=({'rv-h-cut':'全屏回切','rv-h-inset':'横幅叠放','rv-h-float':'悬浮实拍'})[scene]||(scene?'组合镜头':'')
  return {...v,layout,label:v.file||path.basename(src),file:src,cue}
 })
 for(const candidate of report.context?.review||[]){
  const src=report[reviewFiles].get('context-'+candidate.id)
  rows.push({...candidate,label:candidate.file,file:src,review:true,cue:time(candidate.at)+'　'+candidate.reason})
 }
 // Keep speech out of external requests and out of the reusable stock plan.
 // The local review page can show why an individual caption was held back.
 const beats=new Map(plan.time.beats.map(b=>[b.id,b.text]))
 const quote=q=>({...q,cue:beats.get(q.id)})
 const gaps=report.gaps.map(gap=>{
  const spot=report.requests.find(x=>x.topic===gap.topic)?.spots[0]
  return spot?quote({...gap,id:spot.id,at:spot.at}):gap
 })
 const checks=[]
 for(const q of report.checks.map(quote)){
  const last=checks.at(-1)
  // Rejoin a split warning visually while retaining the original subtitle
  // references and independent checks in the agent's JSON.
  if(q.category==='unconfirmed'&&last?.category===q.category&&q.at>=last.end&&q.at-last.end<=.68&&
    last.cue&&q.cue&&last.cue.length+q.cue.length<=64&&!/[。！？!?；;]$/.test(last.cue)){
   last.cue+=q.cue
   last.id+='、@'+q.id
   last.end=q.end
  }else checks.push(q)
 }
 return makeBoard(file,{name:plan.name,rows,stats:report.vision?.stats,gaps,
  checks,withheld:report.withheld?.map(quote),review:report.disabled})
}
