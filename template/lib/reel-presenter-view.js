// A single full-height speaker plane. All graphic elements live below the measured chin.
// No mutable animation clocks. Frame n always has the same layout when scrubbed backwards.
(function(R){
'use strict'
const W=1080,H=1920
const cap=(x,a,b)=>Math.min(b,Math.max(a,x))
const {fmt:N}=R
const limit=(x,m)=>Math.round(x*m)/m
R.presenterFrame=(sp,zoom=1.25)=>{
 const width=sp.w,height=sp.h,face=sp.fh||height*.29,chinLimit=sp.program?842:923
 const base=W/width
 // Do not zoom further into a close face. Allow a soft bleed at the sides of extremely tight takes.
 const z=cap((zoom||1.25)/1.25,1,1.13)
 const k=Math.min(base*z,686/face,chinLimit/Math.max(1,Math.min(sp.cy,.84*face)+.56*face))
 const w=k*width,h=k*height
 const x=w>=W?cap(540-sp.cx*k,W-w,0):(W-w)/2
 const margin=Math.max(0,(sp.cy-.84*face)*k)
 const headroom=sp.program?Math.max(0,margin-38):margin
 let y=cap(chinLimit-(sp.cy+.56*face)*k,-headroom,0)
 // Use real headroom only. Keep at least 72 px above the sampled envelope,
 // allow for hair, and leave the bottom of the portrait behind the black band.
 if(sp.program&&sp.guard?.known&&sp.reframe!==false){
  const lift=Math.min(204,headroom+y,sp.guard.t*h+y-72,h+y-1596)
  y-=Math.max(0,Math.min(lift,sp.guard.b*h+y-936))
 }
 return {x,y,w,h,fill:w<1079.9||y+h<H-0.5,chin:y+(sp.cy+face*.56)*k}
}
R.drawPresenter=(id,e)=>{
 const {env,p,u,r,unit,one,two,result,photo,esc,E,text,rect,svg,path,dot,line,ease,clamp}=e
 const [a,b,c,d,v]=r[0]||[],sp=env.speaker
 const ink='#161b20',white='#fffefa',dim='#e2e6e8',paper='#fff6de'
 const accent=({gold:'#ffda55',jade:'#89ecc3',blue:'#91d7ff'})[p.theme]||'#ffda55'
 const shadow='text-shadow:0 4px 18px #0009,0 1px 3px #0009;'
 const raw=env.ctx?.d??R.catalog[p.scene].seconds
 const slide=(at,d=.36)=>ease((u-at)*raw/d)
 const land=(at,d=.38)=>p.spoken?slide(at,Math.min(d,.21)):slide(Math.max(.002,at-Math.min(.69*d/raw,at*.84)),d)
 const f=land(one),g=land(two),intro=slide(0,.3)
 const answer=(d=.3)=>p.reads?land(p.reads.at(-1),d):slide(two,d)
 const level=(s,k,y=0,x=0)=>k<=0?'':k>=1?s:E(0,0,W,H,s,'opacity:'+limit(k,1000)+';transform:translate('+(x*(1-k))+'px,'+(y*(1-k))+'px);')
 const shade=(start=665,mid=1120)=>rect(0,0,W,H,'linear-gradient(180deg,transparent '+start+'px,rgba(11,13,18,.54) '+mid+'px,rgba(8,11,15,.69) 1510px,rgba(10,12,16,.33))')
 function host(){
  if(!sp)return photo('书桌',0,0,W,H,1.06)+rect(0,0,W,H,'#11141f51',0,'backdrop-filter:blur(7px);')
  const z=clamp(u*Math.max(1,raw/2.15))
  const push=p.push?1.25*p.push*(z*z*(3-2*z)):0
  const q=R.presenterFrame(sp,(p.zoom||1.25)+push)
  const src=esc(sp.src)
  const bleed=q.fill?'<img alt="" src="'+src+'" style="position:absolute;top:-48px;left:-48px;width:1176px;height:2016px;object-fit:cover;filter:blur(27px) brightness(.68)">':''
  const mask=q.fill?(q.w<1079.9?'-webkit-mask-image:linear-gradient(#000 86%,transparent),linear-gradient(90deg,transparent,#000 4%,#000 96%,transparent);-webkit-mask-composite:source-in;':'mask-image:linear-gradient(#000 84%,transparent);'):''
  const style='position:absolute;max-width:none;left:'+q.x+'px;top:'+q.y+'px;width:'+q.w+'px;height:'+q.h+'px;filter:brightness('+(sp.bright||1)+');'+mask
  const pic=sp.movie?'<canvas data-movie="'+esc(sp.movie)+'" data-frame="'+Math.round(((sp.offset||0)+u*raw)*30)+'" style="'+style+'"></canvas>':'<img alt="" src="'+src+'" style="'+style+'">'
  return bleed+pic
 }
 // Use label and figure in the same visual column and keep every animation inside the phone-safe area.
 const txt=(s,x,y,w,size,col=white,align='left',bold=800,css=shadow)=>text(s,x,y,w,size,col,align,bold,css)
 const mid=(s,x,y,w,sz,col=white,bold=800,css=shadow)=>txt(s,x,y,w,sz,col,'center',bold,css)
 const lead=env.lead??p.title
 const tag=(s,x,y,w=835,col=white)=>!s?'':rect(x,y+15,7,43,accent,1)+txt(s,x+24,y,w-24,52,col,'left',670)
 const rule=(x,y,w,k,clr=accent)=>svg(path('M'+x+' '+y+' q'+w*.34+' -20 '+w+' -5',clr,9,k)+
   path('M'+(x+w*.18)+' '+(y+10)+' q'+w*.31+' -12 '+w*.71+' -6',clr,3,clamp(k*2-1)))
 const part=(s,x,y,w,h,k=1)=>E(x,y,w,h,s,'overflow:hidden;clip-path:inset(0 '+(100*(1-k))+'% 0 0);')
 const plain=(s,x,y,w,size,col=ink,align='left',weight=760)=>txt(s,x,y,w,size,col,align,weight,'')
 const resultRow=(caption,value,k=g)=>level(rect(81,1280,849,2,'#ffffff66')+
   txt(caption,80,1311,408,54,white,'left',650)+txt(value,490,1287,444,85,accent,'right',830),k,15)
 const clip=(v,y,h,shift=0,opts={})=>E(0,y,W,h,photo(v,0,0,W,h,v?.clip?1:1+.04*Math.max(0,u-shift),false,{start:shift,...opts}),'overflow:hidden;background:#14181c')
 const frame=env.transparent?'':host()
 if(R.catalog[p.scene]?.composition)return R.drawComposition(id,e,frame)
 if(R.catalog[p.scene]?.desk)return R.drawDesk(id,e,frame)
 if(['cut','receipt','inset','label','interval'].includes(id))return R.drawStory(id,e,frame)
 const capShade=rect(0,935,W,985,'linear-gradient(transparent,#080b0e10 23%,#0a0d127d 64%,#06080a53)')
 let base=id==='pause'?capShade:p.spoken?rect(0,0,W,H,'linear-gradient(transparent 35%,#0e111831 47%,#0b0e168c 59%,#0b0e1697 72%,#0a0c1165)'):shade(),out=''
 switch(id){
 case 'pause':break
 case 'question': case 'verdict':{
  const end=id==='verdict'
  const tw=Math.min(857,[...a].length*109)
  const line1=lead?txt(lead,73,1004,847,73,white,'left',740):''
  const line2=txt(a,67,1106,872,113,accent,'left',900)
  const k=land(p.spoken?one:Math.min(.44,one+.12))
  out=level(line1,intro,24)+level(line2,k,38)+rule(80,1277,tw,g)
  if(end){const fade=clamp((1-u)*raw/.28);out=level(out,fade,-17);base=level(base,fade)+level(capShade,1-fade)}
  break
 }
 case 'figure':{
  out=level(tag(lead,85,996),intro,18)+level(txt(a,68,1057,865,186,accent,'left',870),f,34)+
    level(b===p.title||p.spoken&&p.title.includes(b)?'':txt(b,85,1302,810,48,dim,'left',670),g,10)
  break
 }
 case 'contrast':{
  const slash=svg(path('M478 1189l84 0 M478 1219l84 0',accent,11,g)+path('M550 1142L489 1267',accent,11,g))
  out=level(tag(lead,79,1005),intro,14)+level(mid(a,51,1144,392,85),f,32)+
    level(slash+mid(b,598,1144,360,85,accent),g,27)
  break
 }
 case 'metrics':{
  // A quoted pair has two onsets and no inferred difference or total.
  if(p.scene==='rv-numberpair'){
   const column=([label,value],x,k,color)=>level(txt(label,x,1040,393,46,dim,'left',650)+
    txt(value,x-2,1104,402,94,color,'left',820),k,18)
   out=level(tag(lead,79,935),intro,16)+column(r[0],79,f,white)+
    level(rect(506,1044,2,176,'#ffffff55'),g)+column(r[1],546,g,accent)
   break
  }
  const gross=p.scene==='rv-gross',debt=p.scene==='rv-debt'
  const terms=debt?['总资产','总负债']:gross?['营业收入','营业成本']:['净利润','经营现金流']
  const amount=(label,value,x,k)=>level(txt(label,x,1002,382,50,dim,'left',670)+
    txt(N(value)+unit,x-2,1060,402,98,white,'left',820),k,22)
  const done=answer()
  const ruleY=1234
  out=amount(terms[0],a,75,f)+amount(terms[1],b,527,g)+
   level(rect(77,ruleY,838*done,3,accent)+txt(result[0],76,1284,459,48,dim)+
    txt(result[1],539,1260,382,83,accent,'right',850),done,13)
  break
 }
 case 'change': case 'rate':{
  const suffix=id==='rate'?'%':unit
  const num=(label,x,value,active,k)=>level(txt(label,x,1027,371,43,active?accent:dim,'left',650)+
    txt(N(value)+suffix,x-3,1082,377,122,active?accent:white,'left',850),k,16)
  const arrow=svg(path('M469 1168 H552 m-31 -27 l31 27 -31 27',white,8,g))
  out=level(tag(p.title,79,930),intro,20)+num(a,81,b,false,f)+level(arrow,g)+num(c,582,d,true,g)+
    resultRow(result[0],result[1],answer(.32))
  break
 }
 case 'cash':{
  // An adding-machine tape, not a floating application card.
  const slip=svg('<path d="M72 946 H932 V1398 '+'l-10 10 -10 -10 '.repeat(43)+'Z" fill="'+paper+'"/>')
  const receipt=(s,val,y,k)=>level(plain(s,114,y,281,49,ink,'left',630)+plain(val,401,y-13,478,68,ink,'right'),k,18)
  out=level(slip+plain(p.title,114,968,753,45,'#625b48')+receipt(a,'+'+N(b)+unit,1045,f)+receipt(c,'−'+N(d)+unit,1137,g)+
    svg(path('M112 1232H890','#6e6653',2,1,'10 9'))+
    level(plain(result[0],114,1280,270,50)+rect(440,1333,449,24,accent)+plain(result[1],381,1256,503,82,ink,'right',870),answer(),19),intro,90)
  break
 }
 case 'term':{
  const max=Math.max(1,b,d)
  const mark=(s,n,y,color,k)=>{
   const x=110+778*n/max
   const x0=cap(x-210,79,518)
   return level(mid(s+' · '+N(n)+'天',x0,y,414,50,color,760)+line(110,y+90,892,y+90,'#ffffff60',5)+
      line(110,y+90,x,y+90,color,8,k)+dot(x,y+90,color,14),k,8)
  }
  out=level(tag(p.title,77,942),intro,15)+mark(a,b,1021,white,f)+mark(c,d,1145,accent,g)+resultRow(result[0],b===d?'0天':'相隔 '+result[1],answer())
  break
 }
 case 'unit':{
  const amount=(s,n,x,k)=>level(mid(s,x,1075,347,45,dim,660)+mid(N(n)+unit,x,1134,347,95),k,19)
  out=level(tag(p.title,78,958),intro,15)+amount('单价',a,76,f)+level(mid('−',430,1119,145,104,accent),g)+
   amount('变动成本',b,577,g)+resultRow(result[0],result[1],answer())
  break
 }
 case 'volume':{
  const val1=b-v,val2=d-v,max=Math.max(.0001,Math.abs(val1),Math.abs(val2))
  const rail=(label,num,y,col,k,den=max)=>level(txt(label,79,y,222,46)+' '+rect(309,y+21,344,22,'#f6eeed44',5)+
      rect(309,y+21,344*k*Math.abs(num)/den,22,num<0?'#ff977a':col,5)+txt(N(num)+unit,662,y-16,265,68,col,'right',820),k,12)
  if(p.reads){
   const cost=land(p.reads[2]),k=answer(.28)
   const start=tag('售价',76,946)+rail(a,b,1057,white,f,Math.max(b,d))+rail(c,d,1166,accent,g,Math.max(b,d))
   const done=tag(p.title+'  ·  成本 '+N(v)+unit,76,946)+
    rail(a,val1,1057,white,1)+rail(c,val2,1166,accent,1)
   out=level(start,(1-cost)*intro,-13)+level(done,cost,15)+resultRow(result[0],result[1],k)
  }else out=level(tag(p.title,76,946),intro,17)+rail(a,val1,1057,white,f)+rail(c,val2,1166,accent,g)+resultRow(result[0],result[1],answer(.32))
  break
 }
 case 'share':{
  const label=p.reads?N(d)+unit+' 中':N(b)+unit+' / '+N(d)+unit
  const bars=Array.from({length:30},(_,i)=>rect(80+28*i,1298,21,68,'#ffffff56',3)+rect(80+28*i,1298,21*clamp(30*b/d*g-i),68,accent,3)).join('')
  out=level(tag(p.title,79,968),intro,16)+level(txt(label,80,1068,470,56),f,27)+
    level(txt(p.reads?'其中 '+N(b)+unit:c,80,1146,407,43,dim,'left',630),p.reads?g:f,27)+
    level(txt(result[1],484,1046,443,121,accent,'right',860),p.reads?answer():g,18)+level(bars,p.reads?g:f,9)
  break
 }
 case 'route':{
  const from=(x,label,k)=>level(mid(label,x,1155,246,63,white,800)+rect(x+27,1255,192*k,6,accent),k,22)
  const link=(x,s,k)=>level(mid(s,x-63,1084,226,40,accent,680)+svg(path('M'+x+' 1198 h95 m-23 -23 l23 23 -23 23',accent,7,k)),k,0,15)
  out=level(tag(p.title,80,956),intro,19)+from(50,a,intro)+link(292,b,f)+from(386,c,f)+link(626,d,g)+from(720,v,g)
  break
 }
 case 'window': case 'pair': case 'reveal':{
  const returning=id==='reveal',second=id==='pair'&&u>=two
  const enter=returning?f*(1-g):intro
  const y=returning?1914-959*enter:955
  base=capShade
  if(enter>0){
   const header=id==='pair'?p.title+'   /   '+(second?d:b):p.title
   const frame=clip(second?c:a,y,H-y,second?two:0)
   const flag=header?rect(0,y,W,255,'linear-gradient(#07111ac9,transparent)')+level(tag(header,74,y+33),second?slide(two):intro,18):''
   out=frame+rect(0,y,W,6,accent)+flag+capShade
   if(id==='pair'&&second)out+=level(rect(0,y,W,5,'#fff'),1-slide(two,.18))
  }
  break
 }
 case 'record':{
  const y=981
  const pan=land((one+two)/2,Math.max(.39,(two-one)*raw*.65))
  const width=861*(1+pan*(cap(.865/(d-c),1,2.65)-1))
  const left=cap(430.5-width*(c+d)/2,861-width,0),x=left+width*c
  const doc=E(78,y+77,861,331,photo(a,left,0,width,331,1,false,{scroll:b,docY:152})+
    rect(x,147,(d-c)*width*g,28,accent+'bb',0,'mix-blend-mode:multiply;')+rect(x,175,(d-c)*width*g,4,'#d2603b'),
   'overflow:hidden;background:#f6f4ef;box-shadow:0 16px 40px #0004;')
  out=level(tag(p.title,83,y-16),intro,15)+level(doc,f,45)
  break
 }
 default:throw Error('未实现的真人镜头 '+id)
 }
 if(env.ctx?.program&&out&&!['window','pair','reveal'].includes(id)){
  const scale=['question','verdict','contrast','route','figure','metrics'].includes(id) ? .92 : .84
  out=E(0,0,W,H,out,'transform-origin:50% 835px;transform:translateY(-38px) scale('+scale+');')
 }
 return frame+(env.transparent?'':base)+out
}
// Financial short inserts. A clean on-location cut, a hand-held print, a parcel annotation
// and two ways to unpack a date gap. Everything is sampled from the edit clock.
R.drawStory=(id,e,frame)=>{
 const {p,env,r,u,E,text,rect,photo,esc,one,two,ease,clamp,result}=e
 const duration=env.ctx?.d||R.catalog[p.scene].seconds,sec=u*duration
 const [asset,b,c,d,v,a,angle]=r[0]||[]
 const ink='#222824',lead='#393d35',red='#b03420',cream='#fff9e9'
 const pop=(at,len=.35)=>ease((sec-at*duration)/len)
 const inTime=(at,len=.35)=>pop(Math.max(0,at-len*.62/duration),len)
 const wrap=(s,css)=>E(0,0,W,H,s,css)
 const fade=(n,s,y=0,x=0)=>n<=.00001?'':n>=.99999?s:wrap(s,'opacity:'+n+';transform:translate('+(1-n)*x+'px,'+(1-n)*y+'px);')
 const letter=(s,x,y,w,size,col=ink,align='left',weight=740,css='')=>text(s,x,y,w,size,col,align,weight,css)
 const numeral=(s,x,y,w,h,col=ink,align='left',weight=710,css='')=>letter(s,x,y,w,h,col,align,weight,'font-family:Mont,Arial,sans-serif;letter-spacing:-.035em;'+css)
 const capShade=rect(0,1060,W,860,'linear-gradient(180deg,transparent,#080a0d05 20%,#05070673 59%,#11100c36)')
 const trans=(s,k,base,skew=0,origin='47% 74%')=>wrap(s,'opacity:'+Math.min(1,k*1.65)+';transform-origin:'+origin+';transform:perspective(2700px) translateY('+(1-k)*162+'px) rotateX('+(1-k)*-18+'deg) rotateZ('+(base+skew*(1-k))+'deg) scale('+(1-(1-k)*.06)+');')
 const stage=(body,mode=id)=>'<div class="rv-story rv-story-'+mode+'" style="position:absolute;inset:0;overflow:hidden">'+body+'</div>'
 const matte='linear-gradient(173deg,rgba(255,255,255,.3),#fff1 30%,rgba(78,51,20,.065) 90%),linear-gradient(100deg,#f6f0e1,#fffdf4 48%,#f3efdf 90%,#fffbef)'
 const pulp=(w,h)=>rect(0,0,w,h,'repeating-linear-gradient(93deg,#58421d06 0 1px,transparent 1px 5px),repeating-linear-gradient(179deg,#16120f05 0 1px,transparent 2px 4px)',0,'pointer-events:none;')
 const shell=(x,y,w,h,s,css='')=>E(x,y,w,h,s+pulp(w,h),'background:'+matte+';box-shadow:inset 0 0 0 1px #fdf3db;'+css)
 const film=(item,at=0,t=0)=>{
  const soft=item?.fit==='contain'?wrap(photo({...item,fit:'cover'},-70,-70,W+140,H+140,1,false,{start:at}),'filter:blur(34px) brightness(.53);'):''
  return soft+photo(item,0,0,W,H,item?.clip||item?.fit==='contain'?1:1+.052*t,false,{start:at})
 }
 const stock=s=>wrap(s,'filter:saturate(.91) contrast(1.035);')
 const quiet=rect(0,0,W,H,'radial-gradient(ellipse 80% 77% at 50% 37%,transparent 38%,#1d110822 79%,#0c0a072e)')
 const clean=env.transparent?'':frame
 // One continuous reel. Only the aperture, crop, and paper edge change during the push.
 // The source time is always measured from the same in point, including after the reveal.
 const printToFull=(asset,enter,arrive)=>{
  const full=stock(film(asset,0,0))+quiet+capShade
  if(!env.speaker||u>=arrive)return env.transparent?'':full
  const travel=Math.max(.001,Math.min(.52,(arrive-enter)*duration*.41))
  const t=clamp(1+(u-arrive)*duration/travel)
  const g=t*t*t*(10+t*(6*t-15)),small=1-g
  const k=pop(enter,Math.min(.34,(arrive-enter)*duration*.34))
  const w=838+242*g,h=485+1435*g,x=90*small,y=946*small
  // Dissolve the white edge before it reaches the subtitle line.
  const edge=15*small**14,iw=w-edge*2,ih=h-edge*2
  const obj=typeof asset==='string'?{image:asset}:asset
  const slot={...obj,x:.5*small+(obj.x??.5)*g,y:.64*small+(obj.y??.5)*g,zoom:1+((obj.zoom??1)-1)*g}
  const fill=slot.fit==='contain'?E(0,0,w,h,photo({...slot,fit:'cover'},-70,-70,w+140,h+140,1),'overflow:hidden;filter:blur(32px) brightness(.53);'):''
  const body=fill+photo(slot,edge,edge,iw,ih,1,false,{start:0})
  const glaze=rect(edge,edge,iw,ih,'linear-gradient(155deg,#fffbef0f,transparent 49%,#6c402009)',0,'opacity:'+small+';box-shadow:inset 0 1px 3px #3023173b;')
  const plate=E(x,y,w,h,body+glaze,'background:'+matte+';overflow:hidden;border-radius:'+(3*small)+'px;box-shadow:0 25px 42px -12px #14080380,0 5px 8px #20190854;filter:saturate(.91) contrast(1.035);')
  return (env.transparent?'':clean+fade(small,capShade))+trans(plate,k,(-3.15+1.25*pop(enter,1.9))*small,3.8*small)+
   (env.transparent?'':fade(g,quiet+capShade))
 }
 if(id==='cut'){
  const stop=R.focusCuts(p,env.ctx)
  if(env.speaker&&u<stop[0])return stage(env.transparent?'':clean+capShade,'lead')
  if(env.speaker&&u>=stop.at(-1)&&stop.at(-1)<1)return stage(env.transparent?'':clean+capShade,'return')
  const idx=cap(stop.findLastIndex(x=>x<=u),0,r.length-1)
  const media=r[idx][0],at=stop[idx]
  const t=clamp((u-at)/(stop[idx+1]-at))
  const live=env.ctx?.program&&env.speaker&&p.avatar!==false?env.pip?.(858,278,236)||'':''
  return stage(env.transparent?'':stock(film(media,at,t))+quiet+capShade+live)
 }
 if(id==='inset'){
  if(p.expand)return stage(printToFull(asset,Math.max(0,one-.21/duration),two))
  if(!env.speaker)return stage(env.transparent?'':film(asset,0,u)+capShade,'cut')
  const k=inTime(one,.39)*(1-pop(two,.33)),w=838,h=env.ctx?.program?352:485
  const start=Math.max(0,one-.23/duration)
  const window=photo(asset,15,15,w-30,h-30,asset?.clip?1:1+.045*u,false,{start})
  const photoCard=shell(90,env.ctx?.program?895:946,w,h,window+rect(15,15,w-30,h-30,'linear-gradient(155deg,#fffbef0f,transparent 49%,#6c402009)',0,'box-shadow:inset 0 1px 3px #3023173b;'),'border-radius:3px;box-shadow:0 25px 42px -12px #14080380,0 5px 8px #20190854;')
  return stage(clean+(env.transparent?'':capShade)+trans(photoCard,k,-3.1+1.15*pop(one,duration*.7),3.85))
 }
 if(id==='label'){
  const sw=a*W,sh=sw*.455
  const paperX=d*W,paperY=v*H,rise=inTime(one,.28),seal=inTime(two,.235)
  const stripes=(width,height)=>{let x=0,bar=''
   for(let i=0;x<width-10;i++){
    const w=[2,4,3,6,1,4,2,1,5,3,2,8,2,3,1,4,2][i%17]
    bar+=rect(x,0,w,height,ink)
    x+=w+[2,3,6,3,2,2,4][i%7]
   }
   return bar
  }
  const etch=rect(34,31,520,3,ink)+rect(34,222,520,2,ink)+rect(34,54,9,141,ink)
  const label=letter(b,60,48,226,72,ink,'left',870,'letter-spacing:2px;')+
    E(64,157,207,37,stripes(207,37),'opacity:.83;')
  const emblem=E(300,57,269,129,letter(c,5,6,259,71,red,'center',900,'letter-spacing:.6px;')+
    rect(6,7,257,114,'transparent',9,'box-shadow:inset 0 0 0 4px '+red+';'),
    'transform:rotate(-8deg) scale('+(1+.46*(1-seal))+');opacity:'+seal+';box-shadow:inset 0 0 0 6px '+red+';border-radius:11px;background:#f8eedaee;mix-blend-mode:multiply;')
  const stamp=E(0,0,590,268,etch+label+emblem+pulp(590,268),
    'background:linear-gradient(106deg,#efe2ca 5%,#fff4de 19%,#f8ecd3 69%,#f9eed7 100%);box-shadow:0 2px 3px #2715054d,inset 0 -3px 5px #be9a7055;')
  const sticker=E(paperX,paperY,sw,sh,E(0,0,590,268,stamp,'transform:scale('+sw/590+');transform-origin:0 0;'),
    'transform-origin:0 50%;opacity:'+Math.min(1,rise*1.7)+';transform:perspective(2300px) rotateY(-10deg) rotateZ('+angle+'deg) skewX('+(angle*.94)+'deg) translateY('+(1-rise)*-12+'px);clip-path:inset(0 '+(100-100*rise)+'% 0 0);filter:blur(.6px);')
  const plate=p.expand?printToFull(asset,0,Math.max(0,one-.15/duration)):env.transparent?'':stock(film(asset,0,0))+quiet+capShade
  return stage(plate+sticker)
 }
 if(id==='receipt'){
  const diff=Math.abs(d-b),arrive=inTime(one,.44),right=pop(two,.21)
  const finish=pop(R.resultTime(p,env.ctx),.31),end=clamp((duration-sec)/.26)
  const k=Math.min(arrive,end)
  const w=846,h=448
  const X=91,Y=954
  const light='#898276'
  const line=(x,y,l,weight=2)=>rect(x,y,l,weight,ink)
  const perforation=(x)=>E(x,0,40,h,'','background:radial-gradient(circle at 20px 22px,#56493255 7.5px,#fff4dc 8px,transparent 9px);background-size:40px 41px;')
  const head=letter(p.title,62,23,441,48,ink,'left',820,'letter-spacing:4px;')+
    letter('同日起算',490,35,290,32,lead,'right',620,'letter-spacing:3px;')+line(63,103,720,3)
  function date(x,title,n,t){
   const size=n<100?98:n<1000?78:60
   const nw=n<10?68:n<100?119:n<1000?135:145
   const value=numeral(String(n),x+35,194+Math.round(.77*(98-size)),nw,size,ink,'center',725)+
    letter('第',x,249,34,31,ink,'left',580)+letter('天',x+nw+40,249,34,31,ink,'left',580)
   return fade(t,letter(title,x,129,202,43,ink,'left',735)+value,8)
  }
  const dash=E(62,360,720,1,'','border-top:2px dashed #746b5eaa;')
  const stroke=wrap('<svg width="846" height="448" viewBox="0 0 846 448"><path d="M585 151 C 801 57, 853 307, 688 338 C 508 369, 497 165, 678 133 C 731 123, 756 132, 782 153" fill="none" stroke="'+red+'" stroke-width="6.2" stroke-opacity=".93" stroke-linecap="round" pathLength="1" stroke-dasharray="1" stroke-dashoffset="'+(1-finish)+'"/></svg>','pointer-events:none;')
  const size=diff<100?109:diff<1000?89:70
  const answer=letter('相隔',544,139,207,40,red,'center',720)+
   numeral(String(diff),553,187+Math.round(.77*(109-size)),166,size,red,'center',815)+letter('天',722,244,39,34,red,'left',770)
  const sheet=perforation(3)+perforation(802)+head+date(70,asset,b,1)+
    line(287,128,2,201)+date(310,c,d,right)+line(524,128,2,201)+
    fade(finish,answer,7)+stroke+dash+
    letter(b===d?'同日到期':b<d?asset+'在先':c+'在先',64,373,468,32,lead,'left',590,'letter-spacing:4px;opacity:'+finish+';')+
    rect(607,395,174,4,light)
  const paper=shell(X,Y,w,h,sheet,'border-radius:2px;box-shadow:0 24px 52px -5px #130b056e,0 4px 9px #372a1a66;')
  return stage(clean+(env.transparent?'':capShade)+trans(paper,k,-2.4,3))
 }
 if(id==='interval'){
  const last=R.resultTime(p,env.ctx)
  const stageAt=u<two?0:u<last?1:2
  const when=[one,two,last][stageAt],entry=pop(when,.29)
  const diff=Math.abs(c-v)
  const n=[c,v,diff][stageAt],number=String(n)
  const size=number.length>3?262:number.length>2?310:390
  const width=number.length>3?622:number.length>2?564:number.length>1?452:239
  const left=(887-width)/2
  const title=stageAt===0?b:stageAt===1?d:diff?'中间相隔':'同日到期'
  const grad=rect(0,0,W,H,'linear-gradient(180deg,#0a090909,#0d0d0b0f 18%,#090b09ba 54%,#03090bad 77%,#100c0a9b)')
  const material=env.transparent?'':stock(film(asset,0,u))+grad
  const tint=stageAt===2?'#ffe29a':cream
  const tag=letter(title,76,529,851,62,cream,'center',650,'letter-spacing:5px;')
  const val=E(left,568,width,504,esc(number),'display:flex;align-items:center;justify-content:center;font-family:Times New Roman,Times,serif;letter-spacing:-.042em;font-variant-numeric:lining-nums;font-size:'+size+'px;color:'+tint+';font-weight:400;text-shadow:0 2px 19px #1c0e0028;')+
    (stageAt===2?'':letter('第',left-95,856,90,70,tint,'center',630))+letter('天',left+width+12,856,90,70,tint,'center',630)
  const l=Math.min(c,v),h=Math.max(c,v)
  const leftLabel=letter((c<=v?b:d)+' · 第 '+l+' 天',109,1171,372,42,cream,'left',650)
  const rightLabel=letter((c<=v?d:b)+' · 第 '+h+' 天',501,1171,371,42,cream,'right',650)
  const eye=rect(114,1128,756,2,'#fff7e57a')
  const bar=rect(115,1126,754*pop(two,.39),6,'#ffe292',3)+rect(111,1111,8,38,cream)+rect(865,1111,8,38,'#ffe292')
  const line=fade(pop(two),eye+bar+leftLabel+rightLabel,9)
  const phrase=fade(entry,tag+val,25)
  return stage(material+phrase+line)
 }
 throw Error('未知实拍镜头 '+id)
}
// One presenter track, three distinct ways to show an insert. The caption is the only
// editorial line on these shots. A title is a fallback when subtitles are turned off.
R.drawDuo=(id,e)=>{
 const {p,env,u,E,text,rect,esc,clamp,photo}=e
 const sp=p.avatar===false?null:env.speaker
 const dur=env.ctx?.d||R.catalog[p.scene].seconds
 const edges=id==='reel'?R.focusCuts(p,env.ctx):[0,1]
 const back=!!(id==='reel'&&sp&&edges.at(-1)<1&&u>=edges.at(-1))
 const i=cap(edges.findLastIndex(k=>k<=u),0,p.data.length-1),item=p.data[i][0]
 const cut=edges[i],at=clamp((u-cut)/(edges[i+1]-cut))
 const intended=p.layout||(id==='orbit'?'corner':'lower')
 const entry=p.presentAt?clamp((u-p.presentAt)*dur/.38):1
 const progress=entry*entry*(3-2*entry)
 const matte=sp?.mask||(sp?.masks?.length?sp.masks[Math.round(((sp.offset||0)+u*dur)*30)%sp.masks.length]:null)
 const mode=back?'return':!sp||!progress?'clean':intended==='front'&&!matte?'lower':intended
 const ink=({blue:'#cae8ff',jade:'#d2f3e6',gold:'#ffe7bb'})[p.theme]||'#ffe7bb'
 const still=!item?.clip
 const take=(v,y,h,z=1)=>E(0,y,W,h,photo(v,0,0,W,h,z,false,{start:cut}),'overflow:hidden;')
 const film=(y,h)=>take(item,y,h,still?1+.037*at:1)
 const soft=()=>E(-55,-55,W+110,H+110,photo(typeof item==='string'?item:{...item,fit:'cover'},0,0,W+110,H+110,1,false,{start:cut}),
    'overflow:hidden;filter:blur(38px) brightness(.41) saturate(.83);')
 const dim=rect(0,0,W,H,'linear-gradient(180deg,#07070a1a,transparent 37%,#06070d24 55%,#090a0e88 88%,#08090eb5)')
 function head(x,y,w,h,circle){
  const fh=sp.fh||sp.h*.29
  const scale=Math.max(w/sp.w,h/sp.h,(circle?.49:.41)*h/fh)
  const width=sp.w*scale,height=sp.h*scale
  const left=cap(w*.5-sp.cx*scale,w-width,0),t=cap(h*(circle?.484:.44)-sp.cy*scale,h-height,0)
  const thick=circle?4:4.5
  return E(x,y,w,h,pic(left,t,width,height),'overflow:hidden;border-radius:'+(circle?'50%':'38px')+
   ';box-shadow:0 0 0 '+thick+'px '+ink+',0 8px 32px #06070c77;')
 }
 function pic(x,y,w,h,css=''){
  const style='position:absolute;max-width:none;left:'+x+'px;top:'+y+'px;width:'+w+'px;height:'+h+'px;filter:brightness('+(sp.bright||1)+');'+css
  return sp.movie?'<canvas data-movie="'+esc(sp.movie)+'" data-frame="'+Math.round(((sp.offset||0)+u*dur)*30)+'" style="'+style+'"></canvas>':
   '<img alt="" src="'+esc(sp.src)+'" style="'+style+'">'
 }
 function captionOff(y){
  if(env.captions!==false||!p.title)return ''
  return text(p.title,76,y,928,64,'#fffefa','center',770,'text-shadow:0 3px 16px #000d;')
 }
 let out=''
 if(mode==='return'){
  const q=R.presenterFrame(sp,p.zoom)
  out=(q.fill?pic(-32,-48,1144,2016,'filter:blur(26px) brightness(.65);'):'')+pic(q.x,q.y,q.w,q.h,q.fill?'mask-image:linear-gradient(#000 84%,transparent);':'')+
   rect(0,1210,W,H-1210,'linear-gradient(transparent,#04060b66 55%,#0001)')
 }else if(mode==='clean'){
  out=(item?.fit==='contain'?soft()+dim:'')+film(0,H)+rect(0,1120,W,H-1120,'linear-gradient(transparent,#0204097d 52%,#05050644)')+captionOff(1430)
 }else if(mode==='corner'){
  // With no underlying bars, the eye can follow movement over the full height of the phone.
  out=(item?.fit==='contain'?soft()+dim:'')+film(0,H)+rect(0,1035,W,885,'linear-gradient(transparent,#090b0e88 55%,#05070655)')+
   head(68,169,248,248,true)+captionOff(1351)
 }else if(mode==='front'){
  // Keep the filmed hands above the speaker's eyeline and retain the live presenter silhouette.
  const faceH=sp.fh||sp.h*.3
  const scale=cap(355/faceH,.61,1.08),w=sp.w*scale,h=sp.h*scale
  const x=cap(540-sp.cx*scale,Math.min(0,W-w),Math.max(W-w,0)),y=Math.max(H-h+12,1110-sp.cy*scale)
  const mask='mask-image:url(&quot;'+esc(matte)+'&quot;);mask-size:100% 100%;mask-repeat:no-repeat;'
  const preload='<img alt="" style="position:absolute;width:1px;height:1px;opacity:0" src="'+esc(matte)+'">'
  const layer=preload+E(x,y,w,h,pic(0,0,w,h,mask),'mask-image:linear-gradient(90deg,transparent,#000 9%,#000 91%,transparent);')
  const dh=H-(H-1130)*progress
  out=soft()+dim+E(0,0,W,dh,film(0,dh),'mask-image:linear-gradient(#000 '+(62+25*(1-progress))+'%,transparent 100%);')+
   E(0,0,W,H,rect(0,640,W,1280,'linear-gradient(transparent,#0a0b1022 35%,#080b1177 70%,#06080a93)')+
   E(0,0,W,H,pic(-15,y-6,1110,h+12,'filter:blur(35px) brightness(.52) saturate(.76);'),'opacity:.56;mask-image:linear-gradient(transparent 53%,#000 81%);')+layer+
   rect(0,1350,W,570,'linear-gradient(transparent,#090b0e92 62%,#090b0eaa)'),'opacity:'+Math.min(1,progress*1.45)+';transform:translateY('+(1-progress)*80+'px);')+captionOff(1440)
 }else{
  // Three aligned beats for horizontal footage, a short subtitle and a shoulder-level portrait.
  out=soft()+dim+film(0,1072)+rect(0,1072,W,590,'linear-gradient(#06070a8c,transparent)')+
   head(348,1242,384,426,false)+captionOff(1113)
 }
 if(env.transparent)out=''
 return '<div class="rv-duo '+mode+'" style="position:absolute;inset:0;overflow:hidden">'+out+'</div>'
}
})(globalThis.Reels)
