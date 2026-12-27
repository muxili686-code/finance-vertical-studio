// The F compositions share one 9:16 canvas. Captions occupy y=1158..1248.
// The lower comparison rail lives in the same coordinates even across hard cuts.
(function(R){
'use strict'
const {fmt:N,signed:S,sum}=R
const W=1080,H=1920
const list=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('')
const sans="font-feature-settings:'tnum';"
const sh='box-shadow:0 20px 68px #03091266;'
const border='box-shadow:inset 0 0 0 2px #e7edf340;'
const glow='text-shadow:0 2px 15px #010806b8;'
const hex=(c,a)=>c+Math.round(255*Math.max(0,Math.min(1,a))).toString(16).padStart(2,'0')
const mono=(n)=>String(n).padStart(2,'0')
const comma=n=>Math.round(n*1e6)/1e6
const fold=(a,b,k)=>a+(b-a)*k
const column=[68,245,469,701],cell=[163,213,222,273]
const positive='#8fc7ff',negative='#ffad7a'
const sheet='#f4f2e9',navy='#122637'
R.drawFocus=(id,e)=>{
 const {env,p,u,r,a,b,c,n,unit,result,gold,jade,dark,mid,brick,ink,muted,white,hair,
  part,first,last,after,intro,one,two,fx,clamp,ease,E,text,svg,path,rect,line,dot,photo,show,esc}=e
 const dur=env.ctx?.d??R.catalog[p.scene].seconds
 const seconds=u*dur
 const sp=env.speaker
 const C=(s,x,y,w,px=53,color=white,bold=730,css='')=>text(s,x,y,w,px,color,'center',bold,css)
 const L=(s,x,y,w,px=53,color=white,bold=730,css='')=>text(s,x,y,w,px,color,'left',bold,css)
 const T=(s,x,y,w,px=53,color=white,bold=730)=>text(s,x,y,w,px,color,'right',bold)
 const tint=(s,k)=>k<=0?'':k>=1?s:E(0,0,W,H,s,'opacity:'+k+';')
 const full=(fill,more='')=>rect(0,0,W,H,fill,0,more)
 const tones=[gold,jade,'#8ab5fd','#ef9678','#d4a5ec']
 const surface=full('radial-gradient(ellipse 110% 52% at 66% 31%,'+mid+' 0%,'+dark+' 56%,#080f16 99%)')+
   full('radial-gradient(circle,#eaf6fe25 1.3px,transparent 1.9px)','background-size:17px 17px;opacity:.6;')+
   full('linear-gradient(165deg,transparent 28%,#050b1466 61%,#040a12e8 95%)')
 const shade=full('linear-gradient(180deg,#02070f52,transparent 23%,transparent 46%,#030b1378 59%,#050b11bc 73%,#050c15ef 100%)')
 const hairline=(x,y,w,color=hair)=>rect(x,y,w,2,color)
 const mat=(v,x,y,w,h,o={})=>{
  const {start=0,style='',pad='#0e1720',radius=0,zoom=1,contain=false,inside='',scroll,stop}=o
  return E(x,y,w,h,photo(v,0,0,w,h,zoom,contain,{start,scroll,stop})+inside,
   'overflow:hidden;background:'+pad+';border-radius:'+radius+'px;'+style)
 }
 const stillZoom=(v,k=u)=>v?.clip?1:1+.048*clamp(k)
 const fullPhoto=v=>mat(v,0,0,W,H,{zoom:stillZoom(v)})
 const soft=v=>mat(v,-50,-62,1180,2044,{style:'filter:blur(31px) saturate(.79) brightness(.44);'})
 // Keep the visible face in the frame for a 9:16 master, a round cut-out and a shoulder crop.
 const speaker=(x,y,w,h,kind='frame')=>{
  if(!sp)return ''
  const circle=kind==='round',small=circle||kind==='window',s=Math.max(w/sp.w,h/sp.h,
   (small?(circle?.52:.44):kind==='top'?.36:.24)*h/(sp.fh||sp.h*.226))*(small?1:Math.max(1,(p.zoom??1.25)/1.25))
  const left=Math.min(0,Math.max(w-sp.w*s,w*.5-sp.cx*s))
  const top=Math.min(0,Math.max(h-sp.h*s,h*(small?.45:kind==='top'?.42:.31)-sp.cy*s))
  const pic='<img alt="" src="'+esc(sp.src)+'" style="position:absolute;max-width:none;left:'+left+'px;top:'+top+'px;width:'+(sp.w*s)+'px;height:'+(sp.h*s)+'px;filter:brightness('+(sp.bright||1)+')">'
  const rad=circle?'50%':small?'34px':'0'
  return E(x,y,w,h,pic,'overflow:hidden;border-radius:'+rad+';'+(small?'box-shadow:0 0 0 5px #fffff2,0 12px 50px #02070c80;':''))
 }
 const bubble=(x=858,y=232,d=210)=>p.avatar===false?'':speaker(x-d/2,y-d/2,d,d,'round')
 const inset=(y=1290)=>p.avatar===false?'':speaker(391,y,298,304,'window')
 const head=(title=p.title,sub='',av=true)=>{
  const pip=av?bubble():'',max=pip?642:895
  return show((sub?L(sub,66,123,max,33,gold,610):rect(67,142,87,7,gold))+
   L(title,59,182,max,75,white,840),intro,12)+pip
 }
 const backdrop=(v=p.img)=>(sp?speaker(0,0,W,H):v?fullPhoto(v):surface)+shade
 const foot=(s,t='',v=1)=>show((s?C(s,80,1321,880,68,gold,810,glow):'')+
  (t?C(t,81,1444,877,44,white,590,glow):''),v,33)
 const stage=(v,o={})=>mat(v,0,o.y??386,W,o.h??705,{...o,zoom:o.zoom??stillZoom(v),inside:o.inside||''})
 const chartHead=()=>head(p.title,'单位  /  '+unit)
 let bg=surface,view=''
 const drawRow=(lineData,y,k,i=0,hot=true,h=109)=>{
  const [name,v1,v2]=lineData,values=[name,v1,v2,comma(v1+v2)]
  return rect(53,y,941,h,hot?hex(gold,.095):i%2?'#ffffff07':'transparent',8)+
   values.map((val,j)=>{
    const x=column[j],w=cell[j],col=!j?gold:j===3?white:val>0?positive:val<0?negative:muted
    return tint(C(j?S(val):val,x,y+h/2-(j===3?37:32),w,j===3?55:47,col,j===3?810:675,sans),Array.isArray(k)?k[j]:k)
   }).join('')
 }
 const ledger=(lineData,on)=>{
  const k=on?1:intro,name=on?1:first,values=on?1:[name,first,part(1,3),last]
  return tint(rect(51,1282,945,245,'#08111bee',21,'border:2px solid '+hex(gold,.55)+';'+sh)+
   ['期间',...p.axes].map((s,i)=>C(s,column[i],1301,cell[i],37,i===3?gold:muted,610)).join('')+
   hairline(76,1371,891)+drawRow(lineData,1380,values,0,true,132),k)
 }
 const cards=(values,both)=>{
  const focus=last
  return values.map(([label,amt],i)=>{
   const active=i?focus:1-focus
   const x=67+466*i,y=1285,w=434,col=i?jade:gold
   const k=both?1:fx(i?one+.062:one)
   const base=rect(0,0,w,264,'#0b1521ed',27,'border:2px solid '+hex(col,.65)+';'+sh)+
    tint(rect(0,0,w,264,'linear-gradient(116deg,'+col+','+col+'cb)',27),active)
   const fg=active>.57?ink:white
   const icon=svg(path(i?'M365 43 L321 87 M321 49 V87 H359':'M321 87 L365 43 M327 43 H365 V81',fg,7),w,264)
   const particles=list(6,j=>{
    const z=((seconds*.77+j/6)%1),dy=103*(i?1-z:z)
    return rect(294+12*j,20+dy,6,15,hex(fg,.3*Math.sin(z*Math.PI)*active),2)
   })
   return show(E(x,y,w,264,base+particles+icon+L(label,27,34,258,47,fg)+L(N(amt),22,100,280,94,fg,825)+
    T(unit,299,168,104,35,fg,670)),k,32)
  }).join('')
 }
 switch(id){
 case 'ledger':
  bg=backdrop()
  view=(!sp?head(p.title,'单位  /  '+unit,false):L(p.title,64,930,890,62,white,770,glow))+
    (sp?L('单位  /  '+unit,69,1037,856,38,gold):'')+ledger(r[0],p.hold)
  break
 case 'trend':{
  const hi=Math.max(0,...r.map(([,x,y])=>Math.max(0,x)+Math.max(0,y)))
  const lo=Math.min(0,...r.map(([,x,y])=>Math.min(0,x)+Math.min(0,y)))
  const sy=465/(hi-lo||1),zero=508+hi*sy,dx=795/n
  let bars='',dots='',pathData=''
  for(const [i,[date,x,y]] of r.entries()){
   const X=156+dx*(i+.5),k=part(i),bw=Math.min(77,dx*.68)
   const total=x+y
   const plotY=zero-total*sy
   pathData+=(i?' L':'M')+X+' '+plotY
   for(const [j,val] of [x,y].entries()){
    const rising=val>=0,off=j&&x*val>0?x:0,h=Math.abs(val)*sy*k
    bars+=rect(X-bw/2,zero-off*sy*k-(rising?h:0),bw,h,j?'#ed905c':'#427fc1',2)
   }
   if(n<8||i%2===0||i===n-1)bars+=C(date,X-dx/2,1002,dx,32,navy,620)
   dots+=tint(dot(X,plotY,sheet,11)+dot(X,plotY,navy,7),k)
  }
  view=chartHead()+rect(53,364,952,730,sheet,25,sh)+
   p.axes.map((s,i)=>dot(122+282*i,434,['#427fc1','#ed905c',navy][i],11)+L(s,147+282*i,407,212,36,navy)).join('')+
   list(5,i=>hairline(163,508+i*116.25,800,'#17355220'))+
   line(154,zero,960,zero,'#1735528a',3)+T('0',65,zero-21,73,30,navy)+bars+
   svg(path(pathData,navy,5,clamp((u-one+.02)/(two-one))))+dots+
   ledger(r.at(-1),p.hold)
  break
 }
 case 'matrix':{
  const height=640/n
  view=chartHead()+rect(51,343,945,754,'#0a121def',20,border)+
    ['期间',...p.axes].map((s,j)=>C(s,column[j],370,cell[j],37,j===3?gold:muted)).join('')+hairline(75,444,890)+
    r.map((row,i)=>show(drawRow(row,453+i*height,1,i,i===n-1,height-4),part(i),58)).join('')+
    ledger(r.at(-1),p.hold)
  break
 }
 case 'duet':
  bg=backdrop()
  view=(sp?L(p.title,59,985,905,65,white,740,glow):head(p.title,'',false))+cards(r,p.hold)
  break
 case 'share':{
  const total=sum(r.map(v=>v[1])),index=p.focus-1,selected=r[index]
  const start=-Math.PI*.5,px=376,py=716,rad=258
  let ang=start
  view=chartHead()+r.map(([key,amt],i)=>{
   const proportion=amt/total,theta=proportion*Math.PI*2
   const from=ang,to=from+theta,mid=(from+to)/2
   ang=to
   const radius=rad-(i!==index?12*last:0),len=theta*ease((u-.04)/Math.max(.01,two-.04))
   const shift=i===index?last*23:0
   const x=px+Math.cos(mid)*shift,y=py+Math.sin(mid)*shift
   const point=k=>(x+Math.cos(k)*radius)+' '+(y+Math.sin(k)*radius)
   const slice=len<=.000001?'':svg('<path d="M'+x+' '+y+' L'+point(from)+' A'+radius+' '+radius+' 0 '+(len>Math.PI?1:0)+' 1 '+point(from+Math.min(6.283184,len))+' Z" fill="'+tones[i]+'" stroke="'+dark+'" stroke-width="5"/>')
   const yy=py-n*67+i*134
   return tint(slice,i===index?1:1-.46*last)+show(dot(690,yy+32,tones[i],11)+L(key,719,yy,260,41,white)+
    L(N(amt),720,yy+50,257,43,tones[i]),part(i),19)
  }).join('')+
   dot(px,py,dark,123)+C('合计',px-102,py-64,204,35,muted)+C(N(total),px-108,py-15,216,58,white,820)+
   show(C(selected[0],80,1296,870,47,white)+C(result[1],74,1350,887,129,tones[index],835),last,37)
  break
 }
 case 'rank':{
  const values=j=>r.map(item=>item[j])
  const max=Math.max(...values(1),...values(2),1e-7)
  const ranks=(i,j)=>r.reduce((s,k,pos)=>s+Number(k[j]>r[i][j]||k[j]===r[i][j]&&pos<i),0)
  const pos=(i,j)=>r.filter(k=>k[j]>r[i][j]).length+1
  const jump=clamp((u-two+.18)/.28),k=jump*jump*(3-2*jump),j=k>.5?2:1
  view=chartHead()+r.map(([s,x,y],i)=>{
   const yy=401+640/n*fold(ranks(i,1),ranks(i,2),k)
   const length=399*fold(x,y,k)/max*first,color=tones[i%tones.length]
   return rect(57,yy,932,89,'#0a1622eb',13,border)+C(mono(pos(i,j)),68,yy+15,86,41,color)+
    L(s,169,yy+11,174,44)+rect(361,yy+35,length,19,color,10)+
    T(N(j===1?x:y),780,yy+12,186,46,white,810)
  }).join('')+p.axes.map((s,i)=>rect(127+i*418,1310,390,125,(i===j-1)?gold:'#ffffff15',16)+C(s,152+i*418,1335,340,55,i===j-1?ink:white)).join('')
  break
 }
 case 'link':{
  const [up,down,upAct,downAct]=r[0]
  const entity=(s,y,col)=>rect(185,y,664,168,'#101e2b',80,'border:3px solid '+col+';'+sh)+
   C(s,235,y+32,563,72,col,790)
  view=head()+entity(up,352,gold)+entity(down,905,jade)+
   channel(336,533,893,1,upAct,gold,first,0)+channel(694,533,893,0,downAct,jade,last,0)+
   foot(up+'  ⇄  '+down,'',last)
  break
 }
 case 'flow': case 'lock':{
  const locked=id==='lock',up=p.direction==='up',wide=locked
  const X=wide?351:515
  const mutedBottom=locked?1-.65*last:1,dim=locked?.95:1
  const [top,hub,bot,actA,actB]=r[0]
  const group=(name,y,col,titleColor)=>{
   const dots=[[-214,-57,21],[-186,13,40],[-110,-77,28],[-47,-123,20],[15,-85,47],[104,-92,24],[186,-36,36],[222,26,16],[-126,66,17],[147,58,20],[2,82,26]]
   return dots.map(([dx,dy,d],i)=>dot(X+dx,y+dy+4*Math.sin(i+seconds*1.7),hex(col,.09+.24*(i%3)/2),d)).join('')+
     C(name,X-216,y-55,432,73,titleColor,820,glow)
  }
  const kA=locked||p.hold?1:up?last:first,kB=locked||p.hold?1:up?first:last
  const upperChannel=channel(X,495,695,up,locked?'回款':actA,locked?brick:jade,kA,locked?first:0)
  const lowerChannel=channel(X,836,1043,up,locked?'兑付':actB,gold,kB,locked?last:0)
  view=L(p.title,61,113,700,66,white,805)+bubble(866,207,185)+
   tint(group(top,414,jade,jade),dim)+upperChannel+
   rect(X-231,708,462,119,'linear-gradient(152deg,#2d4258,#102237)',21,'border:3px solid '+hex(gold,.82)+';'+sh)+
   C(hub,X-207,729,414,56,gold,800)+
   tint(lowerChannel+group(bot,1076,gold,gold),mutedBottom)
  if(locked){
   view+=show(line(480,578,632,578,brick,4)+dot(633,578,brick,9)+L(actA,656,537,323,55,brick,815)+
     rect(257,634,188,14,brick,7,sh),first,0,22)+
    show(rect(257,989,188,14,brick,7)+L('传导至',647,858,303,39,muted)+L(bot,644,909,324,62,gold,740),last,12)+
    foot(actA,hub+'  →  '+bot,last)
  }else{
   const name=up?[bot,hub,top]:[top,hub,bot]
   view+=flowKey(name.map((t,i)=>[t,[up?gold:jade,white,up?jade:gold][i]]),p.hold?1:first,p.hold?1:last)
  }
  break
 }
 case 'term':{
  const [asset,days,loan,due]=r[0],long=Math.max(days,due,1),min=Math.min(days,due)
  const px=x=>92+866*x/long
  view=head()+hairline(89,749,868)+list(9,i=>rect(90+108.25*i,740,3,20,hair))
  if(days!==due)view+=tint(rect(px(min),481,px(long)-px(min),524,hex(gold,.085)),last)
  for(const [i,[title,d,col]] of [[asset,days,jade],[loan,due,gold]].entries()){
   const y=i?930:555,k=i?last:first,x=px(d*k)
   view+=L(title,80,y-143,505,54)+T(N(d)+' 天',566,y-164,401,74,col,820)+
    rect(90,y,866,31,'#ffffff13',15)+rect(90,y,x-90,31,col,15)+dot(x,y+15,col,25)+
    line(x,y+(i?-19:50),x,749,hex(col,.7),3,k)
  }
  view+=show(L(result[0],83,1316,430,52,muted)+L('期限相差',83,1390,428,65)+
   T(result[1],477,1298,492,115,gold,845),after,28)
  break
 }
 case 'rollup':{
  const [principal,pct,periods]=r[0],rate=pct/100
  view=chartHead()+rect(61,335,925,755,sheet,26,sh)+
   L('本金',95,389,122,40,navy)+L(N(principal),234,356,335,74,navy,815)+T('每期 '+N(pct)+'%',565,378,384,49,navy)+
   line(94,494,950,494,'#20394e60',3)+L('期末',96,510,164,35,navy)+T('新增利息',258,510,297,35,navy)+T('本息合计',607,510,334,35,navy)
  const h=473/periods
  for(let i=0;i<periods;i++){
   const opening=principal*(1+rate)**i,interest=opening*rate,total=opening+interest
   const yy=581+h*i
   view+=show(rect(77,yy,892,h-4,i===periods-1?gold:i%2?'#0b1b2e09':'transparent',8)+
    L('第 '+(i+1)+' 期',99,yy+h/2-27,177,38,navy,710)+T('+'+N(interest),268,yy+h/2-30,283,45,navy)+
    T(N(total),584,yy+h/2-33,348,50,navy,800),part(i,periods),24)
  }
  view+=foot(result[1],'第 '+periods+' 期末本息',after)
  break
 }
 case 'chapters':{
  view=head(p.title,'',false)
  const weave=rect(0,0,912,235,'repeating-linear-gradient(121deg,#ffffff07 0 2px,transparent 2px 11px)',21)
  view+=r.map(([s,t],i)=>{
   const k=part(i),color=tones[i],yy=341+i*261
   const card=rect(0,0,912,235,'linear-gradient(112deg,'+hex(color,.22)+',#182631 53%,#0c1824)',21,'border:2px solid '+hex(color,.66)+';'+sh)+
    weave+C(mono(i+1),26,49,178,95,color,820)+rect(216,49,2,138,hex(color,.5))+
    L(s,261,33,610,67,white,770)+L(t,264,139,610,42,color,565)
   return k<=0?'':E(68,yy,912,235,card,'opacity:'+k+';transform-origin:50% 100%;transform:perspective(1300px) rotateX('+(1-k)*63+'deg);')
  }).join('')+
   flowKey(r.map(([s],i)=>[s,tones[i]]),first,last)
  break
 }
 case 'screen':{
  const panel=inset()
  bg=soft(a)+full('linear-gradient(180deg,#0309137d,transparent 45%,#080b12c0 74%,#06080e)')
  view=head(p.title,'',false)+stage(a,{y:312,h:788})+
   rect(0,1100,W,3,gold)+panel
  if(!panel&&p.title)view=stage(a,{y:227,h:858})+foot(p.title,'',first)
  break
 }
 case 'orbit':{
  const pip=bubble(852,381,236)
  bg=soft(a)+full('#030b1455')
  view=stage(a,{y:359,h:751})+pip+
   (p.title?show(L(p.title,57,157,pip?654:900,61,white,820,glow),intro,16):'')
  break
 }
 case 'brief':{
  const top=sp&&p.avatar!==false?speaker(0,0,W,781,'top'):mat(p.img,0,0,W,781)
  const x=55,w=945,h=388,y=731
  // Anchor a yellow mark to a fraction of the unscaled page, including tall images.
  const ty=h*.46
  bg=full('#081321')+top+rect(0,491,W,299,'linear-gradient(transparent,#050d16a8)')
  view=show(L(p.title,55,612,900,67,white,775,glow),intro,18)+
   show(E(x,y,w,h,rect(0,0,w,h,sheet,14,sh)+
    documentBand(a,w,h,b,ty)+rect(c*w,ty-14,(r[0][3]-c)*w*last,30,'#ffe255cc',2,'mix-blend-mode:multiply;')+
    rect(c*w,ty+16,(r[0][3]-c)*w*last,4,'#cb762d'),
    'overflow:hidden;isolation:isolate;border-radius:14px;'+sh),first,82)+
   rect(0,1099,W,192,'linear-gradient(transparent,#081321 34%)')
  break
 }
 case 'doc':{
  const k=clamp((u-one)/(two-one)),pos=fold(b,c,k*k*(3-2*k))
  const h=1077,y=82,w=962
  const ty=546
  bg=full('linear-gradient(#0b1723,#152a38 60%,#0b1620)')
  view=E(48,y,w,h,rect(0,0,w,h,sheet)+documentBand(a,w,h,pos,ty)+
    rect(0,0,w,h,'linear-gradient(#07111b80,transparent 27%,transparent 68%,#0e1b28c9 96%)')+
    rect(0,ty-44,w,88,'#ffc94947',0,'mix-blend-mode:multiply;')+
    rect(1,ty-44,12,88,'#e3a539')+rect(w-14,ty-44,13,88,'#e3a539'),
    'border-radius:14px;overflow:hidden;isolation:isolate;'+sh)+
    rect(0,994,W,170,'linear-gradient(transparent,#142936)')+
    rect(1027,y,5,h,'#ffffff35',4)+rect(1023,y+(h-109)*pos,13,109,gold,8)
  const panel=inset()
  view+=panel?(panel+(p.title?L(p.title,63,144,909,55,white,810,glow):'')):foot(p.title,'',first)
  break
 }
 case 'cover':{
  bg=fullPhoto(a)+full('linear-gradient(180deg,#07142075,#080c148c 31%,#050b13e0 65%,#050911f7)')
  const width=Math.min(873,[...b].length*85+39)
  view=bubble()+show(L(p.title,59,551,909,87,white,810,glow),first,26)+
   show(rect(68,792,width*last,39,hex(gold,.43),2)+L(b,61,708,908,108,gold,830,glow),last,35)
  break
 }
 case 'print':{
  view=head()
  const k=last
  const place=(v,name,x,y,w,h,angle,start)=>{
   const stripe=name?rect(0,0,w,75,navy)+rect(0,0,12,75,gold)+L(name,31,10,w-74,39,white):''
   return E(x,y,w,h,rect(-12,-12,w+24,h+24,sheet,9,sh)+
    mat(v,0,name?75:0,w,h-(name?75:0),{start,pad:sheet,contain:true})+stripe,'transform:rotate('+angle+'deg);')
  }
  const start=Math.max(one,two-.08)
  view+=show(place(a,b,112-35*k,366-45*k,847-38*k,607,-2-3*k,0),first,54)+
   show(place(r[1][0],r[1][1],132,490,841,584,2.8,start),ease((u-start)/.12),130,20,.08)
  break
 }
 case 'quote':{
  const prices=r[0].slice(1),low=Math.min(...prices),high=Math.max(...prices)
  const y=q=>high===low?896:992-(q-low)*182/(high-low)
  const points=prices.map((q,i)=>[139+i*249,y(q)])
  bg=soft(a)+full('#060e16a6')
  const chart=rect(55,712,941,392,sheet,21,sh)+
    list(4,i=>hairline(83,800+70*i,887,'#24334622'))+
    svg(path(points.map(([x,y],i)=>(i?'L':'M')+x+' '+y).join(' '),navy,8,clamp((u-one+.014)/(two-one))))+
    points.map(([x,y],i)=>show(dot(x,y,navy,13)+dot(x,y,sheet,5)+C(N(prices[i]),x-93,y-76,186,42,navy)+
     C(i===0?'起点':i===3?'终点':mono(i+1),x-66,1025,132,30,'#435767'),part(i,4),16)).join('')
  view=show(mat(a,48,139,953,646,{radius:16,style:sh,zoom:stillZoom(a),inside:
   rect(0,0,953,646,'linear-gradient(#060c1577,transparent 60%,#060c15cf)')+
    L(p.title,34,54,864,66,white,795,glow)+L('单位  /  '+unit,40,494,850,38,white,680,glow)}),intro,34)+chart
  view+=show(L('首尾变动',69,1306,557,45,muted)+L(result[1],57,1350,sp?590:923,114,gold,830),last,23)+bubble(839,1427,219)
  break
 }
 case 'spot':{
  const start=Math.max(0,one-.075)
  const cover=ease((u-two)/Math.min(.21,1-two))
  const radius=(254+1024*cover)*first
  const cx=687,cy=687
  bg=fullPhoto(a)
  view=full('#09142335')+tint(full('#07111f73'),first*(1-cover))+
    (u>=start?E(0,0,W,H,mat(b,0,0,W,H,{start,zoom:1+.16*(1-cover)}),'clip-path:circle('+radius+'px at '+cx+'px '+cy+'px)'):'')+
    (radius>2?rect(cx-radius,cy-radius,2*radius,2*radius,'transparent',radius,'border:6px solid '+gold+';'):'')+
    shade+head()+show(L(c,65,949,906,77,gold,810,glow),first,32)
  break
 }
 case 'strip':{
  bg=backdrop()
  const cell=940/n
  view=(sp?L(p.title,66,979,885,68,white,770,glow):head(p.title,'',false))+
    r.map(([v,s,val],i)=>{
     const x=57+i*cell,w=cell-17,start=Math.max(0,one+i*(two-one)/Math.max(1,n-1)-.05)
     return show(rect(x,1289,w,262,'#0b1420eb',18,'border:2px solid '+hair+';'+sh)+
      mat(v,x+9,1298,w-18,134,{start,radius:11})+C(s,x+9,1437,w-18,36,white)+
      C(val,x+6,1481,w-12,39,gold,745),part(i),49)
    }).join('')
  break
 }
 case 'reel':{
  const edges=R.focusCuts(p,env.ctx)
  const cutBack=edges[n]<1&&u>=edges[n]&&sp&&p.avatar!==false
  if(cutBack){bg=speaker(0,0,W,H)+shade;break}
  const i=Math.max(0,Math.min(n-1,edges.findLastIndex(k=>k<=u)))
  const v=r[i][0],start=edges[i],z=stillZoom(v,(u-start)/(edges[i+1]-start))
  bg=full('#05090f')
  view=stage(v,{start,y:373,h:751,zoom:z})+(p.title?L(p.title,58,179,909,66,white,820):'')
  break
 }
 case 'cross':{
  const [v1,s1,x,v2,s2,y]=r[0]
  const second=u>=two
  bg=mat(second?v2:v1,0,0,W,H,{start:second?two:0,zoom:stillZoom(second?v2:v1,second?u-two:u)})+shade
  view=L(p.title,62,942,901,64,white,760,glow)+cards([[s1,x],[s2,y]],p.hold)
  break
 }
 case 'pins':{
  const ww=969,hh=734,x0=48,y0=351
  const points=[[b,c,r[0][3]],[r[0][4],r[0][5],r[0][6]]].map(([s,x,y])=>[s,x0+x*ww,y0+y*hh])
  bg=soft(a)+full('#050c16bd')
  view=head()+mat(a,x0,y0,ww,hh,{radius:22,style:sh})+rect(x0,y0,ww,hh,'#07111e2b',22)+
   line(points[0][1],points[0][2],points[1][1],points[1][2],sheet,4,clamp((u-one)/(two-one)))+
   points.map(([s,x,y],i)=>{
    const col=i?jade:gold,k=i?last:first,number=i+1
    return show(dot(x,y,hex(col,.31),43+10*Math.cos(4*seconds))+dot(x,y,col,30)+
      C(number,x-22,y-23,44,34,ink,800)+C(mono(number),72+459*i,1319,97,41,col)+
      L(s,178+459*i,1307,305,57,white),k,8)
   }).join('')
  break
 }
 default:throw Error('未注册的 F 组件 '+id)
 }
 return (env.transparent?'':bg)+view

 function documentBand(v,w,h,position,y){
  // For both long captures and landscape pages, track the actual image height.
  // Extending the page colour above or below is preferable to highlighting a different line.
  return photo(v,0,0,w,h,1,true,{scroll:position,docY:y})
 }
 function flowKey(items,firstKey,lastKey){
  return items.map(([s,col],i)=>{
   const x=59+i*326
   return show(hairline(x+2,1326,255,hex(col,.6))+L(mono(i+1),x,1347,240,33,col)+L(s,x,1394,286,49,white),
    !i?intro:i===1?firstKey:lastKey,15)
  }).join('')
 }
 function channel(x,y,end,up,label,col,k,blocked){
  const h=end-y,dist=h*.88
  const pairs=[-69,69].map(side=>{
   const dots=list(6,j=>{
    const age=((up?-1:1)*Math.min(seconds,blocked?one*dur:dur)*.77+j/6+100)%1
    const yy=y+h*.06+age*dist
    return rect(x+side-6,yy-11,12,22,hex(col,.32+.68*Math.sin(Math.PI*age)),3)
   })
   return tint(dots,1-blocked*.73)
  }).join('')
  const d=up?-1:1
  const chevron=py=>svg(path('M'+(x-19)+' '+(py-d*12)+' l19 '+(d*16)+' l19 '+(-d*16),col,8))
  return tint(pairs+chevron(y+22)+chevron(end-22)+
    rect(x-113,(y+end)/2-36,226,72,'#0a1521f7',14)+C(label,x-103,(y+end)/2-30,206,44,col,700),k)
 }
}
})(globalThis.Reels)
