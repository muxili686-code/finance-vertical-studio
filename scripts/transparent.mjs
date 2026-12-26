import fs from 'node:fs/promises'
import {spawn} from 'node:child_process'
import path from 'node:path'
import {once} from 'node:events'

// Render just the graphic, without the source host, platform bar, brand or subtitles.
export async function exportAlpha({page,shot,only,out,ffmpeg,errs}){
 const frames=await page.evaluate(({shot,only})=>{
  const p=window.reelShots?.[shot-1],s=FB.shots[shot-1]
  if(!p||!s||!window.Reels)throw Error('此工程未安装竖屏组件库或镜号不存在')
  if(only&&!p._layers?.length)throw Error('本镜还没有挂件')
  if(!only&&!p.scene.startsWith('rv-'))throw Error('整镜透明导出支持 rv 组件，其他场景请用 --layers-only')
  const stage=document.getElementById('stage')
  const style=document.createElement('style')
  style.textContent='html,body,#stage{background:transparent!important}#stage::before,#stage::after{display:none!important}'
  document.head.append(style)
  const ctx={t0:s.t0,d:s.t1-s.t0,at:KIT.timer(FB.T)}
  const count=Math.max(1,Math.round(ctx.d*30))
  window.drawLayer=async frame=>{
   const k=frame/count
   stage.innerHTML=(only?'':Reels.render(p,k,{ctx,transparent:true,lengthOf:id=>FB.CL[id],frameAt:(id,f)=>FB.fr(id,f+1)}))+Reels.overlays(p._layers,k,p.theme,ctx)
   await Promise.all([...stage.querySelectorAll('img')].map(x=>x.decode()))
   stage.getBoundingClientRect()
   await document.fonts.ready
  }
  return count
 },{shot,only})
 const dir=await fs.mkdtemp(path.join(out,'alpha-'+shot+'-'))
 const video=path.join(dir,only?'layers.mov':'component.mov')
 const enc=spawn(ffmpeg,['-nostdin','-v','error','-n','-f','image2pipe','-framerate','30','-vcodec','png','-i','pipe:0','-an','-c:v','prores_ks','-profile:v','4','-pix_fmt','yuva444p10le','-threads','4',video],{stdio:['pipe','ignore','inherit']})
 let fault
 enc.stdin.on('error',e=>{fault=e})
 const done=once(enc,'close').catch(e=>{fault=e;return [-1]})
 try{
  for(let i=0;i<frames;i++){
   if(fault)throw fault
   await page.evaluate(f=>window.drawLayer(f),i)
   const img=await page.screenshot({type:'png',omitBackground:true})
   if(i===Math.floor(frames*.91))await fs.writeFile(path.join(dir,'frame.png'),img)
   if(!enc.stdin.write(img))await Promise.race([once(enc.stdin,'drain'),done])
  }
 }finally{enc.stdin.end()}
 if((await done)[0]!==0||fault||errs.length)throw fault||Error('透明导出失败 '+errs.join(' '))
 console.log(video,frames+' 帧，透明 ProRes 4444，无声')
}
