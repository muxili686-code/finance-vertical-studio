(function(R){
'use strict'
const W=1080,H=1920
const num=x=>Math.round(x*1000)/1000
const cap=(x,a,b)=>Math.min(Math.max(x,a),b)
const satin='0 24px 45px -12px #05091477,0 5px 11px -3px #0a13225e'
const paper='#fffaf0'
R.drawComposition=(id,e,host)=>{
 const {env,p,r,u,E,text,svg,path,rect,photo,esc,clamp,one,two}=e
 const spec=R.catalog[p.scene],sp=env.speaker,d=env.ctx?.d||spec.seconds
 const plan=R.compositionPlan(p,sp,env.ctx)
 const {pattern,side,starts,boxes}=plan
 const matte=plan.back&&(sp.mask||sp.masks?.[Math.round(((sp.offset||0)+u*d)*30)%sp.masks.length])
 const accent=({gold:'#ffdb65',jade:'#87f0c8',blue:'#8edaFF'})[p.theme]||'#ffdb65'
 const opaque=!env.transparent
 const sign=side==='left'?-1:1
 const film=p.edge??spec.example.edge??'film'
 const still=(v,n=0)=>v?.clip||v?.fit==='contain'||pattern==='detail'?1:1+Math.max(0,u-n)*.037
 const show=(at,sec=.335)=>{
  const t=clamp((u-at)*d/Math.min(sec,Math.max(.14,d*.14)))
  return num(t===0||t===1?t:1-(1-t)**3*(1+1.85*t))
 }
 const on=(x,body,css='')=>x>0?E(0,0,W,H,body,'opacity:'+num(x)+';'+css):''
 const read=i=>r.length===1?r[0][i]:r[i][0]
 const note=i=>spec.columns.includes('短注')?r[i][1]:''
 const shade=rect(0,1103,W,817,'linear-gradient(transparent,#05091115 25%,#0509108c 52%,#080d1155 85%,#080d1126)')
 const bg=rect(0,0,W,H,'linear-gradient(180deg,transparent 32%,#060d1410 44%,#050d1530 70%,#0e141800)')
 const caption=(label,w,h,n=0,up=false)=>{
  if(!label)return ''
  const size=cap(Math.round(w*.098),35,48)
  const offset=h*.64
  const bar=rect(0,up?0:h-offset,w,offset,'linear-gradient('+(up?'180':'0')+'deg,#040911b3,transparent)')
  const y=up?24:h-size*1.34-19
  const pad=w<372?18:25
  const right=pattern==='stack'&&((n===0&&side==='right')||(n===1&&side==='left'))
  const safe=pattern==='stack'&&n===0?w*.71:w
  return bar+text(label,right?w-safe+pad:pad,y,safe-2*pad,size,paper,right?'right':'left',760,'text-shadow:0 2px 10px #08111b7a;')
 }
 // The still bleed is confined to the tile; contain retains the actual media.
 function viewport(asset,w,h,start,opt={}){
  const fill=asset?.fit==='contain'&&pattern!=='detail'?E(-19,-19,w+38,h+38,
   photo({...asset,fit:'cover',zoom:1},0,0,w+38,h+38,1,false,{start}),'filter:blur(17px) saturate(.69) brightness(.6);'):''
  return fill+photo(asset,0,0,w,h,still(asset,start),false,{start,...opt})
 }
 function tile(t,content,k,options={}){
  if(!k)return ''
  const {x,y,w,h,a}=t
  const rad=options.rad??(film==='paper'?4:15)
  const border=options.border??(film==='paper'?9:2)
  const style='background:'+(border>3?paper:'#141818')+';overflow:hidden;border-radius:'+rad+'px;box-shadow:'+(options.joined?'none':satin)+';'
  const pic=E(0,0,w,h,content,'overflow:hidden;border-radius:inherit;')
  const line=border?E(0,0,w,h,'','border-radius:inherit;border:'+border+'px solid '+(border>3?paper:'#fffefa9e')+';'):''
  const dx=options.dx??(t.i===0?sign:-sign)*27
  const dy=options.dy??(t.i===0?39:54)
  const css='opacity:'+num(clamp(k*1.38))+';transform-origin:50% 55%;transform:translate('+num(dx*(1-k))+'px,'+num(dy*(1-k))+'px) rotate('+num(a+(a?Math.sign(a)*3*(1-k):0))+'deg) scale('+num(.931+.069*k)+');'
  return E(x,y,w,h,pic+line,style+css)
 }
 const make=(t,options={})=>{
  const {i,w,h}=t,k=show(starts[i])
  if(!k)return ''
  const body=viewport(read(i),w,h,starts[i])+caption(note(i),w,h,i,pattern==='stack'&&!i)
  return tile(t,body,k,options)
 }
 const full=(content,tag=pattern)=>'<div class="rv-composition rv-composition-'+tag+'" data-placement="'+plan.zone+'" data-side="'+side+'" style="position:absolute;inset:0;overflow:hidden">'+content+'</div>'
 if(!boxes.length&&plan.analysis?.style!=='type')return full((opaque?host+shade:''),'clear')
 // Two crops of one decoded frame. A source box stays inside the visible bounds
 // even at the extreme permitted focal points and low zoom.
 function detail(){
  const [a,b]=boxes,[source,fx,fy,magnification]=r[0]
  const size=Math.min(b.w/magnification,a.h-10,a.w-10)
  const dx=cap(fx*a.w-size*.5,5,a.w-size-5),dy=cap(fy*a.h-size*.5,5,a.h-size-5)
  const k=show(starts[1]),z=b.w/size
  const frame=viewport(source,a.w,a.h,starts[0])
  const locator=E(dx,dy,size,size,'','opacity:'+k+';border:4px solid '+accent+';box-shadow:0 0 0 920px #060e1842;')
  const crop=E(-dx*z,-dy*z,a.w*z,a.h*z,frame,'transform-origin:0 0;transform:scale('+num(z)+');')
  const left=a.x<b.x
  const line=svg([0,1].map(i=>path('M'+(a.x+dx+(left?size:0))+' '+(a.y+dy+size*i)+' L'+(b.x+(left?0:b.w))+' '+(b.y+b.h*i),accent,3,k)).join(''))
  return tile(a,frame+locator,show(starts[0]),{border:2,rad:4})+
   on(k,line)+tile(b,crop,k,{border:7,rad:4,dx:0,dy:22})
 }
 function tear(){
  const [a,b]=boxes,[v,doc,y,l,rgt]=r[0],k=show(two)
  const width=b.w*cap(.815/(rgt-l),1,3.7)
  const x=cap(b.w/2-width*(l+rgt)/2,b.w-width,0)
  // A neutral paper crop, unaltered source pixels and a separate underline.
  const page=photo(doc,x,0,width,b.h,1,false,{scroll:y,docY:b.h*.5,start:two})
  const sw=width*(rgt-l),sx=x+width*l
  const draw=show(two+Math.min(.103,.285/d),.45)
  const mark=rect(sx,b.h*.5-8,sw*draw,29,'#ffda60dd',2,'mix-blend-mode:multiply;transform:rotate(-.65deg);')
  const fade=rect(0,0,b.w,b.h,'linear-gradient(90deg,#fffaf0,transparent 3%,transparent 97%,#fffaf0)')
  return tile(a,viewport(v,a.w,a.h,one),show(one),{border:film==='paper'?8:0,rad:4})+
    tile(b,rect(0,0,b.w,b.h,paper)+page+mark+fade,k,{rad:2,border:3,dy:21})
 }
 function diptych(){
  if(!opaque)return ''
  const [a,b]=boxes
  const k=show(two,.56),y=H-(H-826)*k
  const y0=y+sign*60*k,y1=y-sign*60*k
  const first=viewport(read(0),W,a.h,0)
  const upper=E(0,0,W,a.h,first,'overflow:hidden;')
  const top=E(0,0,W,H,upper,'transform-origin:50% 0;transform:translateY('+num(-.45*(H-a.h)*(1-k))+'px) scale('+num(1+(H/a.h-1)*(1-k))+');')
  const leg=(label,x,yy,gain)=>label?on(gain,rect(x,yy+13,7,47,accent,1)+text(label,x+24,yy,660,55,paper,'left',810,'text-shadow:0 1px 6px #000b,0 5px 22px #000c;')):''
  const second=E(0,b.y,b.w,b.h,viewport(read(1),b.w,b.h,two),'overflow:hidden;')
  const lower=k?E(0,0,W,H,second,'clip-path:polygon(0 '+y0+'px,100% '+y1+'px,100% 100%,0 100%);'):''
  const seam=k?svg(path('M0 '+y0+' L1080 '+y1,paper,7,1),W,H):''
  return top+lower+rect(0,384,W,396,'linear-gradient(transparent,#070c1052 74%,transparent)')+shade+seam+
   leg(note(0),72,608,show(one))+leg(note(1),72,1288,show(two+.025))
 }
 function fieldnotes(){
  const image=opaque?viewport(read(0),W,H,0):''
  const title=note(0)
  const lead=title?text(title,76,651,822,58,paper,'left',780,'text-shadow:0 2px 8px #000b,0 2px 27px #0009;'):''
  const dim=rect(0,509,W,1411,'linear-gradient(transparent,#080f1c82 38%,#080f1c92 68%,#070b116a)')
  return image+(opaque?dim+shade:'')+on(show(.015),lead)+make(boxes[1],{border:10,rad:3})+make(boxes[2],{border:9,rad:3})
 }
 function silhouette(){
  const q=R.presenterFrame(sp,p.zoom),time=Math.round(((sp.offset||0)+u*d)*30)
  const mask='mask-image:url(&quot;'+esc(matte)+'&quot;);mask-size:100% 100%;mask-repeat:no-repeat;'
  const css='position:absolute;inset:0;max-width:none;width:100%;height:100%;filter:brightness('+(sp.bright||1)+');'+mask
  const frame=sp.movie?'<canvas data-movie="'+esc(sp.movie)+'" data-frame="'+time+'" style="'+css+'"></canvas>':'<img alt="" src="'+esc(sp.src)+'" style="'+css+'">'
  const preload='<img alt="" src="'+esc(matte)+'" style="position:absolute;width:1px;height:1px;opacity:0">'
  const progress=show(one+.31/d,.53)
  const raised=pattern==='studio'||pattern==='newsroom'&&plan.face.t<370
  // Only the studio and document projections move the speaker. Pin their feet.
  // Reserve a single line above the hair. A wider shot may already have
  // enough headroom, so keep its natural height.
  const room=cap((536-plan.face.t)/Math.max(1,H-plan.face.t),0,.395)
  const scale=raised?1-progress*(pattern==='newsroom'?room:cap(1-451/(sp.fh||568),.11,.26)):1
  const w=q.w*scale,h=q.h*scale
  const top=raised?q.y*scale+(1-scale)*H:q.y
  const dx=raised?cap((518-sp.cx*w/sp.w-q.x)*progress,-188,188):0
  const border='mask-image:linear-gradient(90deg,transparent,#000 7%,#000 93%,transparent)'+(q.fill?',linear-gradient(#000 87%,transparent);mask-composite:intersect;':';')
  return preload+E(q.x+dx,top,w,h,frame,'filter:drop-shadow(0 11px 21px #02060c59);'+(q.fill||raised?border:''))
 }
 function background(){
  if(!opaque)return pattern==='depth'&&boxes[1]?make(boxes[1]):''
  const k=show(one,.47),g=show(two,.53)
  let scene=''
  if(pattern==='studio'){
   // Start with a single uninterrupted backdrop. A moving diagonal opens
   // the second view only on its cue, never a blank or a blurred placeholder.
   const left=boxes[0].x<0
   const edge=left?W+4:-4
   const a=edge+(610-edge)*g,b=edge+(474-edge)*g
   const part=i=>{
    const t=boxes[i],isLeft=t.x<0
    const region=isLeft?'polygon(0 0,'+a+'px 0,'+b+'px 100%,0 100%)':'polygon('+a+'px 0,100% 0,100% 100%,'+b+'px 100%)'
    const tx=i?t.x:t.x*g,tw=i?t.w:W+(t.w-W)*g
    const slot=E(tx,0,tw,H,viewport(read(i),tw,H,starts[i]),'overflow:hidden;')
    const header=rect(tx,0,tw,624,'linear-gradient(#080e1aa3,transparent)')
    const x=isLeft?80:665,w=isLeft?342:251,label=note(i)
    const words=label?text(label,x,187,w,49,paper,isLeft?'left':'right',810,'text-shadow:0 3px 16px #030812bf;')+
     rect(isLeft?x:x+w-64,271,64,6,accent,2):''
    return E(0,0,W,H,slot+header+words,'clip-path:'+region+';')
   }
   scene=on(k,part(0))+(g?part(1)+svg(path('M'+a+' 0 L'+b+' 1920','#fff6e7cf',5),W,H):'')
  }else scene=on(k,viewport(read(0),W,H,one))
  const dark=rect(0,0,W,H,'linear-gradient(transparent 4%,#0310262a 39%,#0410209b 90%)')
  return host+scene+on(k,dark)+silhouette()+shade+(pattern==='depth'&&boxes[1]?make(boxes[1]):'')
 }
 if(spec.composition.advanced)return R.drawAnalysis(id,e,{plan,tile,show,on,viewport,accent,host,bg,shade,full,film})
 if(spec.composition.finance)return R.drawFilmNumbers(id,e,{plan,tile,show,on,viewport,accent,host,bg,shade,full,film})
 if(['headlines','excerpt','showcase','twin','handset','chain','routepic','passes','iris','newsroom','wings'].includes(pattern)){
  return R.drawCollage(id,e,{plan,tile,show,on,viewport,caption,accent,host,bg,shade,silhouette,full,film})
 }
 if(pattern==='diptych')return full(diptych())
 if(pattern==='fieldnotes')return full(fieldnotes())
 if(plan.back)return full(background())
 const base=opaque?host+bg+shade:''
 let stack=''
 if(pattern==='detail')stack=detail()
 else if(pattern==='tear')stack=tear()
 else if(pattern==='mosaic'){
  const under=boxes[0]
  const k=show(starts[1],.43)
  const width=under.w+(872-under.w)*(1-k)
  const lead={...under,w:width,x:side==='left'?under.x:940-width}
  const cfg={border:film==='paper'?6:0,rad:5,joined:true,dx:0,dy:21}
  stack=make(lead,cfg)+make(boxes[1],cfg)+make(boxes[2],cfg)
 }else{
  stack=boxes.map(t=>make(t,pattern==='flanks'?{dx:t.i?-sign*21:sign*21,dy:25}:{})).join('')
 }
 // The eye returns to the speaker before the next cut. Never pull the video
 // backwards or loop at the end of the overlay.
 const exit=pattern==='float'?two:Math.max(.93,starts.at(-1)+.04)
 const fade=exit<1?clamp((u-exit)/(1-exit)):0
 return full(base+on(1-fade*fade,stack,'transform:translateY('+num(18*fade*fade)+'px);'))
}
})(globalThis.Reels)
