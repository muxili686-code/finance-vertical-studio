// Live pictures carry the explanation. Keep all numerical evidence inside
// the measured lower band, with the conclusion on its own spoken cue.
(function(R){
'use strict'
const {fmt:N}=R
const ink='#112529',paper='#fffaf0',foam='#a0eed7',white='#fffdf6'
const shade='text-shadow:0 3px 8px #030d19bf,0 5px 24px #030d19a8;'
const shadow='box-shadow:0 8px 30px #00101b47;'
const cap=(x,a,b)=>Math.max(a,Math.min(b,x))
R.drawFilmNumbers=(id,e,tools)=>{
 const {r,p,u,unit,env,E,rect,text,path,svg,result,clamp}=e
 const {plan,tile,show,on,viewport,accent,host,bg,shade:lower,full,film}=tools
 const {side,starts,boxes}=plan
 const [a,b]=r,[one,two,answer]=starts,[first,next,last]=starts.map(t=>show(t))
 const left=side==='left',width=872
 const height=cap(1362-plan.face.b,244,535),top=1424-height
 const type=(s,x,y,w,size=41,col=white,align='center',weight=720,depth=true)=>
  text(s,x,y,w,size,col,align,weight,depth&&col!==ink?shade:'')
 const cash=x=>N(x)+unit
 const label=(s,x,y,w,size,col=ink,align='center')=>type(s,x,y,w,size,col,align,790,false)
 const amount=(s,x,y,w,size=58,col=accent,align='center')=>type(s,x,y,w,size,col,align,840)
 const moving=(k,body,x=0,y=22)=>on(k,body,'transform:translate('+x*(1-k)+'px,'+y*(1-k)+'px);')
 const paperEdge=film==='paper'
 const tileFor=(i,layer='',opts={})=>{
  const v=boxes[i],at=starts[i],k=show(at)
  if(!k)return ''
  const source=r.length===1?a[i]:r[i][0]
  return tile(v,viewport(source,v.w,v.h,at)+layer,k,{rad:4,border:paperEdge?8:2,dx:0,dy:20,...opts})
 }
 const fade=(v,top=false)=>rect(0,0,v.w,v.h,'linear-gradient('+(top?'180':'0')+'deg,#071725e8,transparent 85%)')
 const end=clamp((u-.953)/.047)
 const finish=body=>full((env.transparent?'':host+bg+lower)+on(1-end*end,body))
 // Draw text in picture coordinates when it must rotate with the frame.
 if(id==='tickets'){
  const prints=boxes.map((v,i)=>{
   const y=v.h*cap(.31+(height-244)*.00076,.31,.534)
   const h=Math.min(110,v.h*.34),size=Math.min(59,h*.65)
   const tag=rect(14,y,v.w-28,h,paper,2,shadow)+
    label(r[i][1],30,y+h*.5-24,130,36)+
    label(cash(r[i][2]),166,y+h*.5-size*.67,v.w-195,size)
   return tileFor(i,fade(v)+tag,{dy:26,dx:i===0?-32:32})
  }).join('')
  const change=b[2]-a[2]
  const note=change===0?'单价没变':(change<0?'少付 ':'多付 ')+cash(Math.abs(change))
  const heightTag=Math.min(76,height*.265),sizeTag=Math.min(50,heightTag*.66)
  const stamp=rect(276,1424-heightTag,456,heightTag,accent,3,shadow)+label(note,285,1424-heightTag*.5-sizeTag*.67,438,sizeTag)
  return finish(prints+moving(last,stamp,0,18))
 }
 if(id==='channel'){
  const total=a[2]+b[2],ratio=a[2]/total
  const colors=[accent,foam],percent=result[1].split(' / ')
  const photos=boxes.map((v,i)=>{
   const col=colors[i],pos=v.x===68?'left':'right'
   const legend=rect(0,0,v.w,v.h,'linear-gradient(180deg,#071725a3,transparent 38%,#071725ed 99%)')+
    type(r[i][1],24,16,v.w-48,40,white,pos)+amount(cash(r[i][2]),20,v.h-98,v.w-40,60,col,pos)
   return tileFor(i,legend)
  }).join('')
  const barY=top+boxes[0].h+9
  const segments=boxes.map((v,i)=>{
   const k=i?1-ratio:ratio,size=width*k
   const l=v.x===68
   return rect(l?68:940-size*last,barY,size*last,14,colors[i],4)+
    amount(percent[i],v.x,barY+10,v.w,cap(height*.099,31,54),colors[i],l?'left':'right')
  }).join('')
  return finish(photos+moving(last,segments,0,8))
 }
 if(id==='filmledger'){
  const w=436,x=left?487:83,h=height-9
  const line=(s,val,y,k,strong=false)=>{
   const sz=Math.min(strong?52:42,h*(strong?.155:.137))
   const color=strong&&a[1]<a[2]+a[3]?'#9a3023':ink
   return k?E(0,y,w,sz*1.35,label(s,24,0,141,sz*.81,ink,'left')+
    label(val,161,0,w-183,sz,color,'right'),'opacity:'+k+';'):''
  }
  const receipt=rect(0,0,w,h,paper,1,shadow)+
   rect(19,0,97,9,accent)+
   line('实收',cash(a[1]),h*.07,1)+
   line('进货','−'+cash(a[2]),h*.275,next)+
   line('履约','−'+cash(a[3]),h*.47,show(two+(answer-two)*.39))+
   svg(path('M24 '+h*.69+' H412','#364d54',2,next,'9 8'),w,h)+
   line('还剩',result[1],h*.747,last,true)
  const sheet=E(x,top+3,w,h,receipt,'transform-origin:50% 50%;transform:rotate('+(left?1.8:-1.8)+'deg);')
  return finish(tileFor(0)+moving(show(one+.045),sheet,left?61:-61,8))
 }
 if(id==='filmline'){
  const v=boxes[0],w=v.w,h=v.h
  const vals=[a[3],a[5],a[7]],names=[a[2],a[4],a[6]]
  const lo=Math.min(...vals),hi=Math.max(...vals),size=cap(h*.103,32,52)
  const x=i=>w*(.17+i*.33)
  const y=i=>h*(hi===lo?.547:.706-.287*(vals[i]-lo)/(hi-lo))
  const plot=vals.map((val,i)=>{
   const k=show(starts[i],.44)
   if(!k)return ''
   const col=i===2?accent:white
   const d='M'+x(i-1)+' '+y(Math.max(0,i-1))+' L'+x(i)+' '+y(i)
   const trace=i?svg(path(d,'#07141b99',12,k)+path(d,accent,7,k),w,h):''
   const dot=rect(x(i)-11,y(i)-11,22,22,col,24,'box-shadow:0 0 0 6px #09282866;')
   const tag=amount(N(val),x(i)-137,y(i)-size*1.62,274,size,col)+
    type(names[i],x(i)-123,h*.80,246,Math.min(38,h*.126))
   return trace+E(0,0,w,h,tag+dot,'opacity:'+k+';')
  }).join('')
  const gradient=rect(0,0,w,h,'linear-gradient(175deg,#05151ab5,#06131a59 42%,#031014cd)')
  return finish(tileFor(0,gradient+rect(32,22,8,Math.min(44,h*.115),accent)+
   type(a[1]+'  /  '+unit,57,11,697,Math.min(43,h*.132),white,'left')+plot))
 }
 if(id==='turntime'){
  const prints=boxes.map((v,i)=>{
   const [,note,date]=r[i],year=date.slice(0,4),day=date.slice(5).replace('-','.')
   const h=v.h,dateSize=Math.min(66,h*.19),centerY=h*.797
   return tileFor(i,fade(v)+rect(0,0,v.w,97,'linear-gradient(#06121199,transparent)')+
    type(note,28,13,v.w-56,Math.min(43,h*.147),white,v.x===68?'left':'right')+
    type(year,25,centerY-24,107,37)+amount(day,119,centerY-.67*dateSize,v.w-130,dateSize,white))
  }).join('')
  const center=top+height*.43,tagH=Math.min(94,height*.254),tagSize=Math.min(54,tagH*.65)
  const span=svg(path('M232 '+center+' H776',paper,5,last,'11 14'),1080,1520)+
   rect(366,center-tagH*.5,276,tagH,accent,3,shadow)+label(result[1],383,center-tagSize*.67,242,tagSize)
  return finish(prints+moving(last,span,0,15))
 }
 if(id==='shelf'){
  return finish(boxes.map((v,i)=>{
   const k=show(starts[i]+.035)
   const h=Math.min(150,v.h*.51),size=Math.min(38,h*.28),price=Math.min(54,h*.353)
   const foot=rect(0,v.h-h,v.w,h,paper)+
    label(r[i][1],12,v.h-h*.734-size*.67,v.w-24,size)+
    label(cash(r[i][2]),12,v.h-h*.28-price*.67,v.w-24,price)
   return tileFor(i,E(0,0,v.w,v.h,foot,'transform:translateY('+h*(1-k)+'px);'),{dy:44})
  }).join(''))
 }
 if(id==='burn'){
  const v=boxes[0],w=v.w,h=v.h
  const months=Math.floor(Math.round(a[1]*1e4)/Math.round(a[2]*1e4))
  const remaining=cash(a[1]-months*a[2])
  const center=left?w*.68:w*.32,x=left?25:w-403
  const calW=392,calH=h*.858,y=h*.072
  const paperY=.235*calH
  const small=Math.min(39,h*.13),big=Math.min(63,h*.169)
  const introduction=type('可用现金',x,h*.134-.67*small,335,small,white,'left')+
   amount(cash(a[1]),x,h*.348-.67*big,367,big,white,'left')
  const outflow=type('每月净流出',x,h*.61-.67*small,351,small,white,'left')+
   amount(cash(a[2]),x,h*.827-.67*big,367,big,accent,'left')
  const month=rect(0,0,calW,calH,paper,6,shadow)+rect(0,0,calW,paperY,accent,4)+
   label('可用整月数',18,calH*.021,calW-36,Math.min(41,calH*.139))+
   label(N(months),15,paperY-2,calW-30,Math.min(166,calH*.402))+
   label('余 '+remaining,17,calH*.781,calW-34,Math.min(40,calH*.156))
  const pad=E(center-calW/2,y,calW,calH,month,'opacity:'+last+';transform:perspective(900px) rotateX('+45*(1-last)+'deg);transform-origin:center top;')
  const backdrop=rect(0,0,w,h,'linear-gradient('+(left?90:270)+'deg,#051416df,#0517166b 54%,#0d1d220c)')
  return finish(tileFor(0,backdrop+introduction+(next?E(0,0,w,h,outflow,'opacity:'+next+';'):'')+(last?pad:'')))
 }
 if(id==='race'){
  const rates=r.map(t=>(t[3]-t[2])/t[2]),scale=Math.max(...rates.map(Math.abs),1e-6)
  const summaries=result[1].split(' / ')
  const strips=boxes.map((v,i)=>{
   const k=show(starts[i])
   if(!k)return ''
   const direction=left?1:-1,w=width-v.w,l=left?v.x+v.w:68
   const diff=rates[i],bar=diff/scale*133*last,h=v.h,baseline=h*.724
   const col=diff<0?'#f5b49e':accent
   const info=rect(0,0,w,h,'linear-gradient('+(direction>0?90:270)+'deg,#092028f2,#0c222ace)')+
    type(cash(r[i][2])+'  →  '+cash(r[i][3]),23,h*.095,w-46,Math.min(43,h*.261),white,'left')+
    rect(28,baseline-2,291,4,'#fef9ef77')+rect(169,baseline-h*.125,3,h*.25,paper)+
    (last?rect(170+Math.min(0,bar),baseline-9,Math.abs(bar),18,col,2)+
     E(0,0,w,h,amount((summaries[i]!=='0%'&&diff>0?'+':'')+summaries[i],305,baseline-Math.min(43,h*.209),w-329,Math.min(57,h*.327),col,'right'),'opacity:'+last+';'):'')
   const art=tileFor(i,fade(v)+type(r[i][1],16,h*.5-30,v.w-32,43),{rad:2,joined:true,dy:6})
   return art+E(l,v.y,w,h,info,'overflow:hidden;clip-path:inset(0 '+(left?100*(1-k):0)+'% 0 '+(left?0:100*(1-k))+'%);')
  })
  return finish(strips.join(''))
 }
 if(id==='crossbill'){
  const [customer,store]=result[1].split(' / ')
  const pictures=boxes.map((v,i)=>{
   const h=v.h,who=i?'商家扣费前':'买家实付',k=i?last:show(two+(answer-two)*.48)
   const part=i?'平台补贴 '+cash(a[4]):'标价 '+cash(a[2])
   const stage=rect(0,0,v.w,h,'linear-gradient(#02111ac9,transparent 42%,#071317e5 93%)')
   const sub=type(part,23,h*.043,v.w-46,Math.min(39,h*.135))
   const noteSize=Math.min(38,h*.134),amtSize=Math.min(70,h*.177)
   const sum=type(who,20,h*.608-.67*noteSize,v.w-40,noteSize)+
    amount(i?store:customer,15,h*.826-.67*amtSize,v.w-30,amtSize,i?foam:accent)
   return tileFor(i,stage+sub+(k?E(0,0,v.w,h,sum,'opacity:'+k+';'):''))
  }).join('')
  const strapH=Math.min(66,height*.205),titleH=Math.min(41,strapH*.66)
  const strap=rect(307,top+height*.36-strapH*.5,394,strapH,paper,4,shadow)+
   label('商家减 '+cash(a[3]),321,top+height*.36-titleH*.67,366,titleH)
  return finish(pictures+moving(show(one+(two-one)*.605),strap,0,7))
 }
 if(id==='storeday'){
  const v=boxes[0],w=v.w,h=v.h,dx=left?31:326
  const origin=left?31:246,align=left?'left':'right'
  const value=cash(a[4])
  const expression=amount(N(a[2])+a[3],dx,h*.033,512,Math.min(69,h*.181),white,align)+
   (next?E(0,0,w,h,amount('× '+value,dx,h*.29,512,Math.min(66,h*.182),white,align),'opacity:'+next+';'):'')
  const line=rect(left?dx:dx+512*(1-last),h*.593,512*last,4,accent,3)
  const conclusion=type('实收',origin,h*.682,117,Math.min(46,h*.15),accent,'left')+
   amount(result[1],left?165:362,h*.632,468,Math.min(94,h*.25),accent,'left')
  const total=last?E(0,0,w,h,conclusion,'opacity:'+last+';'):''
  const backdrop=rect(0,0,w,h,'linear-gradient('+(left?90:270)+'deg,#051416d9,#07171692 60%,#0d1d2222)')+fade(v)
  return finish(tileFor(0,backdrop+expression+line+total)+tileFor(1,'',{border:7,dx:left?45:-45}))
 }
 throw Error('未注册的实拍算账版式 '+id)
}
})(globalThis.Reels)
