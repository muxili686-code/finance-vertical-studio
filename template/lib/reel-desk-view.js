// Draw the new H scenes in a 1080 × 1920 space. The voice and the presenter
// always follow the master clock. Media on a new print may have its own in-point.
(function(R){
'use strict'
const {fmt:N,signed:S}=R,W=1080,H=1920
const cap=(x,a,b)=>Math.min(b,Math.max(a,x))
const round=x=>+x.toFixed(4)
R.drawDesk=function(id,e,host){
 const {env,p,r,u,one,two,E,rect,text,svg,path,photo,clamp,ease,line,dot,unit,result}=e
 const [a,b,c,d,h,f,g]=r[0]
 const dur=env.ctx?.d||R.catalog[p.scene].seconds
 const pop=(t,n=.36)=>ease((u-t)*dur/n)
 const smooth=(t,n)=>{const k=clamp((u-t)*dur/n);return k*k*(3-2*k)}
 const hit=(t,n=.36)=>p.spoken?pop(t,Math.min(n,.21)):pop(Math.max(0,t-.5*n/dur),n)
 const read=(i,defaultK)=>p.reads?hit(p.reads[i]):defaultK
 const enter=pop(0,.31),first=hit(one),last=hit(p.reads?.at(-1)??two)
 const between=t=>one+(two-one)*t
 const paper='#fffaf0',carbon='#202628',sub='#655f56',red='#ab3126',white='#fffdf7'
 const accent=({blue:'#9edaef',jade:'#9ee4bf',gold:'#ffdc83'})[p.theme]||'#ffdc83'
 const mark=({blue:'#14547b',jade:'#1b6858'})[p.theme]||red
 const shadow='text-shadow:0 4px 19px #0608058a,0 1px 4px #080705aa;'
 const block=(s,css)=>E(0,0,W,H,s,css)
 const reveal=(k,s,y=19,x=0)=>k<=0?'':k>=1?s:block(s,'opacity:'+round(k)+';transform:translate('+round(x*(1-k))+'px,'+round(y*(1-k))+'px);')
 const turn=(k,s,cx,cy,deg,dy=92,dx=0)=>k<=0?'':block(s,'opacity:'+round(Math.min(1,k*1.6))+';transform-origin:'+cx+'px '+cy+'px;transform:translate('+round(dx*(1-k))+'px,'+round(dy*(1-k))+'px) rotate('+round(deg-(1-k)*7)+'deg) scale('+round(.954+.046*k)+');')
 const T=(s,x,y,w,n,col=carbon,align='left',weight=750,css='')=>text(s,x,y,w,n,col,align,weight,css)
 const light=(s,x,y,w,n,col=white,align='left',weight=775)=>T(s,x,y,w,n,col,align,weight,shadow)
 const num=(s,x,y,w,n,col=carbon,align='right',weight=775)=>T(s,x,y,w,n,col,align,weight,'letter-spacing:-.032em;')
 const texture='background:repeating-linear-gradient(94deg,#65594204 0 1px,transparent 1px 4px),linear-gradient(130deg,#fbf6e8,#fffdf6 48%,#efe9d9);'
 const slip=(x,y,w,t,body,css='')=>E(x,y,w,t,body,texture+'box-shadow:0 17px 41px -11px #100c07a3,0 2px 2px #20130544;'+css)
 const floor=rect(0,1150,W,770,'linear-gradient(transparent 0%,rgba(6,8,11,.48) 45%,rgba(6,8,11,.28))')
 const shade=rect(0,617,W,1303,'linear-gradient(transparent,#03080e66 26%,#07090dd1 53%,#10100e82 75%,#0002)')
 const bg=(src,at=0)=>env.transparent?'':(src?.fit==='contain'?block(photo({...src,fit:'cover'},-64,-64,W+128,H+128,1,false,{start:at}),'filter:blur(32px) brightness(.61);'):'')+photo(src,0,0,W,H,1,false,{start:at})
 const movie=(v,x,y,w,t,start=0)=>E(x,y,w,t,photo(v,0,0,w,t,1,false,{start}),'overflow:hidden;background:#202322;')
 const init=env.transparent?'':host
 const finish=(s,mode='ink')=>'<div class="rv-desk rv-desk-'+id+'" style="position:absolute;inset:0;overflow:hidden">'+(mode==='film'?'':init+(env.transparent?'':mode==='ink'?shade:floor))+(env.ctx?.program&&mode!=='film'?E(0,0,W,H,s,'transform-origin:50% 805px;transform:translateY(-41px) scale(.82);'):s)+'</div>'
 const mast=(title=p.title)=>reveal(enter,light(title,75,951,844,50,white,'left',715),12)
 const rule=(x,y,w,k,col=mark)=>svg(path('M'+x+' '+y+' q'+w*.34+' -12 '+w+' -4',col,6,k))
 const dash=(x,y,w)=>E(x,y,w,1,'','border-top:2px dashed #978e7c77;')
 const origin=(item,y,left,right,w,t,k,zoom=3.05,at=0)=>{
  const wide=w*cap(.845/(right-left),1,zoom)
  const dx=cap(w*.5-wide*(right+left)/2,w-wide,0)
  const row=photo(item,dx,0,wide,t,1,false,{scroll:y,docY:t*.5,start:at})
  const stroke=rect(dx+wide*left,t*.5-8,wide*(right-left)*k,29,'#ffd252cf',3,'mix-blend-mode:multiply;transform:rotate(-.5deg);')
  // Fade clipped neighbours on both edges, without painting over the highlighted text.
  const ml=cap(dx+wide*left-3,0,w*.086),mr=cap(w-dx-wide*right-3,0,w*.086)
  const edges=rect(0,0,w,t,'linear-gradient(90deg,#fcf9ef '+ml*.4+'px,transparent '+ml+'px,transparent '+(w-mr)+'px,#fcf9ef '+(w-mr*.4)+'px)')
  return E(0,0,w,t,row+stroke+edges,'background:#fcf9f1;overflow:hidden;')
 }
 const tape=(x,y,angle=-4)=>rect(x,y,160,39,'repeating-linear-gradient(90deg,#ead8a566 0 2px,#f5e6bd55 3px 4px)',1,'transform:rotate('+angle+'deg);background-color:#ead6a792;box-shadow:0 1px 2px #2a180e24;')
 const nval=(v)=>N(v)+unit
 const footer=(label,value,k=last)=>reveal(k,rect(74,1286,842,2,'#e7ebdb87')+light(label,76,1321,338,52,white,'left',670)+light(value,406,1295,512,92,accent,'right',825))
 switch(id){
 case 'track':{
  const [fx,fy]=R.followPoint(r[0],u),x=fx*W,y=fy*H
  const side=(c+r[0][4]+r[0][6])/3>.49
  const w=cap([...b].length*55+74,238,464)
  const above=(d+r[0][5]+r[0][7])/3>.44
  const lx=side?74:943-w,ly=cap(y+(above?-315:232),154,1221)
  const end=side?lx+w-28:lx+28,ey=ly+63
  const elbow=cap(x+.55*(end-x),63,935)
  const halo=dot(x,y,'#17211db3',31)+dot(x,y,white,22)+dot(x,y,mark,12)
  const badge=slip(lx,ly,w,124,T(b,32,22,w-64,56,carbon,'center',800),'border-radius:3px;')
  const leader=path('M'+x+' '+y+' L'+elbow+' '+ey+' H'+end,'#1b211a6b',10,first)+
   path('M'+x+' '+y+' L'+elbow+' '+ey+' H'+end,paper,5,first)
  const wire=reveal(first,svg(leader)+halo,0)+reveal(last,badge,9)
  return finish((env.transparent?'':bg(a)+floor)+wire,'film')
 }
 case 'fulfill':{
  const n=24,filled=c/b*n
  const panel=light(p.title,79,946,836,47,white,'left',650)+
   reveal(first,light('约定 '+nval(b),80,1038,415,54)+light('已交付 '+nval(c),483,1038,429,54,accent,'right',765))
  const ticks=Array.from({length:n},(_,i)=>{
   const x=78+i*35,k=cap(filled-i,0,1)*pop(between(.06+.59*i/n),.25)
   return rect(x,1158,27,69,'#f7f3db42',3)+rect(x,1158,27*k,69,accent,3)
  }).join('')
  return finish((env.transparent?'':bg(a)+shade)+reveal(enter,panel)+reveal(first,ticks,0)+footer(result[0],result[1]),'film')
 }
 case 'clause':{
  const [,name1,y1,l1,r1,name2,y2,l2,r2]=r[0]
  const stamp=a?.freeze??a?.offset??0
  const source=a?.clip?{...a,offset:stamp,freeze:stamp}:a
  const travel=Math.min(.52,Math.max(.13,(two-one)*dur*.66)),shift=smooth(two-travel/dur,travel)
  const along=(x,y)=>x+(y-x)*shift
  const lineY=along(y1,y2),from=along(l1,l2),to=along(r1,r2)
  const ink1=hit(one,.42)*(1-clamp(shift*3)),ink2=pop(two,.38)
  const page=origin(source,lineY,from,to,837,248,ink1+ink2,3.48)
  const tab=(s,v)=>reveal(v,T(s,38,20,720,51,carbon,'left',780),10)
  const top=tab(name1,1-shift)+tab(name2,shift)+
   rect(748,50,44,6,shift<.5?mark:'#b7ac92')+rect(807,50,44,6,shift>=.5?mark:'#b7ac92')
  const body=slip(73,975,878,404,top+rect(29,104,815,2,'#9e957d91')+E(20,123,837,248,page),'border-radius:2px;')
  const pointer=E(70,1203,29,38,'','background:'+mark+';clip-path:polygon(0 0,100% 50%,0 100%);')
  return finish(turn(enter,body+pointer+tape(449,962,-2),512,1180,-1.1,48),'paper')
 }
 case 'backlog':{
  const rows=[['期初',a],['新签',b],['取消',-c],['完成',-d]]
  const total=Math.max(a+b,1e-7)
  const body=rows.map(([k,n],i)=>{
   const t=read(i,hit(between([0,.24,.49,.72][i]),.27))
   const y=951+i*79,amount=(i===0||n===0?'':n>0?'+':'−')+nval(Math.abs(n))
   const w=Math.abs(n)/total*273*t
   const lineX=i<2?265:538-w
   return reveal(t,light(k,76,y,165,48,white,'left',690)+rect(265,y+25,273,13,'#fff7d229',4)+
     rect(lineX,y+25,w,13,i<2?accent:'#e9ad91',4)+light(amount,562,y-5,357,55,white,'right',770),0,14)
  }).join('')
  return finish(body+footer(p.title,result[1]))
 }
 case 'installments':{
  const payments=R.contractPayments(a,b,c),names=['首款','进度款','尾款']
  const heading=T(p.title,31,17,421,48,carbon,'left',790)+num('共 '+nval(a),462,14,367,52)+rect(30,99,802,3,carbon)
  const parts=payments.map(([pct,amt],i)=>{
   const y=125+97*i,k=i===0?read(1,first):i===1?read(2,hit(between(.5))):last
   const label=T(names[i],33,y,191,47,i===2?mark:carbon,'left',735)
   const ratio=num(N(pct)+'%',220,y,201,48,sub)
   const value=num(nval(amt),443,y-11,381,62,i===2?mark:carbon)
   return reveal(k,label+ratio+value+(i<2?dash(30,y+79,799):rule(471,y+75,331,k)),7)
  }).join('')
  const ticket=slip(74,955,866,436,heading+parts)
  return finish(turn(read(0,enter),ticket+tape(611,938,5),507,1172,-1.6,48),'paper')
 }
 case 'milestones':{
  const spans=R.deliveryDays(r),sameYear=r.every(([,s])=>s.slice(0,4)===r[0][1].slice(0,4))
  const x=[77,381,694],rail=[106,416,727],k=[enter,first,last]
  const str=date=>sameYear?Number(date.slice(5,7))+'月'+Number(date.slice(-2))+'日':date.replaceAll('-','.')
  const row=r.map(([name,date],i)=>{
   let stripe=''
   if(i<2){
    const t=k[i+1]
    stripe=reveal(t,rect(rail[i]+20,1142,271*t,4,i===0?white:accent,2)+
      light(N(spans[i])+'天',rail[i]+39,1079,232,41,i===0?white:accent,'center',675),0)
   }
   return stripe+reveal(k[i],light(name,x[i],991,246,54,i===2?accent:white)+dot(rail[i],1144,i===2?accent:white,14)+
    light(str(date),x[i],1185,243,51,white,'left',750),8)
  }).join('')
  return finish(row+footer(p.title||result[0],result[1]))
 }
 case 'prepaid':{
  const columns=Math.min(18,b)
  const n=Math.min(1,c/b)
  const amount=light(p.title,74,964,437,48,white,'left',675)+light(nval(a),489,939,429,72,white,'right',790)
  const filled=read(2,first)
  const rail=rect(75,1080,839,61,'#fdf7de42',2)+rect(75,1080,n*839*filled,61,accent,2)
  const gaps=b<=columns?Array.from({length:b-1},(_,i)=>rect(74+839*(i+1)/b,1077,5,68,'#2e3834')).join(''):''
  const used=light('已用 '+N(c)+' 个月',76,1180,404,47,white,'left',650)
  const left=light('剩 '+N(b-c)+' 个月',504,1180,409,47,white,'right',650)
  return finish(reveal(read(0,enter),amount)+reveal(read(1,first),rail+gaps)+reveal(filled,used+left)+footer(result[0],result[1]))
 }
 case 'renewal':{
  const toRow=(label,v,k,i)=>reveal(k,T(label,30,26+i*119,171,47,sub)+num(nval(v),201,9+i*119,299,74,carbon))
  const bill=slip(76,986,532,259,toRow('到期',a,enter,0)+dash(30,124,466)+toRow('续约',b,read(1,first),1))
  const added=slip(644,991,275,246,T('另有新签',12,35,251,42,sub,'center')+T(nval(c),13,99,249,65,mark,'center',825),'background:#f7dfaf;')
  return finish(turn(read(0,enter),bill,340,1110,-1.3,58)+turn(read(2,hit(between(.61))),added,784,1105,4,42,54)+footer(p.title,result[1]))
 }
 case 'loupe':{
  const cx=b*W,cy=c*H
  const k=hit(one,.43),radius=216*(.8+.2*k),mag=1+(d-1)*k
  const glass=E(cx-radius,cy-radius,radius*2,radius*2,block(bg(a),'transform-origin:'+cx+'px '+cy+'px;transform:scale('+mag+');position:absolute;left:'+(-cx+radius)+'px;top:'+(-cy+radius)+'px;')+
    rect(0,0,2*radius,2*radius,'linear-gradient(141deg,#ffffff4f,transparent 37%,transparent 75%,#ffffff17)',radius,'box-shadow:inset 0 0 0 8px #fff8e9,inset 0 0 0 11px #201a1340;'),
    'border-radius:50%;overflow:hidden;box-shadow:0 10px 36px #100d0877;')
  const dir=cx>500?-1:1,lx=cx+dir*151,ly=cy+155,ex=cap(lx+dir*108,95,902)
  const pointer=svg(path('M'+lx+' '+ly+' L'+ex+' '+(ly+82)+' L'+ex+' '+Math.max(ly+100,1253),paper,4,last))
  const noteX=cap(ex-74,69,489),noteY=1280
  const title=light(p.title,noteX,noteY,465,62,paper,'left',795)
  const vignette=rect(0,0,W,H,'radial-gradient(circle at '+cx+'px '+cy+'px,transparent 10%,#03080a6b 57%,#0505069a)')
  return finish((env.transparent?'':bg(a)+floor)+reveal(k,(env.transparent?'':vignette)+glass,0)+reveal(last,pointer+dot(ex,Math.max(ly+100,1253),accent,9)+title,9),'film')
 }
 case 'wipe':{
  const k=smooth(Math.max(.02,two-.25/dur),.65)
  const x=W*(1-(1-h)*k)
  const left=bg(a),right=block(bg(c),'clip-path:inset(0 0 0 '+x+'px);')
  const rail=rect(x-3,0,6,H,paper,0,'box-shadow:0 0 8px #130c0755;')+dot(x,805,carbon,48)+dot(x,805,paper,45)+svg(path('M'+(x-8)+' 790 l-15 15 15 15 M'+(x+8)+' 790 l15 15 -15 15',carbon,6))
  const lbl=(s,x,y,w,k)=>reveal(k,light(s,x,y,w,63,white,'center',790))
  return finish(left+right+(env.transparent?'':rect(0,878,W,H-878,'linear-gradient(transparent,#08090785 45%,#0505054d)'))+
   reveal(k,rail,0)+lbl(b,50,1265,x-95,first)+lbl(d,h*W+27,1265,W*(1-h)-135,clamp((k-.69)/.31)),'film')
 }
 case 'contact':{
  const snap=(src,label,x,y,deg,k,at)=>turn(k,slip(x,y,450,394,movie(src,14,14,422,292,at)+T(label,21,314,408,46,carbon,'center',690)),x+225,y+201,deg,55,deg>0?84:-46)
  return finish(snap(a,b,65,987,-5.8,first,0)+snap(c,d,495,1019,4.8,pop(two,.3),two),'paper')
 }
 case 'strip':{
  // Reframe the first reel as the second and third arrive. Every pixel is a
  // moving source, even during the first beat. Each new reel starts at frame 0.
  const at=[0,one,two]
  const k=smooth(one,Math.min(.43,(two-one)*dur*.82)),z=smooth(two,.39)
  const firstH=H-k*(H-848+z*308),lastH=808*z
  const edges=[0,firstH,H-lastH,H]
  const bands=r.map(([src,label],i)=>{
   const y=edges[i],t=edges[i+1]-y
   if(t<.5)return ''
   const clip=movie(src,0,0,W,t,at[i])
   const dim=rect(0,0,W,t,'linear-gradient(122deg,#0d0d0b88,transparent 55%),linear-gradient(0deg,#0806051f,transparent 60%)')
   const flag=light(label,76,i===0?145:55,756,62,white,'left',795)
   const edge=i?rect(0,0,W,7,paper):''
   return E(0,y,W,t,(env.transparent?'':clip+dim)+flag+edge,'overflow:hidden;')
  }).join('')
  return finish(bands+(env.transparent?'':floor),'film')
 }
 case 'quote':{
  const q=origin(a,b,c,d,842,161,hit(between(.52)),3.2)
  const print=slip(80,977,866,185,E(12,12,842,161,q))+tape(439,960,-1)
  return finish(turn(first,print,510,1060,-1.4,48)+reveal(last,light('“'+h+'”',77,1209,861,81,accent,'center',835)+rule(218,1341,594,last,accent)))
 }
 case 'proof':{
  const q=origin(b,c,d,h,809,192,last,3.4,Math.max(0,one-.2/dur))
  const clip=slip(76,992,871,355,T(p.title,33,21,786,52,carbon,'left',790)+rect(33,102,804,2,carbon)+E(31,129,809,192,q))
  return finish((env.transparent?'':bg(a)+floor)+turn(first,clip+tape(659,978,4),505,1157,-2.4),'film')
 }
 case 'filepair':{
  const row=(i,k,start)=>{
   const [src,label,y,left,right]=r[i]
   const prev=E(174,13,677,157,origin(src,y,left,right,677,157,pop(start+.08,.29),3.4,start))
   const flag=rect(14,13,154,157,i?mark:carbon,2)+T(label,24,55,133,44,paper,'center',785)
   return turn(k,slip(77,1003+i*204,864,183,flag+prev),510,1100+204*i,i?1.1:-1.3,47)
  }
  return finish(row(0,first,0)+row(1,pop(two,.29),two),'paper')
 }
 case 'pricetag':{
  const k=first,x=d*W,y=h*H
  const string=svg(path('M'+(x+99)+' -72 Q'+(x-17)+' '+(y*.4)+' '+(x+100)+' '+(y+33),paper,5,k))
  const hole=dot(100,32,'#cbb79c',18)+dot(100,32,'#5e482d',10)
  const value=T(p.title,40,65,431,50,carbon,'left',795)+dash(39,146,431)+
   T(nval(b),39,158,410,53,sub)+reveal(last,svg(path('M35 216 Q100 203 '+Math.min(440,45+nval(b).length*45)+' 178',mark,6,last)),0)+
   reveal(last,num(nval(c),35,220,431,101,mark,'left',835)+T('价差  '+result[1],39,366,427,42,carbon,'left',710))
  const tag=slip(x,y,512,449,hole+value,'border-radius:12px;')
  const slope=-5+Math.sin(Math.max(0,u-one)*dur*8)*Math.exp(-Math.max(0,u-one)*dur*3)*6
  return finish((env.transparent?'':bg(a)+floor)+reveal(k,string,0)+turn(k,tag,x+100,y+32,slope,-165),'film')
 }
 case 'commission':{
  const fee=a*b/100
  const feeText=fee&&fee<.00005?'不足0.0001'+unit:nval(fee)
  const split=673,paperH=383
  const tooth=E(split-12,0,24,paperH,'','background:radial-gradient(circle at 12px 12px,#3e291d52 4px,transparent 4.8px);background-size:24px 24px;')
  const line1=T(p.title,32,23,319,47,carbon,'left',810)+num(nval(a),340,19,292,49,carbon)+dash(32,101,599)
  const line2=T('佣金率',32,125,205,43,sub)+reveal(read(1,hit(between(.78))),num(N(b)+'%',277,109,357,61))
  const line3=rect(30,214,600,3,carbon)+reveal(last,T(result[0],33,265,226,52,carbon)+num(result[1],240,232,389,84,mark))
  const left=slip(72,1005,split,paperH,line1+line2+line3+tooth)
  const stub=slip(72+split,1005,219,paperH,T('佣金',16,75,188,52,mark,'center',830)+rule(44,149,132,1)+reveal(last,T(feeText,11,178,197,60,carbon,'center',840)),'background:#ffebc0;')
  const peel=block(stub,'transform-origin:746px 1011px;transform:translate('+9*last+'px,'+23*last+'px) rotate('+last*4+'deg);')
  return finish(turn(first,left+peel,531,1193,-1.3,60),'paper')
 }
 case 'waterfall':{
  const amounts=[a,c,h,g],names=[p.title,b,d,f]
  const costs=c+h+g,top=Math.max(1e-8,a,costs),debt=Math.max(0,costs-a)
  const fills=[white,'#e9c081','#fead8f','#f2dfb6']
  const cursor=[0,.13,.44,.72]
  const rows=amounts.map((v,i)=>{
   const k=pop(between(cursor[i]),.34)
   const left=i?a-amounts.slice(1,i+1).reduce((sum,v)=>sum+v,0):0
   const xp=267+404*Math.max(0,left+debt)/top
   const wide=404*Math.min(1,v/top)
   const ya=925+87*i
   return reveal(k,light(names[i],71,ya,179,i?45:52,white,'left',i?680:805)+
    rect(267,ya+21,404,23,'#fdf9e023',3)+rect(xp,ya+21,wide*k,23,fills[i],3)+
    light((i?'−':'')+nval(v),680,ya-6,245,54,i?fills[i]:white,'right',800),0,16)
  }).join('')
  const zero=debt>0?reveal(first,rect(267+404*debt/top,933,2,332,'#fff9e7bc'),0):''
  return finish(rows+zero+footer(result[0],result[1]))
 }
 case 'breakeven':{
  const contribution=nval(a-b)
  const base=rect(71,959,853,2,'#faf6e1aa')+rect(71,1112,853,2,'#faf6e1aa')+
    light('固定成本',72,987,211,45,white,'left',640)+light(nval(c),281,972,642,76,white,'right',810)
  const part=light('单件贡献',72,1145,214,45,white,'left',640)+light(contribution,288,1129,636,75,white,'right',810)
  const target=slip(72,1260,859,168,T(result[0]==='至少售出'&&p.title?p.title:result[0],31,53,284,50)+num(result[1],316,17,511,92,mark),'border-radius:3px;')
  if(p.priceFirst){
   const item=(label,v,i)=>light(label,72,987+i*158,214,45,white,'left',640)+light(v,290,972+i*157,632,75,white,'right',810)
   const lines=rect(71,959,853,2,'#faf6e1aa')+rect(71,1112,853,2,'#faf6e1aa')
   const swap=smooth(two,Math.min(.26,(1-two)*dur*.5)),answer=pop(R.resultTime(p,env.ctx),.26)
   const initial=reveal(read(0,enter),item('每'+d+'售价',nval(a),0))+reveal(first,item('变动成本',nval(b),1))
   const later=item('每'+d+'贡献',contribution,0)+item('固定成本',nval(c),1)
   return finish(reveal(enter,lines+reveal(1-swap,initial,-42)+reveal(swap,later,42))+turn(answer,target,493,1320,-1.4,46))
  }
  return finish(reveal(enter,base)+reveal(first,part)+turn(last,target,493,1320,-1.4,46))
 }
 case 'usage':{
  const money=(v,rate)=>{const k=v*rate/1e6;return k>0&&k<.00005?'不足0.0001'+unit:nval(k)}
  const ticket=(x,name,n,rate,k)=>reveal(k,light(name+'  ·  token',x,981,391,43,white,'left',650)+
   light(N(n),x,1034,395,83,white,'left',815)+rect(x,1164,387*k,3,accent)+
   light('计费 '+money(n,rate),x,1188,390,45,white,'left',695))
  return finish(ticket(74,'输入',a,c,first)+ticket(523,'输出',b,d,hit(between(.55)))+footer(p.title,result[1]))
 }
 case 'target':{
  const max=Math.max(a,b),k1=b/max,k2=a/max
  const x=78,y=1228,w=836,tip=x+w*k1
  const show=light(result[1],282,1033,627,127,accent,'right',825)
  const rail=rect(x,y,w,23,'#faf5e642',3)+rect(x,y,w*k2*last,23,accent,3)
  const ticks=Array.from({length:41},(_,i)=>rect(x+i*w/40,y+38,2,i%5?10:24,'#fff9ec8c')).join('')
  const flag=rect(tip-2,y-31,5,86,white,2)+dot(tip,y-28,white,8)
  return finish(mast()+reveal(first,rail+ticks+flag,0)+reveal(last,light(result[0],74,1090,219,53)+show)+
   reveal(first,light('目标 '+nval(b),75,1321,386,46,white,'left',690))+
   reveal(read(1,last),light('实际 '+nval(a),477,1321,442,46,accent,'right',740)))
 }
 case 'yoy':{
  const width=866
  const base=T(p.title,31,14,508,50,carbon,'left',820)+T('单位  '+unit,558,25,267,36,sub,'right',625)+rect(30,95,805,3,carbon)
  const row=(y,key,val,k)=>reveal(k,T(key,32,y,286,45,sub,'left',680)+num(N(val),343,y-15,478,64),12)
  const pencil=rect(0,0,780,82,'linear-gradient(170deg,#ffd457cf,#ffdf7b8a)',3,'clip-path:polygon(1% 13%,98% 3%,100% 88%,0 97%);')
  const answer=reveal(last,E(39,331,780,82,pencil,'transform:rotate(-.4deg)')+T(result[0],50,339,273,48,carbon,'left',780)+num(result[1],345,321,455,73,mark,'right',820))
  const page=slip(77,960,width,449,base+row(126,a,b,1)+dash(32,210,800)+row(227,c,d,last)+answer,'border-radius:2px;')
  return finish(turn(first,page+tape(634,938,3),496,1194,-1.35,58),'paper')
 }
 case 'coverage':{
  const max=Math.max(a,b,1e-7),w=840,x=74,y=1183
  const L=x+Math.min(a,b)*w/max,Rx=x+w
  const label=(s,n,xx,k)=>reveal(k,light(s,xx,965,389,42,white,'left',640)+light(nval(n),xx,1027,405,78,white,'left',805))
  const width=(Rx-L)*last
  const band=rect(x,y,w,62,'#ffffff31',1)+rect(x,y,(L-x)*first,62,'#fff5da',1)+
   rect(L,y,width,62,a<b?'repeating-linear-gradient(-55deg,#fca989 0 11px,#9c5544 11px 18px)':accent,1)
  return finish(label('可动用',a,74,first)+label(p.title||'本期到期',b,514,read(1,hit(between(.56))))+reveal(first,band)+
   reveal(last,rect(L-2,y-12,4,85,white,2))+footer(result[0],result[1]))
 }
 case 'interest':{
  const bp=round((c-b)*100)
  const pair=light(N(b)+'%',72,1020,351,111,white,'left',785)+
   reveal(read(2,last),light(N(c)+'%',548,1020,366,111,accent,'right',810)+svg(path('M421 1096 H535 L506 1071 M535 1096 L506 1121',white,7,last)),0)
  const base=light('本金 '+nval(a),73,949,472,44,white,'left',665)+light('单利 · 本金不变',562,958,354,37,white,'right',600)
  const bpText=bp===0?'利率不变':S(bp)+' 个基点'
  return finish(reveal(read(0,enter),base)+reveal(read(1,first),pair)+reveal(last,light(bpText,76,1187,840,46,accent,'right',745))+footer(p.title||result[0],result[1]))
 }
 default:throw Error('未实现的真人场景 '+id)
 }
}
})(globalThis.Reels)
