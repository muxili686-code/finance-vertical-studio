/* Finance Studio｜动效与声音 1.2.0 */
(function(g){
'use strict'
const catalog=globalThis.XYData.catalog,bank=globalThis.XYData.bank
const dict=new Map(bank.map(b=>[b.id,b]))
const safe=s=>typeof s==='string'&&/^assets\/(?:img|studio)\/[\p{L}\p{N} _-]+(?:\/[\p{L}\p{N} _-]+)*\.(?:jpg|jpeg|webp|png)$/iu.test(s)
function need(ok,msg){if(!ok)throw Error(msg)}
function str(v,max,empty=false){need(typeof v==='string'&&(empty||v.trim())&&Array.from(v).length<=max&&!/[<>&"\x00-\x1f]/.test(v),'请填入不超过 '+max+' 字的纯文本，去掉特殊标记');return v}
const limits={opening:[2,6],drain:[4,4,4],fan:[4,4,4],lift:[4,4,4,7,6],usage:[4,4,4,7,7,7,7],gym:[4,4,5],expiry:[4,5],pass:[4,4],formula:[4,1,5,5],resale:[5],season:[3],classic:[4],slip:[8,6,6,6,6],motives:[6,6,6,6,6,5,5,5],quote:[10,9,12]}
const assetOK=(v,kind)=>safe(v)||Number.isInteger(v)&&v>=0&&v<(kind==='photos'?16:12)||kind==='props'&&v==='cup'

function settings(spec){
 const rec=catalog[spec.scene];need(!!rec,'未知动效')
 const p={...rec.example,...spec},kind=spec.scene.slice(3)
 for(const key of ['photos','props']){
 const slots=rec[key]
 if(slots.length)need(Array.isArray(p[key])&&p[key].length===slots.length&&p[key].every(x=>assetOK(x,key)),key+' 需要 '+slots.length+' 个本地图片或内置图号')
 }
 if(limits[kind]){
 need(Array.isArray(p.labels)&&p.labels.length===limits[kind].length,'labels 数量应为 '+limits[kind].length)
 p.labels.forEach((v,i)=>str(v,limits[kind][i],kind==='quote'&&i===2))
 }
 if('title' in rec.example)str(p.title,kind==='chapter'?6:8)
 if(kind==='chapter')need(Number.isInteger(p.count)&&p.count>=1&&p.count<=12&&Number.isInteger(p.number)&&p.number>=1&&p.number<=p.count,'章节序号应在 1 到章节总数之间，总数最多 12')
 if(kind==='detail')need(Array.isArray(p.marks)&&p.marks.length===4&&p.marks.every(Number.isFinite)&&p.marks[0]>=15&&p.marks[1]>=20&&p.marks[2]>20&&p.marks[3]>20&&p.marks[0]+p.marks[2]<=1060&&p.marks[1]+p.marks[3]<=1280,'请调整圈注区域 [x,y,宽,高]')
 if(kind==='tags')need(Array.isArray(p.data)&&p.data.length===2&&p.data.every(n=>Number.isFinite(n)&&n>=0&&n<=9999&&Math.abs(n*100-Math.round(n*100))<.0001),'请输入两个非负价格，最多两位小数')
 if(['cost','result','hours'].includes(kind)){
  need(Array.isArray(p.data)&&p.data.length===2,'需要两行数据')
  for(const row of p.data){
   need(Array.isArray(row)&&row.length===3,'每行三项')
   str(row[0],6)
   if(kind==='hours')need(['不到','以上','等于'].includes(row[1])&&Number.isInteger(row[2])&&row[2]>0&&row[2]<=24,'请输入不到、以上或等于和 1 到 24 小时')
   else need(Number.isInteger(row[1])&&row[1]>=0&&row[1]<=999999&&Number.isInteger(row[2])&&row[2]>=1&&row[2]<=10,'请输入非负整数元，年限为 1 至 10')
  }
 }
 if(rec.live)need(Number.isFinite(p.zoom)&&p.zoom>=1.25&&p.zoom<=2.5,'请将 zoom 设为 1.25 至 2.5')
 need(p.avatar==null||typeof p.avatar==='boolean','avatar 应为布尔值')
 return p
}
function events(spec){
 const rec=catalog[spec.scene]
 const list=spec._audio??(rec?.variants?rec.variants[((spec.number??1)-1)%rec.variants.length]:rec?.events||[])
 need(Array.isArray(list),'_audio 必须是数组')
 return list.map(r=>{
  need(Array.isArray(r)&&r.length>=2&&r.length<=3&&(dict.has(r[0])||g.Reels?.sounds.has(r[0])),'请核对音效 ID')
  const [id,k,vol=0]=r
  need(Number.isFinite(k)&&k>=0&&k<1&&Number.isFinite(vol)&&vol>=-48&&vol<=9,'音效落点范围 0 至 1，增益 −48 到 +9 dB')
  return [id,k,vol]
 })
}
function render(spec,progress,host='',lookup=s=>s){
 const p=settings(spec),def=catalog[p.scene],c={t0:def.t0,t1:def.t1,d:def.t1-def.t0}
 const t=c.t0+Math.max(0,Math.min(1,progress))*c.d
 const alt=(key,i)=>{const n=def[key].indexOf(i);return n<0?i:p[key][n]}
 const fmt=n=>n.toLocaleString('en-US',{maximumFractionDigits:2})
 const scale=(size,width,s)=>Math.min(size,Math.floor(width/Math.max(1,[...String(s)].reduce((z,c)=>z+(/[\u0000-\u007f]/.test(c)?.68:1.06),0))))


const G='#f4d688', I='#fff9ed', M='#a0dcca', faint='#d2d2c7', D='#17201e', red='#fc785d'
const clamp=x=>Math.min(1,Math.max(0,x)), ease=x=>1-(1-clamp(x))**3
const join=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('')
const e=(x,y,w,h,html='',css='',cls='')=>'<div class="'+cls+'" style="position:absolute;left:'+x+'px;top:'+y+'px;width:'+w+'px;height:'+h+'px;'+css+'">'+html+'</div>'
const text=(s,x,y,f,w=940,col=I,align='left',extra='',weight=700)=>{const gap=Number((extra.match(/letter-spacing:([0-9.]+)px/)||[])[1]||0);const raw=String(s).replace(/<[^>]*>/g,'');f=scale(f,w-gap*raw.length,raw);return e(x,y,w,f*1.26,s,'font:'+weight+' '+f+'px/1.19 Mont,Mi;color:'+col+';white-space:nowrap;text-align:'+align+';'+extra)}
const mid=(s,y,f,col=I,extra='')=>text(s,40,y,f,1000,col,'center',extra)
const line=(x,y,w,col='#fff5',h=2)=>e(x,y,w,h,'','background:'+col)
const stage=(body,css='')=>'<div class="xy" style="'+css+'">'+body+'</div>'
const layer=(html,css)=>e(0,0,1080,1574,html,css)
const lower=(y=600,shade='.86')=>e(0,y,1080,1574-y,'','background:linear-gradient(transparent,rgba(3,8,9,'+shade+') 80%,#080b0d)')
const dot=e(0,0,1080,1574,'','','dot')
const stroke=(x,y,w,h,d,k,col=G,sw=7)=>e(x,y,w,h,'<svg width="'+w+'" height="'+h+'" viewBox="0 0 100 100" preserveAspectRatio="none" style="overflow:visible"><path d="'+d+'" style="clip-path:inset(-100px '+(100-clamp(k)*110)+'% -100px -10px)" stroke="'+col+'" stroke-width="'+sw+'" fill="none" stroke-linecap="round" vector-effect="non-scaling-stroke"/></svg>')
const slash=(x,y,w,k,col=G)=>stroke(x,y,w,26,'M0 60 Q40 -4 99 34',k,col,8)
const eyebrow=(name,y=161)=>line(69,y+19,52,G,4)+text(name,141,y,33,845,G,'left','letter-spacing:4px;',600)
const urls=['cd92','bc85','65b3','4d53'].map(v=>lookup('assets/studio/xy/'+v+'.png'))
function img(i,x,y,w,h,z=1,ox=.5,oy=.5,css=''){
 i=alt('photos',i)
 if(typeof i==='string')return e(x,y,w,h,'<img style="width:100%;height:100%;object-fit:cover;object-position:'+ox*100+'% '+oy*100+'%;transform:scale('+z+')" src="'+lookup(i)+'">',css,'photo')
 const size=Math.max(w,h)*z*1.015, a=Math.floor(i/4),j=i%4
 const left=-(j%2)*size-(size-w)*ox,top=-Math.floor(j/2)*size-(size-h)*oy
 return e(x,y,w,h,'<img src="'+urls[a]+'" style="width:'+2*size+'px;height:'+2*size+'px;left:'+left+'px;top:'+top+'px">',css,'photo')
}
const hdr=(caption,title)=>eyebrow(caption)+text(title,65,232,83)

 const a=t-c.t0,pr=clamp(a/c.d),at=(s,d=.37)=>ease((t-s)/d),q=(s,d=.37)=>ease((a-s)/d)
 const enter=(body,k,dy=46,dx=0,scale=0,tilt=0)=>k<=0?'':layer(body,'opacity:'+clamp(k*1.4)+';transform:translate('+((1-k)*dx)+'px,'+((1-k)*dy)+'px) scale('+(1-scale*(1-k))+') rotate('+tilt*(1-k)+'deg)')
 const pop=(body,s,dy,dx,scale)=>enter(body,q(s),dy,dx,scale)
 const show=(body,s,dy,dx,scale)=>enter(body,at(s),dy,dx,scale)
 const u=p.number,v=p.title,tail=(len=.27)=>ease((c.t1-t)/len)
 const live=(extra='',z=p.zoom)=>(host||'')+stage(extra,'background:transparent')
 const fade=(b,k)=>k>0?layer(b,'opacity:'+k):''
 const inert=(s,d=.48)=>{let x=clamp((t-s)/d);return 1-(1-x)**3*(1-3.9*x)}
 const move=(x,y,w,h,body,k=1,ang=0,dx=0,dy=60,css='',depth=.07)=>k<.001?'':e(x,y,w,h,body,'opacity:'+clamp(2.3*k)+';transform:translate3d('+dx*(1-k)+'px,'+dy*(1-k)+'px,0) rotate('+ang+'deg) scale('+(1-depth*(1-k))+');transform-origin:50% 55%;'+css)
 const sh='filter:drop-shadow(0 16px 16px #0006) drop-shadow(0 2px 2px #0004);'
 const bg=(i,alpha=.24)=>img(i,0,0,1080,1574,1.07+pr*.065,.5,.5,'opacity:'+alpha+';filter:saturate(.65)')+layer('','background:linear-gradient(#07080c40,transparent 45%,#0008 85%,#0009);')+dot
 const mat='background:radial-gradient(ellipse at 53% 50%,#262b31,#111214 77%);'
 const spr=(i,x,y,s,css='')=>{
  i=alt('props',i)
  if(typeof i==='string')return '<img src="'+lookup(i==='cup'?'assets/studio/xy/cup.png':i)+'" style="position:absolute;left:'+x+'px;top:'+y+'px;width:'+s+'px;height:'+s+'px;object-fit:contain;'+css+'">'
  const key=['0cf8','6a37','d512'][Math.floor(i/4)]
  return e(x,y,s,s,'<img style="position:absolute;width:'+s*2+'px;height:'+s*2+'px;display:block;left:'+(-s*(i%2))+'px;top:'+(-s*(Math.floor(i/2)%2))+'px;max-width:none" src="'+lookup('assets/studio/xy/'+key+'.png')+'">','overflow:hidden;'+css)
 }
 const obj=(i,x,y,s,k=1,ang=0,dx=0,dy=60,css='',depth=.12)=>move(x-s*.5,y-s*.5,s,s,spr(i,0,0,s),k,ang,dx,dy,sh+css,depth)
 const svg=(x,y,w,h,b)=>e(x,y,w,h,'<svg width="'+w+'" height="'+h+'" viewBox="0 0 '+w+' '+h+'" style="overflow:visible">'+b+'</svg>')
 const pen=(path,k,col=G,width=5)=>'<path d="'+path+'" stroke="'+col+'" stroke-width="'+width+'" fill="none" pathLength="100" stroke-linejoin="round" stroke-linecap="round" stroke-dasharray="100 100" stroke-dashoffset="'+100*(1-clamp(k))+'"/>'
 const tag=(s,x,y,w,k=1,color='#fce5a0',ang=-5,sz=47)=>move(x,y,w,sz*1.66,text(s,9,sz*.23,sz,w-18,D,'center','letter-spacing:1px;',750),k,ang,0,40,'background:'+color+';border-radius:3px;box-shadow:0 5px 9px #0005;',.2)
 const circle=(x,y,w,h,k,color=red)=>svg(x,y,w,h,pen('M '+w*.7+' 5 C '+w*.1+' -15 -20 '+h*.27+' 0 '+h*.66+' S '+w+' '+h*1.15+' '+w+' '+h*.47+' Q '+w+' -9 '+w*.57+' 4',k,color,6))
 const dial=(x,y,r,k,color)=>svg(x-r,y-r,r*2,r*2,'<circle cx="'+r+'" cy="'+r+'" r="'+(r-4)+'" fill="#131d1ec9" stroke="#ffffff75" stroke-width="2"/><circle cx="'+r+'" cy="'+r+'" r="'+(r-4)+'" fill="none" stroke="'+color+'" stroke-width="8" transform="rotate(-90 '+r+' '+r+')" pathLength="100" stroke-dasharray="'+clamp(k)*100+' 100"/>'+join(12,i=>'<path transform="rotate('+i*30+' '+r+' '+r+')" d="M'+r+' 15v9" stroke="#fff9" stroke-width="3"/>')+'<path d="M'+r+' '+r+'v-'+r*.64+'" stroke="'+color+'" stroke-width="6" transform="rotate('+360*k+' '+r+' '+r+')" stroke-linecap="round"/><circle cx="'+r+'" cy="'+r+'" r="6" fill="#fff"/>')
 const ink='#152023',paper='#f6efdb'
 const ico=[8,6,'cup'],pal=['#274769','#145348','#843f2b'],names=p.labels||[]
 function card(i,cx,cy,w,k=1,angle=0,dx=0,dy=90,css=''){
   const h=w*.63
   const gloss='background:linear-gradient(134deg,#fff2,transparent 30%,#0002 63%,#fff1),radial-gradient(ellipse at 91% 75%,#ffffff38,transparent 60%),'+pal[i]+';border:2px solid #ffffff60;border-radius:'+w*.055+'px;box-shadow:0 18px 28px #0005;overflow:hidden;'
   const filigree=svg(0,0,500,315,join(15,j=>'<ellipse cx="435" cy="272" rx="'+(112+j*13)+'" ry="'+(71+j*9)+'" transform="rotate('+(-38+j*1.5)+' 435 272)" stroke="#fff" stroke-width="1" opacity=".18" fill="none"/>'))
   const entry=filigree+text(names.length===3&&p.scene==='xy-gym'||['xy-expiry','xy-pass'].includes(p.scene)?names[0]:names[i],32,28,49,414,I)+text('0'+(i+1),33,106,27,111,'#fff9','left','letter-spacing:2px;')+line(34,178,104,'#fff7',2)+e(34,211,72,54,'','border-radius:9px;background:repeating-linear-gradient(0deg,transparent 0 16px,#926436 17px 18px),linear-gradient(118deg,#af7949,#f6e5b1,#c79d58);')+spr(ico[i],218,43,273,sh)
   return move(cx-w*.5,cy-h*.5,w,h,e(0,0,500,315,entry,'transform-origin:0 0;transform:scale('+(w/500)+');'+gloss),k,angle,dx,dy,css,.14)
 }
 const chapter=()=>{
   const start=c.t0+.66
   const appear=at(c.t0+.015,.32),label=at(Math.min(start,c.t0+.69),.31)
   const off=1-ease((t-c.t1+.35)/.32)
   const numberChip=e(0,0,242,175,text(String(u).padStart(2,'0'),6,6,132,222,'#211c13','center','font-variant-numeric:tabular-nums;letter-spacing:-7px;',820),
    'background:linear-gradient(118deg,#fff2c7 1%,#f6d188 56%,#ebbd6b);clip-path:polygon(9% 0,100% 0,90% 100%,0 100%)')
   const band=e(198,15,491,145,text(v,48,14+(85-scale(85,390,v))/2,scale(85,390,v),428,I,'center','letter-spacing:5px;')+
      join(p.count,n=>line(98+n*330/p.count,125,330/p.count-10,n===u-1?G:'#ffffff46',6)),
    'background:linear-gradient(106deg,#161a1eea,#101316df);clip-path:polygon(3% 0,100% 0,96% 100%,0 100%);')
   const strip=e(0,0,686,182,e(0,0,697,175,band,'clip-path:inset(0 '+(1-label)*73+'% 0 0);opacity:'+label)+numberChip,'filter:drop-shadow(0px 8px 12px #0006);')
   return live(move(73,1030,686,182,strip,appear*off,0,-112,0,'',0))
 }
 let out=''
 let first,second,relation
 if(['xy-cost','xy-result'].includes(p.scene)){
  first=p.data[0][1]/p.data[0][2];second=p.data[1][1]/p.data[1][2]
  relation=first===second?'=':first>second?'＞':'＜'
 }
 switch(p.scene){
 case 'xy-opening':{
   const f=tail(.24)
   const propRow=[[7,302,887,245,1.49,-12],[2,540,877,221,1.87,5],[4,760,897,243,2.25,9]]
   out=propRow.map(([id,x,y,w,start,ang])=>obj(id,x,y,w,inert(start,.4)*f,ang,0,-45,'',.22)).join('')
   const filmTitle=e(0,0,802,152,
      text(p.labels[0],49,0,scale(124,124,p.labels[0]),121,ink,'center','font-style:italic;',850)+text(p.labels[1],145,12+(101-scale(101,546,p.labels[1]))/2,scale(101,546,p.labels[1]),595,ink,'center','letter-spacing:6px;'),
      'background:linear-gradient(115deg,#ffdb8f,#ffefca);border-radius:6px;box-shadow:0 10px 26px #0006;')
   out+=move(139,1067,802,152,filmTitle,at(3.03,.35)*f,0,0,53,'z-index:11;',.035)
   return live(layer(lower(652,.62),'opacity:'+at(1.36))+out)
 }
 case 'xy-chapter':return chapter()
 case 'xy-drain':{
  const k=at(11.57,.42)
  out=bg(12,.24)
  const cy=790-308*k,cx=540-107*k
  const money=(x,y,r,k)=>move(x-r,y-r,2*r,r*2,text('¥',0,r*.24,r*1.31,r*2,'#86511e','center','',780),k,-7,0,-65,'border-radius:50%;background:linear-gradient(125deg,#ffed9d,#d79637);box-shadow:inset 0 0 0 5px #ffd682,inset 0 0 0 10px #99642377,0 7px #935925,0 12px 15px #0005;')
  out+=join(6,i=>{const d=clamp((a-i*.165)/.62),g=clamp((a-1.75-i*.22)/.7);return d===0||g===1?'':money(365+i*34+Math.sin(i)*58*d+(i%2?1:-1)*260*g,cy-470+d*245+g*516,54,(1-g)*ease(d))})
  out+=obj(7,cx,cy,565-147*k,inert(c.t0-.1),-6+6*k)
  const nodes=[8,4,10].map((key,i)=>[key,p.labels[i]])
  for(const [j,[key,name]] of nodes.entries()){
   const x=213+j*327,s=11.61+j*.32,z=at(s)
   out+=svg(0,0,1080,1200,pen('M433 630 Q433 700 '+x+' 744 L'+x+' 815 m-15 -17 l15 17 15 -17',z,'#f3dfa0b8',4))
   out+=obj(key,x,973,270,inert(s+.14),j*5-6,0,-55)+show(text(name,x-142,1135,50,284,I,'center'),s+.24)
  }
  out+=join(3,i=>{const v=clamp((t-11.73-.31*i)/.58);return v===0||v===1?'':money(433+(107+(i-1)*325)*v*v,635+v*209,31,Math.sin(Math.PI*v))})
  return stage(out,mat)
 }
 case 'xy-photo':return stage(img(12,0,0,1080,1574,1.02+pr*.07,.54,.55)+lower(924,.66))
 case 'xy-fan':case 'xy-lift':{
  const hand=p.scene==='xy-fan',k=at(29.81,.65)
  const showCards=join(3,i=>card(i,540+(i-1)*(302+25*k),1014+Math.abs(1-i)*71-k*(441+Math.abs(1-i)*71),366-65*k,inert([25.51,27.15,28.16][i],.44),(-10+10*i)*(1-k),(i-1)*104,155))
  if(hand)return live(showCards)
  out=bg(0,.23)+showCards
  const cross=at(31.82,.28)
  out+=show(mid(p.labels[3],753,98,I),30.46)
  out+=svg(278,729,538,178,pen('M0 110 Q205 114 533 43',cross,red,13))
  out+=tag(p.labels[4],314,977,450,inert(32.12),G,-5,66)
  return stage(out,mat)
 }
 case 'xy-usage':{
  const k=at(33.6,.42)
  out=bg(1,.27)+join(3,i=>card(i,540+(i-1)*(327-18*k),573+18*k,301+17*k,inert(c.t0-.5),(i-1)*9*k))
  out+=line(101,753,875,'#fff5')+show(text(p.labels[3],112,836,47,396,I),35.8)+show(text(p.labels[4],539,793,94,426,G,'right'),34.87)
  out+=show(line(102,976,870,'#ffffff4a')+text(p.labels[5],112,1057,47,410,I),37.14)+show(text(p.labels[6],500,1012,96,464,M,'right'),38.04)
  return stage(out,mat)
 }
 case 'xy-gym':case 'xy-expiry':{
   const coffee=p.scene==='xy-expiry',k=at(coffee?51.26:47.84,.53)
   out=img(coffee?0:1,0,0,1080,1574,1.05+.065*pr,.48)+lower(478,.88)
   out+=card(coffee?2:1,390-24*k,920,560,inert(c.t0,.46),-9+k*6,-250,75)
   if(coffee){
    out+=enter(dial(788,882,145,.05+pr*.90,G),at(50.59),0,90)
    out+=tag(p.labels[1],588,1018,338,k,'#ffd482',7,58)
   }else{
    out+=tag(p.labels[1],576,716,333,inert(46.11),paper,5,71)
    out+=tag(p.labels[2],548,993,394,inert(48.32),G,-4,69)
   }
   return stage(out)
 }
 case 'xy-pass':{
   const k=at(59.78,.16)
   return live(card(1,509+65*k,1060,440,inert(58.19),-7+9*k,0,73)+move(388,998,345,137,p.labels[1],k,-12,0,-22,'color:#ff8063;box-shadow:0 5px 8px #0004;border:8px solid currentColor;outline:2px solid currentColor;outline-offset:-16px;text-align:center;font:800 81px/120px Mont;letter-spacing:6px;background:#341911c4;',-.62))
 }
 case 'xy-tags':{
  const tagPrice=(x,y,amt,s,z,angle)=>obj(x<500?2:3,x,y,z,inert(s),angle,0,179)+move(x-129,y+138,258,105,text('¥'+amt,10,14,scale(64,230,'¥'+amt),233,D,'center','',790),inert(s+.22),angle*-1,35,45,'background:#ffdf92;box-shadow:0 10px 20px #0006;border-radius:8px;')
  return live(tagPrice(264,939,p.data[0],62.85,439,-7)+tagPrice(758,957,p.data[1],64.49,478,7)+circle(142,1057,269,152,at(66.71,.48)))
 }
 case 'xy-detail':{
   const k=at(72.53,.66)
   out=bg(9,.18)+obj(1,423+84*k,804-62*k,799+274*k,1,-5+3*k)
   out+=circle(...p.marks,at(73.37,.58),G)
   return stage(out,mat)
 }
 case 'xy-formula':{
   const paperStrip=e(0,0,873,146,text(p.labels[0],32,36,54,200,D)+text(p.labels[1],226,27,64,70,D,'center')+text(p.labels[2],309,36,54,248,D)+show(text('＝',547,31,60,74,D)+text(p.labels[3],632,37,53,225,'#ac402a'),76.88),'background:'+paper+';border-radius:4px;box-shadow:0 15px 30px #0006;')
   return live(move(102,986,873,146,paperStrip,inert(75.38),-2,0,120))
 }
 case 'xy-cost':{
  out=bg(9,.14)
  const shift=at(82.83,.53), tie=at(86.29,.53), config=[[0,...p.data[0],78.68,80.5,81.72,G],[1,...p.data[1],83.16,84.32,85.94,M]]
  for (const [i,name,amt,yrs,s,b,fin,color] of config){
   const x=i?777:540-239*shift,k=inert(s),showprice=at(s+.42)
   const size=i?307:316-9*shift
   out+=obj(i,x,598,size,k,-4+9*i,i?350:0,98)
   out+=show(text(name,x-202,759,44,404,faint,'center','letter-spacing:3px'),s+.08)
   out+=enter(text('¥'+amt.toLocaleString('en-US'),x-209,817,72,418,I,'center'),showprice)
   const j=at(b,.54)
   const cells=Math.max(5,p.data[0][2],p.data[1][2]),cw=390/cells;const row=join(cells,n=>move(x-192+cw*n,932,cw-6,72,n<yrs?text(n+1,0,11,Math.min(40,cw*.57),cw-6,D,'center'):'',at(b+n*.062,.24),0,0,-27,'background:'+(n<yrs?color:'#ffffff0b')+';border:'+(n<yrs?'none':'2px solid #ffffff24')+';border-radius:4px;box-shadow:0 4px #0004;'))
   out+=row+show(text(yrs+' 年',x-163,1016,46,326,faint,'center'),b+.05)
   out+=show(text(fmt(amt/yrs)+'<span style="font:600 43px Mi"> 元/年</span>',x-236,1110,83,472,color,'center'),fin)
  }
  out+=enter(mid(relation,1113,75,I),tie)
  return stage(out,mat)
 }
 case 'xy-result':{
  const narrow=(s,y,f,color,css)=>mid(s,y,scale(f,345,s),color,css);const h=at(89.3,.23),k=at(87.86,.26)*ease((90.48-t)/.34)
  out=obj(0,205,985,324,1,-6)+obj(1,876,984,324,1,4)
  out+=fade(narrow('买时差 '+fmt(Math.abs(p.data[0][1]-p.data[1][1]))+' 元',976,54,I,'text-shadow:0 3px 7px #000'),1-h)+fade(narrow((relation==='='?'都是 '+fmt(first)+' 元/年':'每年差 '+fmt(Math.abs(first-second))+' 元'),971,53,G,'text-shadow:0 3px 7px #000'),h)
  return live(fade(lower(846,.44)+out,k))
 }
 case 'xy-closet':{
   const k=at(100.58,.45)
   out=img(2,0,0,1080,1574,1+pr*.07,.5,.5)+e(0,0,1080,1574,img(13,0,0,1080,1574,1.015+pr*.09,.5,.5),'clip-path:polygon('+(138-k*81)+'% 0,100% 0,100% 100%,'+(116-k*81)+'% 100%)')+lower(911,.5)
   return stage(out)
 }
 case 'xy-collect':{
   const shoebox=(x,y,w,k,angle)=>move(x-w*.5,y,w,w*.36,e(0,0,w,w*.36,line(0,23,w,'#310b095c',4)+e(w*.1,w*.116,w*.39,w*.19,line(9,9,w*.3,'#291913',7)+line(9,24,w*.23,'#291913',3),'background:#f0daba')+e(w*.71,w*.15,w*.12,w*.055,'','border-radius:50%;background:#3b2015;box-shadow:0 1px 1px #ffcaa6'),'background:linear-gradient(20deg,#882b18,#d1522e);border:3px solid #451c16;box-shadow:0 12px 21px #0009;'),k,angle,0,-246)
   out=shoebox(232,1128,355,inert(106.07),-5)+shoebox(829,1129,356,inert(106.26),5)+shoebox(799,1015,375,inert(106.56),-3)
   out+=obj(4,246,976,379,inert(105.13),-12,-141,-112)+obj(4,796,876,349,inert(106.82),9,137,-111)
   return live(out)
 }
 case 'xy-resale':{
   const k=at(108.58,1.5),s=inert(110.12)
   out=bg(2,.21)+line(90,985,894,'#e8dfce55',4)
   out+=obj(4,544,702,902,1,-4+5*k,0,0,'filter:grayscale('+k*.89+') brightness('+(1-k*.23)+') drop-shadow(0 30px 19px #000a)')
   out+=join(55,i=>e((178+i*181)%789+91,170+(i*63+pr*260)%746,2+i%6,2+i%6,'','background:#eee5d4;border-radius:50%;opacity:'+k*(.13+.13*(i%5))))
   out+=enter(svg(0,0,1080,1220,pen('M410 601 C328 584 274 702 471 880 L610 989',s,'#eee0c4',4)),s,0)
   out+=tag(p.labels[0],458,941,470,s,'#f2dfb6',-7+Math.sin((t-110.1)*11)*9*(1-at(110.1,1.64)),72)
   return stage(out,mat)
 }
 case 'xy-season':{
   const j=at(118.45,1.65)
   out=img(13,0,0,1080,1574,1.05+pr*.11,.55,.54)+lower(638,.76)
   const temp=layer(img(3,0,0,1080,1574,1.08,.55,.5)+lower(780,.68),'clip-path:inset(0 '+(100-45*j)+'% 0 0)')
   out+=temp+line(486*j,0,4,'#f3ecd0a8',1308)
   out+=show(tag(p.labels[0],661,1015,247,1,paper,6,62),119.58)
   return stage(out)
 }
 case 'xy-classic':{
   const j=at(120.81,.74)
   out=img(13,0,0,1080,1574,1.16,.55,.54)+lower(638,.76)
   out+=layer(img(3,0,0,1080,1574,1.08+pr*.056,.55,.5)+lower(780,.67),'clip-path:inset(0 '+(55-55*j)+'% 0 0)')+line(486+j*594,0,4,'#f3ecd0a8',1308)
   out+=tag(p.labels[0],130,1015,315,inert(122.22),G,-5,62)
   return stage(out)
 }
 case 'xy-habits':{
   out=obj(5,246,1005,449,inert(137.05),-9,-155,128)+obj(9,807,1021,430,inert(138.52),7,155,128)
   return live(out)
 }
 case 'xy-accumulate':{
   const k=at(142.09,1.14),open=at(139.77,.4)
   out=bg(4,.18)+layer(img(15,0,0,1080,1574,1.03+pr*.12,.5,.48)+lower(845,.81),'opacity:'+at(143.48,.67))
   const cups=join(7,i=>{
     const [x,y,s]=[[130,610,384],[916,644,403],[341,536,506],[728,673,451],[184,972,544],[892,994,512],[514,819,758]][i]
     const b=i===6?open:inert(142.13+(5-i)*.158,.44)
     return obj(5,x,y,s,b,i===6?-9+9*k:i%2?7:-5,(x-540)*.76,70)
   })
   out+=fade(cups,1-at(143.47,.52))
   return stage(out,mat)
 }
 case 'xy-deliver':{
  const h=1-at(151.45,.49)
  return live(fade(obj(5,237,998,467,inert(149.88),-10,-141,45)+obj(10,802,1009,466,inert(150.67),7,123,74),h))
 }
 case 'xy-slip':{
  const k=inert(158.72),l=at(161.14,.44),m=at(162.65,.28)
  const bar=e(65,265+98*l,673,31,'','background:repeating-linear-gradient(90deg,#1f2827 0 2px,transparent 2px 5px,#213022 5px 11px,transparent 11px 13px,#2c241e 13px 14px,transparent 14px 25px);opacity:.75;')
  const bill=text(p.labels[0],177,32,39,462,D,'center')+line(60,95,679,'#29201f70',2)+text(p.labels[1],70,140,50,333,D)+show(text(p.labels[2],266,126,69,410,D,'right'),160.1)+fade(line(64,220,679,'#2a343570')+text(p.labels[3],65,251,53,344,D)+show(text(p.labels[4],261,240,65,415,'#a53121','right'),162.24),l)+bar
  out=move(135,925-75*l,805,331+93*l,bill,k,-3+l*2,0,197,'box-shadow:0 12px 20px #0008;','0.07').replace('class=""','class="slip"')
  out+=obj(5,147,933-l*75,218,k,-14,-85,0)+obj(9,926,869,208,inert(161.85),8,97,0)
  return live(out)
 }
 case 'xy-dinner':{
  out=img(6,0,0,1080,1574,1.005+.07*pr)+lower(606,.76)+show(dial(334,1037,109,clamp((t-171.4)/2.3),G),171.42,81)+obj(7,739,1037,306,inert(172.07),6)
  return stage(out)
 }
 case 'xy-hours':{
   out=bg(6,.21)+eyebrow(p.title,245)
   const bound=Math.max(...p.data.map(r=>r[2])),step=Math.ceil(bound/3)
   const group=(i,start,word,txt,color)=>{
    const [desc,sign,value]=p.data[i],x=value*260/step
    word=desc;txt=sign==='以上'?value+' 小时以上':(sign==='不到'?'不到 ':'')+value+' 小时'
    const y=479+i*379,k=at(start,.66)
    let h=show(text(word,76,y,50,490,I),i?179.54:175.77)
    h+=line(78,y+166,893,'#ffffff23',7)+line(78,y+166,x*k,color,7)
    h+=join(4,j=>line(78+j*260,y+150,3,'#f0e8d8b8',38)+text(j===0?'0':(j*step)+'h',59+j*260,y+202,34,133,faint,'left','',500))
    h+=show(text(txt,433,y-15,72,542,color,'right'),start)
    h+=svg(73,y+132,891,80,pen(sign==='以上'?'M'+(x+5)+' 34h66m-17 -13l17 13 -17 13':sign==='不到'?'M'+(x+5)+' 34h-'+Math.min(55,x)+'m13 -12l-13 12 13 12':'M'+(x+5)+' 18v32',at(start+.46,.27),color,6))
    return h
   }
   out+=show(group(0,178.21,null,null,G),174.18)
   out+=show(group(1,180.54,null,null,M),174.47)
   return stage(out,mat)
 }
 case 'xy-night':{
   const k=at(187.28,.89)
   out=img(6,0,0,1080,1574,1.07+pr*.06,.46,.5)+layer(img(14,0,0,1080,1574,1+.09*pr,.54,.5),'clip-path:inset(0 0 0 '+(100-k*72)+'%)')+line(1080-778*k,0,4,G,1371)+lower(771,.67)
   out+=obj(11,685,948,534,inert(188.14),7,72,102)
   return stage(out)
 }
 case 'xy-motives':{
   const keys=[6,3,4,5,10],lbl=p.labels,reasons=p.labels.slice(5)
   const jump=at(199.05,.82)
   out=bg(12,.15)
   out+=pop(text(p.title,98,192,68,555,I),.03,20)
   for(let i=0;i<5;i++){
    const k=inert(195.78+i*.31,.44),y=422+i*176,idx=[0,0,1,-1,2][i],ny=idx===-1?0:482+idx*299
    const cx=210+(i===0?-30:135)*jump
    out+=fade(move(cx-110,y-86,708,172,spr(keys[i],0,0,171)+text(lbl[i],222,49,55,399,I)+line(214,151,474,'#ffffff35',2),k,-1,75,8),1-jump)
   }
   const times=[200.84,201.69,202.31]
   for(let i=0;i<3;i++){
     const y=536+i*284,k=at(times[i],.26)
     const left=i===0?obj(6,194,y,226,jump,-10,0,0)+obj(3,355,y+24,214,jump,6,0,0):obj(i===1?4:10,281,y,276,jump,i===2?6:-4,0,0)
     out+=fade(left+line(463,y,117,'#ffffff60',3)+text(reasons[i],630,y-46,73,396,k>.5?G:'#b5b4adb0')+line(633,y+66,224*k,G,5),jump)
   }
   return stage(out,mat)
 }
 case 'xy-quote':{
   out=img(7,0,0,1080,1574,1.06+.07*pr,.58,.76)+lower(260,.77)
   out+=show(text(p.labels[0],83,781,75,908,I),209.15)
   out+=show(text(p.labels[1],80,909,93,931,G),210.14)+(p.labels[2]?show(line(84,1118,72,G,3)+text(p.labels[2],190,1090,40,610),210.37):'')
   return stage(out)
 }
 case 'xy-exchange':{
   const z=at(217.67,.8)
   out=bg(14,.4)+layer(img(14,0,0,1080,1574,1.06+.08*pr,.5,.5)+lower(850,.52),'opacity:'+z)
   const other=join(3,i=>obj([4,5,10][i],215+i*318,628+Math.abs(i-1)*91,341,inert(215.89+i*.19),-9+9*i))
   out+=layer(other,'opacity:'+(1-z)+';transform:translateY('+(-147*z)+'px) scale('+(1-z*.45)+');')
   out+=obj(11,552,940,709,inert(218.25,.84),-9,0,435)
   return stage(out)
 }
 default:throw Error(p.scene)
 }
}
g.XYStudio={catalog,bank,settings,events,render,version:'1.2.0'}
if(g.KIT&&g.KIT_VERT) {
 const V=g.KIT_VERT

 for(const [scene,def] of Object.entries(catalog)){
  g.KIT.scene(scene,{vert:true,real:()=>def.live&&V.HOST.on,beats:()=>2,minDur:1,help:{number:'章节序号',count:'章节总数',title:'标题',labels:'文案',data:'数值',zoom:'景别',avatar:'人像开关',props:'透明前景',photos:'背景',marks:'圈注位置',presenter:'真人主画面'},
   make(p,c){
    const cfg=settings(p)
    events(p)
    p._av=!def.live&&!!V.HOST.on&&cfg.avatar!==false
    p._hostOn=p.presenter=!!V.HOST.on&&def.live
    if(p._hostOn)p.zoom=cfg.zoom
    if(!document.getElementById('xy-sign')&&V.V.brand){
     const mark=document.createElement('style');mark.id='xy-sign'
     const b=V.V.brand
     if([...b].length<=9){
      const wide=Math.max(288,Math.min(550,Math.ceil([...b].length*42+78)))
      mark.textContent="/* Flat opaque mark isolated above the shared edge and film texture. */\n#stage .v-brandpill,#stage .v-seam{display:none}\n#stage::after{content:var(--xy-sign);position:absolute;display:flex;justify-content:center;align-items:center;left:396px;top:1536px;width:288px;height:72px;box-sizing:border-box;background-color:#f5d599;color:#17130e;letter-spacing:6px;text-indent:6px;font:700 36px/1 Mi;z-index:300;border-radius:9px;box-shadow:0 0 0 3px #17130e,0 0 0 4.5px #f5d599;isolation:isolate;opacity:1}\n#stage::before{content:\"\";position:absolute;left:0;width:384px;top:1572px;height:3px;background:#f5d599;box-shadow:696px 0 #f5d599;z-index:299}\n#stage .k-grain{opacity:.034}\n#stage .v-hbox.ring{box-shadow:0 0 0 3px #f9e7bf,0 11px 30px #0006}\n#stage .sub{font-weight:700;letter-spacing:1px;font-size:59px;-webkit-text-stroke:4.5px #131314;line-height:1.22}\n#stage .sub .anchor{color:#ffe0a0}\n\n".replace('width:288px','width:'+wide+'px').replace('left:396px','left:'+(1080-wide)/2+'px').replace('width:384px','width:'+((1080-wide)/2-12)+'px').replace('696px 0',((1080+wide)/2+12)+'px 0')
      document.head.appendChild(mark)
      document.getElementById('stage').style.setProperty('--xy-sign',JSON.stringify(b.replace(/[\r\n]/g,'')))
     }
    }
    return time=>{
     const u=Math.max(0,Math.min(1,(time-c.t0)/c.d))
     const live=p._hostOn?V.hostBox(time,cfg.zoom+.022*u,0):''
     const overlay=p._av?V.avatar(time,840,290,270).replace(/(<img [^>]*?top:)(-?[\d.]+)px/,(_,s,y)=>s+(Number(y)+15)+'px'):''
     return V.root(p,render(cfg,u,live)+overlay)
    }
   }})
 }
}
})(globalThis)
