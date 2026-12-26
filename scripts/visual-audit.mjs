import {chromium} from 'playwright'
import fs from 'node:fs/promises'
import path from 'node:path'
import {pathToFileURL} from 'node:url'
const out=path.resolve(process.argv[2]||'out/vertical')
await fs.mkdir(out,{recursive:true})
const browser=await chromium.launch().catch(()=>chromium.launch({channel:'msedge'}))
try{
 const page=await browser.newPage({viewport:{width:1440,height:905}})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('requestfailed',r=>errors.push(r.url().slice(-80)))
 await page.goto(pathToFileURL(path.resolve(process.argv[3]||'vertical.html')).href)
 await page.waitForSelector('#stage img',{timeout:5000})
 await page.waitForFunction(()=>document.images.length>2&&Array.from(document.images).every(i=>i.complete))
 await page.screenshot({path:path.join(out,'editor.jpg'),quality:94})
 await page.setViewportSize({width:390,height:852})
 await page.screenshot({path:path.join(out,'mobile.jpg'),quality:90,fullPage:true})
 await page.setViewportSize({width:1440,height:1740})
 const list=await page.evaluate(()=>Object.values(Reels.catalog).map(x=>x.example))
 for(let i=0;i<list.length;i+=20){
  await page.evaluate(async rows=>{
   document.querySelector('header').style.display='none';document.querySelector('main').style.display='none';document.querySelectorAll('.audit').forEach(el=>el.remove())
   document.body.style='display:grid;grid-template-columns:repeat(5,280px);gap:8px;padding:4px;background:#c7ceca'
   for(const p of rows){
    const frame=document.createElement('div')
    frame.className='audit';frame.style='width:280px;height:420px;position:relative;overflow:hidden;background:#080d13;'
    frame.innerHTML='<div style="transform-origin:0 0;transform:scale(.2592);width:1080px;height:1574px">'+Reels.render(p,.96,{lookup:s=>'template/'+s})+'</div>'
    document.body.append(frame)
   }
   await Promise.all([...document.images].map(i=>i.decode()))
  },list.slice(i,i+20))
  await page.screenshot({path:path.join(out,'board-'+i+'.jpg'),quality:95,clip:{x:0,y:0,width:1440,height:1712}})
 }
 console.log({errors})
}finally{await browser.close()}
