import https from 'node:https'
import {execFileSync} from 'node:child_process'
import {topics} from './stock-brief.mjs'

// This module accepts topic IDs, never request URLs from a job, filename or transcript.
const client='FinanceVerticalStudio/2.6 (+https://github.com/muxili686-code/finance-vertical-studio)'
const hosts={commons:['upload.wikimedia.org','thumb.wikimedia.org'],pexels:['videos.pexels.com','images.pexels.com']}
export function isPublicAsset(raw,source){
 try{
  const u=new URL(raw)
  return u.protocol==='https:'&&!u.username&&!u.password&&!u.port&&!!hosts[source]?.includes(u.hostname)&&
   (u.hostname!=='thumb.wikimedia.org'||u.pathname.startsWith('/wikipedia/commons/thumb/'))
 }catch{return false}
}
const proxy=()=>{
 const [major,minor]=process.versions.node.split('.').map(Number)
 if(major<24||major===24&&minor<5)return undefined
 if(process.env.HTTPS_PROXY||process.env.https_proxy||process.env.NO_PROXY||process.env.no_proxy)return process.env
 if(process.platform==='win32'){
  // Respect an already configured local Windows forward proxy, without
  // writing settings or passing any narration to the helper process.
  const code="$p=[Net.WebRequest]::DefaultWebProxy.GetProxy([uri]'https://commons.wikimedia.org/');if($p.IsLoopback -and $p.Scheme -eq 'http' -and !$p.UserInfo){$p.GetLeftPart([UriPartial]::Authority)}"
  try{
   const value=execFileSync('powershell.exe',['-NoProfile','-NonInteractive','-Command',code],{encoding:'utf8',timeout:4000,windowsHide:true}).trim()
   if(/^http:\/\/(?:localhost|127\.0\.0\.1):\d+$/.test(value))return {HTTPS_PROXY:value}
  }catch{}
 }
}
function request(url,limit,ms,agent,apiKey){
 return new Promise((resolve,reject)=>{
  let complete=false
  const headers={'User-Agent':client,Accept:'*/*'}
  if(apiKey)headers.Authorization=apiKey
  const finish=(err,value)=>{if(complete)return;complete=true;clearTimeout(timer);if(err)reject(err);else resolve(value)}
  const timeout=()=>{req.destroy();finish(Error('请求超时'))}
  const timer=setTimeout(timeout,ms)
  const req=https.get(url,{agent,headers},res=>{
   if(res.statusCode!==200){res.destroy();finish(Error('HTTP '+res.statusCode));return}
   let length=0
   const parts=[]
   const over=()=>{res.destroy();finish(Error('文件过大'))}
   if(Number(res.headers['content-length'])>limit)return over()
   res.on('data',v=>{length+=v.length;if(length>limit)return over();parts.push(v)})
   res.on('end',()=>finish(null,Buffer.concat(parts)))
   res.on('error',()=>finish(Error('未能读取完整文件')))
   res.on('aborted',()=>finish(Error('传输中断')))
  })
  req.on('error',()=>finish(Error('网络未连接')))
 })
}
const normalize=s=>String(s||'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim().split(/ +/).filter(x=>x.length>1)
export function titleScore(query,title){
 const keys=new Set(normalize(query)),words=normalize(title)
 const hits=[...keys].filter(k=>words.some(w=>w===k||w===k+'s'||w+'s'===k))
 if(!hits.length||hits.length<Math.min(keys.size,2))return 0
 if(/\b(?:logo|drawing|cartoon|flag|portrait|map|diagram|poster|painting|infographic|render|rendering|mockup|sketch|protest|attack|injured|accident|disaster|illustration|ai generated|icon|clipart|animation|meme|generated)\b/i.test(title))return 0
 return hits.length/keys.size
}
// These provider labels are deliberately closed. The query and synonyms
// below never come from a transcript, a hint, a filename or an agent prompt.
const relatedTerms={
 server:['data center','datacenter','server room'],handshake:['handshake'],port:['container terminal','container harbor'],
 containers:['shipping container'],trading:['stock market','stockmarket','stock exchange'],assembly:['production line'],
 receipt:['receipt'],contract:['signing documents'],accounts:['calculator'],cashier:['checkout'],chip:['microprocessor'],
 warehouse:['warehouse'],cup:['cappuccino','latte'],wafer:['silicon wafers'],fuel:['petrol station'],electric:['charging station']
}
// Previously useful Commons files. Re-read license, URL, title and size from
// the provider on every lookup. Only enable these during visual verification.
const referenceTitles={
 server:'File:Front of server racks at NERSC.jpg',
 wafer:'File:Silicon wafers.jpg',
 trading:'File:Stockmarket.jpg'
}
const bestLabel=(query,title,related)=>Math.max(titleScore(query,title),...related.map(q=>titleScore(q,title)*.9))
export function commonsCandidates(payload,query,related=[]){
 const out=[]
 for(const p of Object.values(payload?.query?.pages||{})){
  const i=p.imageinfo?.[0],m=i?.extmetadata
  if(!m||m.LicenseShortName?.value!=='CC0'||String(m.AttributionRequired?.value)!=='false')continue
  const score=bestLabel(query,p.title,related)
  // A provider may advertise a requested 1280px thumbnail but return a
  // much smaller unscaled original. Check both original and served sizes.
  if(!(Math.max(i.width,i.height)>=640&&Math.min(i.width,i.height)>=480))continue
  const original=!i.thumburl||Number(i.size)>0&&i.size<=9900000&&i.width*i.height<=36000000&&
   (Math.max(i.thumbwidth,i.thumbheight)<640||Math.min(i.thumbwidth,i.thumbheight)<480)
  const url=original?i.url:i.thumburl
  if(!score||!isPublicAsset(url,'commons')||!['image/jpeg','image/png','image/webp'].includes(i.mime))continue
  const w=original?i.width:i.thumbwidth||i.width,h=original?i.height:i.thumbheight||i.height
  if(!(Math.max(w,h)>=640&&Math.min(w,h)>=480&&w/h>.33&&w/h<2.7))continue
  if(!/^https:\/\/commons\.wikimedia\.org\/wiki\/File:/.test(i.descriptionurl))continue
  out.push({source:'commons',id:String(p.pageid),license:'CC0',title:p.title.slice(5,140),page:i.descriptionurl,url,score:score*10+(w>=940?2:0)+(h>=900?1:0)-(p.index||0)/100,kind:'image'})
 }
 return out.sort((a,b)=>b.score-a.score)
}
export function pexelsCandidates(payload,query,related=[]){
 const out=[]
 for(const item of payload?.videos||[]){
  if(!/^https:\/\/www\.pexels\.com\/video\/[a-z0-9-]+\/?$/i.test(item.url)||!Number.isSafeInteger(item.id)||item.duration<3)continue
  const title=item.url.split('/video/')[1].replace(/-?\d+\/?$/,'').replaceAll('-',' ')
  const score=bestLabel(query,title,related)
  const files=(item.video_files||[]).filter(v=>v.file_type==='video/mp4'&&v.width>=650&&v.height>=540&&v.width<=1920&&v.height<=1920&&isPublicAsset(v.link,'pexels'))
  const file=files.sort((a,b)=>Math.abs(a.width-1280)-Math.abs(b.width-1280))[0]
  if(score&&file)out.push({source:'pexels',kind:'video',id:String(item.id),license:'Pexels',title,page:item.url,creator:String(item.user?.name||'').slice(0,90),url:file.link,score:score*12})
 }
 return out.sort((a,b)=>b.score-a.score)
}
export function publicSearch(){
 const agent=new https.Agent({keepAlive:true,maxSockets:2,proxyEnv:proxy()})
 const key=process.env.PEXELS_API_KEY
 let quota=false
 const resolveTopic=id=>{
  const t=topics.find(t=>t.id===id)
  if(!t)throw Error('未知检索主题')
  return t.query
 }
 return {
  async find(id,{verify=false}={}){
   const query=resolveTopic(id),related=verify?relatedTerms[id]||[]:[]
   if(key&&!quota){
    try{
     const u=new URL('https://api.pexels.com/v1/videos/search')
     u.search=new URLSearchParams({query,per_page:9})
     const data=JSON.parse((await request(u,2500000,6800,agent,key)).toString())
     const video=pexelsCandidates(data,query,related)
     if(video.length)return video
    }catch{quota=true}
   }
   const lookup=async params=>{
    const u=new URL('https://commons.wikimedia.org/w/api.php')
    u.search=new URLSearchParams({action:'query',format:'json',...params,prop:'imageinfo',iiprop:'url|extmetadata|size|mime',iiextmetadatafilter:'LicenseShortName|AttributionRequired|UsageTerms|LicenseUrl',iiurlwidth:1280})
    const data=JSON.parse((await request(u,2000000,8500,agent)).toString())
    if(data.error)throw Error('图库暂不可用')
    return commonsCandidates(data,query,related)
   }
   const phrase=[query,...related].join(' OR ')
   const title=verify&&referenceTitles[id]
   const results=await lookup({generator:'search',gsrnamespace:'6',gsrlimit:'28',gsrsearch:phrase+' haswbstatement:P275=Q6938433 filetype:bitmap'})
    .catch(e=>{if(!title)throw e;return []})
   if(title&&!results.some(x=>x.title===title.slice(5))){
    const known=await lookup({titles:title}).catch(()=>[])
    for(const item of known)if(!results.some(x=>x.id===item.id))results.unshift(item)
   }else if(title)results.sort((a,b)=>Number(b.title===title.slice(5))-Number(a.title===title.slice(5)))
   return results
  },
  async download(v){
   if(!isPublicAsset(v.url,v.source))throw Error('素材地址不受支持')
   const movie=v.kind==='video'
   return request(new URL(v.url),movie?45000000:9900000,movie?20000:11000,agent)
  },
  close(){agent.destroy()}
 }
}
