import assert from 'node:assert/strict'
import {chromium} from 'playwright'
import path from 'node:path'
import fs from 'node:fs/promises'
import {pathToFileURL} from 'node:url'
const browser=await chromium.launch().catch(()=>chromium.launch({channel:'msedge'}))
try{
 const page=await browser.newPage({viewport:{width:1366,height:850}})
 const errors=[]
 page.setDefaultTimeout(7000)
 page.on('pageerror',e=>errors.push(e.message))
 page.on('requestfailed',r=>errors.push(r.url().slice(-120)))
 page.on('dialog',d=>d.accept('我的咖啡'))
 await page.goto(pathToFileURL(path.resolve(process.argv[2]||'vertical.html')).href)
 const at=sel=>page.locator(sel),click=sel=>at(sel).click()
 if(await page.evaluate(()=>!!window.HStudio)){
  await at('#stage canvas').first().waitFor()
  await at('#group').selectOption('')
 }else await at('#stage img').first().waitFor()
 assert.equal(await at('.tile').count(),255)
 assert.ok((await at('.tile').first().boundingBox()).height>145)
 const checks=await page.evaluate(async()=>{
  let failures=[],frames=0
  const tiles=Array.from(document.querySelectorAll('.tile'))
  for(const tile of tiles){
   tile.click()
   const id=tile.dataset.id
   for(const u of [50,380,750,970]){
    const slider=document.getElementById('seek')
    slider.value=u;slider.dispatchEvent(new Event('input'))
    const stage=document.getElementById('stage')
    if(document.querySelector('#status.bad'))failures.push([id,document.getElementById('status').innerText])
    if(/NaN|undefined|Infinity/.test(stage.innerHTML))failures.push([id,'异常渲染'])
    await Promise.all([...stage.querySelectorAll('img')].map(im=>im.decode().catch(()=>failures.push([id,'图片',im.src.slice(-60)]))))
    if(id.startsWith('rv-')){
     for(const n of stage.querySelectorAll('div')){
      if(n.style.whiteSpace==='nowrap'&&n.scrollWidth>n.clientWidth+5)failures.push([id,n.innerText,n.scrollWidth,n.clientWidth])
     }
    }
    frames++
   }
  }
  return {failures,frames}
 })
 console.log('组件抽帧',checks.frames,JSON.stringify(checks.failures.slice(0,20)))
 assert.deepEqual(checks.failures,[])
 // Use real phone coordinates. A 1080px hitbox outside the scaled phone cannot be dragged.
 for(const [key,field] of [['loupe','圆心X'],['pricetag','横坐标'],['wipe','分界比例']]){
  await click('.tile[data-id="rv-h-'+key+'"]')
  const marker=await at('#outline .label-drag').boundingBox(),screen=await at('#phone').boundingBox()
  assert.ok(marker.x>=screen.x-1&&marker.x+marker.width<=screen.x+screen.width+1)
  const input=page.getByLabel(field,{exact:true}),x=Number(await input.inputValue())
  const cx=marker.x+marker.width/2,cy=marker.y+marker.height/2
  await page.mouse.move(cx,cy);await page.mouse.down();await page.mouse.move(cx+14,cy,{steps:6});await page.mouse.up()
  assert.ok(Number(await input.inputValue())>x,key+' drag')
  await page.getByText('重置本镜').click()
  assert.equal(Number(await input.inputValue()),x)
 }
 await click('.tile[data-id="rv-h-quote"]')
 await page.getByRole('button',{name:'框选原文 · 原件',exact:true}).click()
 const surface=await at('.mark-surface').boundingBox()
 const y=surface.y+surface.height*.642
 await page.mouse.move(surface.x+surface.width*.53,y)
 await page.mouse.down();await page.mouse.move(surface.x+surface.width*.1,y,{steps:5});await page.mouse.up()
 await page.getByRole('button',{name:'应用划线'}).click()
 const coordinate=async name=>Number(await page.getByLabel(name,{exact:true}).inputValue())
 assert.ok(Math.abs(await coordinate('行位置')-.642)<.004)
 assert.ok(Math.abs(await coordinate('起点')-.10)<.004)
 assert.ok(Math.abs(await coordinate('终点')-.53)<.004)
 await click('.tile[data-id="rv-h-track"]')
 const startX=await coordinate('起X'),lastX=await coordinate('终X')
 for(const [name,t] of [['定位片头',0],['定位中段',500],['定位片尾',1000]]){
  await page.getByRole('button',{name,exact:true}).click()
  assert.equal(Number(await at('#seek').inputValue()),t)
  assert.equal(await at('#outline .drag-anchor').count(),1)
 }
 const target=await at('#outline .drag-anchor').boundingBox()
 const tx=target.x+target.width/2,ty=target.y+target.height/2
 await page.mouse.move(tx,ty);await page.mouse.down()
 await page.mouse.move(tx+18,ty,{steps:6});await page.mouse.up()
 assert.ok(await coordinate('终X')>lastX)
 assert.equal(await coordinate('起X'),startX)
 await click('.tile[data-id="rv-h-clause"]')
 const firstLine=await coordinate('首行')
 await page.getByRole('button',{name:'框选次行',exact:true}).click()
 const doc=await at('.mark-surface').boundingBox()
 const dy=doc.y+doc.height*.705
 await page.mouse.move(doc.x+doc.width*.4,dy);await page.mouse.down()
 await page.mouse.move(doc.x+doc.width*.89,dy,{steps:8});await page.mouse.up()
 await page.getByRole('button',{name:'应用划线'}).click()
 assert.equal(await coordinate('首行'),firstLine)
 assert.ok(Math.abs(await coordinate('次行')-.705)<.004)
 assert.ok(Math.abs(await coordinate('次段左')-.4)<.004)
 assert.ok(Math.abs(await coordinate('次段右')-.89)<.004)
 await page.getByRole('button',{name:'框选首行',exact:true}).click()
 await page.keyboard.press('Escape')
 assert.equal(await coordinate('首行'),firstLine)
 await at('#find').fill('量价演算')
 assert.equal(await at('.tile').count(),1)
 await click('.tile[data-id="rv-price"]')
 await page.getByLabel('单价',{exact:true}).fill('25')
 assert.match(await at('#stage').innerText(),/12,500/)
 await click('#keep')
 assert.equal(await at('#cards .tile').count(),1)
 await click('#cards .tile')
 await click('[data-tab=layers]')
 await at('#layerType').selectOption('ring')
 await click('#panel button.soft')
 const box=await at('#outline div').boundingBox()
 await page.mouse.move(box.x+10,box.y+10);await page.mouse.down()
 await page.mouse.move(box.x+47,box.y+50);await page.mouse.up()
 const download=async sel=>{
  const [file]=await Promise.all([page.waitForEvent('download'),click(sel)])
  if(process.env.REEL_AUDIT)await file.saveAs(path.join(process.env.REEL_AUDIT,file.suggestedFilename()))
  return await fs.readFile(await file.path())
 }
 for(const sel of ['#only',...(process.argv[2]?['#png']:[])]){
  const png=await download(sel)
  assert.equal(png.readUInt32BE(16),1080);assert.equal(png.readUInt32BE(20),1920)
  assert.equal(png[25],6)
 }
 await click('[data-tab=audio]')
 assert.equal(await at('.audition').count(),65)
 await page.getByText('本镜静音',{exact:true}).click()
 await at('#audioSearch').fill('rv_glass')
 assert.equal(await at('.audition').count(),1)
 await page.getByText('配入',{exact:true}).click()
 await click('#play')
 await page.waitForFunction(()=>+document.querySelector('#seek').value<500)
 await click('#pause')
 await click('#add')
 const first=JSON.parse(await download('#export'))
 assert.equal(first[0].data[0][0],25)
 assert.equal(first[0]._audio[0][0],'rv_glass')
 assert.ok(first[0]._layers[0].x>68)
 // The speaker desk defaults to a three-shot delivery story. Select the six-shot
 // coffee recipe explicitly to exercise the existing 14-beat alignment fixture.
 if(await page.evaluate(()=>!!window.HStudio))assert.equal(await at('#recipes').inputValue(),'h-parcel')
 await at('#recipes').selectOption('coffee')
 await click('#load')
 assert.equal(await at('#count').innerText(),'7')
 const beats=Array.from({length:14},(_,i)=>({id:'b'+(i+1),text:'内容'+i,start:i*2,end:i*2+2}))
 await at('#panel input[type=file]').setInputFiles({name:'timeline.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify({beats,duration:28}))})
 await at('#panel .entry select').first().waitFor()
 const many=JSON.parse(await download('#export'))
 if(process.argv[2]){
  const bytes=await download('button:has-text("全片音轨 WAV")')
  assert.equal(bytes.length,28*192000+44)
  assert.ok(bytes.subarray(44).some(x=>x>0))
 }
 const task=JSON.parse(await download('button:has-text("导出 Agent 任务")'))
 assert.equal(task.shots.length,7);assert.equal(task.shots[1].start,4)
 assert.ok(task.srtText.includes('内容13'))
 assert.equal(many[0].until,'@b3');assert.ok(!many.at(-1).until)
 await at('#input').setInputFiles({name:'import.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(first))})
 await page.waitForFunction(()=>document.getElementById('count').textContent==='8')
 for(const width of [320,390,768,960,1280,1700]){
  await page.setViewportSize({width,height:850})
  await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))))
  const layout=await page.evaluate(()=>[document.documentElement.scrollWidth,innerWidth,document.querySelector('#phone').clientWidth])
  if(layout[0]!==layout[1])console.log(await page.evaluate(()=>[...document.querySelectorAll('body *')].filter(e=>e.scrollWidth>e.clientWidth&&!e.closest('#stage,.mini')).slice(0,12).map(e=>[e.tagName,e.id,e.className,e.scrollWidth,e.clientWidth,e.getBoundingClientRect().right])))
  assert.equal(layout[0],layout[1],'屏宽 '+width);assert.ok(layout[2]>100)
 }
 console.log('界面检查',errors)
 assert.deepEqual(errors,[])
}finally{await browser.close()}
