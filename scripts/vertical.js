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
const urls={},local={},favorites=new Set(),drafts=new Map()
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
function view(p,u){
 if(!R.has(catalog,p.scene))throw Error('不支持的组件 '+p.scene)
 if(isNew(p))return R.render(p,u,movieEnv())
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
function render(el,p,u,mini=false){
 let content=view(p,u)
 if(!mini){
  content+=R.overlays(p._layers,u,p.theme)
  const subtitle=[...p.says].slice(0,16).join('')
  content+='<div class="caption">'+html(subtitle)+'</div>'
  if($('guide').checked)content+='<div style="position:absolute;inset:96px 86px 610px 58px;outline:3px dashed #74e6c9;z-index:89"></div><div style="position:absolute;left:0;right:0;top:'+(catalog[p.scene].feature?1154:1318)+'px;height:'+(catalog[p.scene].feature?107:180)+'px;background:#96eac826"></div><div style="position:absolute;top:1574px;width:100%;text-align:center;border-top:3px dashed #ffd77a;color:#ffd77a;padding-top:104px;font-size:41px">平台信息预留区</div>'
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
 $('seek').value=945
 $('sceneName').textContent=info().label+'   /   '+current.scene
 document.querySelectorAll('.tile').forEach(b=>b.classList.toggle('selected',b.dataset.id===current.scene))
 changeTab(where);refresh()
}
function choose(id){
 const d=drafts.get(id)
 use(d?.shot??catalog[id].example,d?.seconds??catalog[id].seconds)
}
const observer=new IntersectionObserver(entries=>{
 for(const e of entries)if(e.isIntersecting){
  const node=e.target
  try{render(node,catalog[node.dataset.id].example,.97,true)}catch{node.textContent='查看'}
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
 const items=Object.entries(catalog).filter(([id,c])=>
  (!onlyStars||favorites.has(id))&&(!group||group===c.group||group==='new'&&R.has(R.catalog,id))&&
  (id+c.label+c.group+c.example.says+c.example.title+c.use).toLowerCase().includes(q))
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
const movieEnv=(d=seconds)=>({lookup,ctx:{d},preview:k=>movies.has(k),lengthOf:k=>movies.get(k)?.frames})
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
function previewMedia(el){
 const counts=new Map(),active=new Set()
 for(const canvas of el.querySelectorAll('canvas[data-movie]')){
  const id=canvas.dataset.movie,idx=counts.get(id)||0
  counts.set(id,idx+1)
  const ref=movies.get(id),key=id+':'+idx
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
  if(st.canvas!==canvas&&st.canvas.width&&st.canvas.height){
   canvas.width=st.canvas.width;canvas.height=st.canvas.height
   canvas.getContext('2d').drawImage(st.canvas,0,0)
  }
  st.canvas=canvas;st.target=Math.max(0,Math.min(ref.duration-.018,+canvas.dataset.frame/30+.0001))
  st.update()
 }
 for(const [key,{v}] of streams)if(!active.has(key)){
  v.onloadeddata=v.onseeked=null;v.removeAttribute('src');v.load();streams.delete(key)
 }
}
function places(p,d){
 const rows=[]
 for(const [i,r] of p.data.entries())for(const [j,k] of d.columns.entries())if(k.startsWith('%'))rows.push([r,j,k.slice(1)+(p.data.length>1?' '+(i+1):'')])
 if(p.img&&p.scene!=='rv-hostcut')rows.push([p,'img','背景'])
 return rows
}
async function addMovie(file,obj,k){
 const url=URL.createObjectURL(file),v=decoder(url)
 try{
  await new Promise((ok,fail)=>{
   v.onloadeddata=ok;v.onerror=()=>fail(Error('预览需要浏览器可解码的视频，建议用 H.264 MP4。Agent 导出也能读其他常用视频格式。'))
  })
  R.must(Number.isFinite(v.duration)&&v.duration>.04,'视频时长无效')
  const missing=obj[k]?.clip
  let id=missing&&!movies.has(missing)?missing:'local'+String(movies.size+1).padStart(3,'0')
  while(movies.has(id))id+='_'
  movies.set(id,{url,file:file.name,frames:Math.max(1,Math.round(v.duration*30)),duration:v.duration})
  obj[k]=missing===id?obj[k]:{clip:id}
  if(obj===current&&k==='img')delete current.clip
  changed();drawPanel()
 }catch(e){URL.revokeObjectURL(url);throw e}
 finally{v.removeAttribute('src');v.load()}
}
function mediaPanel(p,d){
 const slots=places(p,d)
 if(!slots.length)return
 const group=div('block')
 group.append(div('grow','照片和视频 · 同一位置可替换'))
 group.append(div('hint','插片静音，保留主讲原声。导出任务后将原素材放在 JSON 旁；视频仅在本次页面内预览。'))
 for(const [obj,k,name] of slots){
  const value=obj[k],id=value?.clip
  group.append(upload('选择视频 · '+name,'video/*,.mp4,.mov,.m4v,.webm,.mkv',file=>addMovie(file,obj,k)))
  if(!id)continue
  const edit=key=>val=>{value[key]=val;changed()}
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
function editor(){
 const p=current,d=info()
 const name=div('grow');const title=document.createElement('h3');title.textContent=d.label;name.append(title)
 panel.append(row(name,button(favorites.has(p.scene)?'★ 已收藏':'☆ 收藏',()=>{star(p.scene);list();drawPanel()}),button('重置本镜',()=>{use(d.example,seconds,index);changed()})))
 panel.append(div('hint',d.use))
 const set=(obj,k)=>v=>{obj[k]=v;changed()}
 panel.append(field('口播提示 · says',p.says,set(p,'says')))
 if('title' in p)panel.append(field('主标题',p.title,set(p,'title')))
 const timing=row(field('镜长 / 秒',seconds,x=>{seconds=x;changed()},{type:'number',step:.1}))
 if(!p.scene.startsWith('xy-'))timing.append(field('配色',p.theme||'gold',set(p,'theme'),{items:[['gold','暖金'],['jade','松石'],['blue','冰蓝']]}))
 panel.append(timing)
 if(isNew(p)){
  if(d.feature){
   if(p.axes)panel.append(row(...p.axes.map((s,i)=>field('列名 '+(i+1),s,set(p.axes,i)))))
   if('hold' in p)panel.append(field('延续上一镜',p.hold?'on':'off',v=>{p.hold=v==='on';changed()},{items:[['off','逐项入场'],['on','保留已出现的内容']]}))
   if('focus' in p)panel.append(field('高亮行号',p.focus,set(p,'focus'),{type:'number',step:1}))
   if('direction' in p)panel.append(field('流动方向',p.direction,set(p,'direction'),{items:[['up','从下到上'],['down','从上到下']]}))
   if(p.cuts)panel.append(field('切点比例 · 逗号分隔，可留空均分',p.cuts.join(','),v=>{p.cuts=v.trim()?v.split(/[,，]/).map(Number):[];changed()}),
    field('回到讲者 · 0 到 1，填 1 关闭',p.returnAt,set(p,'returnAt'),{type:'number',step:.01}))
  }
  if(p.axes&&!d.feature)panel.append(row(...p.axes.map((s,i)=>field(i?'纵轴':'横轴',s,set(p.axes,i)))))
  if(!d.feature&&!d.media&&!R.hostIds.has(p.scene.slice(3))&&!['rv-window','rv-field','rv-news','rv-reveal','rv-chapter'].includes(p.scene))panel.append(field('眉题',p.brow??d.group,set(p,'brow')))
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
    const name=col.replace(/^[*%#]/,'')
    fields.append(/^[*%]/.test(col)?propsField(name,r[j],set(r,j),col[0]==='*'):field(name,r[j],set(r,j),{type:col.startsWith('#')?'number':'text'}))
   })
   if(bounds&&p.data.length>bounds[0])fields.append(button('−',()=>{p.data.splice(i,1);if(p.cuts)p.cuts=[];if(p.focus)p.focus=Math.min(p.focus,p.data.length);changed();drawPanel()}))
   data.append(fields)
  })
  if(bounds&&p.data.length<bounds[1])data.append(button('＋ 添加一行',()=>{const item=copy(p.data.at(-1));if(p.cuts)p.cuts=[];if(d.feature&&p.axes?.length===3)item[0]='新'+(p.data.length+1);p.data.push(item);changed();drawPanel()}))
  panel.append(data)

  if((d.media||d.feature)&&'avatar' in p)panel.append(field('真人小窗',p.avatar?'on':'off',x=>{p.avatar=x==='on';changed()},{items:[['on','开启'],['off','关闭']]}))
  mediaPanel(p,d)
  if(p.img||p.prop||d.columns.some(k=>/^[*%]/.test(k))){
   panel.append(upload('选择本地图片 · 可在上方切换位置','image/png,image/jpeg,image/webp',async file=>{
    const key='assets/img/'+file.name;R.must(R.local(key),'文件名请只用汉字、字母、数字、空格、下划线或连字符')
    const url=URL.createObjectURL(file),img=new Image();img.src=url;await img.decode()
    if(local[key])URL.revokeObjectURL(local[key]);local[key]=url
    const slot=places(p,d).find(([o,k])=>!o[k]?.clip&&!R.local(o[k]))
    if(slot)slot[0][slot[1]]=key;else if(p.prop)p.prop=key;else if(p.img)p.img=key;else p.data[0][0]=key
    changed();drawPanel()
   }))
  }
  const timing=row()
  for(let i=0;i<2;i++)timing.append(field(i?'第二拍 / %':'第一拍 / %',Math.round((p.cues||[.15,.61])[i]*100),x=>{p.cues??=[.15,.61];p.cues[i]=x/100;changed()},{type:'number'}))
  panel.append(timing)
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
function boxes(u){
 const overlay=$('outline');overlay.replaceChildren()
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
  spec.clips[ref.clip]={file:v.file,start:0,seconds:Math.max(previous,seconds)}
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
 panel.append(div('hint','将任务交给 Agent，运行 node agent.mjs render episode.agent.json。口播原片可在任务中填写 video，或直接交给 Agent。'))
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
 else panel.append(div('hint','未载入真实时间轴，按示例镜长输出。连播使用单镜设定的时长。'))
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
   if(caption)caption.textContent=beat?.text?.slice(0,16)||''
  }
  raf=requestAnimationFrame(frame)
 }
 raf=requestAnimationFrame(frame)
}
$('group').innerHTML=pick([['','全部组件'],['saved','我的模板'],['new','新增竖屏组件'],...[...new Set(Object.values(catalog).map(c=>c.group))].map(x=>[x,x])],'')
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
$('open').onclick=()=>$('input').click()
$('input').onchange=guard(async()=>{
 const f=$('input').files[0];$('input').value=''
 if(!f)return
 const data=JSON.parse((await f.text()).replace(/^\uFEFF/,''))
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
fit();choose('rv-price');list()
})()
