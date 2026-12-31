// Host-led layouts. Geometry is evaluated once per shot and depends on the
// reserved face area and aspect ratios, never the instantaneous mouth position.
(function(R){
'use strict'
const {must,plain}=R
const cap=(n,a,b)=>Math.max(a,Math.min(b,n))
const fix=n=>Math.round(n*1000)/1000
const layouts={}
const columnsCount=d=>d.columns.filter(k=>k.startsWith('%')||k.startsWith('*')).length
const media='%素材 短注'
function add(id,label,fields,rows,says,use,seconds,fx,cues,min,extra={}){
 const key='rv-h-'+id
 const {full=false,back=false,finance=false,edge='film',...opts}=extra
 R.addPresenter(id,label,finance?'实拍拆数':'多素材构图','',fields,rows,says,use,seconds,fx,{cues,place:'auto',...(!full?{edge}:{}),...opts})
 const d=R.catalog[key]
 const settings={id,full,back,min,...finance?{finance}:null,slots:rows.length*columnsCount(d)}
 d.composition=layouts[key]=settings
 d.fullFrame=full
 d.media.rows=rows.length
}
add('float','肩侧单幅','%素材',[['码头']],'这批货还停在港口','给横片留一条完整的宽幅，竖片优先放在肩侧的空处。可用来带出一处现场或一件商品。',4.3,'xy49_slide',[.07,.84],2)
add('stack','主画面叠特写',media,[['烘焙','烘焙'],['萃取','萃取']],'咖啡从烘焙车间进了门店','一张较大的现场照配一段局部视频。第二份素材越过主图外沿，第一份的标题和中心仍可见。',5.3,'xy23_paper xy08_card',[.055,.46],3.15,{edge:'paper'})
add('flanks','两肩对照',media,[['工厂','生产'],['码头','出港']],'货从工厂出来，再到港口','画面两侧各留一幅，按话头错落出现。空间不足时退到下颌以下的双幅对照。',5.2,'xy07_card xy09_card',[.055,.47],3.1)
add('mosaic','一主两辅',media,[['仓库','备货'],['工厂','加工'],['码头','发运']],'先备货，再加工，最后发运','主画面保留足够面积，两个细节沿同一边线依次补齐。适合一处现场和两道工序。',6.2,'turn xy05_tap',[.045,.355],4.35,{thirdAt:.655})
add('detail','同步放大细节','%画面 #横坐标 #纵坐标 #倍率',[['萃取',.5,.54,2.35]],'注意咖啡流出来的位置','主画面与放大窗来自同一帧。小框、细引线和放大窗指向同一区域，坐标相对主画面。',4.6,'paper glass',[.055,.425],3.1)
add('tear','画面叠原文','%实拍 %原件 #行位置 #左端 #右端',[['工厂','assets/studio/docpage-sample.png',.543,.098,.49]],'看生产线，再看报告中的毛利率说明','在讲者下方先给实拍，再覆盖原文剪条和一笔划线。先核对原文，坐标指向完整限定语。',5.5,'xy23_paper xy21_pen',[.05,.47],3.75)
add('diptych','斜切双画面',media,[['采摘','原料'],['萃取','成品']],'从一颗豆子到一杯咖啡','两段实拍上下斜切，第二段从分界处展开。保留两幅画的中心，适合竖屏上对照两个环节。',5.3,'sweep xy49_slide',[.08,.46],3.15,{full:true})
add('fieldnotes','实拍叠两幅',media,[['码头',''],['工厂','生产'],['仓库','仓储']],'从港口回头看生产和仓储','先让现场占满屏幕，再把两份补充资料以相片形式错层放上来。字幕始终留在下方。',6.2,'xy07_card xy08_card',[.27,.57],4.35,{full:true})
add('studio','真人前景双景',media,[['码头','港口'],['工厂','工厂']],'港口和工厂，此刻哪边更忙','让两段视频在真人轮廓后分区展开。没有分割模型时自动换成肩侧双幅。',5.4,'xy01_sweep xy49_slide',[.045,.46],3.6,{back:true})
add('depth','实景与前景物件','%环境 %近物',[['街景','手袋']],'同一条街上，哪件商品让人停下来','环境铺在真人身后，前面再托出商品或另一处细节。没有人物蒙版时改为主图叠特写。',5.3,'turn xy07_card',[.04,.455],3.6,{back:true,edge:'paper'})
const doc='assets/studio/docpage-sample.png'
add('headlines','双份原文接读','%原件 #行位置 #左端 #右端 短注',[[doc,.543,.098,.49,'原文'],[doc,.642,.098,.53,'限定']],'把这两段原话放在一起看','从完整页面抽出第一行，第二页再沿同一基线展开。上下各保留一个短注，两个原件可分别更换。',6.4,'xy23_paper xy21_pen',[.055,.49],4.5,{edge:'paper'})
add('twin','同帧双特写','%实拍 #左点X #左点Y #右点X #右点Y 左短注 右短注',[['码头',.32,.55,.8,.32,'货箱','吊臂']],'先看货箱，再看岸边的吊臂','两处细节都取自大画面的同一帧。主图留在上方，按讲述先后抽出两个局部。坐标相对上方的成像框。',5.8,'glass xy12_dot',[.16,.54],4,{full:true})
add('showcase','店景托商品','%现场 *商品 物件名称',[['街景','棕包','皮包']],'走到门口，先看到这只皮包','在讲者前方铺一段门店或展台实拍，再将透明商品图浮在画面外缘。商品位可填内置道具或本地透明图片。',5,'turn xy14_hang',[.045,.43],3.25)
add('chain','三环实拍链',media,[['工厂','生产'],['仓库','仓储'],['码头','运输']],'从生产到仓储，最后才是运输','三个实拍圆景沿一笔曲线顺次点亮。用于工序、流通路径和渠道讲解，各环节留四字短注。',6.5,'xy12_dot xy15_tap',[.23,.54],4.35)
add('passes','胶片三段接力',media,[['采摘','采摘'],['烘焙','烘焙'],['萃取','萃取']],'采摘，烘焙，再萃取','前一段缩窄并定格在一侧，新画面接管宽幅。三段动作依次开播，最后仍能看到前两步。',6.6,'xy49_slide turn',[.34,.67],4.35,{edge:'paper'})
add('iris','圆形揭画对比',media,[['工厂','生产线'],['仓库','仓储区']],'看完生产线，再往仓库走一步','第二层实拍从圆形视窗打开，沿同一个圆心扩至满屏。可从左侧或右侧揭开。',5.4,'glass sweep',[.34,.68],3.9,{full:true})
add('wings','真人身后双幅',media,[['采摘','产地'],['萃取','门店']],'产地和门店，中间隔了几道工序','保留现场背景，两幅素材从讲者肩后向外打开。手势仍在图片前，无人像分割时改用双幅对照。',5.6,'xy07_card xy08_card',[.08,.46],3.6,{back:true,edge:'paper'})
add('newsroom','原件做背景','%原件 #行位置 #左端 #右端',[[doc,.543,.098,.49]],'翻到报告里解释毛利率的这一行','原件成为通栏背景，关键行放在讲者上方，再单独划线。没有蒙版时将原文条移至下颌以下。',5.4,'xy40_paper xy21_pen',[.065,.49],3.6,{back:true})
add('routepic','图上两点连线','%底图 #起点X #起点Y #终点X #终点Y 起点 终点',[['码头',.28,.63,.71,.36,'船上','岸边']],'货从船上卸到岸边','在已经摆好的底图上定位两点，沿弧线交代方向。适合地图、航拍、产品图。原图中两点须由使用者确认。',5.2,'xy12_dot xy41_dot',[.15,.58],3.6)
add('handset','横片叠竖屏','%宽幅 %竖屏',[['书桌','卡片']],'桌面上看的内容，手机上也能操作','先放官网或环境横片，再贴入独立的竖屏录屏。保持手机内容完整，适合产品演示和套餐对照。',5.4,'xy49_slide xy05_tap',[.045,.445],3.6)
R.addComposition=add
R.compositionTypes=layouts
R.validateComposition=p=>{
 const spec=layouts[p.scene],id=spec.id
 must(['auto','left','right','below'].includes(p.place??'auto')&&(!spec.full||p.place!=='below'),'构图位置可选 auto / left / right，保留主讲的版式还可用 below')
 must(!p.title,'多素材镜头不加主标题，短注放在对应素材旁')
 if(p.edge!=null)must(!spec.full&&['film','paper'].includes(p.edge),'边缘可选 film 或 paper')
 if(id!=='headlines'&&R.catalog[p.scene].columns.includes('短注'))for(const [,s] of p.data)plain(s,id==='mosaic'||id==='studio'||id==='wings'?5:id==='chain'?4:id==='passes'?5:6,true)
 const [,b,c,d,e]=p.data[0]
 const xy=(x,y)=>x>=.13&&x<=.87&&y>=.15&&y<=.85
 if(id==='routepic'||id==='twin'){
  must(xy(b,c)&&xy(d,e)&&Math.hypot(b-d,c-e)>=.25,'请分开放置两个目标，横向 0.13–0.87，纵向 0.15–0.85')
  must(id!=='twin'||d-b>=.21,'双特写中请先填写靠左的目标')
  p.data[0].slice(5).forEach(s=>plain(s,4))
 }
 if(id==='showcase')plain(c,6,true)
 if(id==='headlines'||id==='newsroom')for(const [original,at,x1,x2,tag] of p.data){
  must(at>=.02&&at<=.98&&x1>=0&&x2<=1&&x2-x1>=.04,'每个原件需要有效的行位置和划线范围')
  must(original?.zoom==null||original.zoom===1,'请使用未经额外缩放的原件')
  if(id==='headlines')plain(tag,4,true)
 }
 if(id==='detail')must(b>=.14&&b<=.86&&c>=.15&&c<=.85&&d>=1.65&&d<=4,'放大框中心横向 0.14–0.86，纵向 0.15–0.85，倍率 1.65–4')
 if(id==='tear'){
  must(c>=.02&&c<=.98&&d>=0&&e<=1&&e-d>=.04,'原文行、左端和右端需使用 0–1 范围内的位置，划线至少占原宽 4%')
  must(b?.zoom==null||b.zoom===1,'原文需要按原图定位，请移除额外缩放')
 }
 if(p.thirdAt!=null)must((id==='mosaic'||spec.finance)&&Number.isFinite(p.thirdAt)&&p.thirdAt>0&&p.thirdAt<1,'第三拍限一主两辅、实拍拆数镜头使用，范围 0–1')
 if(!p.cues?.some?.(x=>typeof x==='string'))R.compositionCues(p)
 return spec.advanced?R.analysisCompute(p):spec.finance?R.filmCompute(p):null
}
R.compositionCues=(p,ctx)=>{
 const c=layouts[p.scene],def=R.catalog[p.scene].example
 const [a,b]=R.cues(p.cues?p:def,ctx)
 if(c.id==='mosaic'||c.finance){
  const last=p.thirdAt??def.thirdAt
  must(last>b&&last<1,'第三个素材或结果须在第二个落点之后、镜尾之前入场')
  if(c.advanced)R.analysisBeats(p,[a,b,last])
  return [a,b,last]
 }
 if(c.id==='iris')return [0,a]
 if(c.id==='chain'||c.id==='passes')return [0,a,b]
 return c.id==='fieldnotes'?[0,a,b]:c.id==='diptych'?[0,b]:c.id==='float'?[a]:[a,b]
}
// All foreground rectangles include the border. Keep the main information
// left of the platform buttons and leave the caption band at y=1474 clear.
const edgeL=68,edgeR=940,span=edgeR-edgeL
function project(sp,zoom){
 if(!sp)return {l:325,r:733,t:130,b:822,moving:false,known:false}
 const frame=R.presenterFrame(sp,zoom)
 const k=frame.w/sp.w,fh=k*(sp.fh||sp.h*.29)
 const cx=frame.x+sp.cx*k,cy=frame.y+sp.cy*k
 const g=sp.guard
 const region={l:cx-.55*fh,r:cx+.55*fh,t:cy-.75*fh,b:cy+.60*fh}
 if(g)for(const key of ['l','r','t','b']){
  const x=key==='l'||key==='r'
  const actual=x?frame.x+g[key]*frame.w:frame.y+g[key]*frame.h
  region[key]=(key==='l'||key==='t'?Math.min:Math.max)(region[key],actual)
 }
 const known=!!(sp.fh&&(!g||g.known))
 if(!known)region.b=Math.max(region.b,931)
 const rounded=Object.fromEntries(Object.entries(region).map(([key,v])=>[key,Math.round(v)]))
 return {...rounded,known,moving:!!g?.moving}
}
R.compositionPlan=(p,sp,ctx)=>{
 const spec=layouts[p.scene],place=p.place??'auto'
 const bottom=ctx?.program?1284:1424
 const face=project(sp,p.zoom),id=spec.id
 const widthL=face.l-edgeL-38,widthR=edgeR-face.r-38
 const auto=spec.finance&&!['filmledger','burn','race','storeday'].includes(id)||widthL>=widthR?'left':'right'
 const side=place==='left'||place==='right'?place:auto
 const sideSpace=side==='left'?widthL:widthR
 const wide=cap(sp?.aspects?.[0]||1.5,.3,4)
 const start=Math.max(762,face.b+(ctx?.program&&spec.advanced?44:54)),h=Math.min(596,bottom-start)
 // If a note would land under the speaker's hair, use complete photos instead.
 const wingLabelFits=id!=='wings'||p.data.every(([,note],i)=>{
  const left=(side==='left')===(i===0)
  return !note||(left?face.l-104:946-face.r)>=32*[...note].length+16
 })
 const back=spec.back&&wingLabelFits&&place!=='below'&&(!sp?.guard||sp.guard.known&&!sp.guard.moving)&&!!(sp?.mask||sp?.masks?.length)
 const pattern=back?id:id==='studio'||id==='wings'?'flanks':id==='depth'?'stack':id==='newsroom'?'excerpt':id
 const boxes=[]
 const box=(i,x,y,w,h,a=0,kind='media')=>{
  const v={i,x:fix(x),y:fix(y),w:fix(w),h:fix(h),a:fix(a),kind}
  boxes.push(v)
  return v
 }
 const item=(i,x,y,w,h,a=0,kind)=>box(i,side==='left'?edgeL+x:edgeR-w-x,y,w,h,side==='left'?a:-a,kind)
 const starts=R.compositionCues(p,ctx)
 const shoulder=place!=='below'&&face.known&&!face.moving
 const plan={id,pattern,face,side,zone:'below',starts,boxes,back}
 if(pattern==='wings'){
  plan.zone='behind'
  const h0=cap(2.42*(face.b-face.t),523,758)
  for(let j=0;j<2;j++)item(j,j===0?-86:span-469,cap(face.b-h0*.88+68*j,156,647),540,h0,j===0?-6:6,'back')
  return plan
 }
 if(pattern==='newsroom'){
  plan.zone='behind'
  box(0,0,0,1080,1920,0,'doc')
  return plan
 }
 if(pattern==='studio'||pattern==='depth'){
  // Background media is deliberately behind the speaker, never a face overlay.
  plan.zone='behind'
  if(pattern==='studio'){
   for(let i=0;i<2;i++)box(i,(i===0)===(side==='left')?-60:470,0,670,1920,0,'back')
   return plan
  }
  box(0,0,0,1080,1920,0,'back')
  if(h>=258)item(1,32,bottom-Math.min(h,525),cap(382*(sp?.aspects?.[1]||1),358,623),Math.min(h,525),-2.2)
  return plan
 }
 if(spec.full){
  plan.zone='full'
  if(id==='iris'){
   box(0,0,0,1080,1920,0,'wide')
   box(1,0,0,1080,1920,0,'wide')
  }else if(id==='twin'){
   box(0,0,0,1080,966,0,'wide')
   for(let i=0;i<2;i++)box(i+1,edgeL+i*445,bottom-423,427,403,0,'crop')
  }else if(id==='diptych'){
   box(0,0,0,1080,886,0,'wide')
   box(1,0,764,1080,1156,0,'wide')
  }else{
   box(0,0,0,1080,1920,0,'wide')
   item(1,8,bottom-600,515,473,-3.7)
   item(2,438,bottom-466,421,438,4.7)
  }
  return plan
 }
 if(pattern==='float'&&shoulder&&sideSpace>=314&&(wide<1.06||sideSpace>438||place!=='auto')){
  plan.zone='shoulder'
  const w=cap(sideSpace-10,298,478),size=cap(w/wide,340,615)
  item(0,0,cap(face.b-size*.63,216,bottom-58-size),w,size,0)
  return plan
 }
 if(h<252){
  plan.zone='clear'
  return plan
 }
 if(spec.advanced){
  R.analysisRegions(p,plan,{item,box,h,span,bottom,edgeL})
 }else if(spec.finance){
  R.filmRegions(id,{box,item,h,span,bottom,edgeL})
 }else if(pattern==='headlines'){
  const hh=Math.min(223,(h-22)/2)
  for(let i=0;i<2;i++)item(i,i*13,bottom-2*hh-22+i*(hh+22),span-13,hh,0,'doc')
 }else if(pattern==='excerpt'){
  item(0,0,bottom-Math.min(301,h),span,Math.min(301,h),0,'doc')
 }else if(pattern==='showcase'){
  const size=Math.min(h*.94,465)
  item(0,2,bottom-h,635,h*.858,-1.05)
  item(1,span-size,bottom-size,size,size,0,'object')
 }else if(pattern==='chain'){
  const size=cap(h-77,153,247),rise=Math.min(h-size-70,116)
  for(let i=0;i<3;i++)item(i,span*.5-size*.5+(i-1)*(span-size-16)/2,bottom-size-67-(i===1?rise:0),size,size,0,'round')
 }else if(pattern==='passes'){
  for(let i=0;i<3;i++)item(i,i*93,bottom-h,span-i*93,h,0,'panel')
 }else if(pattern==='handset'){
  const w=h*.56
  item(0,5,bottom-.88*h,span-w*.77,h*.8)
  item(1,span-w-8,bottom-h,w,h,0,'phone')
 }else if(pattern==='routepic'){
  item(0,0,bottom-h,span,h)
 }else if(pattern==='float'){
  const height=Math.min(h,wide>1.85?449:554)
  const w=cap(height*Math.max(wide,.87),Math.min(473,h*1.43),span)
  const x=place==='left'?edgeL:place==='right'?edgeR-w:edgeL+(span-w)*.5
  box(0,x,bottom-height,w,height)
 }else if(pattern==='stack'){
  const compact=h<390
  const w=compact?556:638
  item(0,9,bottom-h,w,h*.855,compact?0:-1.6)
  item(1,span-(compact?324:389)-14,bottom-h*.76-14,compact?324:389,h*.76,compact?0:3.5)
 }else if(pattern==='flanks'){
  const can=shoulder&&Math.min(widthL,widthR)>=278
  if(can){
   const w=Math.min(340,widthL-9,widthR-9)
   const height=cap(1.36*w,374,476)
   plan.zone='shoulder'
   item(0,0,cap(face.b-173,306,890),w,height,-1.55)
   item(1,span-w,cap(face.b-42,426,947),w,height,1.45)
  }else{
   item(0,0,bottom-h,430,h-32)
   item(1,442,bottom-h+32,430,h-32)
  }
 }else if(pattern==='mosaic'){
  const w=cap(Math.round(509+(wide-1.15)*54),425,546)
  item(0,0,bottom-h,w,h)
  for(let i=0;i<2;i++)item(i+1,w+10,bottom-h+i*(h+10)/2,span-w-10,(h-10)/2)
 }else if(pattern==='detail'){
  const x=p.data[0][1],firstLeft=place==='auto'||place==='below'?x<=.5:side==='left'
  plan.side=firstLeft?'left':'right'
  box(0,firstLeft?edgeL:edgeR-531,bottom-h,531,h*.9)
  const size=Math.min(338,h*.84)
  box(1,firstLeft?edgeR-size:edgeL,bottom-size,size,size,0,'crop')
 }else if(pattern==='tear'){
  const w=cap(h*1.54,576,801)
  item(0,0,bottom-h,w,h*.83)
  item(1,57,bottom-cap(h*.345,110,188),815,cap(h*.345,110,188),0,'doc')
 }
 return plan
}
})(globalThis.Reels)
