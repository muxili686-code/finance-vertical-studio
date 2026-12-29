import https from 'node:https'
import {execFileSync} from 'node:child_process'
import {topics} from './stock-brief.mjs'

// This module accepts topic IDs, never request URLs from a job, filename or transcript.
const client='FinanceVerticalStudio/2.2 (+https://github.com/muxili686-code/finance-vertical-studio)'
const hosts={commons:['upload.wikimedia.org'],pexels:['videos.pexels.com','images.pexels.com']}
export function isPublicAsset(raw,source){
 try{
  const u=new URL(raw)
  return u.protocol==='https:'&&!u.username&&!u.password&&!u.port&&!!hosts[source]?.includes(u.hostname)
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
 if(/\b(?:logo|drawing|cartoon|flag|portrait|map|diagram|poster|painting|protest|attack|injured|accident|disaster|illustration|ai generated|icon|clipart|animation|meme|generated)\b/i.test(title))return 0
 return hits.length/keys.size
}
export function commonsCandidates(payload,query){
 const out=[]
 for(const p of Object.values(payload?.query?.pages||{})){
  const i=p.imageinfo?.[0],m=i?.extmetadata
  if(!m||m.LicenseShortName?.value!=='CC0'||String(m.AttributionRequired?.value)!=='false')continue
  const score=titleScore(query,p.title)
  const url=i.thumburl||i.url
  if(!score||!isPublicAsset(url,'commons')||!['image/jpeg','image/png','image/webp'].includes(i.mime))continue
  const w=i.thumbwidth||i.width,h=i.thumbheight||i.height
  if(!(w>=620&&h>=480&&w/h>.33&&w/h<2.7))continue
  if(!/^https:\/\/commons\.wikimedia\.org\/wiki\/File:/.test(i.descriptionurl))continue
  out.push({source:'commons',id:String(p.pageid),license:'CC0',title:p.title.slice(5,140),page:i.descriptionurl,url,score:score*10+(w>=940?2:0)+(h>=900?1:0)-(p.index||0)/100,kind:'image'})
 }
 return out.sort((a,b)=>b.score-a.score)
}
export function pexelsCandidates(payload,query){
 const out=[]
 for(const item of payload?.videos||[]){
  if(!/^https:\/\/www\.pexels\.com\/video\/[a-z0-9-]+\/?$/i.test(item.url)||!Number.isSafeInteger(item.id)||item.duration<3)continue
  const title=item.url.split('/video/')[1].replace(/-?\d+\/?$/,'').replaceAll('-',' ')
  const score=titleScore(query,title)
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
  async find(id){
   const query=resolveTopic(id)
   if(key&&!quota){
    try{
     const u=new URL('https://api.pexels.com/v1/videos/search')
     u.search=new URLSearchParams({query,per_page:9})
     const data=JSON.parse((await request(u,2500000,6800,agent,key)).toString())
     const video=pexelsCandidates(data,query)
     if(video.length)return video
    }catch{quota=true}
   }
   const u=new URL('https://commons.wikimedia.org/w/api.php')
   u.search=new URLSearchParams({action:'query',format:'json',generator:'search',gsrnamespace:'6',gsrlimit:'18',gsrsearch:query+' haswbstatement:P275=Q6938433 filetype:bitmap',prop:'imageinfo',iiprop:'url|extmetadata|size|mime',iiextmetadatafilter:'LicenseShortName|AttributionRequired|UsageTerms|LicenseUrl',iiurlwidth:1280})
   const data=JSON.parse((await request(u,1700000,8500,agent)).toString())
   return commonsCandidates(data,query)
  },
  async download(v){
   if(!isPublicAsset(v.url,v.source))throw Error('素材地址不受支持')
   const movie=v.kind==='video'
   return request(new URL(v.url),movie?45000000:9900000,movie?20000:11000,agent)
  },
  close(){agent.destroy()}
 }
}
