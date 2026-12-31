// File-mode editor. All media stays on the device. Paths, never blobs, go into the shot list.
(()=>{
'use strict'
const $=s=>document.getElementById(s),R=Reels,copy=structuredClone
const catalog={...R.catalog}
for(const example of FinanceFX.examples()){
 const info=FinanceFX.list[example.scene]
 catalog[example.scene]={example,label:info.label,group:'原有图解',seconds:4,use:info.shape}
}
for(const [id,o] of Object.entries(XYStudio.catalog)){
 catalog[id]={example:o.example,label:o.label,group:'原有动效',seconds:Math.max(2,Math.min(12,o.t1-o.t0)),use:o.guide}
}
const html=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const pick=(items,v)=>items.map(([k,s])=>'<option value="'+html(k)+'" '+(String(k)===String(v)?'selected':'')+'>'+html(s)+'</option>').join('')
const button=(s,fn,cls='')=>{const el=document.createElement('button');el.textContent=s;el.className=cls;el.onclick=guard(fn);return el}
function div(cls='',content=''){const el=document.createElement('div');el.className=cls;el.textContent=content;return el}
function row(...children){const el=div('row');el.append(...children);return el}
function select(items,value,fn){const el=document.createElement('select');el.innerHTML=pick(items,value);el.onchange=guard(()=>fn(el.value));return el}
function field(label,value,fn,opts={}){
 const box=document.createElement('label')
 box.className='field';box.textContent=label
 const input=opts.items?select(opts.items,value,fn):document.createElement('input')
 if(!opts.items){
  input.type=opts.type||'text';input.value=value
  if(input.type==='number')input.step=opts.step||'any'
  input.oninput=guard(()=>fn(input.type==='number'?input.valueAsNumber:input.value))
 }
 box.append(input)
 return box
}
const inc=(path,qs)=>[...Object.keys(qs),...Object.keys(local)].filter(v=>v!==path)
const urls={},local={},aspects=new Map(),favorites=new Set(),drafts=new Map()
const assets=globalThis.ReelFiles||{}
const lookup=path=>local[path]||urls[path]||('template/'+path)
for(const [path,encoded] of Object.entries(assets)){
 const mime=path.endsWith('.wav')?'audio/wav':'image/webp'
 urls[path]=URL.createObjectURL(new Blob([Uint8Array.from(atob(encoded),c=>c.charCodeAt(0))],{type:mime}))
}
const audioURL=id=>lookup('assets/sfx/'+R.sounds.get(id).file)
let current,seconds,index=-1,tab='edit',queue=[],timeline=null,playing=false,raf,solo,noticeId,onlyStars=false
let enabled=true,token=0
const templates=readLocal('templates',[])
let scheduled=[],ctx=null
const soundCache=new Map()
const panel=$('panel')
const isNew=p=>R.has(R.catalog,p.scene)
const info=()=>catalog[current.scene]
function say(s){
 clearTimeout(noticeId);$('notice').textContent=s;$('notice').hidden=false
 noticeId=setTimeout(()=>$('notice').hidden=true,3000)
}
function guard(fn){return async(...args)=>{try{await fn(...args)}catch(e){say(e.message)}}}
function readLocal(key,fallback){try{return JSON.parse(localStorage.getItem('reel.'+key))??fallback}catch{return fallback}}
function storeLocal(key,data){try{localStorage.setItem('reel.'+key,JSON.stringify(data))}catch{}}
function status(msg,bad=false){$('status').textContent=msg;$('status').className=bad?'bad':''}
function saveFile(data,name,type='application/json'){
 const a=document.createElement('a')
 a.download=name;a.href=URL.createObjectURL(new Blob([typeof data==='string'||data instanceof Uint8Array?data:JSON.stringify(data,null,2)+'\n'],{type}))
 a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)
}
function fit(){
 const box=$('phone').parentElement,z=Math.min(box.clientWidth/1080,box.clientHeight/1920)
 Object.assign($('phone').style,{width:z*1080+'px',height:z*1920+'px'})
 $('stage').style.transform='scale('+z+')'
}
new ResizeObserver(fit).observe($('phone').parentElement)
function markers(p){
 if(isNew(p)||p._audio!=null)return R.events(p)
 return XYStudio.events(p)
}
function view(p,u,mini=false){
 if(!R.has(catalog,p.scene))throw Error('不支持的组件 '+p.scene)
 if(isNew(p))return R.render(p,u,movieEnv(mini?catalog[p.scene].seconds:seconds,mini,p))
 if(p.scene.startsWith('xy-'))return XYStudio.render(p,u,'',lookup)
 return FinanceFX.draw(R.displayShot(p),u).replace(/href="(assets\/[^"]+)"/g,(_,url)=>'href="'+html(lookup(url))+'"')
}
function check(p){
 if(!p||typeof p!=='object'||!R.has(catalog,p.scene))throw Error('请选择库内的镜头')
 R.plain(p.says,120)
 const source=JSON.stringify(p)
 if(/"(?:__proto__|constructor|prototype|_hostSrc)"\s*:/.test(source))throw Error('不支持该配置字段')
 if(source.includes('<')||source.includes('>'))throw Error('镜表只接受纯文本，请移去尖括号')
 R.layerSettings(p._layers)
 markers(p)
 view(p,.94)
}
const isDuo=p=>['rv-f-screen','rv-f-orbit','rv-f-reel'].includes(p.scene)
function render(el,p,u,mini=false){
 let content=view(p,u,mini)
 if(!mini){
  content+=R.overlays(p._layers,u,p.theme)
  const speaker=catalog[p.scene].presenter||p.spoken||isDuo(p)
  const subtitle=R.showsCaption(p,p.says)?'':speaker?ReelCaptions.phraseAt(p.says,u):[...p.says].slice(0,16).join('')
  content+='<div class="caption">'+html(subtitle)+'</div>'
  if($('guide').checked)content+='<div style="position:absolute;inset:96px 86px 610px 58px;outline:3px dashed #74e6c9;z-index:89"></div><div style="position:absolute;left:0;right:0;top:'+(content.includes('rv-duo lower')?1103:content.includes('rv-duo corner')?1348:content.includes('rv-duo front')?1430:speaker?1474:catalog[p.scene].feature?1154:1318)+'px;height:'+(catalog[p.scene].presenter||catalog[p.scene].feature?107:180)+'px;background:#96eac826"></div><div style="position:absolute;top:1574px;width:100%;text-align:center;border-top:3px dashed #ffd77a;color:#ffd77a;padding-top:104px;font-size:41px">平台信息预留区</div>'
 }
 el.innerHTML=content
 if(!mini)previewMedia(el)
}
function refresh(){
 const u=Number($('seek').value)/1000
 try{
  render($('stage'),current,u)
  const list=markers(current)
  $('png').disabled=!isNew(current)||R.mediaRefs(current).length>0
  $('only').disabled=!current._layers?.length
  $('marks').innerHTML=list.map(([,k])=>'<i style="left:'+k*100+'%"></i>').join('')
  $('time').textContent=(seconds*u).toFixed(2)+' / '+seconds.toFixed(2)+' s'
  const missing=(JSON.stringify(current).match(/assets\/img\/[^"]+/g)||[]).filter(x=>!local[x])
  const lost=R.mediaRefs(current).find(x=>!movies.has(x.clip))
  status(lost?'请挂接本地视频 '+lost.clip+'。当前仅用预览图排版。':missing.length?'请重新选择本地图片 '+missing[0]:current.clip?'实拍在工程内加载。此处先用静帧试排。':index>=0?'正在编辑第 '+(index+1)+' 镜，修改自动写入当前镜表。':'预览字幕取自口播提示。渲染时使用工程内的字幕。')
  const advanced=$('expert')
  if(advanced&&document.activeElement!==advanced)advanced.value=JSON.stringify(current,null,2)
  describePlacement(current)
  boxes(u)
  return true
 }catch(e){status(e.message,true);return false}
}
function stop(){
 token++;playing=false;cancelAnimationFrame(raf);solo?.pause()
 for(const s of scheduled){try{s.stop?s.stop():s.pause()}catch{}}
 scheduled=[]
}
// Render an isolated transparent frame, excluding subtitles, guides and control handles.
async function exportFrame(only){
 stop();check(current)
 const u=Number($('seek').value)/1000
 const layers=R.overlays(current._layers,u,current.theme)
 if(only&&!layers)throw Error('此刻没有可见挂件，拖动到挂件出现时再导出')
 const box=document.createElement('div')
 box.style='width:1080px;height:1920px;position:relative;overflow:hidden'
 box.innerHTML=(only?'':R.render(current,u,{lookup,transparent:true}))+layers
 for(const el of box.querySelectorAll('img')){
  const key=Object.keys(urls).find(k=>urls[k]===el.src)
  if(key){el.src='data:image/webp;base64,'+assets[key];continue}
  try{
   const blob=await fetch(el.src).then(r=>r.blob())
   el.src=await new Promise((ok,fail)=>{const rd=new FileReader();rd.onload=()=>ok(rd.result);rd.onerror=fail;rd.readAsDataURL(blob)})
  }catch{throw Error('本地图片读取失败。请使用单文件版或重新选择本地图。')}
 }
 const xml=new XMLSerializer().serializeToString(box)
 const img=new Image()
 img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1920"><foreignObject width="1080" height="1920">'+xml+'</foreignObject></svg>')
 await img.decode()
 const canvas=document.createElement('canvas');canvas.width=1080;canvas.height=1920
 const c=canvas.getContext('2d');c.drawImage(img,0,0)
 const pixels=c.getImageData(0,0,1080,1920).data
 R.must(pixels.some((v,i)=>i%4===3&&v>0),'此帧还未出现内容，请移动播放位置')
 const a=document.createElement('a');a.download=current.scene+(only?'-layers':'')+'.png';a.href=canvas.toDataURL('image/png');a.click()
}
function changed(){
 stop()
 if(!refresh())return
 if(!Number.isFinite(seconds)||seconds<1||seconds>60){status('每镜时长须为 1–60 秒',true);return}
 try{check(current)}catch(e){status(e.message,true);return}
 if(index>=0){queue[index].shot=copy(current);queue[index].seconds=seconds;persist()}
 else drafts.set(current.scene,{shot:copy(current),seconds})
}
function persist(){
 $('count').textContent=queue.length
 storeLocal('queue',queue)
}
function use(shot,duration,at=-1,where='edit'){
 stop();current=copy(shot);seconds=+duration;index=at
 $('seek').value=({'rv-h-track':500,'rv-h-clause':848,'rv-h-backlog':897,'rv-h-fulfill':818,'rv-h-label':717,'rv-h-receipt':862,'rv-h-interval':869,'rv-h-inset':391,'rv-h-cut':370,'rv-h-loupe':793,'rv-h-strip':843,'rv-h-pricetag':815,'rv-h-breakeven':922,'rv-h-waterfall':854,'rv-h-wipe':815})[shot.scene]??(isDuo(shot)?460:catalog[shot.scene].composition?.finance?834:catalog[shot.scene].composition?787:catalog[shot.scene].presenter?685:945)
 $('sceneName').textContent=info().label+'   /   '+current.scene
 document.querySelectorAll('.tile').forEach(b=>b.classList.toggle('selected',b.dataset.id===current.scene))
 changeTab(where);refresh()
}
function choose(id){
 const d=drafts.get(id)||sampleShots.get(id)
 use(d?.shot??catalog[id].example,d?.seconds??catalog[id].seconds)
}
const observer=new IntersectionObserver(entries=>{
 for(const e of entries)if(e.isIntersecting){
  const node=e.target
  const d=catalog[node.dataset.id]
  const sample=sampleShots.get(node.dataset.id)
  const p=copy(sample?.shot||d.example)
  for(const ref of R.mediaRefs(p)){
   const poster='assets/img/demo-'+ref.clip+'.jpg'
   if(urls[poster])ref.poster=poster
  }
  const when=({'rv-h-track':.55,'rv-h-clause':.84,'rv-h-backlog':.91,'rv-h-label':.75,'rv-h-receipt':.91,'rv-h-interval':.86,'rv-h-cut':.34,'rv-h-inset':.42,'rv-h-strip':.85,'rv-h-waterfall':.85,'rv-h-pricetag':.87})[p.scene]
  try{render(node,p,when??(isDuo(p)?.46:d.composition?.79:d.presenter?.69:.97),true)}catch{node.textContent='查看'}
  observer.unobserve(node)
 }
},{root:$('cards'),rootMargin:'100px'})
function list(){
 observer.disconnect()
 const cards=$('cards'),q=$('find').value.trim().toLowerCase(),group=$('group').value
 cards.replaceChildren()
 if(group==='saved'){
  $('total').textContent=templates.length+' 个模板'
  for(const [i,t] of templates.entries()){
   if(!t.name.includes(q)&&!t.shot.scene.includes(q))continue
   const tile=button('',()=>{check(t.shot);use(t.shot,t.seconds)},'tile')
   tile.innerHTML='<div class="mini"><div></div></div><strong>'+html(t.name)+'</strong><small>'+html(t.shot.scene)+'</small><span class="star" title="移除模板">×</span>'
   tile.querySelector('.star').onclick=e=>{e.stopPropagation();if(confirm('移除本地模板？')){templates.splice(i,1);storeLocal('templates',templates);list()}}
   cards.append(tile)
   try{check(t.shot);render(tile.querySelector('.mini>div'),t.shot,.94,true)}catch{}
  }
  if(!cards.children.length)cards.append(div('hint','点击预览下方「存为模板」，下次可以一键套用。'))
  return
 }
 const matches=s=>q==='ai'?/(?:^|[^a-z])ai(?:$|[^a-z])|token/i.test(s):s.toLowerCase().includes(q)
 const items=Object.entries(catalog).filter(([id,c])=>
  (!onlyStars||favorites.has(id))&&(!group||group===c.group||group==='new'&&R.has(R.catalog,id)||group==='speaker'&&(c.presenter||isDuo(c.example)))&&
  matches([id,c.label,c.group,c.example.says,c.example.title,c.use,c.analysis?.terms.join(' '),c.analysis?.measure.name,c.analysis?.layout,c.analysis?.series==='tech'?'AI':''].join(' ')))
 if(group==='speaker'){
  const order=[...Object.keys(R.compositionTypes),'rv-h-label','rv-h-inset','rv-h-cut','rv-h-receipt','rv-h-interval','rv-h-pricetag','rv-h-contact','rv-h-strip','rv-h-loupe','rv-h-proof','rv-h-quote','rv-h-filepair','rv-h-wipe','rv-h-waterfall','rv-h-commission','rv-h-track','rv-h-installments','rv-h-milestones','rv-h-clause','rv-h-fulfill','rv-h-renewal','rv-h-prepaid','rv-h-backlog','rv-h-interest','rv-h-pause','rv-h-question','rv-h-figure','rv-h-contrast']
  const rank=k=>order.includes(k)?order.indexOf(k):k.startsWith('rv-f-')?99:60
  items.sort(([a],[b])=>rank(a)-rank(b))
 }
 $('total').textContent=items.length+' / '+Object.keys(catalog).length
 for(const [id,c] of items){
  const tile=button('',()=>choose(id),'tile'+(id===current?.scene?' selected':''))
  tile.dataset.id=id;tile.title=c.use
  tile.innerHTML='<div class="mini"><div data-id="'+id+'"></div></div><strong>'+html(c.label)+'</strong><small>'+id+'</small><span class="star" title="收藏或取消收藏">'+(favorites.has(id)?'★':'☆')+'</span>'
  tile.querySelector('.star').onclick=e=>{e.stopPropagation();star(id);e.target.textContent=favorites.has(id)?'★':'☆';if(onlyStars)list()}
  cards.append(tile);observer.observe(tile.querySelector('.mini>div'))
 }
 if(!items.length)cards.append(div('hint','暂无匹配组件，试试其他关键词。'))
}
function star(id){favorites.has(id)?favorites.delete(id):favorites.add(id);storeLocal('favorites',[...favorites])}
// The preview keeps local File handles in memory. Export paths only, never blob URLs.
const movies=new Map(),streams=new Map()
// Host video is a muted preview, separate from b-roll. No blob URL or personal clip is serialized.
function previewResource(uri){
 if(!uri?.startsWith('data:'))return uri
 const at=uri.indexOf(','),type=uri.slice(5,uri.indexOf(';'))
 if(!['image/jpeg','image/png','video/mp4'].includes(type)||at<0)return uri
 const raw=atob(uri.slice(at+1)),buf=new Uint8Array(raw.length)
 for(let i=0;i<raw.length;i++)buf[i]=raw.charCodeAt(i)
 return URL.createObjectURL(new Blob([buf],{type}))
}
const cover=window.HStudio
if(cover){
 for(const item of [cover,cover.insert,cover.alternate,...(cover.variants||[]),...Object.values(cover.media||{})].filter(Boolean)){
  for(const k of ['poster','url','screening'])if(item[k])item[k]=previewResource(item[k])
 }
 if(cover.masks)cover.masks=cover.masks.map(previewResource)
 for(const [path,aspect] of Object.entries(cover.stillAspects||{}))aspects.set(path,aspect)
}
const sampleShots=new Map()
const exampleInsert=cover?.insert
if(exampleInsert){
 const {url,file,frames,title,says,y,fileStart=0}=exampleInsert
 movies.set('insert01',{url,file,fileStart,duration:frames/30,frames,example:true})
 const shot={scene:'rv-f-screen',title,says,layout:'front',presentAt:.23,avatar:true,data:[[{clip:'insert01',y,x:.48}]]}
 sampleShots.set(shot.scene,{shot,seconds:Math.min(4.4,frames/30)})
 for(const [id,v] of Object.entries(cover?.media||{})){
  movies.set(id,{...v,duration:v.frames/30,example:true})
  urls['assets/img/demo-'+id+'.jpg']=v.poster
 }
 for(const demo of cover?.samples||[])sampleShots.set(demo.shot.scene,demo)
}
let portrait=cover?{url:cover.url,poster:cover.poster,duration:cover.duration,cy:cover.cy??641,fh:cover.fh??588,start:0,example:true}:null
const speakerRef='!speaker'
function aspectOf(p){
 if(!R.compositionTypes[p?.scene])return undefined
 const cols=catalog[p.scene].columns
 return p.data.flatMap(row=>row.flatMap((v,j)=>['%','*'].includes(cols[j][0])?[v?.clip?movies.get(v.clip)?.aspect||1:aspects.get(v?.image||v)||1]:[]))
}
const movieEnv=(d=seconds,mini=false,p=current)=>({
 lookup,ctx:{d},preview:k=>!mini&&movies.has(k),lengthOf:k=>movies.get(k)?.frames,
 speaker:portrait?{src:portrait.poster,w:1080,h:1920,cx:portrait.example?(cover.cx??514):(portrait.cx??540),cy:portrait.cy,aspects:aspectOf(p),fh:portrait.fh,bright:1,
   masks:portrait.example&&!mini?cover?.masks:null,
   offset:index>0&&!mini?(timeline&&queue.length?timerOffset(index):queue.slice(0,index).reduce((sum,q)=>sum+q.seconds,0)):0,
   ...(mini?{}:{movie:speakerRef})}:null
})
function releasePortrait(){
 const st=streams.get(speakerRef+':0')
 if(st)releaseDecoder(speakerRef+':0',st)
 if(portrait&&!portrait.example){URL.revokeObjectURL(portrait.url);URL.revokeObjectURL(portrait.poster)}
 portrait=null
}
async function usePortrait(file){
 const url=URL.createObjectURL(file),v=decoder(url)
 try{
  await new Promise((ok,fail)=>{v.onloadeddata=ok;v.onerror=()=>fail(Error('此浏览器不能解码该视频，建议使用 H.264 MP4'))})
  R.must(Number.isFinite(v.duration)&&v.duration>.04,'口播时长无效')
  R.must(Math.abs(v.videoWidth/v.videoHeight-9/16)<.01,'主讲请选 9∶16 视频，其他尺寸可用于插片')
  const canvas=document.createElement('canvas');canvas.width=270;canvas.height=480
  canvas.getContext('2d').drawImage(v,0,0,270,480)
  const next={url,file:file.name,duration:v.duration,poster:previewResource(canvas.toDataURL('image/jpeg',.88)),start:0,cx:540,cy:600,fh:550,example:false}
  stop();releasePortrait();portrait=next
  drawPanel();list();refresh()
 }catch(e){URL.revokeObjectURL(url);throw e}
 finally{v.removeAttribute('src');v.load()}
}
function portraitControls(){
 const panel=document.getElementById('panel')
 const area=div('host-tools')
 const heading=div('row between')
 heading.append(div('grow',portrait?(portrait.example?'真人预览 · 内置样片':'真人预览 · 本地口播'):'试放真人口播'))
 if(portrait)heading.append(button('卸下',()=>{stop();releasePortrait();drawPanel();list();refresh()}))
 if(cover&&!portrait?.example)heading.append(button('恢复样片',()=>{stop();releasePortrait();portrait={url:cover.url,poster:cover.poster,duration:cover.duration,cy:cover.cy??641,fh:cover.fh??588,start:0,example:true};drawPanel();list();refresh()}))
 area.append(heading,upload('选择 9∶16 视频','video/*,.mp4,.mov,.m4v,.webm',usePortrait))
 if(portrait&&!portrait.example){
  const spec=(name,key,min,max)=>field(name,portrait[key],v=>{if(Number.isFinite(v)){portrait[key]=Math.max(min,Math.min(max,v));if(key!=='start')portrait.framed=true;refresh()}},{type:'number'})
  area.append(button('恢复自动取景',()=>{
   Object.assign(portrait,{cx:540,cy:600,fh:550,framed:false})
   drawPanel();refresh();say('正式渲染时按讲者位置自动排版')
  },'soft'))
  area.append(row(spec('试放起点 / 秒','start',0,portrait.duration-.04),spec('脸中心 X','cx',0,1080)),row(spec('脸中心 Y','cy',0,1920),spec('脸高 px','fh',50,1200)))
 }
 area.append(div('hint',portrait?.file?'预览静音。试放起点只用于查看，不会裁剪原声。导出 Agent 任务会带上文件名和手调取景。':'内置真人仅供试放。换成自己的口播后即可导出含原片文件名的 Agent 任务。'))
 panel.append(area)
}
function timerOffset(i){
 const rows=timeline.beats
 const q=queue[i]?.start
 if(typeof q==='number')return rows[q]?.start??0
 if(typeof q==='string')return rows.find(b=>b.id===q.slice(1))?.start||0
 return rows[Math.floor(rows.length*i/queue.length)]?.start||0
}
function decoder(url){
 const video=document.createElement('video')
 video.muted=true;video.playsInline=true;video.preload='auto';video.src=url
 return video
}
function canvasFrame(canvas,video){
 if(!video.videoWidth||video.readyState<2)return
 const scale=Math.min(1,1080/video.videoWidth,1920/video.videoHeight)
 canvas.width=Math.round(video.videoWidth*scale);canvas.height=Math.round(video.videoHeight*scale)
 canvas.getContext('2d').drawImage(video,0,0,canvas.width,canvas.height)
}
function releaseDecoder(key,st){
 if(streams.get(key)!==st)return
 clearTimeout(st.release)
 const v=st.v
 v.onloadeddata=v.onseeked=null
 v.removeAttribute('src');v.load();streams.delete(key)
}
function previewMedia(el){
 const counts=new Map(),active=new Set()
 for(const canvas of el.querySelectorAll('canvas[data-movie]')){
  const id=canvas.dataset.movie,idx=counts.get(id)||0
  counts.set(id,idx+1)
  const ref=id===speakerRef?portrait:movies.get(id),key=id+':'+idx
  if(!ref)continue
  active.add(key)
  if(!streams.has(key)){
   const v=decoder(ref.url),state={v,target:0,canvas}
   const update=()=>{
    if(v.readyState<1||v.seeking)return
    if(Math.abs(v.currentTime-state.target)>.011){v.currentTime=state.target;return}
    canvasFrame(state.canvas,v)
   }
   v.onloadeddata=v.onseeked=update
   // First show the frame just decoded, even when scrubbing faster than decoding.
   v.onseeked=()=>{canvasFrame(state.canvas,v);update()}
   state.update=update;streams.set(key,state)
  }
  const st=streams.get(key)
  if(st.release!=null){clearTimeout(st.release);st.release=null}
  if(st.canvas!==canvas&&st.canvas.width&&st.canvas.height){
   canvas.width=st.canvas.width;canvas.height=st.canvas.height
   canvas.getContext('2d').drawImage(st.canvas,0,0)
  }
  st.canvas=canvas
  const target=+canvas.dataset.frame/30+(ref.start||0)
  st.target=Math.max(0,Math.min(ref.duration-.018,(ref.example?target%ref.duration:target)+.0001))
  st.update()
 }
 // Let an in-flight local frame finish. A fast cut back reuses the decoder
 // instead of cancelling its blob request and flashing an empty canvas.
 for(const [key,st] of streams)if(!active.has(key)&&st.release==null){
  st.release=setTimeout(()=>releaseDecoder(key,st),450)
 }
}
function places(p,d){
 const rows=[]
 for(const [i,r] of p.data.entries())for(const [j,k] of d.columns.entries())if(k.startsWith('%'))rows.push([r,j,k.slice(1)+(p.data.length>1?' '+(i+1):'')])
 if(p.img&&p.scene!=='rv-hostcut')rows.push([p,'img','背景'])
 return rows
}
async function addMovie(file,obj,k,edit=true){
 const url=URL.createObjectURL(file),v=decoder(url)
 try{
  await new Promise((ok,fail)=>{
   v.onloadeddata=ok;v.onerror=()=>fail(Error('预览需要浏览器可解码的视频，建议用 H.264 MP4。Agent 导出也能读其他常用视频格式。'))
  })
  R.must(Number.isFinite(v.duration)&&v.duration>.04,'视频时长无效')
  const missing=obj[k]?.clip
  let id=missing&&!movies.has(missing)?missing:'local'+String(movies.size+1).padStart(3,'0')
  while(movies.has(id))id+='_'
  const snapshot=document.createElement('canvas')
  const scale=Math.min(1,720/v.videoHeight,720/v.videoWidth)
  snapshot.width=Math.max(1,Math.round(v.videoWidth*scale))
  snapshot.height=Math.max(1,Math.round(v.videoHeight*scale))
  snapshot.getContext('2d').drawImage(v,0,0,snapshot.width,snapshot.height)
  const poster=previewResource(snapshot.toDataURL('image/jpeg',.84))
  movies.set(id,{url,file:file.name,frames:Math.max(1,Math.round(v.duration*30)),duration:v.duration,aspect:v.videoWidth/v.videoHeight,poster})
  obj[k]=missing===id?obj[k]:{clip:id,...Object.fromEntries(['fit','x','y','zoom'].filter(k2=>obj[k]?.[k2]!=null).map(k2=>[k2,obj[k][k2]]))}
  if(obj===current&&k==='img')delete current.clip
  if(edit){changed();drawPanel()}
 }catch(e){URL.revokeObjectURL(url);throw e}
 finally{v.removeAttribute('src');v.load()}
}
async function addStill(file,obj,key,edit=true){
 const src='assets/img/'+file.name
 R.must(R.local(src),'图片文件名支持汉字、字母、数字、空格、下划线或连字符')
 let reuse=false
 if(!edit&&local[src]){
  // The rendered job uses a single file per name. A different upload must
  // not silently change a previously edited image in another sequence.
  const a=new Uint8Array(await (await fetch(local[src])).arrayBuffer())
  const b=new Uint8Array(await file.arrayBuffer())
  R.must(a.length===b.length&&a.every((n,i)=>n===b[i]),'已有同名图片，请换一个文件名后再选')
  reuse=true
 }
 if(!reuse){
  const url=URL.createObjectURL(file),img=new Image()
  try{img.src=url;await img.decode()}catch(e){URL.revokeObjectURL(url);throw e}
  if(local[src])URL.revokeObjectURL(local[src])
  aspects.set(src,img.naturalWidth/img.naturalHeight)
  local[src]=url
 }
 const old=obj[key]
 const params=Object.fromEntries(['fit','x','y','zoom'].filter(k=>old?.[k]!=null).map(k=>[k,old[k]]))
 obj[key]=(Object.keys(params).length||(typeof key==='number'&&info().columns?.[key]?.startsWith('%')))?{image:src,...params}:src
 if(obj===current&&key==='img')delete current.clip
 if(edit){changed();drawPanel()}
}
// A document is positioned against the original page, never against a cropped preview.
function documentFields(scene,key){
 if(key==='img')return 0
 if(scene==='rv-h-filepair'&&key===0||['rv-h-proof','rv-h-tear'].includes(scene)&&key===1)return 2
 if(['rv-h-headlines','rv-h-newsroom'].includes(scene)&&key===0)return 1
 if(['rv-h-record','rv-h-quote','rv-f-brief'].includes(scene)&&key===0)return 1
 return 0
}
async function markOriginal(obj,key,field,name){
 stop()
 const value=obj[key],clip=value?.clip,src=value?.image||value
 const ref=movies.get(clip)
 R.must(clip?ref:R.local(src),'请先在这个位置选择原件截图或本地录屏。')
 const page=clip?decoder(ref.url):new Image()
 if(clip){
  await new Promise((resolve,reject)=>{
   if(page.readyState>=2)return resolve()
   page.onloadeddata=resolve
   page.onerror=()=>reject(Error('无法读取录屏，请换一段可播放的视频。'))
  })
 }else{
  page.src=lookup(src)
  try{await page.decode()}catch{throw Error('请重新选择原件图片。')}
  page.alt='原件全文'
 }
 page.draggable=false
 const dialog=document.createElement('dialog'),controls=div('mark-controls'),port=div('mark-port')
 dialog.className='mark-dialog'
 dialog.setAttribute('aria-label','原文划线 · '+name)
 const surface=div('mark-surface'),band=div('mark-band'),note=div('mark-readout')
 surface.setAttribute('aria-label','在原文上从起点拖到终点，方向键可微调')
 surface.tabIndex=0
 let [y,a,b]=obj.slice(field,field+3),origin=null
 const clip01=v=>Math.max(0,Math.min(1,v))
 const pct=v=>(v*100).toFixed(1)+'%'
 const show=()=>{
  Object.assign(band.style,{left:pct(a),top:pct(y),width:pct(b-a)})
  note.textContent='行 '+pct(y)+'　从 '+pct(a)+' 到 '+pct(b)
  accept.disabled=b-a<.035
 }
 const place=e=>{
  const box=surface.getBoundingClientRect()
  return [clip01((e.clientX-box.left)/box.width),clip01((e.clientY-box.top)/box.height)]
 }
 surface.onpointerdown=e=>{
  if(e.button!==0||!e.isPrimary)return
  e.preventDefault();surface.focus({preventScroll:true});surface.setPointerCapture(e.pointerId)
  origin=place(e)
 }
 surface.onpointermove=e=>{
  if(!origin||!e.isPrimary)return
  const [x]=place(e)
  y=origin[1]
  if(Math.abs(x-origin[0])>=.002){a=Math.min(x,origin[0]);b=Math.max(x,origin[0])}
  show()
 }
 surface.onpointerup=e=>{
  if(!origin||!e.isPrimary)return
  const [x]=place(e)
  y=origin[1]
  if(Math.abs(x-origin[0])<.002){
   const w=Math.max(.04,b-a)
   a=Math.max(0,Math.min(1-w,x-w/2));b=a+w
  }else{a=Math.min(x,origin[0]);b=Math.max(x,origin[0])}
  origin=null;show()
 }
 surface.onlostpointercapture=()=>{origin=null}
 surface.onkeydown=e=>{
  const vec={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]}[e.key]
  if(!vec)return
  e.preventDefault()
  const step=e.shiftKey?.01:.001,dx=Math.max(-a,Math.min(1-b,vec[0]*step))
  y=clip01(y+vec[1]*step);a+=dx;b+=dx;show()
 }
 const time=document.createElement('input'),freeze=document.createElement('input')
 const accept=button('应用划线',()=>{
  const edit=obj.slice()
  edit.splice(field,3,...[y,a,b].map(v=>+v.toFixed(5)))
  if(clip){
   const next={...value}
   if(freeze.checked)next.offset=next.freeze=Number(time.value)
   else delete next.freeze
   delete next.zoom
   edit[key]=next
  }
  const q={...current,data:current.data.map(r=>r===obj?edit:r)}
  try{R.validate(q)}catch(e){note.textContent=e.message;return}
  obj.splice(0,obj.length,...edit)
  dialog.close();changed();drawPanel()
 },'dark')
 controls.append(div('','在目标行上横向拖动，按方向键微调。'),note)
 if(clip){
  time.type='range';time.min=0;time.max=Math.max(0,Math.min(600,ref.duration-.035));time.step=1/30
  time.setAttribute('aria-label','原件录屏定位')
  const readout=div('mark-time')
  const seek=()=>{page.currentTime=Number(time.value);readout.textContent=Number(time.value).toFixed(2)+' 秒'}
  time.oninput=seek;time.value=value.freeze??value.offset??0;seek()
  freeze.type='checkbox';freeze.checked=true;freeze.disabled=current.scene==='rv-h-clause'
  const fixed=document.createElement('label')
  fixed.append(freeze,' 固定这一帧')
  controls.append(row(time,readout,fixed))
 }
 controls.append(row(button('取消',()=>dialog.close()),accept))
 surface.append(page,band);port.append(surface);dialog.append(controls,port)
 dialog.onclose=()=>{
  if(clip){page.removeAttribute('src');page.load()}
  dialog.remove()
 }
 document.body.append(dialog);dialog.showModal();show()
 port.scrollTop=Math.max(0,surface.offsetHeight*y-port.clientHeight/2)
}
function mediaPanel(p,d){
 if(d.analysis&&p.surface==='type')return
 const slots=places(p,d)
 if(!slots.length)return
 const group=div('block')
 group.append(div('grow','照片和视频 · 同一位置可替换'))
 group.append(div('hint','插片静音，保留主讲原声。导出任务时只记录文件名，原素材与 JSON 放在一起。'))
 for(const [obj,k,name] of slots){
  const value=obj[k],id=value?.clip
  group.append(upload('选择视频 · '+name,'video/*,.mp4,.mov,.m4v,.webm,.mkv',file=>addMovie(file,obj,k)))
  group.append(upload('选择图片 · '+name,'image/png,image/jpeg,image/webp',file=>addStill(file,obj,k)))
  const docField=documentFields(p.scene,k)
  if(p.scene==='rv-h-clause'&&k===0){
   group.append(row(button('框选首行',()=>markOriginal(obj,k,2,'首行'),'soft'),button('框选次行',()=>markOriginal(obj,k,6,'次行'),'soft')))
   group.append(div('hint',id?'两处高亮使用同一帧，默认取素材起点。':'选择同一页上的两处原文。先后两行可以分别调整。'))
   continue
  }
  if(docField){
   group.append(button('框选原文 · '+name,()=>markOriginal(obj,k,docField,name),'soft'))
   if(id&&value.freeze!=null)group.append(div('hint','录屏固定在 '+value.freeze.toFixed(2)+' 秒。可在框选面板重新定位。'))
   continue
  }
  if(!id&&!value?.image)continue
  const edit=key=>val=>{value[key]=val;changed()}
  group.append(field('素材放大倍率',value.zoom??1,edit('zoom'),{type:'number',step:.05}))
  if(!id){
   group.append(row(field('焦点 X',value.x??.5,edit('x'),{type:'number',step:.05}),field('焦点 Y',value.y??.5,edit('y'),{type:'number',step:.05}),
    field('画幅',value.fit||'cover',edit('fit'),{items:[['cover','铺满'],['contain','完整']]})))
   continue
  }
  group.append(row(field('起点 / 秒',value.offset||0,edit('offset'),{type:'number',step:.1}),field('倍速',value.speed??1,edit('speed'),{type:'number',step:.1}),
   field('画幅',value.fit||'cover',edit('fit'),{items:[['cover','铺满'],['contain','完整']]})))
  group.append(row(field('焦点 X',value.x??.5,edit('x'),{type:'number',step:.05}),field('焦点 Y',value.y??.5,edit('y'),{type:'number',step:.05}),
   field('短片末尾',value.end||'hold',edit('end'),{items:[['hold','停留'],['loop','循环']]})))
 }
 panel.append(group)
}
function propsField(label,value,set,prop=false){
 const list=prop?R.props:R.photos
 const key=value?.clip?'clip:'+value.clip:value?.image||value
 const items=[...new Set([key,...inc(key,list),...(prop?[]:[...movies.keys()].map(id=>'clip:'+id))])]
 return field(label,key,v=>{set(v.startsWith('clip:')?{clip:v.slice(5)}:v);drawPanel()},{items:items.map(s=>[s,s.startsWith('clip:')?'▶ '+(movies.get(s.slice(5))?.file||s.slice(5)):s.split('/').at(-1)])})
}
function upload(label,accept,handle){
 const el=document.createElement('input');el.type='file';el.accept=accept
 const box=document.createElement('label');box.className='field';box.textContent=label;box.append(el)
 el.onchange=guard(async()=>{if(el.files[0])await handle(el.files[0]);el.value=''})
 return box
}
const savedAssets=new WeakMap()
function compositionControls(p,d){
 const type=d.composition,meta=d.example,wrap=div('block')
 const choices=[['auto','按人脸和画幅'],['left','左侧优先'],['right','右侧优先']]
 if(!type.full)choices.push(['below','仅放下方'])
 const report=div('hint')
 report.id='layoutResult'
 const buttons=row()
 if((!type.advanced||R.analysisCanMirror(p))&&!['twin','routepic','newsroom','filmline'].includes(type.id))buttons.append(field('素材位置',p.place??'auto',v=>{p.place=v;changed()},{items:choices}))
 if(!type.full&&!['headlines','newsroom','routepic','detail','chain'].includes(type.id))buttons.append(field('边缘处理',p.edge??meta.edge,v=>{p.edge=v;changed()},{items:[['film','窄边'],['paper','相纸']]}))
 if(buttons.children.length)wrap.append(buttons)
 wrap.append(report)
 if(d.analysis){
  const a=d.analysis,tones={paper:'票纸',ink:'深墨',open:'实拍叠字',type:'纯图解 · 无需素材'}
  wrap.append(row(field('数字衬底',p.surface??'auto',v=>{
   const row=p.data[0],n=type.slots
   if(v==='type'&&p.surface!=='type'){
    savedAssets.set(p,row.slice(0,n))
    row.fill(null,0,n)
   }else if(v!=='type'&&p.surface==='type'){
    row.splice(0,n,...(savedAssets.get(p)||meta.data[0].slice(0,n)))
   }
   p.surface=v;changed();drawPanel()
  },{items:[['auto','自动 · '+tones[a.surface]],...Object.entries(tones)]}),
   button('复制 Agent 中文字段',()=>copyText({...R.namedAnalysis(p),seconds}),'soft')))
  wrap.append(div('hint',a.layout+'　'+a.inputs.map(({name,kind,unit,limit})=>{
   const suffix=kind==='t'?limit+' 字以内':kind==='d'?'年月日':unit==='$'?'同单位':unit
   return name+(suffix?'（'+suffix+'）':'')
  }).join('　')))
 }
 const swap=row()
 const replace=(i,j)=>{
  const q=copy(p.data)
  if(q.length>1)[q[i],q[j]]=[q[j],q[i]]
  else [q[0][i],q[0][j]]=[q[0][j],q[0][i]]
  R.validate({...p,data:q});p.data=q;changed();drawPanel()
 }
 if(type.id==='newsroom')wrap.append(field('资料位置',p.place??'auto',v=>{p.place=v;changed()},{items:[['auto','原件作背景'],['below','仅放下方']]}))
 if(p.surface==='type')swap.hidden=true
 else if(type.advanced&&type.slots>1||(p.data.length>1&&type.id!=='turntime')||['depth','handset'].includes(type.id)){
  swap.append(button(type.id==='headlines'?'交换两份原文':'交换第 1、2 份',()=>replace(0,1),'soft'))
  if(p.data.length===3||type.advanced&&type.slots===3)swap.append(button('交换第 2、3 份',()=>replace(1,2),'soft'))
  wrap.append(swap)
 }
 if(d.analysis?.shown===3)wrap.append(field('第三项读数 / %',+(R.analysisBeats(p,R.compositionCues(p)).factAt*100).toFixed(4),v=>{
  const value=+(v/100).toFixed(6)
  R.compositionCues({...p,factAt:value})
  p.factAt=value;changed()
 },{type:'number'}))
 if(d.analysis?.shown===3)wrap.lastElementChild.querySelector('input').dataset.financeCue='1'
 if(type.id==='mosaic'||type.finance)wrap.append(field(type.id==='mosaic'||type.id==='shelf'?'第三份入场 / %':'结果揭晓 / %',+((p.thirdAt??meta.thirdAt)*100).toFixed(4),v=>{
  const prior=p.thirdAt??meta.thirdAt,value=+(v/100).toFixed(6)
  R.compositionCues({...p,thirdAt:value})
  p.thirdAt=value
  for(const cue of p._audio||[])if(Math.abs(cue[1]-prior)<.00001)cue[1]=value
  changed()
 },{type:'number'}))
 if(['routepic','detail','twin'].includes(type.id))wrap.append(div('hint','在手机预览上拖动圆点定位，或用方向键微调。圆点只在编辑时出现。'))
 if(type.back)wrap.append(div('hint','本机导出会先尝试人物分割。自备视频在网页试放时显示备用构图。'))
 panel.append(wrap)
}
function describePlacement(p){
 const note=$('layoutResult')
 if(!note||!R.compositionTypes[p.scene])return
 const spec=R.compositionPlan(p,movieEnv(seconds,false,p).speaker,{d:seconds})
 const msg={full:'满幅资料',clear:'位置不够，保留真人',behind:'真人前后分层',shoulder:'肩侧留白',below:'下颌以下'}
 const summary=R.compositionTypes[p.scene].finance?R.validate(p):null
 if(R.catalog[p.scene].analysis?.shown===3){
  const input=$('panel').querySelector('[data-finance-cue]')
  if(input&&document.activeElement!==input)input.value=+(R.analysisBeats(p,spec.starts).factAt*100).toFixed(4)
 }
 note.textContent=(summary?summary.join('　')+'　':'')+msg[spec.zone]+(spec.pattern===spec.id?'':' · 备用构图')+'　'+spec.starts.map(t=>(t*seconds).toFixed(2)+' 秒').join(' · ')
}
function editor(){
 const p=current,d=info()
 const name=div('grow');const title=document.createElement('h3');title.textContent=d.label;name.append(title)
 panel.append(row(name,button(favorites.has(p.scene)?'★ 已收藏':'☆ 收藏',()=>{star(p.scene);list();drawPanel()}),button('重置本镜',()=>{const sample=sampleShots.get(p.scene);use(sample?.shot||d.example,sample?.seconds||seconds,index);changed()})))
 const set=(obj,k)=>v=>{obj[k]=v;changed()}
 if(isDuo(p)){
  const layout=p.avatar===false?'clean':p.layout||(p.scene==='rv-f-orbit'?'corner':'lower')
  const menu=div('layout-picker')
  for(const [key,caption] of [['front','A　真人前景'],['lower','B　字幕居中'],['corner','C　左上圆窗'],['clean','D　全屏实拍']]){
   const b=button(caption,()=>{
    p.layout=key;p.avatar=true
    if(key==='clean')p.presentAt=0
    if($('seek').value/1000<(p.presentAt||0)+.1)$('seek').value=480
    changed();drawPanel()
   })
   b.dataset.layout=key;b.setAttribute('aria-pressed',String(layout===key));menu.append(b)
  }
  panel.append(menu)
  if(layout!=='clean'){
   panel.append(field('讲者入画前先放实拍 · 占本镜 0 至 0.9',p.presentAt??0,set(p,'presentAt'),{type:'number',step:.01}))
   if(layout==='front')panel.append(div('hint',portrait?.example&&cover?.masks?'当前使用本机生成的逐帧人像。可在同一秒切换四种构图。':'本地出片时分离人物。网页试放自备口播时，暂以下方肩像预览。'))
  }else panel.append(div('hint','保留口播原声，全屏展示实拍。'))
 }else panel.append(div('hint',d.use))
 if(['rv-h-label','rv-h-inset'].includes(p.scene)){
  const sticker=p.scene==='rv-h-label'
  panel.append(field(sticker?'开场方式':'第二拍',p.expand?'push':'default',v=>{
   p.expand=v==='push'
   if(p.expand&&sticker&&(!p.cues||p.cues[0]<.25))p.cues=[.47,Math.max(.62,p.cues?.[1]??.65)]
   if(!p.expand&&sticker&&p.cues?.[0]===.47)p.cues=[.12,p.cues[1]]
   changed();drawPanel()
  },{items:[['default',sticker?'直接给实拍':'收回到真人'],['push',sticker?'从真人推入实拍':'推满全屏']]}))
 }
 if(d.composition)compositionControls(p,d)
 if(p.spoken||(d.presenter&&!d.fullFrame&&p.scene!=='rv-h-interval'&&(p.scene!=='rv-h-label'||p.expand))||isDuo(p))portraitControls()
 panel.append(field('口播提示',p.says,set(p,'says')))
 if(p.scene==='rv-h-breakeven'){
  panel.append(field('讲解顺序',p.priceFirst?'price':'fixed',v=>{
   if(p.reads)delete p.reads
   p.priceFirst=v==='price'
   if(p.priceFirst)p.resultAt=+Math.max(.805,(p.cues?.[1]??.61)+.42*(1-(p.cues?.[1]??.61))).toFixed(4)
   else delete p.resultAt
   changed();drawPanel()
  },{items:[['fixed','固定成本 → 单件贡献 → 保本量'],['price','售价 → 变动成本 → 固定成本 → 保本量']]}))
 }
 if(!p.reads&&(['rv-h-receipt','rv-h-interval'].includes(p.scene)||p.scene==='rv-h-breakeven'&&p.priceFirst))panel.append(field('第三拍 · 展示结果 / %',Math.round((p.resultAt??.715)*100),x=>{p.resultAt=x/100;changed()},{type:'number'}))
 if('title' in p&&!d.composition&&(!d.desk||d.example.title)&&!['rv-h-cut','rv-h-label','rv-h-inset','rv-h-interval'].includes(p.scene))panel.append(field(isDuo(p)?'备用标题 · 关闭字幕时显示':'主标题',p.title,set(p,'title')))
 const timing=row(field('镜长 / 秒',seconds,x=>{seconds=x;changed()},{type:'number',step:.1}))
 if(!p.scene.startsWith('xy-'))timing.append(field('配色',p.theme||'gold',set(p,'theme'),{items:[['gold','暖金'],['jade','松石'],['blue','冰蓝']]}))
 panel.append(timing)
 if(isNew(p)){
  if(d.feature||p.scene==='rv-h-cut'){
   if(p.axes)panel.append(row(...p.axes.map((s,i)=>field('列名 '+(i+1),s,set(p.axes,i)))))
   if('hold' in p)panel.append(field('延续上一镜',p.hold?'on':'off',v=>{p.hold=v==='on';changed()},{items:[['off','逐项入场'],['on','保留已出现的内容']]}))
   if('focus' in p)panel.append(field('高亮行号',p.focus,set(p,'focus'),{type:'number',step:1}))
   if('direction' in p)panel.append(field('流动方向',p.direction,set(p,'direction'),{items:[['up','从下到上'],['down','从上到下']]}))
   if(p.cuts)panel.append(field('切点比例 · 逗号分隔，可留空均分',p.cuts.join(','),v=>{p.cuts=v.trim()?v.split(/[,，]/).map(Number):[];changed()}),
    field('回到讲者 · 0 到 1，填 1 关闭',p.returnAt,set(p,'returnAt'),{type:'number',step:.01}))
  }
  if(p.axes&&!d.feature)panel.append(row(...p.axes.map((s,i)=>field(i?'纵轴':'横轴',s,set(p.axes,i)))))
  if(!d.presenter&&!d.feature&&!d.media&&!R.hostIds.has(p.scene.slice(3))&&!['rv-window','rv-field','rv-news','rv-reveal','rv-chapter'].includes(p.scene))panel.append(field('眉题',p.brow??d.group,set(p,'brow')))
  const assets=row()
  if(p.img)assets.append(propsField('背景',p.img,x=>{delete p.clip;p.img=x;changed()}))
  if(p.prop)assets.append(propsField('实物',p.prop,set(p,'prop'),true))
  if(p.unit)assets.append(field('单位',p.unit,set(p,'unit')))
  if(p.base!=null)assets.append(field('阈值',p.base,set(p,'base'),{type:'number'}))
  if(assets.children.length)panel.append(assets)
  if(['rv-field','rv-window'].includes(p.scene)){
   panel.append(row(field('真人小窗',p.avatar!==false?'on':'off',x=>{p.avatar=x==='on';changed()},{items:[['on','开启'],['off','关闭']]}),field('实拍目录名（选填）',p.clip||'',x=>{if(x)p.clip=x;else delete p.clip;changed()})))
  }
  const data=div('data'),bounds=R.variable[p.scene.slice(3)]
  p.data.forEach((r,i)=>{
   const fields=row()
   d.columns.forEach((col,j)=>{
    if(d.analysis&&p.surface==='type'&&col.startsWith('%'))return
    const name=col.replace(/^[*%#]/,'')
    fields.append(/^[*%]/.test(col)?propsField(name,r[j],set(r,j),col[0]==='*'):field(name,r[j],set(r,j),{type:col.startsWith('#')?'number':'text'}))
   })
   if(bounds&&p.data.length>bounds[0])fields.append(button('−',()=>{p.data.splice(i,1);if(p.cuts)p.cuts=[];if(p.focus)p.focus=Math.min(p.focus,p.data.length);changed();drawPanel()}))
   data.append(fields)
  })
  if(bounds&&p.data.length<bounds[1])data.append(button('＋ 添加一行',()=>{const item=copy(p.data.at(-1));if(p.cuts)p.cuts=[];if(d.feature&&p.axes?.length===3)item[0]='新'+(p.data.length+1);p.data.push(item);changed();drawPanel()}))
  if(p.scene==='rv-h-label'){
   data.classList.add('label-params')
   data.prepend(div('hint','按住预览中的批注就能移动。调整宽度和角度，让纸边贴合实物。'))
  }
  if(p.scene==='rv-h-track'){
   const chooseAnchor=(s,t)=>button(s,()=>{
    stop();$('seek').value=t;refresh()
    $('outline').querySelector('.label-drag')?.focus({preventScroll:true})
   },'soft')
   data.prepend(div('hint','依次看三个时间点，将圆点拖到同一件物品上。两点之间按直线移动。'),row(chooseAnchor('定位片头',0),chooseAnchor('定位中段',500),chooseAnchor('定位片尾',1000)))
  }
  if(d.desk||d.composition||['rv-h-inset','rv-h-cut','rv-h-interval'].includes(p.scene))data.classList.add('cut-params')
  if(['rv-h-pricetag','rv-h-wipe','rv-h-loupe'].includes(p.scene))data.prepend(div('hint','可直接在预览里拖动主体或分界线，也可用方向键微调。'))
  panel.append(data)

  if(!isDuo(p)&&(d.media||d.feature)&&'avatar' in p)panel.append(field('真人小窗',p.avatar?'on':'off',x=>{p.avatar=x==='on';changed()},{items:[['on','开启'],['off','关闭']]}))
  mediaPanel(p,d)
  if(p.prop||d.columns.some(col=>col.startsWith('*'))||(p.img&&p.scene==='rv-hostcut')){
   panel.append(upload('选择本地图片 · 可在上方切换位置','image/png,image/jpeg,image/webp',file=>{
    if(p.prop)return addStill(file,p,'prop')
    const slot=d.columns.findIndex(col=>col.startsWith('*'))
    return slot<0?addStill(file,p,'img'):addStill(file,p.data[0],slot)
   }))
  }
  if(p.reads){
   for(let i=0;i<p.reads.length;i+=2){
    const timing=row()
    for(const j of [i,i+1])if(j<p.reads.length){
     const label=(j===p.reads.length-1?'结果':'读数 '+(j+1))+' / %'
     timing.append(field(label,+(p.reads[j]*100).toFixed(4),x=>{
      const before=p.reads[j],value=+(x/100).toFixed(6)
      R.must(value>=0&&value<1&&value>(p.reads[j-1]??-1)&&value<(p.reads[j+1]??1),'请按讲解先后设置时间')
      p.reads[j]=value
      p.cues=p.scene==='rv-h-breakeven'?p.reads.slice(1,3):p.reads.slice(0,2)
      if(p.resultAt!=null)p.resultAt=p.reads.at(-1)
      for(const sound of p._audio||[])if(Math.abs(sound[1]-before)<.00001)sound[1]=value
      changed()
     },{type:'number'}))
    }
    panel.append(timing)
   }
  }else if(p.scene==='rv-h-pause'){
   panel.append(field('缓推幅度 / %',+((p.push||0)*100).toFixed(2),x=>{p.push=x/100;changed()},{type:'number'}))
  }else{
   const timing=row()
   for(let i=0;i<2;i++)timing.append(field(i?'第二拍 / %':'第一拍 / %',+((p.cues||(d.composition?d.example.cues:[.15,.61]))[i]*100).toFixed(4),x=>{
    const cues=[...(p.cues||(d.composition?d.example.cues:[.15,.61]))]
    const prior=cues[i];cues[i]=+(x/100).toFixed(6)
    if(d.composition){
     R.compositionCues({...p,cues})
     for(const a of p._audio||[])if(typeof a[1]==='number'&&Math.abs(a[1]-prior)<.00001)a[1]=cues[i]
    }
    p.cues=cues;changed()},{type:'number'}))
   panel.append(timing)
  }
 }else{
  if(p.summary)panel.append(field('说明',p.summary,set(p,'summary')))

  for(const key of ['labels','data','photos','props','number','count','base','unit']){
   if(!(key in p))continue
   const isArray=Array.isArray(p[key])
   const el=field(key+(isArray?' · JSON':''),isArray?JSON.stringify(p[key]):p[key],x=>{try{p[key]=isArray?JSON.parse(x):x;changed()}catch(e){status('请补全 JSON 格式',true)}},{type:typeof p[key]==='number'?'number':'text'})
   panel.append(el)
  }
 }
 const adv=document.createElement('details')
 adv.innerHTML='<summary>高级配置 JSON</summary><textarea aria-label="编辑单镜 JSON" id="expert" spellcheck="false"></textarea>'
 adv.append(button('应用配置',()=>{const s=JSON.parse($('expert').value);check(s);use(s,seconds,index);changed()}))
 panel.append(adv)
}
function labelHandle(overlay){
 const p=current,values=p.data[0]
 const [, , ,initialX,initialY,width,angle]=values
 const el=div('label-drag')
 el.title='拖动批注，也可以使用方向键'
 el.setAttribute('aria-label','拖动箱面批注')
 el.tabIndex=0
 const move=(left,top)=>{
  const t=Math.abs(Math.sin(angle*Math.PI/180)),dx=width*.49*t,dy=width*.5625*t
  const bound=(v,a,b)=>+(Math.max(a+.001,Math.min(b-.001,v))).toFixed(4)
  values[3]=bound(left,dx,1.01-width-dx)
  values[4]=bound(top,.018+dy,.949-width*.28-dy)
  place()
  render($('stage'),current,Number($('seek').value)/1000)
 }
 const place=()=>Object.assign(el.style,{left:values[3]*100+'%',top:values[4]*100+'%',width:width*100+'%',height:width*.455*100*9/16+'%',transform:'rotate('+angle+'deg) skewX('+angle*.94+'deg)',transformOrigin:'0 50%'})
 place()
 el.onpointerdown=e=>{
  if(e.button!==0)return
  stop();el.setPointerCapture(e.pointerId);el.classList.add('dragging')
  const box=$('phone').getBoundingClientRect(),x=e.clientX,y=e.clientY
  el.onpointermove=q=>move(initialX+(q.clientX-x)/box.width,initialY+(q.clientY-y)/box.height)
  el.onlostpointercapture=()=>{el.onpointermove=null;changed();drawPanel()}
 }
 el.onkeydown=e=>{
  const d={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]}[e.key]
  if(!d)return
  e.preventDefault();stop()
  const px=e.shiftKey?12:2
  move(values[3]+px*d[0]/1080,values[4]+px*d[1]/1920);changed();drawPanel()
  overlay.querySelector('.label-drag')?.focus({preventScroll:true})
 }
 overlay.append(el)
}
function deskHandle(overlay,id){
 const values=current.data[0],glass=id==='loupe',split=id==='wipe',track=id==='track'
 const xIndex=track?2+Math.round(Number($('seek').value)/500)*2:glass?1:split?4:3,yIndex=track?xIndex+1:glass?2:4
 const el=div('label-drag '+(track?'drag-anchor':glass?'drag-glass':split?'drag-rail':'drag-price'))
 el.title=track?'移动实物定位点':glass?'移动放大镜':split?'拖动分界线':'移动商品价签'
 el.setAttribute('aria-label',el.title)
 el.tabIndex=0
 const bounds=track?[[.045,.905],[.073,.698]]:glass?[[.21,.72],[.18,.51]]:split?[[.35,.65]]:[[.055,.375],[.16,.509]]
 const xy=()=>[values[xIndex],split?.42:values[yIndex]]
 const place=()=>{
  const [x,y]=xy()
  const w=track?119:glass?432:split?108:512,h=track?119:glass?432:split?240:449
  Object.assign(el.style,{left:(x*100-(track||glass||split?w/21.6:0))+'%',top:(y*100-(track||glass||split?h/38.4:0))+'%',width:w/10.8+'%',height:h/19.2+'%',borderRadius:glass||track?'50%':'6px',cursor:split?'ew-resize':'grab'})
 }
 const clamp=(n,[lo,hi])=>+Math.max(lo,Math.min(n,hi)).toFixed(4)
 const move=(x,y)=>{
  values[xIndex]=clamp(x,bounds[0])
  if(!split)values[yIndex]=clamp(y,bounds[1])
  place();render($('stage'),current,Number($('seek').value)/1000)
 }
 place()
 el.onpointerdown=e=>{
  if(e.button!==0)return
  stop();el.setPointerCapture(e.pointerId);el.classList.add('dragging')
  const box=$('phone').getBoundingClientRect(),[left,top]=xy()
  el.onpointermove=q=>move(left+(q.clientX-e.clientX)/box.width,top+(q.clientY-e.clientY)/box.height)
  el.onlostpointercapture=()=>{el.onpointermove=null;changed();drawPanel()}
 }
 el.onkeydown=e=>{
  const d={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]}[e.key]
  if(!d)return
  e.preventDefault();stop()
  const [left,top]=xy(),px=e.shiftKey?12:2
  move(left+px*d[0]/1080,top+px*d[1]/1920)
  changed();drawPanel()
  overlay.querySelector('.label-drag')?.focus({preventScroll:true})
 }
 overlay.append(el)
}
function compositionHandles(overlay,u,id){
 const p=current,r=p.data[0],mini=id==='detail',twin=id==='twin'
 const env=movieEnv(seconds,false,p)
 const area=R.compositionPlan(p,env.speaker,{d:seconds}).boxes[0]
 if(!area||u<.045)return
 for(const i of (mini?[1]:[1,3])){
  const marker=div('label-drag drag-anchor')
  marker.tabIndex=0
  marker.dataset.target=String(i)
  marker.setAttribute('aria-label',mini?'拖动放大位置':(i===1?'拖动第一处定位':'拖动第二处定位'))
  const place=()=>{
   const x=area.x+area.w*r[i],y=area.y+area.h*r[i+1]
   Object.assign(marker.style,{left:(x-55)/10.8+'%',top:(y-55)/19.2+'%',width:110/10.8+'%',height:110/19.2+'%',borderRadius:'50%',cursor:'grab'})
  }
  function move(x,y){
   const next=r.slice()
   next[i]=+Math.max(mini?.14:.13,Math.min(mini?.86:.87,x)).toFixed(4)
   next[i+1]=+Math.max(.15,Math.min(.85,y)).toFixed(4)
   if(twin&&next[3]-next[1]<.21||!mini&&Math.hypot(next[3]-next[1],next[4]-next[2])<.25)return
   r[i]=next[i];r[i+1]=next[i+1]
   place();render($('stage'),p,u)
  }
  place()
  marker.onpointerdown=e=>{
   if(e.button!==0)return
   stop();marker.setPointerCapture(e.pointerId);marker.classList.add('dragging')
   const box=$('phone').getBoundingClientRect(),start=[r[i],r[i+1]]
   marker.onpointermove=ev=>move(start[0]+(ev.clientX-e.clientX)*1080/box.width/area.w,start[1]+(ev.clientY-e.clientY)*1920/box.height/area.h)
   marker.onlostpointercapture=()=>{marker.onpointermove=null;changed();drawPanel()}
  }
  marker.onkeydown=e=>{
   const d={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]}[e.key]
   if(!d)return
   e.preventDefault();stop();const step=e.shiftKey?12:2
   move(r[i]+d[0]*step/area.w,r[i+1]+d[1]*step/area.h);changed();drawPanel()
   overlay.querySelector('[data-target="'+i+'"]')?.focus({preventScroll:true})
  }
  overlay.append(marker)
 }
}
function boxes(u){
 const overlay=$('outline');overlay.replaceChildren()
 if(tab==='edit'&&!playing&&['rv-h-detail','rv-h-twin','rv-h-routepic'].includes(current.scene))compositionHandles(overlay,u,current.scene.slice(5))
 if(tab==='edit'&&!playing&&current.scene==='rv-h-track'&&[0,.5,1].includes(u))deskHandle(overlay,'track')
 if(tab==='edit'&&!playing&&['rv-h-loupe','rv-h-pricetag','rv-h-wipe'].includes(current.scene)&&u>=(current.cues?.[current.scene==='rv-h-wipe'?1:0]??.61))deskHandle(overlay,current.scene.slice(5))
 if(tab==='edit'&&current.scene==='rv-h-label'&&!playing&&u>=(current.cues?.[0]??.15))labelHandle(overlay)
 if(tab!=='layers')return
 R.layerSettings(current._layers).forEach((q,i)=>{
  if(u<q.from||u>q.to)return
  const el=div()
  Object.assign(el.style,{left:q.x/10.8+'%',top:q.y/19.2+'%',width:q.w/10.8+'%',height:q.h/19.2+'%'})
  el.onpointerdown=e=>{
   stop();el.setPointerCapture(e.pointerId)
   const z=$('phone').clientWidth/1080,x0=e.clientX,y0=e.clientY
   el.onpointermove=ev=>{
    const xy=current._layers[i]
    xy.x=Math.max(0,Math.min(1080-q.w,Math.round(q.x+(ev.clientX-x0)/z)))
    xy.y=Math.max(0,Math.min(1310-q.h,Math.round(q.y+(ev.clientY-y0)/z)))
    el.style.left=xy.x/10.8+'%';el.style.top=xy.y/19.2+'%'
    render($('stage'),current,u)
   }
   el.onlostpointercapture=()=>{el.onpointermove=null;changed();drawPanel()}
  }
  overlay.append(el)
 })
}
function layerEditor(){
 const items=current._layers||[]
 const picker=select(Object.entries(R.layers).map(([k,v])=>[k,v[0]]),'tag',()=>{})
 picker.id='layerType'
 panel.append(div('hint','能叠在新旧镜头上。可拖动画面中的虚线框定位，坐标按 1080 × 1920 填写。导出不会带虚线。'))
 panel.append(row(picker,button('＋ 添加挂件',()=>{
  if(items.length>=12)throw Error('一镜最多十二个挂件')
  const kind=picker.value
  const [w,h]=({ring:[345,178],arrow:[199,130],under:[364,46],stamp:[295,122],question:[112,128],percent:[230,230],timer:[179,149],divider:[812,104],code:[601,98],target:[196,196],frame:[516,235],serial:[144,144],versus:[158,158],fraction:[422,197],tick:[146,127],cross:[137,137],mini:[436,147],meter:[223,121],labelpin:[468,150]})[kind]||[456,98]
  const value=R.layers[kind][1]
  current._layers=items
  items.push({kind,value,x:68,y:98+items.length%7*160,w,h,from:.12,to:1})
  $('seek').value=720;changed();drawPanel()
 },'soft')))
 items.forEach((item,i)=>{
  const q=R.layerSettings([item])[0]
  Object.assign(item,q)
  const block=div('block')
  block.append(row(div('grow',R.layers[q.kind][0]),button('复制挂件',()=>copyText({_layers:[item]})),button('移除',()=>{items.splice(i,1);changed();drawPanel()})))
  if(q.value)block.append(field('文字',q.value,v=>{item.value=v;changed()}))
  const line=row()
  for(const [k,label] of [['x','横坐标'],['y','纵坐标'],['w','宽度'],['h','高度']])line.append(field(label,q[k],v=>{item[k]=v;changed()},{type:'number'}))
  block.append(line,row(...['from','to'].map((k,j)=>field(j?'退场 / %':'出场 / %',q[k]*100,v=>{item[k]=v/100;changed()},{type:'number'}))))
  panel.append(block)
 })
}
function waveform(id){
 const m=R.sounds.get(id)
 return m.name+' · '+id
}
async function audition(id){
 stop();solo=new Audio(audioURL(id));await solo.play()
}
function schedule(all=true){
 const t=all?timeline:null
 const batch=all?queue:[{shot:current,seconds}]
 batch.forEach(q=>check(q.shot))
 const story=R.arrange(batch,t)
 const map=new Map((t?.beats||[]).map(b=>['@'+b.id,b.start]))
 return ReelMix.schedule(story.shots,story.duration,v=>typeof v==='number'?v:map.get(v))
}
async function audioTrack(all){
 stop()
 const plan=schedule(all)
 R.must(plan.cues.length,'选择范围里没有音效')
 R.must(plan.duration<=600,'超过十分钟请用 Agent 命令行导出')
 const bytes=await ReelMix.mix(plan,async(file,id)=>{
  R.must(assets['assets/sfx/'+file]||location.protocol!=='file:','本机文件模式使用单文件版，或用 node agent.mjs render 直接出片')
  return new Uint8Array(await fetch(audioURL(id)).then(r=>r.arrayBuffer()))
 })
 saveFile(bytes,(all?'all-shots':current.scene)+'-effects.wav','audio/wav')
}
function jobFromBoard(){
 const spec={schema:'vertical/1',name:'episode',size:1080}
 if(portrait?.file&&!portrait.example){
  spec.video=portrait.file
  if(portrait.framed)spec.host={...portrait.cx!==540?{cx:portrait.cx}:null,faceY:portrait.cy,faceH:portrait.fh}
 }
 if(timeline){
  const stamp=t=>new Date(Math.round(t*1000)).toISOString().slice(11,23).replace('.',',')
  spec.srtText=timeline.beats.map((b,i)=>(i+1)+'\n'+stamp(b.start)+' --> '+stamp(b.end)+'\n'+b.text+'\n').join('\n')
  spec.shots=schedule().plan.map(({shot,t0},i)=>{
   const s=copy(shot);delete s.until
   if(i)s.start=t0
   return s
  })
 }else{
  output()
  spec.shots=queue.map(q=>({...q.shot,seconds:q.seconds}))
 }
 const paths=[...new Set(JSON.stringify(spec.shots).match(/assets\/img\/[^"]+/g)||[])]
 if(paths.length)spec.images=Object.fromEntries(paths.map(p=>[p.slice(11),p.slice(11)]))
 for(const [i,s] of spec.shots.entries())for(const ref of R.mediaRefs(s)){
  const v=movies.get(ref.clip)
  R.must(v,'请先挂接视频 '+ref.clip)
  spec.clips??={}
  const d=timeline?(spec.shots[i+1]?.start??timeline.duration)-(s.start||0):s.seconds
  const seconds=Math.min(600,v.duration,Math.max(.5,(ref.offset||0)+d*(ref.speed||1)+.1))
  const previous=spec.clips[ref.clip]?.seconds||0
  spec.clips[ref.clip]={file:v.file,start:v.fileStart||0,seconds:Math.max(previous,seconds)}
 }
 saveFile(spec,'episode.agent.json')
}
function soundEditor(){
 const events=markers(current)
 panel.append(div('hint','金色标记是音效落点。拖动进度条再点「配入」。手动编辑后改用固定比例，恢复默认可重新跟随动画。'))
 panel.append(row(button('本镜音轨 WAV',()=>audioTrack(false)),button('恢复默认',()=>{delete current._audio;changed();drawPanel()}),button('本镜静音',()=>{current._audio=[];changed();drawPanel()})))
 const custom=()=>current._audio??=copy(events)
 for(const [i,[id,k,db]] of events.entries()){
  const block=div('block')
  block.append(row(button('▶',()=>audition(id)),div('grow',waveform(id)),button('移除',()=>{custom().splice(i,1);changed();drawPanel()})))
  const edit=(j,x)=>{custom()[i][j]=x;changed()}
  block.append(row(field('落点 / %',+(k*100).toFixed(2),x=>edit(1,x/100),{type:'number'}),field('增益 / dB',db,x=>edit(2,x),{type:'number'})))
  panel.append(block)
 }
 const search=document.createElement('input')
 search.placeholder='查找名称、动作或音效 ID';search.id='audioSearch'
 const all=div()
 const filter=select([['all','全部 '+R.bank.length+' 条'],['rv','新音效 10 条'],['xy','原音效 55 条']], 'all',fill)
 panel.append(row(search,filter),all)
 function fill(){
  all.replaceChildren()
  for(const s of R.bank){
   if(filter.value!=='all'&&!s.id.startsWith(filter.value))continue
   if(!(s.name+s.kind+s.id+s.note).toLowerCase().includes(search.value.trim().toLowerCase()))continue
   const name=div('grow',s.name)
   const sub=document.createElement('small');sub.textContent=s.note+' · '+s.duration.toFixed(2)+'s';name.append(sub)
   const wav=document.createElement('a')
   wav.href=audioURL(s.id);wav.download=s.file;wav.textContent='WAV'
   const line=row(button('▶',()=>audition(s.id)),name,wav,button('配入',()=>{
    custom().push([s.id,Math.min(.999,$('seek').value/1000),-2]);changed();drawPanel()
   }))
   line.classList.add('entry','audition');line.title=s.id;all.append(line)
  }
 }
 search.oninput=fill;fill()
}
function reflow(){for(const q of queue)delete q.start}
function output(){
 queue.forEach(q=>check(q.shot))
 return R.arrange(queue,timeline).shots
}
function board(){
 const head=div('grow','镜表 · '+queue.length+' 镜')
 panel.append(row(head,button('连播',()=>play(true),'soft'),button('保存草稿',()=>{R.must(queue.length,'请先加入镜头');saveFile({format:'reel/1',queue},'reel-draft.json')})))
 panel.append(row(button('导出 Agent 任务',jobFromBoard,'soft'),button('全片音轨 WAV',()=>audioTrack(true))))
 panel.append(div('hint',portrait?.file?'主片为 '+portrait.file+'。请将任务与原片、插片放在同一目录，交给 Agent 渲染。文件内容只留在本机。':'将任务和原片交给 Agent。内置讲者不会写入任务，素材请换成本期文件。'))
 panel.append(upload('适配口播 · SRT 或 timeline.json','.json,.srt',async file=>{
  const content=(await file.text()).replace(/^\uFEFF/,'')
  let t
  if(/\.srt$/i.test(file.name)){
   const beats=ReelCaptions.parseSrt(content)
   t={beats,duration:beats.at(-1).end}
  }else t=JSON.parse(content)
  R.must(Array.isArray(t.beats)&&Number.isFinite(t.duration),'需要工程 timeline.json')
  R.arrange(queue.map(q=>({...q,start:undefined})),t)
  timeline=t;reflow();drawPanel()
 }))
 if(timeline)panel.append(row(div('grow',timeline.beats.length+' 条字幕 · '+timeline.duration.toFixed(2)+' 秒'),button('解除时间轴',()=>{timeline=null;reflow();drawPanel()})))
 else panel.append(div('hint',portrait?.file?'连播按单镜时长预览。未给字幕时，Agent 将识别原片并按字幕重新定位切点。':'未载入真实时间轴，按设定镜长输出。'))
 const refreshBoard=()=>{reflow();index=-1;persist();drawPanel();refresh()}
 const move=(i,d)=>{if(i+d<0||i+d>=queue.length)return;[queue[i],queue[i+d]]=[queue[i+d],queue[i]];refreshBoard()}
 for(const [i,q] of queue.entries()){
  const name=div('grow',(i+1)+' · '+catalog[q.shot.scene].label+'　'+q.seconds+'s')
  const block=div('entry'+(i===index?' active':''))
  block.append(row(name,button('编辑',()=>use(q.shot,q.seconds,i)),button('↑',()=>move(i,-1)),button('↓',()=>move(i,1))),div('hint',q.shot.says))
  if(timeline&&i){
   const s=q.start??Math.floor(i*timeline.beats.length/queue.length)
   const picker=select(timeline.beats.map((b,j)=>[j,b.id+' '+b.text]),s,x=>{q.start=+x;persist();try{output();status('切点已更新')}catch(e){status(e.message,true)}})
   picker.setAttribute('aria-label','第 '+(i+1)+' 镜起始字幕');block.append(picker)
  }
  block.append(row(button('复制一镜',()=>{queue.splice(i+1,0,copy(q));refreshBoard()}),button('移除',()=>{queue.splice(i,1);refreshBoard()})))
  panel.append(block)
 }
 if(queue.length)panel.append(button('清空镜表',()=>{if(confirm('清空本地镜表？已下载的文件会保留。')){queue=[];timeline=null;refreshBoard()}}))
}
function drawPanel(){
 const pos=panel.scrollTop
 panel.replaceChildren()
 try{({edit:editor,layers:layerEditor,audio:soundEditor,shots:board})[tab]()}catch(e){status(e.message,true)}
 panel.scrollTop=pos
 $('add').textContent=index<0?'＋ 加入镜表':'＋ 复制入表'
}
function changeTab(id){
 tab=id;panel.scrollTop=0
 document.querySelectorAll('nav button').forEach(b=>b.classList.toggle('on',b.dataset.tab===tab))
 drawPanel();refresh()
}
async function copyText(data){
 const s=JSON.stringify(data,null,2)
 try{await navigator.clipboard.writeText(s)}catch{
  const box=document.createElement('textarea');document.body.append(box);box.value=s;box.select()
  const ok=document.execCommand('copy');box.remove()
  if(!ok){saveFile(data,'shot.json');say('剪贴板不可用，已另存 JSON');return}
 }
 say('已复制配置')
}
async function play(all=false){
 stop()
 const {plan,cues:events,duration:end}=schedule(all)
 const cues=enabled?events.map(c=>({...c,t:c.startSample/ReelMix.rate})):[]
 const run=token
 if(cues.length){
  ctx??=new AudioContext();await ctx.resume()
  await Promise.all([...new Set(cues.map(c=>c.id))].map(async id=>{
   if(soundCache.has(id))return
   if(assets['assets/sfx/'+R.sounds.get(id).file]||location.protocol!=='file:'){
    const b=await fetch(audioURL(id)).then(r=>r.arrayBuffer())
    soundCache.set(id,await ctx.decodeAudioData(b))
   }
  }))
  if(run!==token)return
  const base=ctx.currentTime+.06
  for(const {id,t,db} of cues){
   const buffer=soundCache.get(id),gain=10**(db/20),offset=Math.max(0,-t)
   if(buffer){
    const clip=ctx.createBufferSource(),out=ctx.createGain();clip.buffer=buffer
    out.gain.value=gain;clip.connect(out).connect(ctx.destination)
    if(buffer.duration>offset)clip.start(base+Math.max(0,t),offset)
    scheduled.push(clip)
   }else{
   const clip=new Audio(audioURL(id))
    // Local file-mode playback needs no CORS permission.
    clip.volume=Math.min(1,gain);clip.preload='auto'
    const handler=setTimeout(()=>{if(run===token){clip.currentTime=offset;clip.play().catch(()=>say('请检查本地音效文件'))}},Math.max(0,base-ctx.currentTime+t)*1000)
    scheduled.push({stop:()=>{clearTimeout(handler);clip.pause()}})
   }
  }
 }
 const start=performance.now()+(cues.length?60:0);playing=true
 let previous=-1
 function frame(now){
  if(run!==token)return
  const t=Math.max(0,(now-start)/1000),i=Math.max(0,plan.findLastIndex(x=>x.t0<=t))
  const q=plan[i]
  if(i!==previous&&all){
   index=i;current=copy(q.shot);delete current.until;seconds=queue[i].seconds
   $('sceneName').textContent=(i+1)+' / '+plan.length+'　'+info().label
   document.querySelectorAll('.tile').forEach(b=>b.classList.toggle('selected',b.dataset.id===current.scene))
   drawPanel()
  }
  previous=i;$('seek').value=Math.min(1000,Math.round(1000*(t-q.t0)/q.seconds))
  if(!refresh()||t>=end){stop();return}
  if(all&&timeline){
   $('time').textContent=t.toFixed(2)+' / '+end.toFixed(2)+' s'
   const caption=$('stage').querySelector('.caption')
   const beat=timeline.beats.find(b=>b.start<=t&&b.end>t)
   if(caption){
    const full=beat?.text||''
    caption.textContent=R.showsCaption(q.shot,full)?'':(catalog[q.shot.scene].presenter||q.shot.spoken||isDuo(q.shot))&&beat?
     ReelCaptions.phraseAt(full,(t-beat.start)/(beat.end-beat.start)):full.slice(0,16)
   }
  }
  raf=requestAnimationFrame(frame)
 }
 raf=requestAnimationFrame(frame)
}
$('group').innerHTML=pick([['','全部组件'],['saved','我的模板'],['speaker','H · 真人财经口播'],['H · 多素材构图','H · 多素材构图'],['H · 实拍拆数','H · 实拍拆数'],['new','新增竖屏组件'],...[...new Set(Object.values(catalog).map(c=>c.group).filter(x=>!['H · 多素材构图','H · 实拍拆数'].includes(x)))].map(x=>[x,x])],'')
$('keep').onclick=guard(()=>{
 check(current);R.must(seconds>=1&&seconds<=60,'请检查镜长')
 const name=prompt('给模板起个名字。图片只保存文件路径，跨设备请同时下载单镜配置。',current.title||info().label)?.trim()
 if(!name)return
 templates.unshift({name,seconds,shot:copy(current)})
 storeLocal('templates',templates);$('group').value='saved';$('find').value='';list();say('已存入「我的模板」')
})
$('png').onclick=guard(()=>exportFrame(false))
$('only').onclick=guard(()=>exportFrame(true))
$('recipes').innerHTML=pick(Object.entries(R.recipes).map(([k,x])=>[k,x.name]),'coffee')
$('find').oninput=$('group').onchange=list
$('fav').onclick=()=>{onlyStars=!onlyStars;$('fav').setAttribute('aria-pressed',onlyStars);list()}
$('tabs').onclick=guard(e=>{if(e.target.dataset.tab){stop();changeTab(e.target.dataset.tab)}})
$('play').onclick=guard(()=>play());$('pause').onclick=stop
$('sound').onclick=()=>{stop();enabled=!enabled;$('sound').textContent=enabled?'声音开':'声音关';$('sound').setAttribute('aria-pressed',enabled)}
$('guide').onchange=refresh
$('seek').oninput=()=>{stop();refresh()}
$('board').onclick=()=>{stop();changeTab('shots')}
$('load').onclick=guard(()=>{
 const start=queue.length
 queue.push(...R.prepare($('recipes').value));reflow();persist()
 use(queue[start].shot,queue[start].seconds,start,'shots')
 say('已追加组合，原镜头保留')
})
$('add').onclick=guard(()=>{
 check(current);R.must(seconds>=1&&seconds<=60,'镜长请设为 1 到 60 秒')
 queue.push({shot:copy(current),seconds});reflow();persist();say('已加入第 '+queue.length+' 镜')
 if(tab==='shots')drawPanel()
})
$('save').onclick=guard(()=>{check(current);saveFile(current,current.scene+'.json')})
$('copy').onclick=guard(()=>{check(current);return copyText(current)})
$('export').onclick=guard(()=>{const shots=output();saveFile(shots,'shots.json');say('已导出 '+shots.length+' 镜，请复核数据和切点')})
const linked=attachFormatEditor({
 R,catalog,check,stop,say,saveFile,movies,local,
 still(p,u){
  const env=movieEnv(catalog[p.scene].seconds,true,p),posters=new Map()
  env.frameAt=id=>{
   const path='assets/img/preview-'+id+'.jpg'
   posters.set(path,movies.get(id)?.poster)
   return path
  }
  env.lookup=path=>posters.get(path)||lookup(path)
  return R.render(p,u,env)+R.overlays(p._layers,u,p.theme)
 },
 getQueue:()=>queue,
 async bindFile(file,values,key){
  if(file.type.startsWith('video/')||/\.(mp4|mov|m4v|webm|mkv)$/i.test(file.name))await addMovie(file,values,key,false)
  else await addStill(file,values,key,false)
 },
 commit(parts,at){
  const start=at<0?queue.length:at
  if(at<0){queue.push(...parts);reflow()}
  else queue.splice(start,parts.length,...parts)
  persist();use(queue[start].shot,queue[start].seconds,start,'shots')
  say((at<0?'已追加':'已更新')+'第 '+(start+1)+' 至 '+(start+parts.length)+' 镜，按口播核对时间')
 }
})
$('open').onclick=()=>$('input').click()
$('input').onchange=guard(async()=>{
 const f=$('input').files[0];$('input').value=''
 if(!f)return
 const data=JSON.parse((await f.text()).replace(/^\uFEFF/,''))
 if(data?.format&&data.format!=='reel/1'){linked.load(data);return}
 if(data.format==='reel/1'||Array.isArray(data)){
  let last=0
  const parts=data.format==='reel/1'?data.queue:data.map(s=>{
   const shot=copy(s),end=shot.until
   const seconds=typeof end==='number'?end-last:catalog[shot.scene]?.seconds
   if(typeof end==='number')last=end
   delete shot.until
   return {shot,seconds}
  })
  R.must(Array.isArray(parts)&&parts.length>0,'镜表不能为空')
  for(const q of parts){check(q.shot);R.must(q.seconds>=1&&q.seconds<=60,'请检查镜长')}
  const start=queue.length
  queue.push(...parts);reflow();persist();use(queue[start].shot,queue[start].seconds,start,'shots')
  say('已追加配置，字幕切点请重新适配')
 }else{check(data);delete data.until;use(data,catalog[data.scene].seconds);changed()}
})
for(const key of readLocal('favorites',[]))if(R.has(catalog,key))favorites.add(key)
try{const draft=readLocal('queue',[]);for(const q of draft)check(q.shot);queue=draft;reflow()}catch{say('上次草稿未载入，请导入备份')}
$('count').textContent=queue.length
let showTake
if(cover?.screening){
 const viewer=document.createElement('dialog'),v=document.createElement('video')
 const takes=[cover,cover.alternate,...(cover.variants||[])].filter(Boolean)
 const bar=div('demo-bar'),tabs=div('take-tabs')
 const reuse=button('复用这 4 镜',()=>{
  const parts=copy(takes[active].board)
  for(const {shot,seconds} of parts){check(shot);R.must(seconds>=1&&seconds<=60,'样片镜长无效')}
  if(timeline)R.arrange([...queue,...parts],timeline)
  const start=queue.length
  queue.push(...parts);persist();viewer.close()
  use(queue[start].shot,queue[start].seconds,start,'shots')
  say('已追加样片镜头。可逐镜换素材、改文字和数据。')
 },'demo-reuse')
 let active=0
 const selector=document.createElement('select')
 const playTake=async n=>{
  active=n
  const take=takes[n]
  if(selector.options.length)selector.value=String(n)
  else for(const [i,t] of [...tabs.children].entries())t.setAttribute('aria-pressed',String(i===n))
  reuse.hidden=!take.board?.length
  if(!reuse.hidden)reuse.textContent='复用这 '+take.board.length+' 镜'
  if(v.src!==take.screening)v.src=take.screening
  v.currentTime=0
  try{await v.play()}catch(e){if(e.name!=='AbortError')throw e}
 }
 const openTake=n=>{stop();if(!viewer.open)viewer.showModal();return playTake(n)}
 showTake=id=>{
  const n=takes.findIndex(t=>t.takeId===id)
  if(n<0)return false
  openTake(n).catch(e=>say(e.message))
  return true
 }
 const playSample=button('▶ 看样片',()=>openTake(active),'demo-play')
 viewer.className='demo-screen'
 viewer.setAttribute('aria-label','样片预览')
 v.preload='none';v.controls=true;v.muted=true;v.playsInline=true
 if(takes.length>6){
  selector.setAttribute('aria-label','切换样片')
  for(const [i,take] of takes.entries())selector.add(new Option((i+1)+' / '+takes.length+'　'+(take.takeTitle||'样片'),String(i)))
  selector.onchange=guard(()=>playTake(+selector.value))
  tabs.append(button('上一条',()=>playTake((active+takes.length-1)%takes.length)),selector,button('下一条',()=>playTake((active+1)%takes.length)))
 }else if(takes.length>1)for(const [i,take] of takes.entries())tabs.append(button(take.takeTitle||'样片 '+(i+1),()=>playTake(i)))
 else tabs.append(div('','样片预览'))
 bar.append(tabs,button('关闭',()=>viewer.close(),'demo-close'))
 viewer.append(bar,v,reuse)
 viewer.addEventListener('close',()=>v.pause())
 viewer.addEventListener('click',ev=>{if(ev.target===viewer)viewer.close()})
 document.body.append(viewer)
 document.querySelector('.viewTop').insertBefore(playSample,document.querySelector('.viewTop label'))
}
const focused=!!cover||location.hash==='#presenter'
if(focused){$('group').value='speaker';$('recipes').value='h-parcel';document.title='真人财经口播 · 纵览';document.querySelector('.logo span').textContent='真人财经口播'}
// Deep links may select or preview a library item, never append to a draft.
function openSelection(){
 const take=location.hash.match(/^#take=([a-z0-9-]+)$/)
 if(take&&showTake){
  if(!current){choose(cover?.samples?.[0]?.shot.scene||'rv-h-question');list()}
  if(showTake(take[1]))return true
 }
 const match=location.hash.match(/^#(scene|recipe)=([a-z0-9-]+)$/)
 if(!match)return false
 const [,kind,id]=match
 if(kind==='recipe'&&!R.has(R.recipes,id)||kind==='scene'&&!R.has(catalog,id))return false
 const selected=kind==='scene'?id:R.recipes[id].shots[0].scene
 $('group').value=catalog[selected].group
 $('find').value=''
 onlyStars=false;$('fav').setAttribute('aria-pressed',false)
 if(kind==='recipe'){
  $('recipes').value=id
  const {shot,seconds}=R.prepare(id)[0]
  use(shot,seconds)
  say('已选中组合，点击追加后加入镜表')
 }else choose(selected)
 list()
 document.querySelector('.tile.selected')?.scrollIntoView({block:'nearest'})
 return true
}
fit()
if(!openSelection()){
 choose(cover?.samples?.[0]?.shot.scene||(exampleInsert?'rv-f-screen':focused?'rv-h-question':'rv-price'))
 list()
}
addEventListener('hashchange',openSelection)
linked.fromHash()
})()
