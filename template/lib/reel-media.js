// Interchangeable local stills, movie frames and page captures. No network I/O.
(function(R){
'use strict'
const {must,has}=R
// Old fx scenes require a non-empty source when validating. Keep that field in the
// job, but suppress its SVG footer and URL in the vertical output and its preview.
R.displayShot=p=>{
 if(!p.scene.startsWith('fx-'))return p
 const shot={...p,source:p.source||'—'}
 if(p.scene==='fx-webshot')delete shot.url
 if(p.scene==='fx-docpage')delete shot.page
 return shot
}
if(typeof document!=='undefined'&&document.head?.append){
 const style=document.createElement('style')
 style.textContent=':is(#stage.studio-blend,#phone,.mini) svg text:is([x="80"][y="1492"],[x="70"][y="1512"]){display:none}'
 document.head.append(style)
}
const imageKey=s=>typeof s==='string'&&(has(R.photos,s)||R.local(s))
const mediaKeys=new Set(['image','clip','offset','speed','freeze','end','fit','x','y','zoom','poster'])
const inside=(n,a,b)=>Number.isFinite(n)&&n>=a&&n<=b
R.checkMediaRef=function(s){
 must(s&&!Array.isArray(s)&&typeof s==='object'&&Object.keys(s).every(k=>mediaKeys.has(k)),'图片或视频素材位字段无效')
 must(has(s,'image')!==has(s,'clip'),'每个素材位只放一张图片或一段视频')
 if(has(s,'image')){
  must(imageKey(s.image),'请输入内置图名或 assets/img/ 下的文件')
  must(['offset','speed','freeze','end','poster'].every(k=>!has(s,k)),'时间设置只适用于视频')
 }else{
  must(typeof s.clip==='string'&&/^[a-zA-Z0-9_-]{1,80}$/.test(s.clip),'视频必须用 clips 内的别名')
  must(inside(s.speed??1,.1,5)&&inside(s.offset??0,0,600),'速度为 0.1 到 5，片内偏移为 0 到 600 秒')
  if(has(s,'freeze'))must(inside(s.freeze,0,600),'定格时间按素材秒数填写')
  if(has(s,'poster'))must(imageKey(s.poster),'视频预览图格式错误')
  must(['hold','loop'].includes(s.end??'hold'),'短片尾帧选 hold 或 loop')
 }
 must(['contain','cover'].includes(s.fit??'cover'),'适配方式选择 cover 或 contain')
 must(inside(s.x??.5,0,1)&&inside(s.y??.5,0,1)&&inside(s.zoom??1,1,5),'中心点用 0–1 比例，放大倍率范围 1–5')
}
R.mediaTime=(s,t,duration)=>{
 let at=(s.offset??0)+Math.max(0,t)*(s.speed??1)
 if(s.freeze!=null)at=Math.min(at,s.freeze)
 const f=Math.floor(at*30+1e-6)
 return duration>0?(s.end==='loop'?f%duration:Math.min(duration-1,f)):f
}
R.mediaRefs=p=>{
 const refs=[]
 if(typeof p.img==='object'&&p.img?.clip)refs.push(p.img)
 if(typeof p.clip==='string')refs.push({clip:p.clip})
 const def=R.catalog[p.scene]
 if(def)for(const row of p.data||[])for(const [j,key] of def.columns.entries()){
  if(key[0]==='%'&&row[j]?.clip)refs.push(row[j])
 }
 return refs
}
R.checkMediaScene=p=>{
 const id=p.scene.slice(3),row=p.data[0]
 if(id==='freeze'||id==='webfocus'){
  must(inside(row[1],0,1)&&inside(row[2],0,1),'定位点使用 0–1 比例')
 }
 if(id==='pagepan')must(inside(row[1],0,1)&&inside(row[2],0,1),'起止滚动位置使用 0–1 比例')
}
let group='关联画面'
const page='assets/studio/webshot-sample.png',report='assets/studio/docpage-sample.png'
function media(id,label,says,title,cols,data,use,sounds='',settings={},seconds=4){
 const scene='rv-'+id
 const columns=cols.split(' ')
 const slots=columns.filter(k=>k.startsWith('%')).map(k=>k.slice(1))
 const example={scene,title,says,data,...settings}
 R.catalog[scene]={group,label,columns,example,use,sounds:sounds.split(' ').filter(Boolean),seconds,
  media:{slots,rows:data.length,accepts:['photo','image','clip'],audio:'silent',example:{clip:'cutaway',offset:0,speed:1,fit:'cover',x:.5,y:.5,end:'hold'}}}
}
media('roll','沉浸插片','先看门口的人流','傍晚的门店','%素材',[['街景']],'纯画面配原声。竖片铺满，横片可改 fit 为 contain。无需加标题时填空字符串。')
media('dissolve','双片叠化','从产地一直到烘焙','一颗豆子的旅程','%起幅 %落幅',[['采摘','烘焙']],'把两个相关动作接在一句话内，第二个落点开始换景，后片从入场才走时。','sweep',{},5)
media('objectcut','插片叠物件','出厂的原料变成了一杯咖啡','原料变成商品','%底片 关键词',[['烘焙','一杯咖啡']],'背景继续播放，到词时抬出透明物件和一句短语，讲完收回。','sweep key',{prop:'咖啡'})
media('freeze','定格圈点','留意这条产线的末端','卡在哪一步','%画面 #横坐标 #纵坐标 批注',[['工厂',.58,.45,'看右侧工位']],'第一拍圈住画面位置，第二拍停住视频并提出批注。坐标相对取景框。','ink lock')
media('metricfilm','实景落数','假如一天能做五百杯','每天能做多少杯','%画面 数字 单位说明',[['萃取','500','杯 / 天']],'先让人看动作，口播落到数字时变暗背景，只给一组带单位的大数字。','counter glass')
media('softwide','横片柔边','仓库的周转慢了','库存在哪里','%素材',[['仓库']],'保留横片完整画幅，用同一帧的虚化底填补竖屏上下空白。可关闭讲者小窗。','',{avatar:true})
media('hostcut','真人插片回切','看完这一步再回来看利润','中间的关键环节','%插片',[['萃取']],'一镜内从讲者切到相关视频，再切回同一时间的本人。两拍分别控制进出。','sweep',{img:'街景',cues:[.21,.77]},6)
R.hostIds.add('hostcut')
group='官网与新闻'
media('browser','官网录屏','在首页找到业务板块','产品怎么定价','%页面 看点',[ [page,'看清计费单位'] ],'将官网录屏或截图完整放进干净的浏览器窗口，与讲者小窗错开。','key',{avatar:true},5)
media('webfocus','原文推近','只看决定结果的这一句','找到关键条款','%页面 #横坐标 #纵坐标 提示',[[page,.47,.43,'看适用条件']],'从全页面推到局部，亮出阅读线。坐标相对于初始窗口，截图和动态录屏均可。','key ink',{},5)
media('pagepan','长页巡读','再往下看附注','翻到附注','%长页 #起点 #终点 提示',[[report,0,.86,'核对统计期间']],'长截图按宽度适配，按两拍上下滚动。录屏可直接播放，起止点是溢出画面比例。','turn ink',{},6)
media('headline','新闻揭页','先从这条消息说起','门店计划变了','%主画面 事件 关键动作',[['街景','门店经营','调整营业时间']],'主画面继续播放，新闻标题和关键动作按口播分开揭开。可用报道截图或横竖视频。','paper key')
media('evidence','原文切实景','从公告里的计划到正在建设的产线','计划和进度','%原文 %画面 要点',[[page,'工厂','计划不等于投产']],'先看原文，再将画面推上来，保留原文缩略图。适合公告加相关视频。','paper sweep',{},6)
media('bulletin','双报道校读','两份文件谈的是同一件事吗','对照两份文件','%资料 关注点',[[page,'计划日期'],[report,'实际进度']],'两张网页、报道或录屏先后进入，逐一强调字段，适合交叉核对。','paper turn',{},6)
media('podium','发布会摘句','演示里最重要的是这一句','产品演示','%视频 前半句 后半句',[['工厂','产能增加','需要订单跟上']],'保留演示大屏原比例，下方逐段揭开表述，讲者小窗放在左上角。','key ink',{avatar:true},5)
group='多素材联动'
media('dualscreen','双片对照','两条产线同时看','到底慢在哪里','%画面 标签',[['工厂','生产'],['码头','出货']],'上下同时播放两条横片，到第二拍把重点从上片移到下片。','key lock',{},5)
media('wipe','前后擦镜','从原料到成品看变化','原料如何增值','%之前 %之后 之前 之后',[['采摘','烘焙','采摘','烘焙']],'前后画面贯穿播放，分界线横扫。适合同一产品迭代、价格页面变化。','sweep',{},5)
media('relay','三段蒙太奇','第一步生产，第二步入库，最后装船','货是怎么走的','%片段 短词',[['工厂','生产'],['仓库','入库'],['码头','装船']],'三次短切，分段后才播放相应视频，顶部进度线和短词共同换位。','key sweep',{},6)
media('cutins','大景叠特写','先看街区，再看店里的两个动作','街角这家店','%远景 %近景一 %近景二',[['街景','烘焙','萃取']],'底片保持运动，两块特写先后展开。适合整机加零件、城市加两家门店。','sweep key',{},5)
media('printpair','照片与动图双卡','两个渠道都在变化','线上与线下','%素材 短词',[['商品','线上'],['街景','线下']],'照片卡从两侧错位叠入，各自也能放视频。适合两个代表性产品。','paper turn',{},5)
media('contact','三格分镜','这三笔成本要分开算','成本拆成三份','%画面 短词',[['烘焙','原料'],['萃取','人工'],['街景','店租']],'三个动态横条依次展开并停在同屏，按词安排素材顺序。','key glass',{},6)

// All coordinates are in the 1080-wide master. Keep the lower fifth for speech.
R.drawMedia=function(id,e){
 const {env,p,u,r,a,b,c,gold,jade,mid,ink,pale,white,hair,bg:previous,base,part,first,last,intro,one,two,
  clamp,ease,layer,E,text,svg,path,rect,line,dot,photo,obj,txt,label,show,backdrop}=e
 const w=1080,H=1574,key=p.title
 let body='',bg=base
 const pip=(...args)=>env.pip?.(...args)||''
 const fold=(html,k)=>k<=0?'':layer(html,'opacity:'+clamp(k)+';')
 const darken=rect(0,0,w,H,'linear-gradient(180deg,#050e172b 0,transparent 44%,#05101a52 65%,#040e19f7 95%)')
 const lower=(s,y=1082)=>s?show(text(s,57,y,915,71,white,'left',815,'text-shadow:0 3px 19px #000e;')+rect(61,y-30,84,7,gold),first,18):''
 const heading=(x=60,width=905)=>key?show(text(key,x,133,width,72,white,'left',820),intro,13):''
 const photoFrame=(v,x,y,ww,hh,o={})=>E(x,y,ww,hh,
  photo(v,0,0,ww,hh,o.z??1,!!o.fit,o)+(o.inner||''),
  'overflow:hidden;background:#0a141c;border-radius:'+(o.radius??0)+'px;'+(o.style||''))
 const full=(v,o={})=>photoFrame(v,0,0,w,H,o)
 const shadow='box-shadow:0 26px 58px #0006;'
 const soft=(v)=>layer(photo(v,-58,-80,1196,H+160,1.1),'filter:blur(35px) brightness(.46) saturate(.86);')
 const sentence=(s,y,k,col=gold)=>show(txt(s,y,64,col),k,18)
 const pageBar=(x,y,ww)=>rect(x,y,ww,72,'#e7e7df',15)+rect(x,y+35,ww,37,'#e7e7df')+
  [0,1,2].map(i=>dot(x+32+30*i,y+36,['#c65d45','#dfac42','#4e9782'][i],9)).join('')+
  rect(x+139,y+17,ww-201,39,'#f9f9f6',10)+line(x+ww-39,y+36,x+ww-20,y+36,'#89938f',4)+line(x+ww-30,y+27,x+ww-30,y+45,'#89938f',4)
 const inset=(v,x,y,ww,hh,o={})=>rect(x-4,y-4,ww+8,hh+8,pale,11,shadow)+photoFrame(v,x,y,ww,hh,{radius:8,...o})
 switch(id){
 case 'roll':{
  bg=full(a,{z:a?.clip?1:1+.06*u})+darken;body=lower(key);break
 }
 case 'dissolve':{
  const start=Math.max(one,two-.07),k=clamp((u-start)/Math.min(.14,1-start))
  bg=full(a,{z:a?.clip?1:1+.075*u})+fold(full(b,{start,z:b?.clip?1:1+.055*(1-u)}),k*k*(3-2*k))+darken
  body=lower(key);break
 }
 case 'objectcut':{
  const out=1-clamp((u-.875)/.12)
  bg=full(a)+darken
  body=fold(show(rect(0,0,w,H,'radial-gradient(ellipse at 51% 45%,#06121e15,#06121e8c 45%,#04101bb0)')+
   obj(p.prop,245,300,590),first,88,-12,.17)+sentence(b,939,last,white),out)
  break
 }
 case 'freeze':{
  const x=b*w,y=c*H,k=first
  bg=full(a,{stop:two})+darken
  const rx=clamp(b)*w,ry=clamp(c)*H
  body=show(rect(0,0,w,H,'radial-gradient(circle at '+rx+'px '+ry+'px,transparent 133px,#02090d99 202px)'),last,0,0,0)+
   svg(path('M'+(x-33)+' '+(y-129)+' c-187 7 -169 272 38 266 c210 -4 163 -306 -69 -261',gold,9,k))+
   show(rect(62,y>748?209:995,9,163,gold)+text(key,97,y>748?187:970,833,58,white)+text(r[0][3],97,y>748?268:1054,861,72,gold),last)
  break
 }
 case 'metricfilm':{
  bg=full(a)+darken
  body=fold(rect(0,0,w,H,'linear-gradient(0deg,#031016e0 8%,#0310166e 62%,transparent)'),first)
  body+=show(text(key,63,670,875,52),first,22)+show(text(b,50,710,930,244,gold,'left',820)+text(c,70,1057,875,61),last,60,0,.05)
  break
 }
 case 'softwide':{
  bg=soft(a)
  body=photoFrame(a,0,407,w,608,{fit:true})+rect(0,1015,w,3,'#ffffff38')+lower(key,1108)+pip(185,244,224)
  break
 }
 case 'hostcut':{
  const start=Math.max(0,one-.045)
  const k=ease((u-start)/.09)*(1-ease((u-two)/Math.min(.11,1-two)))
  bg=previous
  if(k>0)body=layer(full(a,{start})+darken,'clip-path:inset('+(1-k)*43+'% '+(1-k)*41+'% round '+(1-k)*40+'px);opacity:'+clamp(k*1.6)+';')
  break
 }
 case 'browser':{
  bg=soft(a)+rect(0,0,w,H,'#081a2266')
  body=heading(58,p.avatar?693:901)+show(pageBar(42,373,978)+photoFrame(a,42,444,978,590,{fit:true,style:shadow}),first,47)
  body+=sentence(b,1111,last)+pip(860,202,205,'window')
  break
 }
 case 'webfocus':{
  const x=50,y=332,ww=959,hh=674,z=1+1.05*first,tx=b*ww,ty=c*hh,focus=Math.min(hh-36,Math.max(76,ty))
  body=heading()+rect(x-3,y-3,ww+6,hh+6,pale,8,shadow)
  body+=E(x,y,ww,hh,E(0,0,ww,hh,photo(a,0,0,ww,hh,1,true),'transform-origin:'+tx+'px '+ty+'px;transform:scale('+z+');')+
    rect(0,0,ww,hh,'linear-gradient(180deg,#05111acc '+(focus-77)+'px,transparent '+(focus-69)+'px,transparent '+(focus+26)+'px,#05111acc '+(focus+33)+'px)',0,'opacity:'+(.58*first+.42*last))+
    rect(21,focus+8,(ww-42)*last,11,gold,3),'overflow:hidden;border-radius:6px;background:#121f29')
  body+=sentence(r[0][3],1088,last)
  break
 }
 case 'pagepan':{
  const t=clamp((u-one)/(two-one)),scroll=b+(c-b)*(t*t*(3-2*t))
  body=heading()+photoFrame(a,99,277,831,813,{scroll,radius:6,style:shadow})+
   rect(956,280,7,803,hair,5)+rect(953,280+(803-150)*scroll,13,150,gold,7)+sentence(r[0][3],1144,last)
  break
 }
 case 'headline':{
  bg=full(a,{z:a?.clip?1:1+.045*u})+darken
  body=show(rect(60,796,900,385,pale,4,shadow)+rect(60,796,11,385,gold)+text(b,96,826,823,42,ink)+
   line(97,901,925,901,'#151e2733',2)+text(key,92,924,839,75,ink,'left',840),first,56,0,.01)+
   show(rect(95,1104,Math.min(811,[...c].length*58+14)*last,36,gold)+text(c,96,1062,802,54,ink,'left',750),last,12)
  break
 }
 case 'evidence':{
  const d=Math.max(one,two-.055),z=ease((u-d)/Math.min(.18,1-d))
  bg=base+fold(full(b,{start:d})+darken,z)
  const x=54+8*z,y=353-178*z,ww=950-567*z,hh=681-408*z
  body=fold(heading(),1-z)+show(inset(a,x,y,ww,hh,{fit:true}),first,24)+show(text(c,61,1073,915,68,white),last,23)
  break
 }
 case 'bulletin':{
  body=heading()+r.map(([v,name],i)=>{
   const y=285+472*i,k=i?last:first
   return show(inset(v,58,y,653,403,{fit:true,start:i?two-.04:0})+rect(761,y+120,63,7,i?jade:gold)+
    text('0'+(i+1),761,y+27,171,56,i?jade:gold)+text(name,758,y+160,222,55,white),k,40,i?40:-40)
  }).join('')
  break
 }
 case 'podium':{
  bg=soft(a)+rect(0,0,w,H,'#060e1a96')
  const av=pip(164,194,202)
  body=av+heading(av?316:63,av?656:907)+photoFrame(a,0,360,w,608,{fit:true})+
   show(rect(62,1028,9,169,gold)+text(b,99,1014,847,56),first,12)+show(text(c,99,1098,842,73,gold),last,14)
  break
 }

 case 'dualscreen':{
  body=heading()+r.map(([v,name],i)=>{
   const y=281+i*477,focus=i?last:1-last,col=i?jade:gold
   return photoFrame(v,56,y,924,458,{inner:rect(0,0,924,458,'#071423',0,'opacity:'+(1-focus)*.31)})+
    rect(56,y+454,924*focus,5,col)+show(label(name,80,y+28,Math.min(580,Math.max(185,[...name].length*48+66)),col),i?last:first,12)
  }).join('')
  break
 }
 case 'wipe':{
  const k=clamp((u-one)/(two-one)),shift=.09+.82*k*k*(3-2*k),x=w*(1-shift)
  bg=full(a)+layer(full(b),'clip-path:inset(0 0 0 '+x+'px)')+darken
  body=rect(x-3,0,6,H,pale)+dot(x,722,gold,26)+dot(x,722,ink,10)+fold(label(c,57,137,300),clamp((x-310)/140))+
   fold(label(r[0][3],665,137,300,jade),clamp((684-x)/131))+lower(key)
  break
 }
 case 'relay':{
  const cut1=Math.min(.51,one+(two-one)*.35),cut2=Math.max(cut1+.03,two),i=u<cut1?0:u<cut2?1:2
  const [v,s]=r[i],edges=[0,cut1,cut2,1],start=edges[i]
  bg=full(v,{start,z:v?.clip?1:1.04+(u-start)*.14})+darken
  body=edges.slice(0,3).map((a,j)=>rect(60+j*306,145,290,7,hair)+rect(60+j*306,145,290*clamp((u-a)/(edges[j+1]-a)),7,j===2?jade:gold)).join('')+
      (key?show(text(key,58,199,915,65,white,'left',815,'text-shadow:0 2px 20px #000,0 1px 7px #000c;'),intro,12):'')+
      show(text('0'+(i+1),62,989,180,48,gold)+text(s,54,1057,909,103),ease(.22+12*(u-start)),18)
  break
 }
 case 'cutins':{
  bg=full(a)+darken
  body=lower(key)+[b,c].map((v,i)=>{
   const y=i?482:144,x=i?369:61
   return show(inset(v,x,y,592,317,{start:i?two:one}),i?last:first,34,i?82:-82,.08)
  }).join('')
  break
 }
 case 'printpair':{
  bg=soft(a)
  body=heading()+r.map(([v,s],i)=>{
   const x=i?406:93,y=i?574:331
   return show(E(x,y,534,618,rect(0,0,534,618,pale,5,shadow)+photoFrame(v,19,19,496,477,{start:i?two:0})+
    text(s,35,514,451,57,ink,'center',780),'transform:rotate('+(i?6:-7)+'deg)'),i?last:first,66,i?75:-75,.1)
  }).join('')
  break
 }
 case 'contact':{
  body=heading()+r.map(([v,s],i)=>{
   const k=part(i),y=285+i*321,start=one+i*(two-one)/2
   const inside=rect(0,0,926,306,'linear-gradient(90deg,#041220c4,transparent 73%)')+text('0'+(i+1),36,59,128,38,gold)+text(s,32,123,745,69,white)
   return photoFrame(v,55,y,926,306,{inner:inside,start,style:'clip-path:inset(0 '+(1-k)*100+'% 0 0)'})
  }).join('')
  break
 }
 default:throw Error('未注册的媒体画面 '+id)
 }
 return {body,header:false,bg}
}
})(globalThis.Reels)
