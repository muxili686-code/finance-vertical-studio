// Runs in the actual, local render page. Inspect visible CSS pixels after
// window.seek(), not just the planned subtitle text. No media leaves Chromium.
export async function reviewProgram(){
 const T=window.timeline,stage=document.getElementById('stage')
 if(!window.FB?.program)return null
 const fps=T.fps||30,n=Math.max(1,Math.ceil(T.duration*fps-.0001))
 const shots=window.reelShots,steps=window.FB.shots,frames=new Set()
 const timing=[],notes=[],byShot=new Set()
 const sample=f=>frames.add(Math.max(0,Math.min(n-1,f)))
 function around(t){
  if(!Number.isFinite(t))return
  const f=Math.ceil(t*fps-.00001)
  sample(f-1);sample(f);sample(f+1);sample(f+6)
 }
 for(let f=0;f<n;f+=Math.floor(fps/2))sample(f)
 sample(n-1)
 const targets=new Map()
 function target(no,tag,at,text){
  if(!text||!Number.isFinite(at))return
  around(at)
  const row={shot:no,kind:tag,at:+at.toFixed(4),text}
  timing.push(row)
  if(!targets.has(no))targets.set(no,[])
  targets.get(no).push(row)
 }
 for(const [i,step] of steps.entries()){
  const p=shots[i],d=step.t1-step.t0
  const at=k=>Number.isFinite(k)?step.t0+k*d:null
  around(step.t0);around(step.t1)
  const cues=p.cues||[]
  for(const q of T.titleGates?.[Math.round(step.t0*fps)]||[])target(i+1,'title',q.at,q.word)
  for(const k of [...cues,...p.mediaCues||[],...p.reads||[],p.factAt,p.thirdAt,p.resultAt,p.cutIn,p.returnAt])around(at(k))
  if(Reels.catalog[p.scene]?.analysis){
   const {facts,result}=Reels.analysisRead(p)
   const points=Reels.compositionCues(p,{t0:step.t0,d,at:window.at})
   if(facts.length===3)points.splice(2,0,Reels.analysisBeats(p,points).factAt)
   facts.forEach((r,j)=>target(i+1,'input',at(points[j]),r.text))
   const t=p.thirdAt??Reels.catalog[p.scene].example.thirdAt
   target(i+1,'result',at(t),result.text)
  }else if(p.spoken&&p.scene==='rv-numberpair'){
   for(const [j,b] of p.data.entries())target(i+1,'operand',at(cues[j]),b[1])
  }else if(p.spoken&&p.scene==='rv-h-figure')target(i+1,'number',at(cues[0]),p.data[0][0])
 }
 const beatMap=new Map(T.beats.map(b=>[b.id,b]))
 const gates=[]
 for(const [id,items] of Object.entries(T.captionGates||{})){
  const b=beatMap.get(id)
  for(const [offset,t,end] of items){
   around(t)
   gates.push({start:b.start,end:b.end,at:t,id,word:b.text.slice(offset,end),offset})
  }
 }
 let first=0,captionFrames=0,portraitFrames=0
 const clean=s=>s.replace(/[\s,，]/gu,'').replaceAll('％','%').replaceAll('−','-')
 const visible=(node)=>{
  for(let v=node;v&&v!==stage;v=v.parentElement){
   const style=getComputedStyle(v)
   if(style.visibility==='hidden'||style.display==='none'||parseFloat(style.opacity)<.035)return false
  }
  return true
 }
 const has=(word,text)=>{
  const needle=clean(word)
  if(!needle)return false
  const value=clean(text)
  let k=value.indexOf(needle)
  while(k>=0){
   const before=value[k-1]||'',after=value[k+needle.length]||''
   if(!(/^\d/.test(needle)&&/[.\d]/.test(before))&&!(/\d$/.test(needle)&&/[.\d]/.test(after)))return true
   k=value.indexOf(needle,k+1)
  }
  return false
 }
 const grid=Array.from(frames).sort((a,b)=>a-b)
 for(const f of grid){
  const t=f/fps
  const r=await window.seek(t),shot=r.shot+1,p=shots[shot-1]
  const flag=(type,msg,level='review')=>{
   if(byShot.has(shot+'/'+type))return
   byShot.add(shot+'/'+type)
   notes.push({shot,frame:f,at:+t.toFixed(4),type,level,message:msg})
  }
  const box=stage.getBoundingClientRect(),z=1080/box.width
  const rect=el=>{
   const a=el.getBoundingClientRect()
   return {x:(a.x-box.x)*z,y:(a.y-box.y)*z,w:a.width*z,h:a.height*z}
  }
  const sub=stage.querySelector('.sub')
  const shown=sub&&visible(sub)
  let cap
  if(shown){
   captionFrames++
   const range=document.createRange()
   range.selectNodeContents(sub)
   cap=rect(range)
   if(Math.abs(rect(sub).y-1322)>1.5||cap.x<46||cap.x+cap.w>1034||Math.abs(cap.x+cap.w/2-540)>4)
    flag('caption','请检查字幕基线、左右边距和居中','error')
   if(sub.dataset.squeezed)flag('wide','字幕过长，建议在原话停顿处拆行')
   while(gates[first]?.end<=t)first++
   for(let j=first;j<gates.length&&gates[j].start<=t;j++){
    const g=gates[j]
    if(t+1e-6>=g.at||!has(g.word,sub.textContent))continue
    if(has(g.word,beatMap.get(g.id).text.slice(0,g.offset)))continue
    flag('subtitle-before','字幕早于读数 '+g.word,'error')
   }
  }
  const plate=stage.querySelector('.program-floor')
  if(plate){
   const q=rect(plate)
   if(Math.abs(q.y-1574)>1||q.w<1079)flag('footer','底栏位置或宽度异常','error')
   const name=plate.querySelector('.program-sign')
   if(name){
    const b=rect(name)
    if(b.x<36||b.x+b.w>1044||b.y<1574||Math.abs(b.x+b.w/2-540)>3)flag('brand','栏目牌位置异常','error')
    const previous=plate.style.pointerEvents
    plate.style.pointerEvents='auto'
    const onTop=document.elementFromPoint(box.x+540/z,box.y+(b.y+b.h/2)/z)
    plate.style.pointerEvents=previous
    if(onTop&&!plate.contains(onTop))flag('cover','栏目牌可能被遮挡')
   }
  }
  const speakers=[...stage.querySelectorAll('img')].filter(e=>/\/clips\/(?:host|avatar)\/|\/foreground\//.test(e.src)&&visible(e)&&!getComputedStyle(e).filter.includes('blur('))
  if(speakers.length)portraitFrames++
  if(speakers.length>1&&!stage.querySelector('[data-placement="behind"],.rv-duo.front')&&!speakers.some(e=>/\/foreground\//.test(e.src)))
   flag('portrait','同帧发现多个讲者图层，请检查圆窗与主景')
  const walker=document.createTreeWalker(stage,NodeFilter.SHOW_TEXT)
  const words=[]
  for(let node=walker.nextNode();node;node=walker.nextNode()){
   const parent=node.parentElement
   if(!parent||!node.textContent.trim()||parent.closest('.sub,.program-floor,style,script,defs')||!visible(parent))continue
   const range=document.createRange()
   range.selectNodeContents(node)
   const q=rect(range)
   if(q.w<1||q.h<1)continue
   words.push(node.textContent)
   if(cap&&q.y+q.h>cap.y+1&&q.y<cap.y+cap.h-1&&q.x<cap.x+cap.w-2&&q.x+q.w>cap.x+2)
    flag('overlap','图解文字进入字幕区域，请检查 '+node.textContent.slice(0,12))
   if(q.x< -1||q.x+q.w>1081||q.y< -1||q.y+q.h>(plate?1575:1921))flag('outside','前景文字可能超出安全区域')
  }
  for(const q of targets.get(shot)||[]){
   const hit=words.some(word=>has(q.text,word))
   if(hit&&q.first==null&&t+.00001>=q.at)q.first=+t.toFixed(4)
   if(hit&&t+.00001<q.at){
    // The same amount can legitimately occur in an earlier operand.
    const norm=clean(q.text)
    const existing=targets.get(shot).some(x=>x.at<q.at&&clean(x.text)===norm)
    if(!existing)flag('early','图解早于计划落点 '+q.text,'error')
    else q.repeated=true
   }
  }
 }
 for(const link of T.readingLinks||[]){
  for(const item of link.items){
   if(item.spoken==null||item.at+.001>=item.spoken)continue
   notes.push({shot:link.shot,frame:Math.round(item.at*fps),at:item.at,level:'review',type:'voice-clock',
    message:'指定读数 '+item.text+' 早于字幕对应位置，请复核原声和编辑指令'})
  }
 }
 for(const q of timing){
  const end=steps[q.shot-1].t1
  q.hold=+(end-q.at).toFixed(3)
  if(q.first!=null&&q.first-q.at>.45)notes.push({shot:q.shot,frame:Math.round(q.first*fps),at:q.first,
   level:'review',type:'late',message:'落定时间晚于计划位置，请检查 '+q.text})
  if(q.first==null||q.hold<.48)notes.push({shot:q.shot,frame:Math.round(q.at*fps),at:q.at,
   level:q.first==null&&Reels.catalog[shots[q.shot-1].scene]?.analysis?'error':'review',type:q.first==null?'missing':'short',message:q.first==null?'未读到计划显示的文字，请检查动画和构图':'读数后的停留少于 0.48 秒'})
 }
 return {method:'browser-sampling',fps,frames:grid.length,totalFrames:n,stepFrames:Math.floor(fps/2),captionFrames,portraitFrames,
  gates:gates.length,timing,findings:notes,passed:!notes.some(q=>q.level==='error')}
}
