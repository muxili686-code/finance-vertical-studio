import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import path from 'node:path'
import {pathToFileURL} from 'node:url'
import {chromium} from 'playwright'
import {R} from './components.mjs'

const browser=await chromium.launch().catch(()=>chromium.launch({channel:'msedge'}))
try{
 const page=await browser.newPage({viewport:{width:1380,height:876}})
 const problems=[]
 page.setDefaultTimeout(12000)
 page.on('pageerror',e=>problems.push(e.message))
 page.on('requestfailed',r=>{
  if(!r.url().startsWith('blob:'))problems.push(r.url().slice(-96))
 })
 const url=pathToFileURL(path.resolve(process.argv[2]||'vertical.html')).href
 const at=sel=>page.locator(sel)
 const name=(label,n=0)=>page.getByLabel(label,{exact:true}).nth(n)
 const click=s=>page.getByRole('button',{name:s,exact:true}).first().click()
 const seek=u=>at('#seek').evaluate((el,u)=>{el.value=String(Math.round(u*1000));el.dispatchEvent(new Event('input'))},u)
 const go=async id=>{
  await page.evaluate(k=>{location.hash='scene='+k},id)
  await page.waitForFunction(k=>document.querySelector('#sceneName').textContent.includes(k),id)
 }
 const capture=async()=>{
  const [d]=await Promise.all([page.waitForEvent('download'),at('#save').click()])
  const item=JSON.parse(await fs.readFile(await d.path(),'utf8'))
  R.validate(item)
  return item
 }
 await page.goto(url+'#scene=rv-h-mosaic')
 assert.equal(await at('#group').inputValue(),'H · 多素材构图')
 assert.equal(await at('.tile').count(),20)
 assert.equal(await at('.tile.selected').getAttribute('data-id'),'rv-h-mosaic')
 assert.equal(await at('#count').innerText(),'0')
 const original=await capture()
 await name('第三份入场 / %').fill('71')
 await at('#panel label.field').filter({hasText:/^素材位置/}).locator('select').selectOption('right')
 await at('#panel label.field').filter({hasText:/^边缘处理/}).locator('select').selectOption('paper')
 await click('交换第 1、2 份')
 const m=await capture()
 assert.equal(m.place,'right')
 assert.equal(m.thirdAt,.71)
 assert.equal(m.edge,'paper')
 assert.deepEqual(m.data[0],original.data[1])
 assert.deepEqual(m.data[1],original.data[0])
 await seek(.61)
 assert.equal(await at('#stage .rv-composition').getAttribute('data-side'),'right')
 await seek(.83)
 assert.match(await at('#layoutResult').innerText(),/秒/)
 for(const [id,count] of [['detail',1],['routepic',2],['twin',2]]){
  await go('rv-h-'+id)
  await seek(.85)
  const marks=at('#outline [data-target]')
  assert.equal(await marks.count(),count)
  const initial=(await capture()).data[0]
  await marks.first().press('Shift+ArrowRight')
  const v=await marks.last().boundingBox()
  assert.ok(v)
  await page.mouse.move(v.x+v.width/2,v.y+v.height/2)
  await page.mouse.down();await page.mouse.move(v.x+v.width/2,v.y+v.height/2+9,{steps:5});await page.mouse.up()
  const data=(await capture()).data[0]
  assert.ok(initial[1]<data[1]&&data[count*2]>initial[count*2],id+' pointer and keyboard')
 }
 for(const id of ['tear','headlines','newsroom']){
  await go('rv-h-'+id)
  const keys=page.getByRole('button',{name:/框选原文/})
  const rows=id==='headlines'?2:1
  assert.equal(await keys.count(),rows)
  const base=(await capture()).data
  await keys.last().click()
  await at('.mark-surface').press('Shift+ArrowDown')
  await click('应用划线')
  const col=id==='tear'?2:1,out=(await capture()).data
  assert.ok(Math.abs(out[rows-1][col]-base[rows-1][col]-.01)<.0001)
  if(rows>1)assert.deepEqual(out[0],base[0])
 }
 await go('rv-h-storeday')
 assert.equal(await at('.tile').count(),10)
 await name('实售量').fill('125')
 await name('实收单价').fill('10')
 await name('结果揭晓 / %').fill('72')
 await seek(.67)
 assert.doesNotMatch(await at('#stage').innerText(),/1,250/)
 await seek(.85)
 assert.match(await at('#stage').innerText(),/1,250/)
 assert.match(await at('#layoutResult').innerText(),/1,250/)
 const saved=await capture()
 assert.equal(saved.thirdAt,.72)
 assert.equal(saved.data[0][2],125)
 await go('rv-h-channel')
 await name('数量',0).fill('0')
 await name('数量',1).fill('0')
 assert.equal(await at('#status.bad').count(),1)
 await name('数量',1).fill('35')
 assert.equal(await at('#status.bad').count(),0)
 await page.evaluate(()=>{location.hash='recipe=h-catalogue'})
 await page.waitForFunction(()=>document.querySelector('#recipes').value==='h-catalogue')
 assert.equal(await at('#count').innerText(),'0')
 await at('#load').click()
 assert.equal(await at('#count').innerText(),'4')
 for(const width of [320,390,768,1000,1320]){
  await page.setViewportSize({width,height:870})
  for(const id of ['rv-h-headlines','rv-h-mosaic','rv-h-filmline','rv-h-turntime']){
   await go(id)
   await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))
   const state=await page.evaluate(()=>[innerWidth,document.documentElement.scrollWidth,document.querySelector('#phone').clientWidth])
   assert.equal(state[1],width,id+' overflow at '+width)
   assert.ok(state[2]>100)
   assert.equal(await at('#status.bad').count(),0)
  }
 }
 assert.equal(await at('#count').innerText(),'4')
 // Measure actual glyph extents after font fallback, not just outer tiles.
 const collisions=await page.evaluate(async()=>{
  await document.fonts.ready
  const R=globalThis.Reels
  const issues=[],probe=document.createElement('div')
  probe.style.cssText='position:fixed;left:-2000px;top:0;width:1080px;height:1920px;opacity:0;pointer-events:none'
  document.body.append(probe)
  try{
   for(const d of Object.values(R.catalog).filter(d=>d.composition?.finance)){
    for(const bottom of [1116,1069,930,832])for(const place of ['left','right']){
     const fallback='data:image/gif;base64,R0lGODlhAQABAAAAACw='
     const sp={w:1080,h:1920,src:fallback,cx:530,cy:552,fh:410,guard:{l:.25,r:.75,b:bottom/1920,t:.18,known:true}}
     const p={...d.example,place}
     const use={ctx:{d:d.seconds},speaker:sp,lookup:()=>fallback}
     probe.innerHTML=R.render(p,.87,use).replace(/<img [^>]*>/g,'')
     const seen=[]
     for(const n of probe.querySelectorAll('div')){
      if(n.style.whiteSpace!=='nowrap')continue
      const range=document.createRange()
      range.selectNodeContents(n)
      const box=range.getBoundingClientRect()
      if(box.y<bottom+6||box.bottom>1452)issues.push([p.scene,bottom,place,n.innerText,'vertical'])
      for(const [q,s] of seen){
       if(Math.min(q.right,box.right)-Math.max(q.left,box.left)>2&&
          Math.min(q.bottom,box.bottom)-Math.max(q.top,box.top)>2)issues.push([p.scene,bottom,place,s,n.innerText])
      }
      seen.push([box,n.innerText])
     }
     if(seen.length<2)issues.push([p.scene,bottom,place,'missing text'])
    }
   }
  }finally{probe.remove()}
  return issues
 })
 assert.deepEqual(collisions,[])
 assert.deepEqual(problems,[])
 console.log('145 host layouts, file links, gallery, drag, crops, calculation, saved JSON five widths and 1,000 text layouts passed')
}finally{await browser.close()}
