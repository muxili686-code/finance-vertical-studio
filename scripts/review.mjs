// An offline player for the generated MP4 and the actual post-mix decisions.
// Transcript text only ever enters the page through textContent.
const css=String.raw`
*{box-sizing:border-box} :root{--fg:#222c2b;--muted:#566561;--paper:#f7f6f0;--mist:#e1f0e8;--pine:#075a48;--edge:#d5dcd4;--gold:#925322;--num:Consolas,"Cascadia Mono",monospace}
body{background:var(--paper);color:var(--fg);margin:0;font:15px/1.58 "Microsoft YaHei UI","PingFang SC",system-ui,sans-serif}
button,a,input{font:inherit;color:inherit;touch-action:manipulation}button,a{cursor:pointer}button{background:none;border:0;padding:0}button:focus-visible,a:focus-visible,input:focus-visible{outline:3px solid #da8d23;outline-offset:3px}
a{text-decoration:none;color:var(--pine);font-weight:650}a:hover{text-decoration:underline}
body>header,main,footer{width:min(1180px,94%);margin:auto}body>header{height:72px;display:flex;align-items:center;justify-content:space-between;gap:10px;border-bottom:1px solid var(--edge)}
.logo{display:flex;align-items:center;gap:10px;font-weight:700;font-size:16px}.brand{width:26px;height:26px;display:grid;grid-template-columns:repeat(3,4px);gap:3px;align-items:end;justify-content:center;padding-block:4px;background:var(--pine);border-radius:5px}.brand i{background:#fff;height:53%}.brand i:nth-child(2){height:100%;background:#f2d47d}.brand i:last-child{height:74%}
nav{display:flex;align-items:center;gap:20px;font-size:13px}nav a:last-child{border:1px solid #86ac9b;padding:6px 13px;border-radius:5px}
main{display:grid;grid-template-columns:clamp(300px,42vh,475px) minmax(0,1fr);gap:clamp(22px,4vw,66px);margin-top:24px}
.player{align-self:start;position:sticky;top:15px}.screen{position:relative;background:#111c19;border-radius:12px;overflow:hidden;aspect-ratio:9/16;box-shadow:0 10px 28px #172e2117}
video{display:block;background:#111c19;width:100%;height:100%;object-fit:contain;cursor:pointer}video:fullscreen{background:black}
#mediaError{background:#181d1ad9;color:#fff;position:absolute;left:0;right:0;bottom:0;padding:21px;font-size:14px}
.toolbar{display:grid;grid-template-columns:auto 1fr auto auto;gap:13px;align-items:center;padding:10px 1px 8px}
#play{color:white;background:var(--pine);border-radius:6px;width:42px;height:34px;display:grid;place-items:center}.toolbar svg{display:block;width:19px;height:19px}
.transport{height:32px;min-width:32px;display:grid;place-items:center}#clock{color:#364940;font:14px var(--num);white-space:nowrap;font-variant-numeric:tabular-nums}
.seek{position:relative;height:13px;margin-top:17px}.seek input{margin:0;cursor:pointer;position:absolute;inset:0;width:100%;height:100%;accent-color:var(--pine)}
.report{min-width:0;padding-top:3px}
.topline{display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap}
.eyebrow{color:var(--pine);font-weight:750;letter-spacing:.09em;font-size:12px}
h1{margin:9px 0 6px;line-height:1.25;font-size:clamp(23px,2.55vw,36px);font-weight:760;letter-spacing:-.025em;overflow-wrap:anywhere}
.subtitle,#details,.hint{color:var(--muted);font-size:13px}.subtitle{margin:5px 0 14px}.switch{padding:3px;background:#e6e9e1;border-radius:7px}.switch button{font-size:13px;padding:5px 16px;border-radius:5px;white-space:nowrap;font-weight:650}
.switch button[aria-pressed=true]{color:#fff;background:var(--pine)}
.timeline{display:flex;align-items:center;gap:3px;overflow:hidden;border-radius:4px}.timeline button{height:29px;flex-basis:0;min-width:2px;background:#b0c7bb;position:relative;overflow:hidden;transition:background .16s;font:12px var(--num);color:#17362b}
.timeline button:nth-child(2n){background:#d2ddcc}.timeline button[data-view="配图视频"]{background:#eed49e}.timeline button[data-view="图解"]{background:#a1c7b9}
.timeline button[aria-current=true],.timeline button:hover{background:var(--pine);color:white}
.track{position:relative;overflow:hidden;padding:4px 0 3px}#needle{position:absolute;top:0;bottom:0;pointer-events:none;left:0;width:2px;background:#bf4d1a;box-shadow:0 0 0 1px #ffffff91}
.head{display:flex;justify-content:space-between;align-items:center;gap:9px;margin-top:14px;border-bottom:1px solid #aabdb2;padding:0 0 10px}
.head h2{margin:0;font-size:15px}.head .controls{display:flex;gap:6px;align-items:center}.controls button{width:29px;height:28px;border:1px solid var(--edge);border-radius:4px;font-size:15px;line-height:1}.controls button:hover{background:var(--mist)}#position{color:#45554e;font:12px var(--num);min-width:55px;text-align:center}
#rows{height:clamp(360px,calc(100vh - 365px),760px);overflow:auto;overscroll-behavior:contain;scrollbar-width:thin;scrollbar-color:#87a293 transparent}
.line{display:grid;align-items:start;grid-template-columns:83px 1fr;gap:10px;width:100%;text-align:left;padding:15px 14px 14px 12px;border-bottom:1px solid var(--edge);border-left:3px solid transparent}
.line[aria-current=true]{background:var(--mist);border-left-color:var(--pine)}.line:hover{background:#ecf0e8}.line:focus-visible{outline-offset:-3px}
.left{display:flex;flex-direction:column;gap:2px;font-weight:700;color:var(--pine);font-size:13px}
.start{font:13px/1.65 var(--num);font-weight:600;color:var(--fg)}.body{min-width:0;display:flex;flex-direction:column;gap:3px;overflow-wrap:anywhere}
.words{font-weight:700;line-height:1.45;font-size:16px}.why{font-size:13px;color:#475750}.meta{color:#59655f;font-size:12px;line-height:1.5}.meta strong{font-weight:650;color:var(--gold)}
#details{padding:11px 0 0}.hint{line-height:1.7;margin:10px 0}.hint:empty{display:none}details{font-size:13px;border-top:1px solid var(--edge);padding-top:10px;color:#59442d}summary{cursor:pointer}
footer{border-top:1px solid var(--edge);padding:14px 0 20px;margin-top:19px;color:var(--muted);font-size:12px}
[hidden]{display:none!important}
@media(max-height:740px) and (min-width:801px){body>header{height:50px}main{margin-top:12px;grid-template-columns:clamp(252px,39vh,310px) minmax(0,1fr)}#rows{height:max(300px,calc(100vh - 316px))}.line{padding:10px}.subtitle{margin:3px 0 7px}.head{margin-top:9px}}
@media(max-width:800px){body>header,main,footer{width:92%}body>header{height:54px}.logo{font-size:14px}nav{gap:10px;font-size:12px}nav a:last-child{padding:4px 7px}nav a:first-child:not(:last-child){display:none}main{display:block;margin-top:8px}.player{max-width:460px;margin:auto;position:relative;top:0}.screen{width:min(100%,32vh);margin:auto}#rows{height:auto;overflow:visible}.report{padding-top:6px}.timeline button{height:26px}.line{grid-template-columns:66px 1fr;gap:5px;padding:12px 6px 12px 7px}.start{font-size:12px}.words{font-size:15px}.switch button{padding:5px 11px}.seek{margin-top:10px}.head{margin-top:8px}.toolbar{padding:5px 0}.subtitle{margin:5px 0}h1{font-size:23px;margin-top:6px}}
@media(max-width:390px){.logo .brand{display:none}nav{gap:7px}.eyebrow{letter-spacing:0;font-size:11px}}
`
function activate(data){
 const el=id=>document.getElementById(id)
 const set=(id,s)=>{el(id).textContent=s}
 const node=(type,style,text)=>{
  const n=document.createElement(type);n.className=style
  if(text!=null)n.textContent=text
  return n
 }
 const video=el('video'),seek=el('seek'),play=el('play'),box=el('rows')
 const direction=data.direction,stats=direction.stats
 const clock=t=>{
  const n=Math.round(Math.max(0,t)*100)
  return [Math.floor(n/6000),Math.floor(n/100)%60].map(k=>String(k).padStart(2,'0')).join(':')+'.'+String(n%100).padStart(2,'0')
 }
 const pace={balanced:'均衡',brisk:'紧凑',calm:'舒缓'}
 const reading=stats.acoustic?'检测到 '+stats.pauses+' 处低音量停顿':'按字幕估计语速与停顿'
 const state={rows:[],index:-1,buttons:[],blocks:[],classic:false,duration:stats.duration,loading:false}
 const icon=(id,d)=>{el(id).querySelector('path').setAttribute('d',d)}
 const mode=el('versions')
 const setLink=(key,file)=>{const a=el(key);if(file){a.href=file;a.hidden=false}}
 set('title',data.title)
 document.title=data.title+' · 剪辑复盘'
 const brief=direction.story?.brief
 set('hint',[data.note,brief&&brief.label+' · '+brief.guide].filter(Boolean).join('　'))
 setLink('project',data.manifest);setLink('journal',data.journal)
 mode.hidden=!data.comparison
 if(data.warnings?.length){
  const block=el('warnings');block.hidden=false
  set('issues','需要留意的地方（'+data.warnings.length+'）')
  for(const msg of data.warnings)block.append(node('p','',msg))
 }
 function go(t){
  if(state.loading)return
  video.currentTime=Math.max(0,Math.min(state.duration-.001,t))
  paint(video.currentTime,true)
 }
 function focus(i,fromUser=false){
  if(i===state.index||i<0||!state.rows.length)return
  const old=state.index
  for(const list of [state.buttons,state.blocks]){
   list[old]?.removeAttribute('aria-current');list[i]?.setAttribute('aria-current','true')
  }
  state.index=i
  set('position',(i+1)+' / '+state.rows.length)
  const btn=state.buttons[i]
  if(btn&&box.scrollHeight>box.clientHeight+1){
   const rect=btn.getBoundingClientRect(),r=box.getBoundingClientRect()
   if(rect.top<r.top||rect.bottom>r.bottom||fromUser)box.scrollTop+=rect.top-r.top-(box.clientHeight-rect.height)*.44
  }
 }
 function paint(t,user=false){
  set('clock',clock(t)+' / '+clock(state.duration))
  seek.value=t
  el('needle').style.left=(Math.min(1,t/state.duration)*100)+'%'
  let i=state.rows.findIndex(r=>t<r.to-.00001)
  if(i<0)i=state.rows.length-1
  focus(i,user)
 }
 function makeRow(r){
  const item=node('button','line'),left=node('span','left'),body=node('span','body')
  left.append(node('span','start',clock(r.from)),node('span','',r.label))
  body.append(node('span','words',r.text||'原景'),node('span','why',r.reason))
  if(r.sentences?.length)body.append(node('span','meta',r.sentences.map(b=>'@'+b.id+' '+b.label).join(' · ')))
  if(r.transition)body.append(node('span','meta',r.transition))
  if(r.alternatives?.length)body.append(node('span','meta','备选　'+r.alternatives.map(x=>[x.variant,x.scene].filter(Boolean).join(' · ')+(x.word?'（'+x.word+'）':'')).join('、')))
  if(r.match?.items)body.append(node('span','meta','素材　'+r.match.items.map(x=>clock(x.show??x.at)+' '+x.word).join(' / ')))
  if(r.advice)body.append(node('span','why','建议复核　'+r.advice))
  const info=node('span','meta')
  const desc=[r.view]
  if(r.marked)desc.push('指定')
  if(r.hero)desc.push('主落点')
  if(r.review)desc.push('待回听')
  if(r.rest>=.15)desc.push((r.acoustic?'低音量 ':'间隔 ')+r.rest.toFixed(2)+' 秒')
  if(r.rate)desc.push(r.rate.toFixed(1)+' 字/秒')
  info.append(desc.filter(Boolean).join(' · '))
  const names=(r.audio||[]).map(e=>e.name+' '+clock(e.at)).join(' / ')
  info.append(node('strong','',(info.textContent?'　':'')+(names||'无音效')))
  const cues=r.reads?.length?'读数 '+r.reads.map(clock).join('、')+'　结果 '+clock(r.resultAt)+(r.holdSeconds!=null?'　停留 '+r.holdSeconds.toFixed(2)+' 秒':''):
   r.onsets?.length?'出字 '+r.onsets.map(clock).join('、'):''
  const ids=(r.beatIds||[]).map(x=>'@'+x).join(' ')
  item.title=[r.scene,ids,cues,r.soundNote].filter(Boolean).join(' · ')
  if(r.composition)info.append('　'+r.composition.why+'　入场 '+r.composition.at.map(clock).join(' / '))
  if(r.match?.to)info.append('　实拍 '+clock(r.match.from)+' – '+clock(r.match.to))
  body.append(info)
  if(cues)body.append(node('span','meta',cues))
  item.append(left,body)
  item.onclick=()=>go(r.from+.001)
  return item
 }
 function fill(classic){
  const version=classic?data.comparison:null
  state.rows=version?version.log:direction.log
  state.duration=version?.duration||stats.duration
  state.index=-1;state.buttons=[];state.blocks=[]
  const timeline=el('timeline')
  box.replaceChildren();timeline.replaceChildren()
  const n=state.rows.length
  const all=state.rows.reduce((sum,r)=>sum+(r.audio?.length||0),0)
  set('tag',classic?'旧版自动编排':'真人口播   /   '+pace[stats.pace]+'节奏')
  set('subtitle',[state.duration.toFixed(2)+' 秒',n+' 镜',...(!classic?[stats.graphics+' 处图解',stats.media+' 处插片']:[]),all+' 次音效'].join('　·　'))
  set('details',classic?'按旧版切点回放，切换版本时保留当前时间。':reading+'。点击一行跳转，悬停可查看组件编号和音效理由。')
  timeline.hidden=n>80
  el('track').hidden=n>80
  seek.max=String(state.duration)
  for(const [i,r] of state.rows.entries()){
   const item=makeRow(r)
   state.buttons.push(item);box.append(item)
   if(n>80)continue
   const b=node('button','',(r.to-r.from)/state.duration>.064?String(i+1).padStart(2,'0'):'')
   b.style.flexGrow=String(r.to-r.from)
   b.dataset.view=r.view;b.title=r.label+' · '+r.text
   b.setAttribute('aria-label','第 '+(i+1)+' 镜 '+r.label)
   b.onclick=()=>go(r.from+.001)
   state.blocks.push(b);timeline.append(b)
  }
 }
 function load(classic){
  if(state.loading)return
  state.loading=true
  const t=video.currentTime||0,resume=!video.paused&&!video.ended
  video.pause()
  state.classic=classic
  el('modern').setAttribute('aria-pressed',String(!classic))
  el('legacy').setAttribute('aria-pressed',String(classic))
  el('mediaError').hidden=true
  fill(classic)
  const file=classic?data.comparison.video:data.video
  el('film').href=file
  video.onloadedmetadata=()=>{
   state.loading=false
   go(Math.min(t,state.duration-.001))
   if(resume)video.play().catch(()=>{})
  }
  video.onerror=()=>{state.loading=false;el('mediaError').hidden=false}
  video.src=file
  paint(t)
 }
 const toggle=()=>{
  if(video.paused)video.play().catch(()=>{})
  else video.pause()
 }
 function playIcon(){
  const paused=video.paused
  icon('play',paused?'M6 3L21 12L6 21Z':'M5 4h5v16H5zM14 4h5v16h-5z')
  play.setAttribute('aria-label',paused?'播放':'暂停')
 }
 function soundIcon(){
  icon('mute',video.muted?'M3 9v6h4l5 4V5L7 9H3M16 9l6 6m0-6-6 6':'M3 9v6h4l5 4V5L7 9H3M16 8q4 4 0 8M19 5q7 7 0 14')
  el('mute').setAttribute('aria-label',video.muted?'开启声音':'静音')
 }
 el('modern').onclick=()=>{if(state.classic)load(false)}
 el('legacy').onclick=()=>{if(!state.classic)load(true)}
 play.onclick=video.onclick=toggle
 video.onplay=video.onpause=playIcon
 video.onvolumechange=soundIcon
 video.ontimeupdate=()=>{if(!state.loading)paint(video.currentTime)}
 el('mute').onclick=()=>{video.muted=!video.muted}
 el('full').onclick=()=>{if(video.requestFullscreen)video.requestFullscreen().catch(()=>{});else video.webkitEnterFullscreen?.()}
 seek.oninput=()=>go(+seek.value)
 function jump(d){
  const i=Math.min(state.rows.length-1,Math.max(0,state.index+d))
  go(state.rows[i].from+.001)
 }
 el('back').onclick=()=>jump(-1);el('next').onclick=()=>jump(1)
 document.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.altKey||e.metaKey||e.target.closest('button,a,input,summary'))return
  if(e.code==='Space'){e.preventDefault();toggle()}
  if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();jump(e.key==='ArrowLeft'?-1:1)}
 })
 playIcon();soundIcon();load(false)
}
const button=(id,label,fill='none',path='')=>`<button id="${id}" class="transport" aria-label="${label}"><svg viewBox="0 0 24 24" aria-hidden="true" style="fill:${fill};stroke:currentColor;stroke-linejoin:round;stroke-width:1.8;stroke-linecap:round"><path d="${path}"></path></svg></button>`
export function makeReview({title,video,direction,warnings=[],manifest,journal,note,comparison}){
 const data=JSON.stringify({title,video,direction,warnings,manifest,journal,note,comparison}).replaceAll('<','\\u003c')
 return `<!doctype html>
<html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; media-src 'self' file:; script-src 'unsafe-inline'; style-src 'unsafe-inline'; base-uri 'none'; object-src 'none'">
<title>竖屏财经 · 剪辑复盘</title><style>${css}</style></head><body>
<header><div class="logo"><span aria-hidden="true" class="brand"><i></i><i></i><i></i></span>竖屏财经 · 剪辑复盘</div>
<nav aria-label="下载"><a id="journal" hidden download>剪辑记录</a><a id="project" hidden download>复用工程</a><a id="film" download>下载 MP4 ↓</a></nav></header>
<main><section class="player" aria-label="成片预览">
<div class="screen"><video id="video" preload="auto" playsinline aria-label="播放或暂停"></video><div id="mediaError" hidden>未能播放。请将本页与原工程或两份成片放在一起，用本机浏览器打开。</div></div>
<div class="seek"><input id="seek" type="range" min="0" step=".001" value="0" aria-label="进度"></div>
<div class="toolbar">${button('play','播放','currentColor')}<div id="clock"></div>${button('mute','静音')}${button('full','全屏','none','M4 9V4H9M15 4H20V9M20 15V20H15M9 20H4V15')}</div>
</section>
<section class="report" aria-label="逐镜说明">
<div class="topline"><span id="tag" class="eyebrow"></span>
<div class="switch" id="versions" hidden><button id="modern" aria-pressed="true">新版剪辑</button><button id="legacy" aria-pressed="false">旧版对照</button></div></div>
<h1 id="title"></h1><p id="subtitle" class="subtitle"></p>
<div class="track" id="track"><div class="timeline" id="timeline"></div><div id="needle"></div></div>
<div class="head"><h2>逐镜回看</h2><div class="controls"><button id="back" aria-label="上一镜">←</button><span id="position"></span><button id="next" aria-label="下一镜">→</button></div></div>
<div id="rows"></div><div id="details"></div><p id="hint" class="hint"></p>
<details hidden id="warnings"><summary id="issues"></summary></details>
</section></main>
<footer>空格键播放或暂停　·　方向键切换镜头　·　所有时间均为成片时间</footer>
<script>(${activate.toString()})(${data})</script></body></html>`
}
