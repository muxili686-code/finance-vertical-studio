// Capture one public HTTPS document explicitly chosen by the operator. It is
// never invoked by a JSON job or by the MCP bridge. DOM text is data only.
import fs from 'node:fs'
import path from 'node:path'
import {isIP} from 'node:net'
import {createHash} from 'node:crypto'
import {openBrowser} from './webshot.mjs'
import {R} from './components.mjs'

export function articleURL(source){
 const u=new URL(source)
 if(u.protocol!=='https:'||u.port||u.username||u.password||isIP(u.hostname)||u.hostname.includes(':')||
    !u.hostname.includes('.')||/\.(?:local|localhost|test|internal|invalid|arpa|lan)\.?$/i.test(u.hostname)||
    /(?:^|&)(?:token|access_token|signature|secret|key|password|session|auth)=/i.test(u.search.slice(1)))throw Error('请指定不含凭据的公开 HTTPS 文章网址')
 return u
}
export function lineShot(rect,width,height,key){
 if(!rect||!Number.isFinite(rect.x+rect.y+rect.h+rect.w)||rect.x<0||rect.y<0||rect.x+rect.w>width||rect.y+rect.h>height)throw Error('原文超出截图')
 const round=x=>+x.toFixed(5)
 const row=round((rect.y+rect.h*.5)/height),left=round(rect.x/width),right=round((rect.x+rect.w)/width)
 const shot={scene:'rv-h-newsroom',title:'',data:[['assets/img/'+key,row,left,right]],cues:[.07,.48]}
 R.validate(shot)
 return shot
}
export async function locateLine(page,mark,selector='body'){
 // Reject repeated, wrapped and obscured text. Never substitute default coordinates.
 const found=await page.evaluate(({mark,selector})=>{
  const roots=[...document.querySelectorAll(selector)]
  const matches=[]
  for(const root of roots){
   const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT)
   let n
   while((n=walker.nextNode())){
    const p=n.parentElement
    if(!p||p.closest('script,style,noscript,template,svg,[hidden],[aria-hidden="true"]'))continue
    if(p.checkVisibility&&!p.checkVisibility({checkOpacity:true,checkVisibilityCSS:true}))continue
    let i=n.data.indexOf(mark)
    while(i>=0){
     const range=document.createRange()
     range.setStart(n,i);range.setEnd(n,i+mark.length)
     const rects=Array.from(range.getClientRects()).filter(r=>r.width>0&&r.height>0)
     if(rects.length)matches.push({p,range})
     i=n.data.indexOf(mark,i+mark.length)
    }
   }
  }
  if(matches.length!==1)return {count:matches.length}
  const {range,p}=matches[0]
  const r=range.getBoundingClientRect()
  window.scrollTo({top:scrollY+r.top+r.height/2-innerHeight/2,left:scrollX+r.left+r.width/2-innerWidth/2,behavior:'instant'})
  const rects=Array.from(range.getClientRects()).filter(r=>r.width>0&&r.height>0)
  if(rects.length!==1)return {wrapped:true}
  const {x,y,width:w,height:h}=rects[0]
  for(const f of [.06,.5,.94]){
   const visible=document.elementFromPoint(x+w*f,y+h/2)
   if(!visible||!(visible===p||p.contains(visible)))return {covered:true}
  }
  return {rect:{x,y,w,h}}
 },{mark,selector})
 if(!found.rect)throw Error(found.covered?'原文被遮挡，未制作摘录':found.wrapped?'短语跨行，请改用同一行内的完整限定词':'原文可见匹配 '+found.count+' 处，请换唯一短语或缩小 --selector 范围')
 return found.rect
}
export async function captureArticle(source,{out,mark,when,selector='body'}={}){
 const url=articleURL(source)
 if(!out||!out.endsWith('.json')||!mark||!when)throw Error('请指定 --out 新的素材库.json、--mark 网页原话、--when 口播短语')
 R.plain(mark,80);R.plain(when,32)
 if(mark.trim().length<2||when.trim().length<2)throw Error('关键词过短')
 const dest=path.resolve(out),dir=path.dirname(dest)
 const key='article'+createHash('sha256').update(url.href+'\n'+mark+'\n'+dest).digest('hex').slice(0,16)+'.png'
 const file=path.join(dir,key),meta=dest.slice(0,-5)+'.private.json'
 if([dest,file,meta].some(f=>fs.existsSync(f)))throw Error('请另选未使用的素材库名')
 const b=await openBrowser()
 try{
  const width=992,height=1050
  const page=await b.newPage({javaScriptEnabled:false,viewport:{width,height},deviceScaleFactor:1.5,acceptDownloads:false,serviceWorkers:'block'})
  await page.route('**/*',route=>{
   try{
    const req=route.request(),u=articleURL(req.url())
    if(u.hostname!==url.hostname||!['document','stylesheet','image','font'].includes(req.resourceType())||req.method()!=='GET')return route.abort()
    return route.continue()
   }catch{return route.abort()}
  })
  const r=await page.goto(url.href,{waitUntil:'load',timeout:25000})
  if(!r?.ok()||new URL(page.url()).hostname!==url.hostname||!r.headers()['content-type']?.includes('text/html'))throw Error('没有可读的原网页，改用已核对的本地原件')
  await page.evaluate(()=>document.fonts.ready)
  const rect=await locateLine(page,mark,selector)
  const shot=lineShot(rect,width,height,key)
  const bytes=await page.screenshot({type:'png',animations:'disabled'})
  const library={images:{[key]:key},broll:[{when:[when],shot}]}
  fs.mkdirSync(dir,{recursive:true})
  fs.writeFileSync(file,bytes,{flag:'wx'})
  fs.writeFileSync(meta,JSON.stringify({url:url.href,when,mark,rect,accessed:new Date().toISOString()},null,2)+'\n',{flag:'wx'})
  fs.writeFileSync(dest,JSON.stringify(library,null,2)+'\n',{flag:'wx'})
  return {saved:dest,file,record:meta,scene:shot.scene}
 }finally{await b.close()}
}
