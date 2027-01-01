// Editorial finance shots. Draw every frame directly from the local clock.
// A measured lower band lets an open portrait and a close-up use one template.
(function(R){
'use strict'
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x))
const paper='#fffaf0',ink='#122528',light='#fffdf5',aqua='#84e5cf',coral='#ff9e83'
const shadow='text-shadow:0 2px 7px #080e17b0,0 6px 18px #0510189c;'
const lift='box-shadow:0 12px 30px -6px #00081c68;'
const deep='linear-gradient(118deg,#0d282cfa,#10212afc 75%,#172830f8)'
const polar=(x,y,r,a)=>[x+Math.cos(a)*r,y+Math.sin(a)*r]
const pt=a=>a.map(x=>+x.toFixed(3)).join(' ')
function arc(x,y,r,from,to){
 const delta=clamp(to-from,0,Math.PI*2-.0001)
 return 'M'+pt(polar(x,y,r,from))+' A'+r+' '+r+' 0 '+(delta>Math.PI?1:0)+' 1 '+pt(polar(x,y,r,from+delta))
}
R.drawAnalysis=(id,e,tools)=>{
 const {p,r,u,env,E,rect,text,svg,path}=e
 const {plan,tile,show,on,viewport,accent,host,bg,shade,full,film}=tools
 const {starts,boxes,side,analysis:{height:H,top,mode,style,mediaAt,factAt}}=plan
 const def=R.catalog[p.scene],{visual:v}=def.analysis
 const {facts,result}=R.analysisRead(p),values=facts.map(x=>x.value)
 // Let a short spoken conclusion settle quickly. Never anticipate its cue.
 const tail=(1-starts[2])*(env.ctx?.d??def.seconds)
 const [a,b,c]=values,[first,next,last]=starts.map((x,i)=>show(x,i===2&&tail<.82 ? .12 : undefined)),left=side==='left'
 const bare=style==='open',ivory=style==='paper'
 const W=872,tight=H<380,small=tight?29:34,dim='#44605c',quiet='#c4d7d5'
 const k=i=>i===0?first:i===1?next:show(factAt)
 const anim=(k,body,dy=10,dx=0)=>k?E(0,0,W,H,body,'opacity:'+k+';transform:translate('+dx*(1-k)+'px,'+dy*(1-k)+'px);'):''
 const type=(s,x,y,w,px,col=light,align='left',weight=700,glow=false)=>
  text(s,x,y-Math.ceil(px*1.34)/2,w,px,col,align,weight,glow?shadow:'')
 const line=(x,y,x1,y1,color,size=3,progress=1,dash='')=>
  progress?svg(path('M'+x+' '+y+' L'+x1+' '+y1,color,size,progress,dash),W,H):''
 const circle=(x,y,z,col)=>rect(x-z,y-z,z*2,z*2,col,z)
 const pointed=(x,y,x1,y1,col,t=1,w=6)=>{
  const a=Math.atan2(y1-y,x1-x),end=[x+(x1-x)*t,y+(y1-y)*t]
  return !t?'':svg(path('M'+x+' '+y+' L'+pt(end),col,w)+path('M'+pt(polar(...end,19,a+2.5))+' L'+pt(end)+' L'+pt(polar(...end,19,a-2.5)),col,w),W,H)
 }
 const picture=(i,overlay='',opt={})=>{
  const start=mediaAt[i],t=show(start),box=boxes[i]
  if(!t||!box)return ''
  const {x,y,w,h}=box
  return tile({...box,x:x-68,y:y-top},viewport(r[0][i],w,h,start)+overlay,t,{
   rad:3,border:film==='paper'?7:1,dx:left?-8:8,dy:16,...opt})
 }
 const veil=(i,fade='linear-gradient(0deg,#04121cf5,rgba(5,15,23,.68) 31%,transparent 83%)')=>
  rect(0,0,boxes[i].w,boxes[i].h,fade)
 const valueCol=(negative,standard=accent)=>negative?coral:standard
 const end=clamp((u-.955)/.045)
 const finish=body=>full((env.transparent?'':host+bg+shade)+on(1-end*end,E(68,top,W,H,body)))
 const negative=typeof result.value==='number'&&result.value<0
 const band=(y,h,lightMode=false)=>{
  const fill=lightMode?paper:deep,fg=lightMode?ink:light,primary=lightMode?(negative?'#a43425':'#04564f'):valueCol(negative)
  const long=String(result.text).length>10
  const w=long?252:334
  if(bare)return anim(last,rect(-136,y-29,W+316,h+113,'linear-gradient(0deg,transparent,#010911b8 32%,#011420bc 66%,transparent 100%)')+
   line(8,y+h*.56,W-240,y+h*.56,'#fff8',2,last)+
   rect(0,y+h*.22,w,h*.63,accent,3)+
   type(result.name,9,y+h*.536,w-18,Math.min(41,h*.41),ink,'center',750)+
   type(result.text,w+5,y+h*.49,W-w-5,Math.min(92,h*.78),valueCol(negative),'right',870,true))
  return anim(last,rect(0,y,W,h,fill,3,lift)+rect(0,y,10,h,primary,1)+
   type(result.name,33,y+h*.5,w-42,Math.min(42,h*.43),fg,'left',720)+
   type(result.text,w+2,y+h*.49,W-w-31,Math.min(81,h*.72),primary,'right',860),13)
 }
 // Only original readings appear when no approved footage matches. Keep
 // the two or three operands in view while the conclusion arrives.
 if(style==='type'){
  const grid=['equity','ring','flow','spread','compare','balance','split','clock','before','bars','dial','gauge','matrix','multiple'].includes(v)
  const step=['funnel','ladder','steps','queue','rack','timeline'].includes(v)
  const h=Math.min(H,392),y=H-h,cap=h*.68,w=W/facts.length
  const pad=22
  let out=anim(first,rect(-85,y-98,1050,h+172,'linear-gradient(180deg,transparent,#04101798 22%,#061820d9 77%,transparent)')+
   rect(0,y,W,2,'#ffffff66'),0)
  const max=Math.max(1,...values.filter(Number.isFinite).map(Math.abs))
  const scales=facts.every(f=>f.unit===facts[0].unit&&Number.isFinite(f.value)&&f.value>=0)
  for(const [i,f] of facts.entries()){
   const t=k(i),q=cap/facts.length,cy=y+q*(i+.5),x=w*i
   if(grid){
    out+=anim(t,(i?rect(x,y+21,1,cap-43,'#ffffff50'):'')+
     type(f.name,x+pad,y+cap*.244,w-pad*2,Math.min(40,cap*.215),quiet,'left',650,true)+
     type(f.text,x+pad,y+cap*.666,w-pad*2,Math.min(85,cap*.39),light,'left',820,true))
   }else{
    const rail=step&&scales?Math.min(155,139*f.value/max)*t:0
    out+=anim(t,rect(0,cy-3,12+rail,6,accent,2)+
     type(f.name,step&&scales?190:30,cy,step&&scales?280:390,Math.min(45,q*.51),quiet,'left',650,true)+
     type(f.text,478,cy,372,Math.min(65,q*.64),light,'right',820,true),9)
   }
  }
  out+=anim(last,rect(0,y+cap,W,h-cap,deep,3)+rect(0,y+cap,7,h-cap,accent)+
   type(result.name,24,y+(h+cap)*.5,385,Math.min(49,h*.15),light,'left',730)+
   type(result.text,412,y+(h+cap)*.5,436,Math.min(88,h*.22),valueCol(negative),'right',850))
  return finish(out)
 }
 // A paid input and its corresponding output share one clock, so replacing
 // a video with a photo does not move any chart or cue.
 function strip(){
  const count=boxes.length,w=boxes[0].w,dy=H*.716,base=dy+8,three=count===3
  const tagY=dy*(tight?.46:.54),valY=dy*(tight?.721:.771)
  const lightMode=ivory
  const extra=!three&&facts.length===3
  const mid=extra?H*.12:0
  let out=''
  for(let i=0;i<count;i++){
   const box=boxes[i],x=box.x-68,center=x+w/2,t=show(mediaAt[i]),fact=facts[i]
   const fade=extra?'linear-gradient(0deg,#031421ef 0%,#051219b0 50%,transparent 98%)':undefined
   out+=picture(i,veil(i,fade),{joined:v!=='before'})
   if(!t)continue
   if(v==='steps'||v==='timeline'||v==='ladder'){
    const z=tight?39:51,cy=box.y-top+z*.5+13
    out+=anim(t,circle(x+z*.5+15,cy,z*.5,accent)+type(String(i+1),x+15,cy,z,small,ink,'center',840))
   }
   if(!fact)continue
   const align=three?'center':'left',pad=three?13:23,bold=three?Math.min(56,H*.145):Math.min(65,H*.167)
   const ty=(v==='matrix'?.242*dy:tagY)-mid*.8
   const vy=v==='matrix'?dy*.8:valY-mid*.79
   const color=v==='bottleneck'&&last&&fact.value===Math.min(...values)?accent:light
   const note=fact.detail?type(fact.detail,x+pad,dy*.489,w-2*pad,small,accent,align,700,true):''
   out+=anim(t,type(fact.name,x+pad,ty,w-2*pad,small,three?accent:light,align,710,true)+note+
    type(fact.text,x+pad,vy,w-2*pad,bold,color,align,820,true))
   if(v==='funnel'||v==='bottleneck'){
    const peak=Math.max(1,...values)
    out+=anim(t,rect(x+15,dy-20,w-30,9,'#eefafa42',3)+rect(x+15,dy-20,(w-30)*fact.value/peak*t,9,
     v==='bottleneck'&&last&&fact.value===Math.min(...values)?coral:accent,3))
   }
   if(v==='bars'){
    const lo=Math.min(a,b,0),hi=Math.max(a,b,0),scale=(w-44)/(hi-lo||1)
    const zero=x+22-lo*scale,cap=zero+fact.value*scale*t,y=dy-16-mid*.88
    out+=anim(t,line(x+22,y,x+w-22,y,'#ffffff46',7)+line(zero,y,cap,y,fact.value<0?coral:i?aqua:accent,8)+circle(zero,y,4,light))
   }
   if(v==='ladder'){
    const change=id==='deal-ev'&&i===2?-fact.value:fact.value
    const max=Math.max(1,...values.map(Math.abs))
    out+=anim(t,line(center-(w-28)/2,dy-21,x+w-14,dy-21,'#fff9',2)+
     rect(x+14,dy-25,(w-28)*Math.abs(change)/max*t,9,change<0?coral:accent,2))
   }
  }
  if(extra){
   const h=mid*1.06,y=dy-h
   out+=anim(k(2),rect(175,y,522,h,deep,2)+type(facts[2].name,189,y+h/2,196,Math.min(34,h*.75),quiet,'center')+
    type(facts[2].text,402,y+h/2,275,Math.min(41,h*.79),accent,'center',790))
  }
  if(v==='split'){
   const y=dy-12-mid*.84,q=result.value/100
   out+=anim(last,rect(14,y,(W-28)*q*last,10,accent,3)+rect(W-14-(W-28)*(1-q)*last,y,(W-28)*(1-q)*last,10,aqua,3))
  }
  if(v==='spread'||v==='index'){
   const y=dy*.245,norm=Math.max(Math.abs(a),Math.abs(b),1),delta=(b-a)/norm
   const rise=clamp(delta,-1,1)*dy*.193
   const x=364,x1=W-x
   out+=anim(next,rect(x-27,y-dy*.145,x1-x+54,dy*.29,'#06121ebe',52)+
    line(x,y+rise*.5,x1,y-rise*.5,accent,5,next)+circle(x,y+rise*.5,8,light)+circle(x1,y-rise*.5,8,accent))
  }
  if(v==='flow'){
   const peak=Math.max(1,a,b),y=dy*.245
   out+=anim(next,rect(299,y-42,274,84,'#06121ebe',42)+
    (a?pointed(336,y-17,336+a/peak*200,y-17,accent,next):'')+
    (b?pointed(536,y+17,536-b/peak*200,y+17,aqua,next):''))
  }
  if(v==='road'||v==='before'||v==='timeline'){
   const y=dy*(extra?.26:.356)
   out+=anim(next,circle(436,y,42,paper)+pointed(412,y,459,y,ink,next,6),0)
  }
  if(v==='decision'){
   const chosen=values.indexOf(result.value),y=dy*.203
   out+=anim(next,svg(path('M352 '+(y+26)+' L436 '+(y-12)+' L520 '+(y+26),paper,5,next),W,H))
   if(chosen!==-1){
    const box=boxes[chosen]
    out+=anim(last,E(box.x-68,0,w,box.h,'','box-shadow:inset 0 0 0 9px '+accent+';border-radius:5px;'),0)
   }
  }
  if(v==='steps'&&next){
   for(let i=1;i<3;i++)out+=anim(show(mediaAt[i]),pointed(boxes[i].x-104,dy*.26,boxes[i].x-45,dy*.26,light,show(mediaAt[i]),5))
  }
  if(v==='matrix')out+=anim(next,circle(436,dy*.46,28,accent)+line(422,dy*.46,450,dy*.46,ink,5)+line(436,dy*.46-14,436,dy*.46+14,ink,5))
  return out+band(base,H-base,lightMode)
 }
 // Instruments live on the film. The raw measurements live outside it.
 function instrument(){
  if(!last)return ''
  const x=boxes[0].x-68+boxes[0].w/2,y=H*.547,z=Math.min(135,H*.318)
  const val=result.value
  const raw=v==='clock'?val/(id==='macro-reserve'?12:365):v==='dial'&&result.unit==='倍'?val/3:val/100
  const ratio=clamp(raw)
  if(v==='ring'||v==='clock'||v==='dial'){
   const half=v==='dial',cy=half?y+z*.39:y
   const start=half?Math.PI:-Math.PI/2,span=half?Math.PI:Math.PI*2
   const scale=raw<=1?1:Math.ceil(raw)
   const fraction=raw/scale
   const alpha=span*fraction*last,tip=polar(x,cy,z,start+alpha)
   let g=circle(x,y,z+29,'#081924ba')
   let axis=path(arc(x,cy,z,start,start+span),'#ffffff59',half?14:18)
   if(alpha>0)axis+=path(arc(x,cy,z,start,start+alpha),accent,half?14:18)
   if(v==='clock'||half){
    const ticks=v==='clock'?12:10
    for(let i=0;i<=ticks;i++){
     const a=start+span*i/ticks
     axis+=path('M'+pt(polar(x,cy,z-18,a))+' L'+pt(polar(x,cy,z-28,a)),paper,3)
    }
    axis+=path('M'+x+' '+cy+' L'+pt(polar(x,cy,z-20,start+alpha)),accent,7)
    g+=circle(x,cy,10,paper)
   }
   if(v==='ring')g+=type('占比',x-z+9,cy,2*z-18,z*.307,light,'center',780)
   if(scale>1)g+=type(R.fmt(scale*(v==='clock'?(id==='macro-reserve'?12:365):v==='dial'&&result.unit==='倍'?3:100))+result.unit,x-z,y+z*.66,z*2,22,quiet,'center')
   return anim(last,g+svg(axis,W,H)+circle(...tip,9,light),0)
  }
  if(v==='chip'){
   const memory=id==='tech-memory'
   const cells=memory?Math.min(b,64):100,cols=memory?Math.min(8,Math.ceil(Math.sqrt(cells*1.6))):10
   const rows=Math.ceil(cells/cols),step=Math.min(29,(H-47)/rows,275/cols)
   const x0=x-cols*step/2,y0=y-rows*step/2
   let body=rect(x0-15,y0-15,cols*step+30,rows*step+30,'#071725d6',9)
   for(let i=0;i<cells;i++){
    const dx=x0+(i%cols)*step,dy=y0+Math.floor(i/cols)*step
    const portion=clamp((memory?cells:100*ratio)*last-i)
    body+=rect(dx,dy,step-4,step-4,'#f9feff40',2)
    if(portion)body+=rect(dx,dy,(step-4)*portion,step-4,memory?aqua:accent,2)
   }
   return anim(last,body)
  }
  if(v==='gauge'){
   const budget=id==='tech-budget',full=budget?a:id==='tech-context'?a:100
   const amount=budget?val*b:val,d=clamp(full?amount/full:0)
   const num=20,z=H*.142,bar=rect(x-161,y-z,322,2*z,'#0b1c26ee',8)
   let fill=''
   for(let i=0;i<num;i++){
    const w=clamp(d*num*last-i)
    fill+=rect(x-146+14.7*i,y-z+15,11,z*2-30,'#ffffff35',3)
    if(w)fill+=rect(x-146+14.7*i,y-z+15,11*w,z*2-30,accent,3)
   }
   return anim(last,bar+fill)
  }
  return ''
 }
 function dock(){
  const openShade=rect(-124,-63,W+284,H+183,'radial-gradient(ellipse 73% 72% at '+(left?'64':'36')+'% 49%,#01101eee 8%,#071623d1 43%,#07121d99 57%,transparent 78%)',0,'mask-image:linear-gradient(transparent,#000 15%,#000 83%,transparent);')
  const fg=ivory?ink:light,hi=ivory?(negative?'#ac4231':'#07574c'):valueCol(negative),thin=ivory?'#10282b4a':'#f9fffe53'
  const paperX=left?351:0,px=paperX+30,pw=W-351-60
  const shelf=ivory?(v==='calendar'?28:17):0
  const separate=['queue','bridge','equity','rack','balance'].includes(v)
  const measureHeight=separate?.577:.624
  const pad=H*.039+shelf,base=H*measureHeight,rows=facts.length,step=(base-pad)/rows
  let photos=''
  for(let i=0;i<boxes.length;i++)photos+=picture(i,'',{joined:!i&&ivory})
  const sheet=bare?'':rect(paperX,0,521,H,ivory?paper:deep,ivory?3:7,lift)
  let decor=''
  if(v==='receipt'||v==='toll'){
   for(let i=0;i<25;i++)decor+=circle(paperX+10+21*i,0,6,'#12242b99')
   decor+=line(px,base+1,px+pw,base+1,thin,3,1,'9 9')
   if(v==='toll')decor+=rect(paperX,0,8,H,coral)
  }else if(v==='fold'){
   decor+=rect(paperX,0,521,12,'#12675c')+line(px,base+3,px+pw,base+3,ink,3,1,'5 10')
   for(const x of [paperX,paperX+521])decor+=circle(x,base+3,12,'#0d2027')
  }else if(v==='calendar'){
   decor+=rect(paperX,0,521,22,'#af503c',3)
   for(const x of [paperX+75,paperX+446])decor+=rect(x,-5,14,37,ink,7,lift)
   decor+=line(px,base,px+pw,base,thin,2)
  }else if(v==='dossier'){
   decor+=rect(paperX,0,131,11,'#c96847')+line(px,base,px+pw,base,thin,2)
  }else if(v==='quote')decor+=rect(paperX,0,9,H,'#22776b')+
    svg(path('M'+px+' '+base+' q7 -15 21 -18 M'+(px+23)+' '+base+' q7 -15 21 -18','#13826e',9),W,H)
  else if(!separate)decor+=rect(px,base,pw,2,thin)
  // Reveal just enough of the receipt to hold the current reading.
  const visible=pad+step*(1+next+(rows===3?k(2):0))
  const available=visible+H*.042
  const bottom=H-(available+(H-available)*last)
  const pane=E(0,0,W,H,sheet+decor,'clip-path:inset(-14px -28px '+(Math.round(bottom*10)/10-1-29*last)+'px -28px);')
  let out=(bare?anim(first,openShade,0):'')+photos+instrument()+anim(first,pane,0,left?20:-20)
  const narrow=facts.some(s=>s.name.length>5)
  for(const [i,f] of facts.entries()){
   const cy=pad+(i+.5)*step,large=rows===2&&!tight&&step>=116&&v!=='dossier'&&v!=='quote'
   const width=narrow?192:169
   let content
   if(large){
    content=type(f.name,px,cy-step*.252,pw,Math.min(33,step*.235),ivory?dim:quiet,'left',640)+
     type(f.text,px,cy+step*.188,pw,Math.min(55,step*.398),fg,'left',830)
   }else{
    const max=Math.min(47,step*.692)
    content=type(f.name,px,cy,width,Math.min(36,step*.603),ivory?dim:quiet,'left',640)+
     type(f.text,px+width+8,cy,pw-width-8,max,fg,'right',800)
   }
   if(!i&&step>63&&v!=='quote'&&!large)content+=rect(px,cy+step*.5,pw,1,thin)
   out+=anim(k(i),content,9)
  }
  if(v==='queue'||v==='equity'||v==='bridge'||v==='rack'||v==='balance'){
   const y=base+H*.036
   let chart=''
   if(v==='queue'){
    const total=values.reduce((x,y)=>x+y,0)||1
    let x=px
    values.forEach((n,i)=>{
     const span=pw*n/total
     chart+=rect(x,y,Math.max(0,span-4)*next,13,[accent,aqua,light][i],3)
     x+=span
    })
   }else if(v==='equity'){
    for(let i=0;i<25;i++){
     const x=px+i*pw/25,q=clamp(result.value/4*last-i)
     chart+=rect(x,y,pw/25-3,17,'#ffffff36',2)+rect(x,y,(pw/25-3)*q,17,accent,2)
    }
   }else if(v==='rack'){
    const width=pw/rows
    for(let i=0;i<rows;i++){
     const x=px+i*width
     for(let j=0;j<7;j++)chart+=rect(x+j*(width-26)/7,y,(width-26)/7-4,15,j<6?aqua:accent,2)
     if(i)chart+=line(x-22,y+3,x-12,y+13,light,3)+line(x-22,y+13,x-12,y+3,light,3)
    }
   }else if(v==='balance'){
    const n=Math.abs(a)+Math.abs(b),x=px+pw*(n?Math.abs(a)/n:.5)
    if(rows===2&&n>0)chart+=rect(px,y,x-px,9,aqua)+rect(x,y,px+pw-x,9,coral)+rect(x-3,y-5,6,19,light)
    else chart+=line(px,y,px+pw,y,thin,3,1,'7 11')
   }else{
    const signed=id==='deal-post'?[a,b]:rows===2?[a,-b]:[a,b,-c]
    const steps=[0]
    for(const val of signed)steps.push(steps[steps.length-1]+val)
    const lo=Math.min(...steps),hi=Math.max(...steps),scale=(hi-lo||1),h=H*.06
    const pos=i=>y+h*(.55-(steps[i]-lo)/scale)
    for(let i=0;i<rows;i++){
     const x=px+i*pw/rows,x1=x+pw/rows
     chart+=line(x,pos(i),x1,pos(i+1),signed[i]<0?coral:aqua,5)+circle(x,pos(i),5,light)
    }
    chart+=circle(px+pw,pos(rows),6,accent)
   }
   out+=anim(['equity','bridge'].includes(v)?last:k(rows-1),chart,0)
  }
  const ay=H*(separate?.72:.701),size=clamp(H*.148,42,80)
  const align=v==='quote'||v==='dossier'?'left':'center'
  const value=v==='quote'?'“'+result.text+'”':result.text
  const reveal=tight?type(result.name,px,H*.818,174,30,ivory?dim:light,'left',680,bare)+
   type(value,px+180,H*.818,pw-180,56,hi,'right',860,bare):
   type(result.name,px,ay,pw,small,ivory?dim:light,align,670,bare)+
   type(value,px,H*.88,pw,size,hi,align,860,bare)
  out+=anim(last,reveal)
  return out
 }
 function panorama(){
  const gradient='linear-gradient(90deg,#06191dee 0%,#071b21be 38%,#06131945 72%,#06101d52 100%)'
  let out=picture(0,veil(0,gradient)+veil(0,'linear-gradient(0deg,#07111bba 0%,transparent 64%)'))
  const count=facts.length,room=v==='axis'||v==='curve'?H*.68:H*.88,step=room/count
  const under=v==='multiple'||v==='ticker'
  const origin=under?H*.06:H*.036
  for(const [i,f] of facts.entries()){
   const cy=origin+step*(i+.5),stack=step>150
   let row=stack?
    type(f.name,41,cy-step*.248,354,Math.min(37,step*.23),quiet,'left',680,true)+type(f.text,41,cy+step*.177,383,Math.min(65,step*.39),light,'left',805,true):
    type(f.name,31,cy,172,small,quiet,'left',680,true)+type(f.text,208,cy,192,Math.min(51,step*.68),light,'right',780,true)
   if(v==='multiple'&&i===1)row+=line(40,H*.494,389,H*.494,'#ffffffb3',3,next)
   if(v==='ticker')row+=rect(14,cy-16,6,32,[aqua,accent,coral][i],3)
   out+=anim(k(i),row)
  }
  if(v==='axis'){
   const x=436,y=H*.827
   const span=Math.max(.5,Math.abs(result.value)),offset=result.value/span*345
   let graph=line(48,y,824,y,quiet,4,last)+line(x,y-27,x,y+23,light,5)
   for(let i=-5;i<=5;i++)if(i)graph+=line(x+i*69,y-10,x+i*69,y+10,quiet,2)
   if(offset)graph+=line(x,y,x+offset,y,valueCol(negative),10,last)
   graph+=circle(x+offset*last,y,12,valueCol(negative))+type('0',390,y+H*.086,92,23,light,'center')
   out+=anim(last,graph,0)
  }else if(v==='curve'){
   const y=H*.89,span=H*.174,scale=Math.abs(a-b)||1
   const xy=q=>[45+782*q,y-span*((a*(b/a)**q)-Math.min(a,b))/scale]
   const sample=Array.from({length:61},(_,i)=>pt(xy(i/60)))
   let plot=line(45,y,827,y,'#ffffff69',3)+svg(path('M'+sample.join(' L'),accent,7,last),W,H)
   const N=Math.min(12,c)
   for(let i=0;i<=N;i++)if(last*N>=i&&(N===c||!i||i===N))plot+=circle(...xy(i/N),i&&i!==N?5:9,light)
   out+=anim(last,plot,0)
  }
  const cy=H*(under?.5:.36),size=Math.min(86,H*.189)
  const panel=bare?rect(325,cy-H*.425,620,H*.85,'radial-gradient(ellipse,#04121ced,#061920b3 38%,transparent 71%)'):rect(442,cy-H*.245,402,H*.49,ivory?paper:'linear-gradient(110deg,#0b2226ed,#091d29d9)',6,lift)
  const content=panel+rect(442,cy-H*.229,106,7,accent,3)+
   type(result.name,460,cy-H*.12,366,small,ivory?ink:light,'center',700,bare)+
   type(result.text,459,cy+H*.09,368,size,ivory?ink:valueCol(negative),'center',850,bare)
  return out+anim(last,content)
 }
 return finish(mode==='side'?dock():mode==='panorama'?panorama():strip())
}
})(globalThis.Reels)
