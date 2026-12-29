// Specialized media layouts use the same immutable timing, crop and safe-band plan.
(function(R){
'use strict'
const W=1080,H=1920,cap=(n,a,b)=>Math.max(a,Math.min(b,n))
R.drawCollage=(id,e,x)=>{
 const {p,u,env,r,E,text,rect,photo,obj,path,svg,clamp,one,two}=e
 const {plan,tile,show,on,viewport,caption,accent,host,bg,shade,silhouette,full,film}=x
 const {pattern,side,starts,boxes}=plan
 const a=boxes[0],b=boxes[1],left=side==='left',direction=left?1:-1
 const ink='#172625',paper='#fffaf0',white='#fffdf6',shadow='text-shadow:0 2px 7px #040b0dc9,0 3px 18px #070e13c4;'
 const d=env.ctx?.d||R.catalog[p.scene].seconds
 const base=env.transparent?'':host+bg+shade
 const first=show(one),second=show(two)
 const fade=clamp((u-.94)/.06)
 const finish=out=>full(base+on(1-fade*fade,out))
 const label=(s,x,y,w,sz=42,col=white,align='center')=>text(s,x,y,w,sz,col,align,760,col===white?shadow:'')
 const ring=(x,y,rad,col=accent)=>E(x-rad,y-rad,rad*2,rad*2,'','border-radius:50%;border:5px solid '+col+';box-shadow:0 0 0 3px #12231e45,0 3px 15px #182b3566;')
 function extract(row,w,h,at,draw){
  const [src,y,x0,x1]=row
  const width=w*cap(.805/(x1-x0),1.06,4.15)
  const l=cap(w*.5-width*(x0+x1)/2,w-width,0)
  const pic=photo(src,l,0,width,h,1,false,{scroll:y,docY:h*.5,start:at})
  const mark=rect(l+x0*width,h*.5-9,width*(x1-x0)*draw,Math.min(31,h*.27),'#ffde6a',3,'mix-blend-mode:multiply;')
  return E(0,0,w,h,rect(0,0,w,h,paper)+pic+mark,'overflow:hidden;')
 }
 if(pattern==='headlines'||pattern==='excerpt'){
  const content=boxes.map((v,i)=>{
   const [src,y,x0,x1,note]=r[i],at=starts[i],k=show(at),w=v.w,h=v.h
   if(!k)return ''
   const draw=show(note?at+.3/d:two,.49)
   const tab=note?Math.min(158,24+34*[...note].length):0
   const strip=extract([src,y,x0,x1],w-tab-13,h-15,at,draw)
   const top=rect(0,0,w,h,paper)+
    (note?rect(0,0,tab,h,i?'#f3d38d':'#173636')+label(note,8,h/2-24,tab-16,36,i?ink:paper):'')+
    E(tab+4,7,w-tab-13,h-15,strip)
   // Give the full-width context a beat, then isolate the cited row.
   const here=show(at+.15/d,.47)
   const rest=E(0,0,w,h,photo(src,0,0,w,h,1,false,{scroll:y,docY:h*.5,start:at}),'overflow:hidden;')
   return tile(v,rest+E(0,0,w,h,top,'opacity:'+here+';transform:translateX('+(1-here)*18+'px);'),k,{rad:3,border:0,dy:26,dx:i?35:-35})
  }).join('')
  return finish(content)
 }
 if(pattern==='showcase'){
  const [src,prop,note]=r[0]
  const scene=viewport(src,a.w,a.h,one)
  const objX=left?b.x:b.x+4
  const name=note?label(note,left?22:220,a.h-87,379,49,white,left?'left':'right'):''
  const layer=E(objX,b.y,b.w,b.h,obj(prop,0,0,b.w),'filter:drop-shadow(6px 26px 16px #06132052);transform-origin:50% 80%;transform:translateY('+(1-second)*45+'px) rotate('+(1-second)*direction*9+'deg) scale('+(.74+.26*second)+');')
  return finish(tile(a,scene+rect(0,a.h*.46,a.w,a.h*.54,'linear-gradient(transparent,#071b2499)')+name,first)+on(second,layer))
 }
 if(pattern==='chain'){
  const center=v=>[v.x+v.w*.5,v.y+.5*v.h]
  const pathAt=(last,next,j)=>{
   const [l,t]=center(last),[rr,bt]=center(next)
   const k=show(starts[j],.46)
   const line='M'+l+' '+t+' Q'+(l+rr)/2+' '+(Math.min(t,bt)-75)+' '+rr+' '+bt
   return k?svg(path(line,'#0f1716aa',11,k)+path(line,accent,5,k)):''
  }
  const links=boxes.slice(1).map((box,i)=>pathAt(boxes[i],box,i+1)).join('')
  const media=boxes.map((v,i)=>{
   const [src,note]=r[i],k=show(starts[i]+(i?.14/d:0),.32)
   if(!k)return ''
   const band=label(note,v.x,v.y+v.h+9,v.w,42)
   return tile(v,viewport(src,v.w,v.h,starts[i]),k,{rad:v.w/2,dx:-direction*19,dy:9,border:6})+on(k,band)
  }).join('')
  return finish(links+media)
 }
 if(pattern==='passes'){
  const windows=boxes.map((v,i)=>{
   const [src,note]=r[i],at=starts[i],end=starts[i+1]??1
   const k=show(at,.41)
   if(!k)return ''
   // Keep the optical centre between the facing edge and outgoing strip.
   const media=photo(src,0,0,v.w,v.h,1,false,{start:at,stop:end})
   const exit=show(end,.27)
   const name=caption(note,v.w,v.h,i)
   const art=media+rect(0,0,v.w,v.h,'rgba(3,14,16,'+exit*.22+')')+
    E(0,0,v.w,v.h,name,'opacity:'+(1-exit)+';')
   const ticket=tile(v,art,1,{rad:6,border:film==='paper'?8:2})
   const wipe=(1-k)*100
   return E(v.x,v.y,v.w,v.h,E(-v.x,-v.y,W,H,ticket),'overflow:hidden;box-shadow:-8px 4px 26px #03050650;clip-path:inset(0 '+(left?wipe:0)+'% 0 '+(left?0:wipe)+'% round 6px);')
  }).join('')
  return finish(windows)
 }
 if(pattern==='routepic'){
  const [src,x0,y0,x1,y1,beg,end]=r[0],w=a.w,h=a.h
  const start=[x0*w,y0*h],stop=[x1*w,y1*h]
  const up=(y0+y1)/2>=.47
  const pathY=(start[1]+stop[1])/2+(up?-1:1)*Math.min(139,h*.31)
  const k=clamp((u-one)/(two-one))
  const curve='M'+start.join(' ')+' Q'+(start[0]+stop[0])/2+' '+pathY+' '+stop.join(' ')
  const trace=svg(path(curve,'#051721a3',12,k)+path(curve,accent,6,k),w,h)
  const x=start[0]*(1-k)+k*stop[0]
  const y=start[1]*(1-k)**2+2*pathY*k*(1-k)+stop[1]*k*k
  const plate=(q,s,amount,secondPoint)=>{
   if(!amount)return ''
   const width=49+[...s].length*38
   const below=q[1]<.38*h||q[1]<h-88&&Math.abs(x0-x1)<.24&&(secondPoint?y1>y0:y0>y1)
   const off=below?22:-86
   const l=cap(q[0]-width/2,13,w-width-13),t=cap(q[1]+off,10,h-71)
   return E(0,0,w,h,ring(...q,14)+rect(l,t,width,62,paper,3)+label(s,l+8,t+5,width-16,38,ink),'opacity:'+amount+';')
  }
  const pulse=rect(x-8,y-8,16,16,accent,16)
  const film=photo(src,0,0,w,h,1,false,{start:0})
  return finish(tile(a,film+(k>0?trace+pulse:'')+plate(start,beg,first,false)+plate(stop,end,second,true),show(0,.25),{rad:6,dx:0,dy:18}))
 }
 if(pattern==='handset'){
  const [wide,tall]=r[0],screen=viewport(wide,a.w,a.h,one)
  const feed=typeof tall==='string'?{image:tall}:tall
  const radius=Math.round(b.w*.09)
  const glass=rect(0,0,b.w,b.h,'#141b1f',radius)+
   E(7,7,b.w-14,b.h-14,photo(feed,0,0,b.w-14,b.h-14,1,true,{start:two}),'overflow:hidden;border-radius:'+(radius-6)+'px;')+
   E(1,1,b.w-2,b.h-2,'','border:3px solid #eceade98;border-radius:'+radius+'px;')
  return finish(tile(a,screen,first)+tile(b,glass,second,{border:0,rad:radius,dy:25}))
 }
 if(pattern==='twin'){
  const [src,x0,y0,x1,y1,l,rgt]=r[0]
  const layer=photo(src,0,0,a.w,a.h,1,false,{start:0})
  const crops=[l,rgt].map((s,i)=>{
   const m=boxes[i+1],k=show(starts[i])
   if(!k)return ''
   const z=2.14,dx=(i?x1:x0)*a.w,dy=(i?y1:y0)*a.h
   const sw=m.w/z,sh=m.h/z
   const left=dx-sw/2,top=dy-sh/2
   const focus=E(left,top,sw,sh,'','border:5px solid '+accent+';box-shadow:0 0 0 3px #0e21145e;')
   const connector=svg(path('M'+dx+' '+(top+sh)+' L'+(m.x+m.w*.5)+' '+m.y,paper,3,k),W,H)
   const frame=E(-left*z,-top*z,a.w,a.h,layer,'transform-origin:0 0;transform:scale('+z+');')
   return on(k,focus+connector)+tile(m,frame+caption(s,m.w,m.h,i),k,{rad:6,dx:0,dy:25,border:6})
  }).join('')
  const rest=E(-51,793,1182,1210,photo(src,0,0,1182,1210,1,false,{start:0}),'filter:blur(40px) saturate(.67) brightness(.39);')
  return full((env.transparent?'':rest+layer+shade)+crops)
 }
 if(pattern==='iris'){
  if(env.transparent)return full('')
  const origin=left?339:702,height=723
  const radius=first*294+second*1200
  const pad=(s,k)=>s?on(k,label(s,74,1284,822,60,white,'left')):''
  return full(viewport(r[0][0],W,H,0)+(first?E(0,0,W,H,viewport(r[1][0],W,H,one),'clip-path:circle('+radius+'px at '+origin+'px '+height+'px);')+ring(origin,height,radius,paper):'')+shade+
    pad(r[0][1],show(.025)*(1-second))+pad(r[1][1],second))
 }
 if(pattern==='wings'){
  if(env.transparent)return full('')
  const under=boxes.map((v,i)=>{
   const [src,note]=r[i],k=show(starts[i],.44)
   const lft=v.x<200,w=Math.min(223,lft?plan.face.l-104:946-plan.face.r)
   const x=lft?101:904-v.x-w
   const labelLayer=note?rect(0,0,v.w,v.h*.4,'linear-gradient(#08121799,transparent)')+
    label(note,x,56,w,Math.min(42,Math.floor(w/[...note].length)),white,lft?'left':'right'):''
   return k?tile(v,viewport(src,v.w,v.h,starts[i])+labelLayer,k,{dx:(v.x<200?1:-1)*235,dy:82}):''
  }).join('')
  return full(host+on(first,rect(0,0,W,H,'#08172336'))+under+silhouette()+shade)
 }
 if(pattern==='newsroom'){
  if(env.transparent)return full('')
  const [doc,y,l,rr]=r[0]
  // A single, uncropped reading line is always above the head in this layout.
  const width=W*cap(.77/(rr-l),1,4)
  const dx=cap(503-width*(l+rr)/2,W-width,0)
  const source=E(0,0,W,H,photo(doc,dx,0,width,H,1,false,{scroll:y,docY:274,start:one}),'mask-image:linear-gradient(90deg,transparent 4%,#000 10%,#000 88%,transparent 96%);')
  const stroke=rect(dx+width*l,264,width*(rr-l)*second,35,'#ffd75acc',2,'mix-blend-mode:multiply;')
  const paperPlane=rect(0,0,W,H,'#f8f5eb')+source+stroke+
   rect(0,0,W,H,'linear-gradient(#eee9e0b8,transparent 12%,transparent 17%,#172e3be6 34%,#102430fa 69%,#08121d)')
  // Preserve the original desk, hands and tabletop when the shot has
  // sufficient headroom. Only the page above the head needs a new backdrop.
  const plane=plan.face.t>=370?E(0,0,W,H,paperPlane,'mask-image:linear-gradient(#000 19%,#000b 28%,transparent 56%);'):paperPlane
  return full(host+on(first,plane)+silhouette()+shade)
 }
 throw Error('未实现的素材构图 '+pattern)
}
})(globalThis.Reels)
