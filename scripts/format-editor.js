// A complete topic is edited as a single data set. The shot list is only touched
// on an explicit add or an explicit update to a still-unmodified linked group.
'use strict'
globalThis.attachFormatEditor=function({
 R,catalog,check,stop,say,saveFile,movies,local,bindFile,still,getQueue,commit
}){
 const {formats,expand}=ReelFormats
 const $=id=>document.getElementById(id)
 const copy=structuredClone,own=(obj,key)=>Object.hasOwn(obj,key)
 const drafts=new Map(),links=new Map()
 const examples={'assets/studio/docpage-sample.png':'财报原件','assets/studio/webshot-sample.png':'网页原件'}
 const object=x=>x&&typeof x==='object'&&!Array.isArray(x)
 const knownMedia=s=>own(R.photos,s)||own(examples,s)||own(local,s)
 const modal=document.createElement('dialog')
 modal.id='formatEditor'
 modal.setAttribute('aria-labelledby','formatName')
 modal.innerHTML='<div class="linked-top"><div><strong id="formatName">联动选题</strong><small id="formatCount"></small></div><button id="formatClose" aria-label="关闭联动选题">关闭</button></div>'+
  '<div class="linked-layout"><div class="linked-controls">'+
  '<select id="formatSelect" aria-label="选择联动选题"></select><p id="formatAbout"></p>'+
  '<div id="formatFields"></div><button id="formatReset">恢复本题示例</button>'+
  '<p id="formatTip">请换成本期真实数字和素材。导出只保留选题、数据与素材文件名。</p></div>'+
  '<div class="linked-studio"><div id="formatPhone"><div id="formatFrame"></div></div>'+
  '<div class="linked-stack"><h3>逐镜看结果</h3><div id="formatShots"></div></div></div></div>'+
  '<div class="linked-foot"><p id="formatNote" role="status"></p><div class="linked-actions">'+
  '<button id="formatBrief">复制给 Agent</button><button id="formatSave">导出联动 JSON</button><button id="formatAdd" class="dark">加入镜表</button>'+
  '<button id="formatUpdate" class="dark" hidden>更新这组镜头</button></div></div>'
 document.body.append(modal)
 const picker=$('formatSelect'),fields=$('formatFields'),note=$('formatNote')
 const frame=$('formatFrame'),screen=$('formatPhone'),shots=$('formatShots')
 const add=$('formatAdd'),update=$('formatUpdate'),save=$('formatSave'),brief=$('formatBrief')
 const byTopic=Object.keys(formats)
 const groups=[
  ['高级财经',['h-shopmath','h-cashlens','h-capround','h-importfx','h-valuation','h-people','h-computecost']],
  ['实拍算账',['h-cupday','h-voucher','h-cycle','h-cashperiod','h-trendpair']],
  ['多素材口播',['h-linecost','h-transit','h-branches','h-reading','h-serviceplan']],
  ['真人口播',['h-store','h-order','h-contract','h-cohort','h-report','h-tokens']],
  ['F 系列',byTopic.filter(k=>k.startsWith('f-'))],
  ['财经与产业',byTopic.filter(k=>!k.startsWith('f-')&&!k.startsWith('h-'))]
 ]
 for(const [label,keys] of groups){
  const group=document.createElement('optgroup')
  group.label=label
  for(const id of keys)if(own(formats,id))group.append(new Option(formats[id].label,id))
  picker.append(group)
 }
 $('formatCount').textContent=byTopic.length+' 套 · 改一组数据，同步预览每镜'
 let id='h-store',state,active=-1,pending=0,valid=null
 const displayOrder={
  'h-store':['商品','期间','标价','现价','单位变动成本','固定成本','数量单位','金额单位','商品素材'],
  'h-order':['商品','单位','单价','抽佣率','原料','履约','商品素材'],
  'h-contract':['合同总额','金额单位','首款比例','进度款比例','签约日','交付日','尾款日','现场素材']
 }
 const fresh=k=>{
  const values=copy(formats[k].example.values)
  for(const f of formats[k].fields)if(f.optional)delete values[f.key]
  return {values}
 }
 const caption=(message,bad=false)=>{note.textContent=message;note.classList.toggle('fault',bad)}
 const busy=value=>{
  picker.disabled=$('formatReset').disabled=value
  for(const x of fields.querySelectorAll('input,select,button'))x.disabled=value
  if(value)brief.disabled=save.disabled=add.disabled=update.disabled=true
 }
 const fail=message=>{
  valid=null
  frame.replaceChildren();shots.replaceChildren();screen.classList.add('missing')
  add.disabled=brief.disabled=save.disabled=update.disabled=true
  caption(message,true)
 }
 function scale(){
  frame.style.transform='scale('+screen.clientWidth/1080+')'
 }
 new ResizeObserver(scale).observe(screen)
 function display(i){
  if(!valid)return
  const p=valid.rows[i].shot
  const u=['rv-h-inset','rv-h-cut'].includes(p.scene) ? .42 : .918
  frame.innerHTML=still(p,u)
  frame.dataset.scene=p.scene
  screen.classList.remove('missing')
  Array.from(shots.children).forEach((b,j)=>b.setAttribute('aria-pressed',String(j===i)))
  active=i
  scale()
 }
 function linkedIndex(){
  const link=links.get(id),queue=getQueue()
  if(!link)return -1
  const pos=queue.indexOf(link.parts[0])
  return pos>=0&&link.parts.every((q,i)=>q===queue[pos+i])&&JSON.stringify(link.parts)===link.signature?pos:-1
 }
 function verifyMedia(f,value){
  if(f.type!=='media'&&f.key!=='现场图')return
  if(value?.clip){
   const clip=movies.get(value.clip)
   R.must(clip&&!clip.example&&clip.poster,'请为「'+f.key+'」重新选择本机视频')
  }else R.must(knownMedia(value?.image||value),'请为「'+f.key+'」选择图片或视频')
 }
 function render(){
  if(pending)return
  try{
   const def=formats[id],values=state.values
   for(const f of def.fields){
    if(f.type==='number')R.must(Number.isFinite(values[f.key]),'请填写「'+f.key+'」的数字')
    verifyMedia(f,values[f.key])
   }
   const rows=expand(id,values).map((shot,i)=>{
    try{
     check(shot)
     return {shot,seconds:catalog[shot.scene].seconds,result:R.validate(shot)}
    }catch(e){throw Error('第 '+(i+1)+' 镜 · '+e.message)}
   })
   R.must(rows.length>0,'选题中没有镜头')
   valid={rows}
   shots.replaceChildren()
   rows.forEach(({shot,result},i)=>{
    const b=document.createElement('button'),name=document.createElement('span')
    name.textContent=String(i+1).padStart(2,'0')+'　'+catalog[shot.scene].label.replace(/^[HF] · /,'')
    b.append(name)
    const value=document.createElement(result?'strong':'small')
    value.textContent=result?result.filter(x=>x!=null).join('  '):shot.says
    b.append(value);b.title=shot.says
    b.onclick=()=>{try{display(i)}catch(e){fail(e.message)}}
    shots.append(b)
   })
   const hero=rows.findIndex(r=>r.shot.hero&&r.result)
   const primary=hero>=0?hero:Math.max(0,rows.findLastIndex(r=>r.result))
   display(active<0||active>=rows.length?primary:active)
   const pos=linkedIndex()
   update.hidden=pos<0
   add.classList.toggle('dark',pos<0)
   add.textContent=(pos<0?'加入 ':'另加 ')+rows.length+' 镜'
   if(pos>=0)update.textContent='更新第 '+(pos+1)+'–'+(pos+rows.length)+' 镜'
   brief.disabled=save.disabled=add.disabled=update.disabled=false
   caption(pos>=0?'更新只替换这组镜头。另加会保留原组。':
    links.has(id)?'原组已调整，为保留你的修改，本次只可追加。':
    '点选镜头查看关键帧。加入后按口播调整切点。')
  }catch(e){fail(e.message)}
 }
 function mediaField(f,box){
  const key=f.key,original=state.values[key],isPhoto=key==='现场图'
  const label=document.createElement('label')
  label.textContent=key
  const menu=document.createElement('select')
  menu.setAttribute('aria-label',key)
  const originalKey=original?.clip?'clip:'+original.clip:original?.image||original
  const keys=new Set([originalKey,...Object.keys(R.photos),...Object.keys(examples),...Object.keys(local)])
  if(!isPhoto)for(const [k,m] of movies)if(!m.example&&m.poster)keys.add('clip:'+k)
  for(const k of keys){
   const str=String(k),movie=str.startsWith('clip:')
   const name=movie?'▶ '+(movies.get(str.slice(5))?.file||state.unbound?.[key]||'请重新选择视频'):examples[str]||str.split('/').at(-1)
   menu.append(new Option(name,str))
  }
  menu.onchange=()=>{
   const next=menu.value
   state.values[key]=next===originalKey?original:next.startsWith('clip:')?{clip:next.slice(5)}:next
   render()
  }
  label.append(menu)
  const file=document.createElement('input'),choose=document.createElement('button')
  file.type='file';file.hidden=true;file.setAttribute('aria-label','上传'+key)
  file.accept='image/png,image/jpeg,image/webp'+(isPhoto?'':',video/*,.mp4,.mov,.m4v,.webm,.mkv')
  choose.textContent=isPhoto?'换图':'换图或视频'
  choose.setAttribute('aria-label','更换'+key)
  choose.onclick=()=>file.click()
  file.onchange=async()=>{
   const upload=file.files[0];file.value=''
   if(!upload||pending)return
   const target=state
   pending++;busy(true);caption('正在本机读取素材…')
   let failure=''
   try{
    const slot={[key]:target.values[key]}
    if(isPhoto)R.must(/^image\//.test(upload.type),'此项需要图片')
    await bindFile(upload,slot,key)
    target.values[key]=slot[key]
   }catch(e){failure=e.message}
   finally{
    pending--;busy(false)
    if(state===target){buildFields();render()}
    if(failure&&state===target)caption(failure,true)
   }
  }
  box.className='linked-media'
  box.append(label,choose,file)
 }
 function buildFields(){
  const def=formats[id]
  fields.replaceChildren()
  const priority=k=>displayOrder[id]?.indexOf(k)??0
  for(const f of [...def.fields].sort((a,b)=>priority(a.key)-priority(b.key))){
   if(f.optional&&!own(state.values,f.key))continue
   const box=document.createElement('div'),key=f.key,value=state.values[key]
   if(f.type==='media'||key==='现场图')mediaField(f,box)
   else{
    const label=document.createElement('label')
    label.textContent=key+(f.optional?'（可空）':['抽佣率','首款比例','进度款比例'].includes(key)?'（%）':'')
    let input
    if(key==='物件'){
     input=document.createElement('select')
     for(const name of Object.keys(R.props))input.append(new Option(name,name))
    }else{
     input=document.createElement('input')
     if(f.type==='number'){input.type='number';input.step='any';input.inputMode='decimal'}
     else if(/^\d{4}-\d{2}-\d{2}$/.test(def.example.values[key]))input.type='date'
     else input.type='text'
    }
    input.value=value??''
    input.setAttribute('aria-label',key)
    input.oninput=()=>{
     if(!input.value.trim()&&f.optional)delete state.values[key]
     else state.values[key]=f.type==='number'?input.valueAsNumber:input.value
     render()
    }
    label.append(input);box.append(label)
   }
   box.dataset.linkedField=key
   fields.append(box)
  }
 }
 function select(next){
  id=next;active=-1
  if(!drafts.has(id))drafts.set(id,fresh(id))
  state=drafts.get(id)
  picker.value=id
  $('formatAbout').textContent=formats[id].use
  buildFields();render()
 }
 function open(key){
  if(pending)return
  stop()
  select(key)
  if(!modal.open)modal.showModal()
  modal.scrollTop=0
  scale()
 }
 picker.onchange=()=>select(picker.value)
 $('formatClose').onclick=()=>modal.close()
 $('linked').onclick=()=>open(id)
 $('formatReset').onclick=()=>{drafts.delete(id);select(id)}
 const append=replace=>{
  if(pending)return
  render()
  if(!valid)return
  const start=replace?linkedIndex():-1
  if(replace&&start<0)return
  const parts=valid.rows.map(({shot,seconds})=>({shot:copy(shot),seconds}))
  commit(parts,start)
  links.set(id,{parts,signature:JSON.stringify(parts)})
  modal.close()
 }
 add.onclick=()=>append(false)
 update.onclick=()=>append(true)
 function toJob(){
  render()
  if(!valid||pending)return
  const job={schema:'vertical/1',name:id,format:id,values:copy(state.values)}
  for(const f of formats[id].fields){
   if(f.type!=='media'&&f.key!=='现场图')continue
   const item=job.values[f.key],image=item?.image||item
   if(item?.clip){
    const ref=movies.get(item.clip)
    job.clips??={}
    job.clips[item.clip]={file:ref.file,start:0,seconds:Math.min(600,Math.max(.5,ref.duration))}
   }else if(typeof image==='string'&&image.startsWith('assets/img/')){
    job.images??={}
    job.images[image.slice(11)]=image.slice(11)
   }
  }
  return job
 }
 $('formatBrief').onclick=async()=>{
  const job=toJob()
  if(!job)return
  const message='用项目中的 agent.mjs 或 MCP 将我本期的真人口播做成 1080 × 1920 的 30 fps 视频。下面是联动数据，请核对口播、数字、币种和期间，保留原声并按本期字幕安排切点。'+
   '把选题中的样例和内置图片换成我提供的相应素材。缺少证据时保留讲者，不要猜实际数据。插片静音，不加来源条、示意标签或额外配音。交付 MP4 与可复用工程。\n\n'+
   JSON.stringify(job,null,2)
  try{await navigator.clipboard.writeText(message)}catch{
   const fallback=document.createElement('textarea')
   fallback.value=message;modal.append(fallback);fallback.select()
   const ok=document.execCommand('copy');fallback.remove()
   if(!ok){saveFile(message,id+'-给Agent.txt','text/plain');caption('已将指令另存为文字清单。');return}
  }
  caption('已复制本题数据和制作要求，和主片、素材一起交给 Agent。')
 }
 save.onclick=()=>{
  const job=toJob()
  if(!job)return
  saveFile(job,id+'.agent.json')
  caption('已导出联动数据。将文件和本期素材交给 Agent，或用「导入配置」继续改数。')
 }
 function load(job){
  R.must(!pending,'请等待素材加载完成')
  const key=job.format
  R.must(typeof key==='string'&&own(formats,key)&&object(job.values),'请导入已收录的联动选题')
  R.must(Object.keys(job).every(k=>['name','format','values','schema','images','clips'].includes(k))&&
   (!job.schema||job.schema==='vertical/1'),'联动编辑只接收选题数据文件。带主片或时间轴的完整任务请交给 Agent。')
  const values=copy(job.values),def=formats[key],unbound={}
  // Only local data is allowed. File paths from a job never cause a network
  // request or bind automatically to a different local file with the same name.
  R.must(!/[<>]|"(?:__proto__|constructor|prototype|_hostSrc)"\s*:/.test(JSON.stringify(values)),'请输入纯文本数据')
  expand(key,values)
  for(const f of def.fields){
   const item=values[f.key]
   if(f.type==='media'&&typeof item!=='string')R.checkMediaRef(item)
   if(f.type==='media'||f.key==='现场图'){
    const image=item?.image||item
    if(item?.clip){
     // An imported alias may point at a previous task. Rebind it from disk.
     const origin=job.clips?.[item.clip]
     const name=typeof origin==='string'?origin:origin?.file
     if(typeof name==='string')unbound[f.key]='待重选 · '+name.split(/[\\/]/).at(-1)
     item.clip='pick_'+def.fields.indexOf(f)
     while(movies.has(item.clip))item.clip+='_'
    }else if(typeof image==='string'&&image.startsWith('assets/img/')){
     const reason='待重选 · '+image.slice(11)
     if(object(item))item.image=reason
     else values[f.key]=reason
    }
   }
  }
  drafts.set(key,{values,unbound})
  open(key)
 }
 const fromHash=()=>{
  const match=location.hash.match(/^#format=([a-z0-9-]+)$/)
  if(match&&own(formats,match[1]))open(match[1])
 }
 addEventListener('hashchange',fromHash)
 return {load,fromHash}
}
