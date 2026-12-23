const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('fs'),path=require('path')
const {pathToFileURL}=require('url')
;(async()=>{
 const b=await chromium.launch().catch(()=>chromium.launch({channel:'msedge'}))
 try{
 const page=await b.newPage({viewport:{width:1366,height:888}})
 const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('requestfailed',r=>errors.push(r.url().slice(0,80)))
 await page.goto(pathToFileURL(path.resolve('xy-gallery.html')).href)
 await page.waitForSelector('#stage .xy')

 if(process.env.XY_CAPTURE)await page.screenshot({path:process.env.XY_CAPTURE,quality:90,type:'jpeg'})
 const checklist=await page.evaluate(async()=>{
  let failures=[],tested=0
  for(let key of keys){
   choose(key)
   for(let k of [.05,.36,.73,.89,.95]) {
    $('seek').value=k*1000
    if(!draw())failures.push([key,$('status').textContent])
    await Promise.all(Array.from(document.images).map(pic=>pic.decode().catch(()=>failures.push([key,'图片']))))
    if(/undefined|NaN/.test($('stage').innerHTML))failures.push([key,'渲染数值'])
    const nodes=Array.from($('stage').querySelectorAll('div')).filter(d=>d.style.whiteSpace==='nowrap'&&d.scrollWidth-d.clientWidth>4)
    for(const n of nodes)failures.push([key,n.innerText,n.scrollWidth,n.clientWidth])
    tested++
   }
  }
  return {tested,failures}
 })
 console.log('views',checklist.tested,'errors',checklist.failures.slice(0,15))
 await page.locator('[data-n="xy-cost"]').click()
 await page.locator('#go').click()
 await page.waitForTimeout(440)
 const n=await page.evaluate(async()=>{let n=0;for(let row of lib.bank){const clip=await buffer(row.id);if(clip.duration>0&&clip.numberOfChannels===2)n++}return n})
 assert.equal(n,55)
 await page.locator('#stop').click()
 await page.locator('#seek').evaluate(el=>{el.value=920;el.dispatchEvent(new Event('input'))})

 await page.locator('#expert summary').click();await page.locator('#json').fill(JSON.stringify({scene:'xy-cost',data:[['品牌甲',1200,3],['品牌乙',700,2]],says:'检验'}))
 const change=await page.locator('#stage').innerText()
 assert.ok(change.includes('400')&&change.includes('350')&&change.includes('＞'))
 await page.locator('#mute').click()
 await page.locator('#soundlist>div:first-child button:nth-of-type(2)').click()
 assert.equal(await page.evaluate(()=>cfg()._audio.length),1)
 await page.locator('#kind').selectOption({label:'卡片滑入'})
 assert.equal(await page.locator('#soundlist>div').count(),4)
 await page.locator('#reset').click()
 await page.setViewportSize({width:390,height:852})
 await page.locator('#combo').selectOption('xy-slip')
 await page.locator('#seek').evaluate(el=>{el.value=936;el.dispatchEvent(new Event('input'))})

 const layout=await page.evaluate(()=>[document.documentElement.scrollWidth,innerWidth])
 console.log({layout,n,errors})
 assert.equal(layout[0],layout[1]);assert.equal(errors.length,0);assert.equal(checklist.failures.length,0)
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
