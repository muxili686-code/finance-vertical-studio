// Vertical compositions. Each frame is evaluated at an absolute shot fraction.
(function(g){
'use strict'
const R=g.Reels
const {fmt:N,signed:S,pct:P,sum,has}=R
const clamp=x=>Math.min(1,Math.max(0,x))
const ease=x=>1-(1-clamp(x))**3
const fixed=x=>Math.round(x*1000)/1000
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const E=(x,y,w,h,body='',css='')=>'<div style="position:absolute;left:'+x+'px;top:'+y+'px;width:'+w+'px;height:'+h+'px;box-sizing:border-box;'+css+'">'+body+'</div>'
const layer=(s,css='')=>E(0,0,1080,1574,s,css)
const rect=(x,y,w,h,c,r=0,css='')=>E(x,y,w,h,'','border-radius:'+r+'px;background:'+c+';'+css)
const ink='#0c191d',white='#f7f6ed',muted='#bcc9c8',brick='#ff987f',pale='#f4efdf',hair='#ffffff35'
function text(s,x,y,w,px=52,color=white,align='left',weight=650,style=''){
 const width=[...String(s)].reduce((n,c)=>n+(/[\u0000-\u007F]/.test(c)?(/[MW@%]/.test(c)?1.1:.73):1.03),0)
 const size=Math.min(px,Math.floor(w/Math.max(1,width)))
 return E(x,y,w,Math.ceil(px*1.34),esc(s),'display:flex;align-items:center;justify-content:'+({left:'flex-start',center:'center',right:'flex-end'}[align])+';white-space:nowrap;font:'+weight+' '+size+'px/1.18 Mont,Mi,Microsoft YaHei,sans-serif;font-variant-numeric:tabular-nums;color:'+color+';'+style)
}
const svg=(body,w=1080,h=1574)=>'<svg xmlns="http://www.w3.org/2000/svg" width="'+w+'" height="'+h+'" viewBox="0 0 '+w+' '+h+'" style="position:absolute;left:0;top:0;overflow:visible">'+body+'</svg>'
const path=(d,c,sw=5,k=1,dash='')=>'<path d="'+d+'" fill="none" stroke="'+c+'" stroke-width="'+sw+'" stroke-linecap="round" stroke-linejoin="round" '+(dash?'stroke-dasharray="'+dash+'"':k<1?'pathLength="1" stroke-dasharray="1" stroke-dashoffset="'+fixed(1-k)+'"':'')+'/>'
const line=(x,y,a,b,c=hair,sw=3,k=1)=>svg(path('M'+x+' '+y+' L'+a+' '+b,c,sw,k))
const dot=(x,y,c,r=12)=>rect(x-r,y-r,2*r,2*r,c,r)
function arrow(x,y,a,b,c,k,s=6){
 const angle=Math.atan2(b-y,a-x),head=25
 const tip=ang=>[a-head*Math.cos(ang),b-head*Math.sin(ang)].join(' ')
 return svg(path('M'+x+' '+y+' L'+a+' '+b,c,s,k)+(k>.94?path('M'+tip(angle-.57)+' L'+a+' '+b+' '+tip(angle+.57),c,s):''))
}
function motion(body,k,dy=30,dx=0,z=.02){
 if(k<=0)return ''
 return layer(body,'opacity:'+fixed(clamp(k*1.4))+';transform:translate('+fixed(dx*(1-k))+'px,'+fixed(dy*(1-k))+'px) scale('+fixed(1-z*(1-k))+');')
}
function image(v,x,y,w,h,lookup,isProp=false,zoom=1,ox=.5,oy=.5,contain=false,opts={}){
 const [file,i]=(isProp?R.props:R.photos)[v]||[null,-1]
 const url=lookup(file?'assets/studio/'+file+'.png':v)
 const size=Math.max(w,h)*zoom
 const style=i<0?'width:100%;height:'+(opts.scroll==null?'100%':opts.docY!=null?'auto':'auto;min-height:100%')+';object-fit:'+(isProp||contain?'contain':'cover')+';object-position:'+ox*100+'% '+oy*100+'%;transform-origin:'+ox*100+'% '+oy*100+'%;transform:'+(opts.scroll==null?'':'translateY(calc('+(opts.docY??opts.scroll*h)+'px - '+opts.scroll*100+'%)) ')+'scale('+zoom+');':
  'width:'+size*2+'px;height:'+size*2+'px;left:'+(-(i%2)*size-(size-w)*ox)+'px;top:'+(-Math.floor(i/2)*size-(size-h)*oy)+'px;'
 const css='position:absolute;max-width:none;inset:0;'+style
 const node=opts.movie?'<canvas data-movie="'+esc(opts.movie)+'" data-frame="'+opts.frame+'" style="'+css+'"></canvas>':'<img alt="" src="'+esc(url)+'" style="'+css+'">'
 return E(x,y,w,h,node,'overflow:hidden;'+(isProp?'filter:drop-shadow(0 18px 15px #0007);':''))
}
function overlays(list,u,theme='gold',ctx){
 if(list==null)return ''
 const [a,b,d]=R.themes[theme]||R.themes.gold
 return R.layerSettings(list,ctx).map(q=>{
  const {kind,value,x,y,w,h,from,to}=q
  if(u<from||u>=to&&to<1)return ''
  const k=ease((u-from)/Math.min(.095,(to-from)*.5)),fade=to===1?1:clamp((to-u)/.05)
  const center=(col=white)=>text(value,x+8,y+(h-Math.min(h*.63,65)*1.34)/2,w-16,Math.min(h*.63,65),col,'center',800)
  let out=''
  const parts=value.split('/').map(s=>s.trim())
  const r=Math.min(w,h),mx=x+w/2,my=y+h/2
  switch(kind){
   case 'frame':
    for(const j of [-1,1])for(const d0 of [-1,1]){
     const l=mx+j*(w/2-5),t=my+d0*(h/2-5)
     out+=svg(path('M'+(l-j*r*.24)+' '+t+'H'+l+'V'+(t-d0*r*.24),a,8,k))
    }
    break
   case 'tick':out=svg(path('M'+(x+.08*w)+' '+my+'l'+(.27*w)+' '+(.36*h)+' '+(.58*w)+' '+(-.72*h),b,Math.max(7,r*.12),k));break
   case 'cross':out=line(x+7,y+7,x+w-7,y+h-7,brick,Math.max(8,r*.11),clamp(k*1.6))+line(x+w-7,y+7,x+7,y+h-7,brick,Math.max(8,r*.11),clamp(k*2.5-1.5));break
   case 'target':
    out=E(mx-r*.31,my-r*.31,r*.62,r*.62,'','border:6px solid '+a+';border-radius:50%')
    for(const dir of [-1,1])out+=line(mx+dir*r*.17,my,mx+dir*r*.48,my,a,6,k)+line(mx,my+dir*r*.17,mx,my+dir*r*.48,a,6,k)
    out+=dot(mx,my,brick,r*.038);break
   case 'serial':case 'versus':
    out=rect(mx-r/2,my-r/2,r,r,kind==='versus'?brick:a,r/2)+text(value,mx-r*.42,my-r*.3,r*.84,r*.45,ink,'center',850)
    if(kind==='versus')out+=E(mx-r*.448,my-r*.448,r*.896,r*.896,'','border-radius:50%;border:3px solid '+ink)
    break
   case 'fraction':
    out=rect(x,y,w,h,d+'ef',9)+line(x+w*.08,my,x+w*.92,my,a,4,k)+parts.map((s,i)=>text(s,x+12,y+h*(.06+i*.51),w-24,h*.27,i?white:a,'center')).join('');break
   case 'legend':
    out=rect(x,y,w,h,d+'ed',10)+parts.map((s,i)=>dot(x+w*(.06+.48*i),my,i?b:a,r*.11)+text(s,x+w*(.11+.48*i),y+.19*h,w*.38,h*.45,white)).join('');break
   case 'chip':
    out=rect(x,y,w,h,d,9,'border:4px solid '+a)+center(a);break
   case 'meter':
    for(let i=0;i<5;i++)out+=rect(x+w*.202*i,y+h*(.72-.18*i),w*.157,h*(.28+.18*i),i+.5<=+value*k?b:'#b8cfcc55',7)
    break
   case 'foot':
    out=rect(x,y,w,h,d+'e8',6)+text(parts[0],x+w*.025,y+h*.08,w*.13,h*.41,a,'center',820)+text(parts[1],x+w*.17,y+h*.17,w*.80,h*.48,white);break
   case 'labelpin':
    out=dot(x+w*.04,y+h*.87,a,10)+line(x+w*.04,y+h*.87,x+w*.205,my,a,5,k)+rect(x+w*.19,y,w*.81,h*.76,d+'ec',8)+text(value,x+w*.23,y+h*.095,w*.735,h*.41,white);break
   case 'mini':{
    const nums=value.split(',').map(Number),lo=Math.min(...nums),hi=Math.max(...nums)
    const pts=nums.map((t,i)=>[x+w*(.06+.88*i/(nums.length-1)),y+h*(hi===lo?.5:.81-.62*(t-lo)/(hi-lo))])
    out=rect(x,y,w,h,d+'ee',11)+svg(path('M'+pts.map(q=>q.join(' ')).join(' L'),b,6,k))
    if(k>.95)out+=dot(...pts.at(-1),a,8)
    break
   }
   case 'type':{
    const a0=[...value],l=clamp((u-from)/(to-from)*1.8)
    out=rect(x,y,w,h,d+'ec',7)+text(a0.slice(0,Math.ceil(l*a0.length)).join('')+(l<1?'▏':''),x+w*.05,y+h*.15,w*.9,h*.51,white);break
   }
   case 'receipt':
    out=rect(x,y,w,h,pale,5)+text(parts[0],x+.04*w,y+h*.19,w*.41,h*.44,ink)+text(parts[1],x+.47*w,y+h*.11,w*.49,h*.55,ink,'right',820)
    for(let i=0;i<22;i++)out+=rect(x+w*(.04+i*.042),y+h*.89,w*.02,3,'#827e70')
    break
   case 'rangebar':
    out=rect(x,y,w,h,d+'e8',12)+rect(x+w*.07,my-6,w*.86,12,'#ffffff34',8)+rect(x+w*.07,my-6,w*.86*+value*.01*k,12,a,8)+dot(x+w*(.07+.86*+value*.01*k),my,a,Math.min(r*.2,w*.06));break
   case 'ring':out=E(x,y,w,h,svg(path('M'+w*.77+' '+h*.07+' C'+(-w*.18)+' '+(-h*.21)+' '+(-w*.24)+' '+h*1.12+' '+w*.6+' '+h*.96+' S'+w*.93+' '+(-h*.14)+' '+w*.42+' '+h*.1,a,9,k),w,h));break
   case 'arrow':out=arrow(x,y+h,x+w,y,a,k,10);break
   case 'under':out=rect(x,y+h*.36,w*k,h*.48,a+'b8',5,'transform:rotate(-2deg)');break
   case 'stamp':out=E(x,y,w,h,text(value,8,h*.07,w-16,h*.57,brick,'center',850),'border:7px double '+brick+';transform:rotate(-5deg);background:#0c161ad9');break
   case 'metric':case 'question':out=E(x,y,w,h,text(value,0,0,w,h*.74,a,'center',850),'filter:drop-shadow(1px 4px 6px #000)');break
   case 'strike':out=rect(x,y,w,h,d+'dc',10)+center()+line(x+8,y+h*.65,x+w-8,y+h*.35,brick,8,k);break
   case 'step':{
    const [i,n]=value.split('/').map(Number)
    R.must(i>=0&&i<=n&&n>0&&Number.isInteger(n)&&Number.isInteger(i),'进度格式为 当前 / 总数')
    out=rect(x,y,w,h,d+'ee',6)+center()+rect(x,y+h-6,w*i/n*k,6,a)
    break
   }
   case 'percent':{
    const radius=Math.min(w,h)*.42,frac=+value*k/100
    out=E(x,y,w,h,svg('<circle cx="'+w/2+'" cy="'+h/2+'" r="'+radius+'" fill="'+d+'" stroke="#ffffff44" stroke-width="13"/><circle cx="'+w/2+'" cy="'+h/2+'" r="'+radius+'" fill="none" stroke="'+a+'" stroke-width="13" stroke-dasharray="'+frac+' 1" pathLength="1" transform="rotate(-90 '+w/2+' '+h/2+')"/>',w,h)+text(value+'%',w*.17,h*.34,w*.66,h*.24,white,'center',800))
    break
   }
   case 'code':out=rect(x,y,w,h,d,5)+rect(x,y,w*.035,h,b)+center();break
   case 'timer':{
    const t=Math.max(0,Math.ceil(+value*(to-u)/(to-from)))
    out=rect(x,y,w,h,a,18)+text(String(t).padStart(2,'0'),x+8,y+h*.05,w-16,h*.68,ink,'center',850);break
   }
   case 'pin':out=rect(x,y,w,h,d+'ec',h/2)+dot(x+h/2,y+h/2,brick,h*.22)+dot(x+h/2,y+h/2,d,h*.09)+text(value,x+h,y+h*.14,w-h-15,h*.5,white);break
   case 'scale':{
    out=rect(x,y,w,h,d+'ed',8)
    for(let i=0;i<20;i++)out+=rect(x+w*.04+i*w*.046,y+h*.28,w*.032,h*.44,i<+value*k/5?b:'#ffffff35',3)
    break
   }
   case 'divider':out=rect(x,y+h*.48,w,4,a)+rect(x+w*.21,y,w*.58,h,d)+text(value,x+w*.22,y+h*.16,w*.56,h*.5,white,'center');break
   case 'ribbon':out=E(x,y,w,h,text(value,6,h*.13,w-h*.34,h*.52,ink,'center',780),'background:'+a+';clip-path:polygon(0 0,100% 0,91% 50%,100% 100%,0 100%)');break
   case 'compare':out=value.split('/').map((v,i)=>rect(x+i*w*.51,y,w*.49,h,i?b:a,7)+text(v.trim(),x+i*w*.51+5,y+h*.16,w*.49-10,h*.5,ink,'center',800)).join('');break
   case 'date':out=rect(x,y,w,h,pale,9)+rect(x,y,w,9,brick)+center(ink);break
   case 'delta':out=rect(x,y,w,h,d+'f0',h/2)+center(b);break
   case 'source':out=rect(x,y,w,h,'#061013c9',5)+center(muted);break
   case 'warning':out=rect(x,y,w,h,brick,6)+center(ink);break
   case 'quote':out=rect(x,y,w,h,pale,2)+rect(x,y,10,h,a)+center(ink);break
   case 'name':out=rect(x,y,w,h,d+'ef')+rect(x,y+h-5,w*k,5,a)+center();break
   case 'note':out=rect(x,y,w,h,d+'ee',10)+rect(x,y,9,h,b)+center();break
   default:out=rect(x,y,w,h,a,6)+center(ink)
  }
  return layer(out,'opacity:'+fixed(k*fade)+';transform:translateY('+fixed((1-k)*14)+'px);z-index:83;pointer-events:none;')
 }).join('')
}
function render(p,u,env={}){
 const result=R.validate(p),id=p.scene.slice(3),r=p.data,[a,b,c]=r[0]||[],n=r.length
 const v=r.map(x=>x[1]),unit=p.unit||'',def=R.catalog[p.scene]
 const [gold,jade,dark,mid]=R.themes[p.theme||'gold'],colors=[gold,jade,'#92a9ef',brick,'#d1a9f1','#ece6d4']
 const lookup=env.lookup||((v)=>v)
 const [one,two]=R.cues(p,env.ctx)
 u=clamp(u)
 // A cue is the landing time. A short ease starts just before it.
 const fx=(at,len=.115)=>ease((u-at+Math.min(at,len)*.67)/Math.min(len,1-at+.06))
 const first=fx(one),last=fx(two),intro=ease(.16+u*7)
 const part=(i,count=n)=>fx(one+(two-one)*i/Math.max(1,count-1),Math.min(.13,(two-one)/Math.max(1,count-1)))
 const after=fx(two+(1-two)*.4)
 const photo=(key,x=0,y=0,w=1080,h=1574,z=1,contain=false,opts={})=>{
  const ref=typeof key==='object'?key:{image:key}
  let value=ref.image
  if(ref.clip){
   const rate=env.ctx?.d??def.seconds,age=Math.max(0,Math.min(u,opts.stop??1)-(opts.start||0))*rate
   const f=R.mediaTime(ref,age,env.lengthOf?.(ref.clip))
   if(env.frameAt)value=env.frameAt(ref.clip,f)
   else if(env.preview?.(ref.clip)){value='';opts={...opts,movie:ref.clip,frame:f}}
   else value=ref.poster||'街景'
  }
  const fit=ref.fit?ref.fit==='contain':contain
  return image(value,x,y,w,h,lookup,false,z*(ref.zoom||1),ref.x??.5,ref.y??.5,fit,opts)
 }
 const obj=(key,x,y,size)=>image(key,x,y,size,size,lookup,true)
 const txt=(s,y,size=68,col=white)=>text(s,68,y,904,size,col,'center',750)
 const card=(x,y,w,h,fill=mid)=>rect(x,y,w,h,fill,22,'box-shadow:0 20px 44px #0002;')
 const label=(s,x,y,w,col=gold)=>rect(x,y,w,67,col,8)+text(s,x+12,y+6,w-24,40,ink,'center',750)
 const show=(s,k=first,dy=34,dx=0,z=.015)=>motion(s,k,dy,dx,z)
 const rows=f=>r.map((row,i)=>f(row,i,part(i))).join('')
 const bar=(x,y,w,h,k,col)=>rect(x,y,w,h,'#ffffff13',h/2)+rect(x,y,w*clamp(k),h,col,h/2)
 const cap=(s,x,y,w,col=muted)=>text(s,x,y,w,38,col,'left',550)
 const grid=Array.from({length:7},(_,i)=>line(0,370+i*128,1080,370+i*128,'#ffffff07',2)).join('')
 const shade=rect(0,0,1080,1574,'linear-gradient(180deg,#05101555,transparent 35%,#071117ad 51%,#061015f7 83%,#061015)')
 const backdrop=(key=p.img)=>photo(key,0,0,1080,1574,1.06+u*.055)
 const pair=p.spoken&&!def.presenter&&R.supportsSpeech(p.scene)
 if(def.feature||def.presenter||pair){
  const view=(def.presenter||pair?R.drawPresenter:R.drawFocus)(pair?'metrics':id.slice(2),{env,p,u,r,a,b,c,n,unit,result,colors,gold,jade,dark,mid,brick,ink,pale,muted,white,hair,
   part,first,last,after,intro,one,two,fx,clamp,ease,layer,E,text,svg,path,rect,line,arrow,dot,photo,obj,txt,show,esc})
  return '<div class="rv-feature'+(def.presenter||pair?' rv-presenter':'')+'" style="position:absolute;inset:0;width:1080px;height:1920px;overflow:hidden;font-family:Mi,Microsoft YaHei,sans-serif">'+view+'</div>'
 }
 const host=R.hostIds.has(id)
 const base=rect(0,0,1080,1574,'radial-gradient(ellipse at 8% 22%,'+mid+','+dark+' 68%,#080f13)')
 const presenterShade=rect(0,0,1080,1574,'linear-gradient(#0610101a,transparent 35%,#0610182b 46%,#05141cce 72%,#091217)')
 let bg=host?(env.host?env.host+presenterShade:backdrop()+shade):base+grid
 const top=show(rect(68,122,45,6,gold)+text(p.brow??def.group,132,100,530,35,gold,'left',600)+text(p.title,65,177,p.avatar&&env.avatar?662:912,79,white,'left',800),intro,12)
 let header=!host,body=''
 const footer=()=>p.showSource===true&&p.source?rect(68,1207,910,2,hair)+text(p.source,68,1223,910,33,muted,'left',500):''
 // Leave the result on screen for reading after the last operand lands.
 const summary=(pair,k=fx(two+Math.min(.07,(1-two)*.4)))=>show(rect(68,990,8,162,gold)+text(pair[0],103,979,870,40,muted)+text(pair[1],98,1045,879,86,gold,'left',800),k)
 switch(id){
 case 'ask':case 'close':{
  const close=id==='close'
  body=show(obj(p.prop,53,771,368),first,62,-24,.075)+show(
   text(p.title,426,823,555,61,white,'left',760)+rect(428,929,92,7,gold),intro)
  body+=show(text(a,425,965,558,60,gold,'left',800)+(close?text(b,426,1073,559,45,white):''),last)
  break
 }
 case 'badges':{
  body=show(txt(p.title,735,70),intro)
  const w=870/n
  body+=rows(([o,t],i,k)=>{
   const x=74+i*(w+13)
   return show(card(x,878,w,335,i===n-1?gold:pale)+obj(o,x+(w-217)/2,900,217)+text(t,x+9,1126,w-18,48,ink,'center',800),k,58,-12,.04)
  });break
 }
 case 'pivot':case 'rule':case 'big':{
  body=show(text(p.title,68,784,903,54,white),intro)
  if(id==='pivot'){
   body+=show(text(a,68,883,800,84,white),first)+line(65,972,65+Math.min(790,[...a].length*88),907,brick,12,fx((one+two)/2))
   body+=show(text(b,68,1022,915,104,gold,'left',850),last,20,65)
  }else if(id==='big'){
   body+=show(text(a,64,850,913,154,gold,'left',850),first,56,0,.08)+show(text(b,72,1081,903,51),last)
  }else body+=show(rect(70,889,10,242,gold)+text(a,110,885,858,72,gold),first)+show(text(b,112,1021,851,52),last)
  break
 }
 case 'quote':{
  body=show(text(p.title,68,737,910,54),intro)
  body+=show(card(61,837,933,334,pale)+text(a,102,852,841,49,ink)+text(c,102,1062,841,49,ink),first)
  body+=show(rect(94,989,Math.min(843,[...b].length*76+30)*last,64,gold)+text(b,101,942,838,72,ink),last,0)
  break
 }
 case 'field':case 'window':{
  const wide=id==='window',v=env.clip||p.img
  header=false
  bg=wide?base+layer(backdrop(p.img),'opacity:.15;'):(env.clip?photo(v):backdrop())+shade
  if(wide){
   body=show(text(p.title,64,182,661,74)+rect(0,370,1080,624,'#070e12')+photo(v,0,378,1080,608,1,!!env.clip||R.local(v))+rect(0,986,1080,5,gold),first)
   body+=show(txt(a,1046,52),last)
  }else body=show(label(a,68,823,335)+text(p.title,64,924,902,82),first)+show(text(b,68,1060,903,51,gold),last)
  if(p.avatar!==false&&env.avatar)body+=env.avatar
  break
 }
 case 'inspect':{
  const w=906,h=636,x=68,y=345,mx=x+w*b/100,my=y+h*c/100
  const l=Math.min(591,Math.max(66,mx+(b>50?-439:84))),t=Math.max(377,Math.min(my-188,627))
  body=photo(p.img,x,y,w,h)+show(dot(mx,my,white,17)+dot(mx,my,brick,11),first)
  body+=line(mx,my,l+176,t+176,gold,5,last)
  body+=show(E(l,t,352,352,photo(p.img,176-(mx-x)*2,176-(my-y)*2,w*2,h*2),'border-radius:50%;overflow:hidden;outline:8px solid '+gold+';box-shadow:0 20px 40px #000a')+txt(a,1042,55,gold),last,0,0,.13)
  break
 }
 case 'split':case 'strip':{
  const h=820/n
  body=rows(([pic,name],i,k)=>{
   const y=330+i*h
   return E(63,y,918,h-10,photo(pic,0,0,918,h-10,1.12-.1*k)+rect(0,0,918,h,'linear-gradient(90deg,#040b10ba,transparent 76%)')+
    text('0'+(i+1),35,h/2-68,158,37,gold)+text(name,32,h/2-15,810,62),'overflow:hidden;clip-path:inset(0 0 '+(100-100*k)+'% 0);border-radius:12px')
  });break
 }
 case 'news':{
  header=false;bg=backdrop()+shade
  body=show(rect(0,744,956,387,pale)+rect(0,744,956,13,gold)+text(a,69,781,840,42,ink)+text(b,64,850,840,76,ink),first,0,-102)
  body+=show(text(p.title,68,995,829,53,'#255652'),last)
  break
 }
 case 'price':case 'before':{
  const price=id==='price'
  bg=base+layer(photo(p.img||(p.prop==='咖啡'?'萃取':'书桌'),0,0,1080,1210),'opacity:.13;mask-image:linear-gradient(black,transparent)')
  body=show(obj(p.prop,67,398,457),intro,0,-75,.08)
  const items=price?[['单价',N(a)+unit],['数量','× '+N(b)]]:r.map(x=>[x[0],N(x[1])+unit])
  items.forEach(([name,value],i)=>{
   const y=374+i*258
   body+=show(cap(name,569,y,393)+text(value,562,y+57,421,81,i?gold:white)+rect(564,y+192,411,2,hair),i?last:first,16,65)
  })
  break
 }
 case 'dilution':{
  ;[b,b+c].forEach((total,i)=>{
   const x=294+i*450,k=i?last:first,ratio=a/total,col=colors[i]
   const ring=svg('<circle cx="'+x+'" cy="612" r="168" fill="none" stroke="'+hair+'" stroke-width="46"/><circle cx="'+x+'" cy="612" r="168" fill="none" stroke="'+col+'" stroke-width="46" pathLength="1" stroke-dasharray="'+k*ratio+' 1" transform="rotate(-90 '+x+' 612)"/>')
   body+=show(text(i?'增发后':'增发前',x-202,309,404,47,muted,'center')+ring+text(P(ratio),x-131,565,262,70,col,'center',840)+text(N(a)+' / '+N(total),x-206,843,412,43,white,'center'),k)
  })
  break
 }
 case 'surprise':{
  const lo=Math.min(0,...v),hi=Math.max(0,...v),Y=x=>832-(x-lo)*361/((hi-lo)||1)
  body=line(71,Y(0),955,Y(0),hair,4)+cap('单位 · '+unit,70,311,848)
  body+=rows(([s,x],i,k)=>{
   const l=126+i*468,y=Y(x*k),z=Y(0)
   const col=i?gold:jade
   return rect(l+24,Math.min(y,z),255,Math.max(2,Math.abs(y-z)),i?gold:'#80d8c644',6,i?'':'border:4px solid '+jade)+
    show(text(N(x),l,Math.min(y,z)-83,306,54,col,'center')+text(s,l,869,306,46,white,'center'),k)
  })
  body+=show(svg(path('M70 '+Y(v[0])+'H970',jade,4,1,'15 12')),first)
  break
 }
 case 'cash':{
  const low=Math.min(0,a,b),high=Math.max(0,a,b),ratio=507/(high-low||1),zero=420-low*ratio
  ;[['净利润',a],['经营现金流',b]].forEach(([s,t],j)=>{
   const top=358+j*280,k=j?last:first,col=t<0?brick:colors[j],len=t*k*ratio
   body+=show(text(s,70,top+9,571,44,muted)+text(N(t)+unit,420,top-11,542,62,col,'right'),k)
   body+=rect(70,top+127,276,72,mid,8)+text(j?'现金口径':'利润口径',79,top+138,258,37,white,'center')
   body+=rect(420,top+127,507,72,'#ffffff11',7)+rect(zero+Math.min(0,len),top+127,Math.abs(len),72,col,6)
   body+=line(zero,top+118,zero,top+209,white,3,k)
   for(let i=1;i<12;i++)body+=rect(420+507*i/12,top+127,4,72,dark+'88')
  })
  break
 }
 case 'margin':{
  const lo=Math.min(...v,0),hi=Math.max(...v,0),span=(hi-lo)||1
  const origin=71-lo*898/span
  r.forEach(([title,num],i)=>{
   const k=i?last:first,y=383+259*i,col=i?gold:jade
   const frac=num*898/span*k
   body+=show(text(title,70,y,404,51)+text(N(num)+'%',474,y-18,489,67,col,'right'),k)
   body+=rect(71,y+113,898,57,'#ffffff12',7)+rect(origin+Math.min(frac,0),y+113,Math.abs(frac),57,col,5)+rect(origin-1,y+97,3,89,white)
  })
  break
 }
 case 'cost':{
  const vals=r.map(x=>x[1]),total=sum(vals),scale=895/Math.max(100,total)
  let x=71
  body=show(text('收入',70,330,488,43,muted)+text('100 元',587,309,376,62,white,'right'),intro)
  body+=rect(71,440,895,86,'#ffffff17',5)
  body+=rows(([name,num],i,k)=>{
   const w=num*scale,l=x,y=586+i*370/n,col=colors[(i+1)%colors.length]
   x+=w
   return rect(l,440,w*k,86,col,3)+show(rect(72,y+11,34,34,col,8)+text(name,130,y-1,484,43)+text(N(num)+' 元',647,y-4,315,45,col,'right')+rect(71,y+61,895,1.5,hair),k)
  })
  if(total<=100)body+=rect(x,440,(100-total)*scale*after,86,gold,3)
  else body+=line(71+100*scale,403,71+100*scale,554,white,6,last)
  break
 }
 case 'bridge':{
  const totals=v.map((_,i)=>sum(v.slice(0,i+1))),lo=Math.min(...totals,0),hi=Math.max(...totals,0)
  const ypos=t=>827-(t-lo)/((hi-lo)||1)*365,step=906/(n+1)
  body=cap(unit,70,315,860)+line(71,ypos(0),974,ypos(0),hair,3)
  for(let i=0;i<=n;i++){
   const x=69+i*step,k=part(i,n+1),start=i>0&&i<n?totals[i-1]:0,end=totals[Math.min(i,n-1)],cur=start+(end-start)*k
   const y=ypos(cur),y0=ypos(start),col=i===n?gold:i===0?white:v[i]>=0?jade:brick
   if(i)body+=line(x-15,ypos(totals[i-1]),x+16,ypos(totals[i-1]),muted,3,k)
   body+=rect(x+15,Math.min(y,y0),step-30,Math.max(3,Math.abs(y-y0)),col,4)
    body+=show(text(i===n?N(end):i?S(v[i]):N(end),x,Math.min(y,y0)-60,step,43,col,'center')+text(i===n?'合计':r[i][0],x,862,step,39,white,'center'),k)
  }
  break
 }
 case 'budget':case 'bottle':case 'scenario':case 'drivers':{
  let list=r
  if(id==='budget')list=[['收入',a],['固定开支',b],['可变开支',c]]
  if(id==='scenario')list=r.map(([s,x,y])=>[s+'  '+N(x)+' × '+N(y),x*y])
  if(id==='drivers'){
   const [,d,e]=r[1]
   list=[['价格贡献',(d-b)*c],['数量贡献',(e-c)*d]]
   body+=text(a+'   '+N(b)+' × '+N(c),70,329,408,39,muted)+text(r[1][0]+'   '+N(d)+' × '+N(e),509,329,463,39,gold,'right')
  }
  const vals=list.map(x=>x[1]),max=Math.max(...vals.map(Math.abs))||1
  list.forEach(([name,num],i)=>{
   const y=(id==='drivers'?451:345)+i*(id==='drivers'?222:600/list.length),k=part(i,list.length)
   const col=num<0?brick:id==='bottle'&&num===Math.min(...vals)?gold:colors[(i+1)%3]
   body+=show(text(name,70,y,538,46)+text((id==='drivers'?S(num):N(num))+unit,611,y,364,45,col,'right'),k)
   body+=bar(70,y+78,904,19,k*Math.abs(num)/max,col)
  })
  break
 }
 case 'even':case 'saving':{
  const items=id==='even'?[['单件贡献',N(a)+' − '+N(b)+' = '+N(a-b)+' 元'],['固定成本',N(c)+' 元']]:[['额外投入',N(a)+unit],['每月节省',N(b)+unit]]
  body=show(txt(items[0][0],363,43,muted)+txt(items[0][1],427,78,jade),first)
  body+=rect(127,598,776*fx((one+two)/2),3,hair)
  body+=show(txt(items[1][0],665,43,muted)+txt(items[1][1],739,82),last)
  break
 }
 case 'compound':case 'index':case 'limit':{
  const comp=id==='compound',indexed=id==='index'
  const data=comp?Array.from({length:c+1},(_,i)=>[i+'期',a*(1+b/100)**i]):indexed?r.map(([s,x,y])=>[s,100*x/b,100*y/c]):r
  const all=data.flatMap(row=>row.slice(1))
  if(id==='limit')all.push(p.base)
  const min=Math.min(...all),max=Math.max(...all),len=data.length
  const X=i=>124+i*780/(len-1),Y=v=>max===min?660:851-(v-min)*350/(max-min)
  body=cap(comp?'初值 '+N(a)+unit+'   /   每期 '+S(b)+'%':indexed?'甲、乙两组均以首期为 100':'单位 · '+unit,71,335,894)
  for(let j=0;j<4;j++)body+=line(77,496+j*119,971,496+j*119)
  if(id==='limit'){
   const y=Y(p.base)
   body+=svg(path('M76 '+y+'H975',brick,4,1,'13 12'))
  }
  for(let j=1;j<=(indexed?2:1);j++){
   const col=j===1?gold:jade,k=clamp((u-one+.07)/(two-one+.025))
   for(let i=0;i<len;i++){
    const row=data[i],x=X(i),y=Y(row[j]),arrive=clamp(k*(len-1)-i+1)
    if(i>0)body+=line(X(i-1),Y(data[i-1][j]),x,y,col,8,arrive)
    if(k*(len-1)>=i-.001){
     body+=dot(x,y,id==='limit'&&row[j]>p.base?brick:col,comp&&len>12?6:12)
     if(!indexed&&(!comp||i===0||i===len-1)){
      const prefix=''
      body+=text(prefix+N(row[j]),x-106,y+(j===2?19:-77),212,38,col,'center')
     }
    }
    if(j===1&&(!comp||i===0||i===len-1))body+=text(row[0],x-99,905,198,33,muted,'center')
   }
  }
  if(indexed)body+=show(text('甲组  '+N(data.at(-1)[1]),69,1040,438,57,gold)+text('乙组  '+N(data.at(-1)[2]),544,1040,423,57,jade,'right'),after)
  break
 }
 case 'distance':case 'grid':{
  const ratio=a/b
  if(id==='grid'){
   for(let i=0;i<100;i++){
    const x=71+(i%10)*53,y=385+Math.floor(i/10)*53
    body+=rect(x,y,41,41,'#ffffff17',6)+rect(x,y,41*clamp(ratio*100*clamp((u-one+.06)/(two-one+.03))-i),41,gold,5)
   }
   body+=show(text(N(a),633,486,324,87,gold,'center')+rect(645,637,309,3,hair)+text(N(b),633,674,324,75,white,'center'),first)
  }else{
   const k=Math.min(1,ratio)*last
   body+=svg('<circle cx="520" cy="651" r="244" stroke="#ffffff16" stroke-width="38" fill="none"/><circle cx="520" cy="651" r="244" stroke="'+gold+'" stroke-width="38" fill="none" pathLength="1" stroke-dasharray="'+k+' 1" transform="rotate(-90 520 651)"/>')
   body+=show(text(N(a)+unit,330,545,380,76,gold,'center')+text('目标 '+N(b)+unit,327,681,386,42,white,'center'),first)
  }
  break
 }
 case 'chain':case 'route':case 'time':case 'check':case 'recipe':case 'focus':case 'ticker':{
  const route=id==='route',moving=['recipe','ticker'].includes(id)
  const step=(route?600:780)/n
  if(p.img)bg=backdrop()+rect(0,0,1080,1574,'#061116d4')
  const active=Math.max(0,r.filter((_,i)=>part(i)>.25).length-1)
  body=rows(([s,t],i,k)=>{
   const y=351+i*step,done=id==='focus'&&i<n-1?part(i+1):0
   const col=id==='focus'&&i===n-1?gold:colors[i%2]
   const talk=route?N(t)+unit:t
   if(id==='time'){
    return show(text(s,61,y,239,58,gold,'right')+dot(352,y+40,gold)+text(t,413,y,549,53),k,0,50)+(i<n-1?line(352,y+57,352,y+step+22,hair,4,part(i+1)):'')
   }
   if(moving){
    const on=i===active
    return show(card(67,y,912,step-25,on?gold:'#11212cdc')+text(s,102,y+24,812,46,on?ink:muted)+text(t,101,y+97,813,62,on?ink:white),k,30,45)
   }
   if(id==='check'||id==='focus'){
    return show(rect(69,y+step-45,897,2,hair)+text(s,73,y+32,484,51,done?muted:white)+text(t,594,y+32,369,47,col,'right'),k)+
      (id==='check'?svg(path('M83 '+(y+14)+'l12 11 31 -31',jade,8,k)):line(68,y+84,68+Math.min(460,[...s].length*53),y+45,brick,8,done))
   }
   return (i?line(122,y-step+94,122,y+12,hair,6,k):'')+show(
    rect(80,y+12,84,84,col,42)+text(i+1,80,y+22,84,48,ink,'center',800)+
    text(s,208,y+17,340,48,col)+text(talk,556,y+14,419,49,white,'right')+rect(207,y+104,755,2,hair),k,0,43)
  })
  break
 }
 case 'loop':case 'roles':{
  const loop=id==='loop',coords=loop?[[516,405],[797,725],[516,1049],[239,725]]:[[516,391],[778,985],[254,985]]
  const hw=loop?166:155
  coords.forEach(([x,y],i)=>{
   const [a,b]=coords[(i+1)%n],k=part(i,n)
   const tx=x+(a-x)*.28,ty=y+(b-y)*.28,ex=x+(a-x)*.72,ey=y+(b-y)*.72
   body+=arrow(tx,ty,ex,ey,colors[i],k,7)
   if(!loop)body+=show(text(r[i][1],(x+a)/2-126+(i===0?105:i===2?-105:0),(y+b)/2-(i===1?104:48),252,43,colors[i],'center'),k)
  })
  body+=rows(([s],i,k)=>{
   const [x,y]=coords[i]
   return show(card(x-hw,y-72,2*hw,144,colors[i])+text(s,x-hw+13,y-34,2*hw-26,50,ink,'center',750),k)
  })
  if(loop)body+=show(txt('循环',683,54,muted),after)
  break
 }
 case 'swap':{
  body=show(card(65,562,224,264,gold)+text(a,72,658,210,59,ink,'center')+
   card(750,562,224,264,jade)+text(b,757,658,210,59,ink,'center'),intro)
  body+=show(text(c,300,442,442,53,gold,'center'),first)+arrow(319,573,722,573,gold,first,8)
  body+=show(text(r[0][3],300,873,442,53,jade,'center'),last)+arrow(722,811,319,811,jade,last,8)
  break
 }
 case 'slope':case 'rank':{
  const vals=r.flatMap(x=>x.slice(1)),lo=Math.min(...vals),hi=Math.max(...vals)
  const Y=x=>id==='rank'?432+(x-1)*255:hi===lo?691:945-(x-lo)/(hi-lo)*515
  body=cap('上期',74,316,262)+text('本期',693,316,273,38,muted,'right')
  for(let j=1;j<=2;j++){
   const positions=r.map((row,i)=>[Y(row[j]),i]).sort((a,b)=>a[0]-b[0])
   for(let i=1;i<n;i++)positions[i][0]=Math.max(positions[i][0],positions[i-1][0]+92)
   positions.forEach(([py,i])=>{
    const row=r[i],x=j===1?72:721,col=colors[i]
    body+=show(text(row[0]+' '+N(row[j])+unit,x,py-31,250,43,col,j===1?'right':'left'),j===1?first:last)
   })
  }
  body+=rows(([name,x,y],i,k)=>line(361,Y(x),676,Y(y),colors[i],8,k)+dot(361,Y(x),colors[i],first*12)+dot(676,Y(y),colors[i],k*12))
  break
 }
 case 'range':{
  const x=103+820*(b-a)/(c-a)
  body=show(txt(N(b)+unit,390,103,gold),last)+rect(102,701,822,21,'#ffffff21',12)
  body+=rect(102,701,(x-103)*last,21,gold,12)+dot(103+(x-103)*last,712,gold,23)
  body+=show(text(N(a)+unit,71,761,391,53)+text(N(c)+unit,560,761,402,53,white,'right'),first)
  break
 }
 case 'mix':{
  for(let j of [1,2]){
   let x=71
   const total=sum(r.map(row=>row[j])),k=j===1?first:last,y=420+(j-1)*232
   body+=cap(j===1?'上期':'本期',70,y-68,563)
   r.forEach((row,i)=>{
    const frac=row[j]/total,w=900*frac
    body+=rect(x,y,w*k,101,colors[i]);x+=w
    body+=show(text(P(frac),70+i*303,935+(j-1)*71,280,42,colors[i],'center'),k)
   })
  }
  body+=rows(([s],i)=>text(s,70+i*303,841,280,47,colors[i],'center'))
  break
 }
 case 'diverge':{
  const max=Math.max(...v.map(Math.abs))||1
  body=line(588,332,588,1130,muted)
  body+=rows(([name,num],i,k)=>{
   const y=367+i*750/n,amount=255*num/max*k,col=num<0?brick:jade
   return show(text(name,68,y,204,46)+text(S(num)+unit,278,y+56,620,35,col,num<0?'left':'right'),k)+rect(588+Math.min(amount,0),y+9,Math.abs(amount),44,col,4)
  });break
 }
 case 'sum':{
  const total=sum(v)||1
  let x=74
  r.forEach(([s,num],i)=>{
   const k=part(i),w=num/total*894,col=colors[i],step=900/n
   body+=rect(x,405,w*k,233,col)+show(text(s,69+i*step,716,step,40,muted,'center')+text('+'+N(num),68+i*step,804,step,49,col,'center'),k)
   x+=w
  });break
 }
 case 'term':{
  bg=backdrop()+rect(0,0,1080,1574,'#07121599')
  body=show(card(69,354,908,730,pale)+text(a,115,421,809,107,ink,'left',800)+rect(116,612,792,3,'#12322c3b'),first)
  body+=show(text(b,116,675,797,52,ink)+rect(110,845,821*last,99,gold)+text(c,125,856,786,53,ink,'center'),last)
  break
 }
 case 'versus':case 'fork':{
  const fork=id==='fork'
  if(fork)body=line(119,431,119,895,muted,5,last)
  body+=rows(([title,reason],i,k)=>{
   const y=378+i*391,x=fork?191:66,col=i?jade:gold
   return (fork?dot(119,y+55,col,k*20)+line(119,y+55,202,y+55,col,5,k):'')+
    show(card(x,y,974-x,302,mid)+rect(x,y,11,302,col)+text(title,x+46,y+46,871-x,57,col)+text(reason,x+46,y+155,875-x,55),k,15,90)
  })
  break
 }
 case 'pyramid':{
  body=rows(([name,msg],i,k)=>{
   const w=438+234*i,x=521-w/2,y=350+i*263
   return show(E(x,y,w,230,text(name,50,35,w-100,53,ink,'center',800)+text(msg,35,117,w-70,42,ink,'center'),
    'background:'+colors[i]+';clip-path:polygon(75px 0,calc(100% - 75px) 0,100% 100%,0 100%)'),k)
  })
  break
 }
 case 'fact':{
  r[0].forEach((t,i)=>{
   const y=350+i*261
   body+=show(label(['已知事实','可能解释','待核实'][i],71,y,235,colors[i])+text(t,71,y+95,897,65)+rect(70,y+212,898,2,hair),part(i,3))
  })
  break
 }
 case 'chapter':{
  bg=backdrop()+shade;header=false
  body=show(text(a,50,555,920,275,gold,'left',850),first,0,-82)+rect(72,937,882*first,7,gold)
  body+=show(text(p.title,67,963,900,90)+text(b,70,1100,880,46,muted),last)
  break
 }
 case 'question':{
  body=show(txt(p.title,712,76),intro)
  body+=show(label(a,71,896,423,gold)+label(b,534,896,423,jade),first)+show(txt(c,1041,67),last)
  break
 }
 case 'calendar':{
  body=show(card(70,378,900,514,pale)+rect(70,378,900,30,gold)+text('公布',105,467,193,43,ink)+text(a,308,435,612,75,ink,'right'),first)
  body+=line(108,620,918,620,'#11202244',3,first)
  body+=show(text('生效',105,704,193,43,ink)+text(b,308,672,612,75,ink,'right'),last)
  break
 }
 case 'heat':{
  const max=Math.max(...r.flatMap(t=>t.slice(1)))
  ;['早','午','晚'].forEach((s,i)=>body+=text(s,278+230*i,333,213,41,muted,'center'))
  body+=rows(([day,...values],i,k)=>{
   const step=548/n,y=406+i*step
   return show(text(day,68,y+step/2-36,193,41)+values.map((num,j)=>{
    const x=278+230*j
    return rect(x,y,214,step-14,jade,9,'opacity:'+(.1+.7*num/(max||1)))+
     text(N(num),x+6,y+step/2-36,202,43,max&&num/max>.58?ink:white,'center')+
     (num===max?rect(x,y,214,step-14,'transparent',9,'border:5px solid '+gold):'')
   }).join(''),k)
  });break
 }
 case 'funnel':{
  body=rows(([s,num],i,k)=>{
   const w=600*num/b,y=356+589*i/n,h=545/n
   return show(text(s,69,y+h/2-32,187,42)+rect(565-w/2,y,w,h-11,colors[i],6)+text(N(num),862,y+h/2-32,138,38,colors[i],'right'),k,16)
  });break
 }
 case 'poll':{
  const frac=b/sum(v)
  body=rows(([s,num],i,k)=>{
   const x=68+i*469
   return show(text(s,x,375,428,55,white,'center')+text(P(num/sum(v)),x,466,428,85,colors[i],'center',800)+text(N(num)+' 票',x,788,428,46,muted,'center'),k)
  })
  body+=rect(70,655,899*frac*first,59,gold)+rect(70+899*frac,655,899*(1-frac)*last,59,jade);break
 }
 case 'lens':{
  body=rows(([pic,name],i,k)=>{
   const x=61+i*183,y=333+i*232,w=908-i*179,h=446-i*57
   return show(E(x,y,w,h,photo(pic,0,0,w,h,1.085-.08*k)+label(name,23,24,302),'overflow:hidden;border:5px solid #e9e9db;box-shadow:0 20px 40px #0009;transform:rotate('+(i-1)*2+'deg)'),k,45,42,.08)
  })
  break
 }
 default:{
  const extra=(def.media?R.drawMedia:R.drawTopic)(id,{env,p,u,r,a,b,c,n,v,unit,colors,gold,jade,dark,mid,brick,ink,pale,muted,white,hair,header,bg,base,shade,part,first,last,after,intro,rows,one,two,fx,clamp,ease,layer,E,text,svg,path,rect,line,arrow,dot,card,photo,obj,txt,cap,label,show,bar,backdrop})
  body=extra.body;header=extra.header;bg=extra.bg
 }
 }
 if(host&&env.host&&env.faceBottom>728&&id!=='rest'){
  const scale=Math.max(.79,1-(env.faceBottom-728)/470)
  body=layer(body,'transform-origin:50% 1215px;transform:scale('+scale+')')
 }
 const content=(env.transparent?'':bg)+(header?top:'')+body+(result?summary(result):'')+footer()+(header&&p.avatar&&env.avatar?env.avatar:'')
 return E(0,0,1080,1574,content,'overflow:hidden;background:'+(env.transparent?'transparent':dark)+';font-family:Mi,Microsoft YaHei,sans-serif;')
}
Object.assign(R,{render,overlays})
if(g.KIT&&g.KIT_VERT){
 const V=g.KIT_VERT
 for(const [scene,def] of Object.entries(R.catalog)){
  const host=R.hostIds.has(scene.slice(3))
  const help=Object.fromEntries(['title','img','prop','clip','zoom','source','cues','avatar','theme','unit','data','base','axes','brow','hold','focus', 'direction','cuts','returnAt',...(R.supportsSpeech(scene)?['spoken','reads']:[]),...(def.composition?['place','edge','thirdAt']:[]),...(def.analysis?['surface','factAt','mediaCues']:[]),...(scene==='rv-h-pause'?['push']:[]),...(scene==='rv-h-cut'?['cutIn']:[]),...(['rv-h-label','rv-h-inset'].includes(scene)?['expand']:[]),...(['rv-h-receipt','rv-h-interval'].includes(scene)?['resultAt']:[]),...(scene==='rv-h-breakeven'?['priceFirst','resultAt']:[]),...(['rv-f-reel','rv-f-screen','rv-f-orbit'].includes(scene)?['presentAt','layout']:[])].map(k=>[k,k]))
  g.KIT.scene(scene,{vert:true,minDur:scene==='rv-h-pause'?1.15:2,beats:()=>2,real:p=>!!(p.presenter||p.img||p.clip||def.media||R.mediaRefs(p).length),help,
   make(p,c){
    const ctx={t0:c.t0,d:c.d,at:c.at,program:!!g.FB?.program}
    R.events(p,ctx)
    for(const ref of R.mediaRefs(p))R.must(V.V.K.F.CL[ref.clip],'请先导入视频 '+ref.clip)
    p.presenter=!!((host||p.spoken)&&V.HOST.on)
    if((def.presenter||p.spoken)&&V.HOST.on)p._av=true
    if(def.feature&&V.HOST.on){
     const key=scene.slice(5)
     p._av=['ledger','duet','strip'].includes(key)||p.avatar!==false&&(
      !['cross','chapters'].includes(key))
    }
    if(p.presenter)p.zoom??=1.25
    return t=>{
     const u=clamp((t-c.t0)/c.d)
     const zoom=(p.zoom||1.25)+.025*u,face=V.HOST
     const s=1574/face.sh*zoom,top=Math.min(0,Math.max(1574-face.sh*s,1574*.31-face.faceY*s))
     const gate=ctx.program&&g.timeline?.titleGates?.[Math.round(c.t0*g.timeline.fps)]?.find(q=>t+.000001<q.at)
     const env={ctx,...gate?{lead:p.title.slice(0,gate.index).trimEnd()}:null,host:p.presenter?V.hostBox(t,zoom,0):'',faceBottom:face.faceH?top+(face.faceY+.54*face.faceH)*s:0,
      captions:face.captions,speaker:(def.feature||def.presenter||p.spoken)&&face.on?{program:ctx.program,src:V.roomSrc(t),...face.compositions?.[Math.round(c.t0*30)],mask:face.foreground&&(p.layout==='front'||def.composition?.back&&p.place!=='below')?V.roomSrc(t).replace('/host/','/foreground/').replace('.jpg','.png'):null,w:face.sw,h:face.sh,cx:face.cx0,cy:face.faceY,fh:face.faceH,bright:face.bright}:null,
      clip:p.clip?V.V.K.F.clipSrc(p.clip,t,c.t0):null,
      lengthOf:id=>V.V.K.F.CL[id],frameAt:(id,f)=>V.V.K.F.fr(id,f+1),
      pip:(x,y,d,shape='ring')=>V.HOST.on&&p.avatar!==false?V.avatar(t,x,y,d,shape):'',
      avatar:V.HOST.on&&p.avatar!==false&&['rv-field','rv-window'].includes(scene)?
       V.avatar(t,845,p.clip||scene==='rv-field'?216:201,238,'window'):
        V.HOST.on&&p.avatar&&!host?V.avatar(t,859,175,198,'ring'):''}
     return V.root(p,render(p,u,env))
    }
   }
  })
 }
}
})(globalThis)
