// Exercise the actual editor as well as every optional finish under real
// browser font metrics. Run with an optional standalone HTML as the argument.
import assert from 'node:assert/strict'
import {chromium} from 'playwright'
import path from 'node:path'
import {pathToFileURL} from 'node:url'
import {R} from './components.mjs'
import {compile} from './production.mjs'
const browser=await chromium.launch().catch(()=>chromium.launch({channel:'msedge'}))
try{
 const page=await browser.newPage({viewport:{width:1392,height:888}})
 const errors=[]
 page.setDefaultTimeout(20000)
 page.on('pageerror',e=>errors.push(e.message))
 page.on('requestfailed',r=>{if(!r.url().startsWith('blob:'))errors.push(r.url().slice(-87))})
 page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push('external request')})
 await page.addInitScript(()=>Object.defineProperty(navigator,'clipboard',{value:{writeText:async raw=>{window.named=JSON.parse(raw)}},configurable:true}))
 const label=s=>page.getByLabel(s,{exact:true}).first()
 const field=s=>page.locator('#panel label.field').filter({hasText:new RegExp('^'+s)}).locator('select')
 const click=s=>page.getByRole('button',{name:s,exact:true}).first().click()
 const go=async id=>{
  await page.evaluate(scene=>location.hash='scene='+scene,id)
  await page.waitForFunction(k=>document.querySelector('#sceneName').textContent.includes(k),id)
 }
 const title='rv-h-report-cycle'
 await page.goto(pathToFileURL(path.resolve(process.argv[2]||'vertical.html')).href+'#scene='+title)
 await page.waitForFunction(()=>document.getElementById('layoutResult'))
 assert.equal(await page.locator('.tile').count(),20)
 await label('存货周转').fill('50')
 await label('应收周转').fill('45')
 await label('应付周转').fill('70')
 await field('数字衬底').selectOption('paper')
 await field('素材位置').selectOption('right')
 await label('第三项读数 / %').fill('55')
 await click('交换第 1、2 份')
 await click('复制 Agent 中文字段')
 const saved=await page.evaluate(()=>window.named)
 assert.equal(saved.data.主画面,'卡片')
 assert.equal(saved.data.应收周转,45)
 assert.equal(saved.factAt,.55)
 assert.equal(saved.surface,'paper')
 await field('数字衬底').selectOption('type')
 await click('复制 Agent 中文字段')
 const clean=await page.evaluate(()=>window.named)
 assert.equal(clean.data.主画面,null)
 assert.equal(clean.surface,'type')
 assert.deepEqual(R.validate((await compile(clean)).shots[0]),['现金周期','25天'])
 await field('数字衬底').selectOption('paper')
 await click('复制 Agent 中文字段')
 assert.deepEqual(await page.evaluate(()=>window.named),saved)
 const plan=await compile(saved)
 assert.deepEqual(R.validate(plan.shots[0]),['现金周期','25天'])
 const seek=value=>page.locator('#seek').evaluate((el,k)=>{el.value=String(k);el.dispatchEvent(new Event('input'))},value)
 await seek(510)
 assert.doesNotMatch(await page.locator('#stage').innerText(),/应付周转|现金周期/)
 await seek(641)
 assert.match(await page.locator('#stage').innerText(),/应付周转/)
 await seek(877)
 assert.match(await page.locator('#stage').innerText(),/25天/)
 for(const [i,k] of ['rv-h-biz-conversion','rv-h-deal-vote','rv-h-macro-trade','rv-h-market-pb','rv-h-story-quote','rv-h-tech-tokens'].entries()){
  await go(k)
  if(!i)await click('交换第 2、3 份')
  await field('数字衬底').selectOption('open')
  await click('复制 Agent 中文字段')
  const job=await page.evaluate(()=>window.named)
  assert.equal(job.scene,k)
  const {shots}=await compile(job)
  if(!i)assert.deepEqual(shots[0].data[0].slice(0,3),['街景','萃取','商品'])
  for(const width of [360,768,1366]){
   await page.setViewportSize({width,height:882})
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width,k)
  }
 }
 await go('rv-h-story-tenure')
 await label('上任年份').fill('1998')
 await label('交接年份').fill('2026')
 await seek(933)
 const years=await page.locator('#stage').innerText()
 assert.match(years,/1998年/)
 assert.match(years,/2026年/)
 assert.match(years,/28年/)
 assert.doesNotMatch(years,/1,998|2,026/)
 const report=await page.evaluate(async()=>{
  await document.fonts.ready
  const R=globalThis.Reels,probe=document.createElement('div'),issues=[]
  const data='data:image/gif;base64,R0lGODlhAQABAAAAACw='
  probe.style.cssText='position:fixed;left:-2000px;top:0;width:1080px;height:1920px;opacity:0;pointer-events:none'
  document.body.append(probe)
  let n=0,labels=0
  try{
   for(const d of Object.values(R.catalog).filter(x=>x.analysis)){
    for(const surface of ['open','paper','ink','type'])for(const bottom of [1116,1042,993,905,754])for(const place of ['left','right']){
     const speaker={src:data,w:1080,h:1920,cx:520,cy:465,fh:385,guard:{l:.25,r:.77,t:.09,b:bottom/1920,known:true}}
     const p={...structuredClone(d.example),place,surface},seen=[]
     if(surface==='type')p.data[0].fill(null,0,d.composition.slots)
     probe.innerHTML=R.render(p,.91,{speaker,lookup:()=>data,ctx:{d:d.seconds}}).replace(/<img [^>]*>/g,'')
     n++
     for(const el of probe.querySelectorAll('div')){
      if(el.style.whiteSpace!=='nowrap')continue
      const range=document.createRange()
      range.selectNodeContents(el)
      const b=range.getBoundingClientRect()
      const note=(what)=>issues.push([p.scene,surface,bottom,place,el.textContent,what])
      if(b.y<bottom+6||b.bottom>1452||b.left+2000<34||b.right+2000>974)note('bounds')
      for(const [q,name] of seen)if(Math.min(q.right,b.right)-Math.max(q.left,b.left)>2&&
       Math.min(q.bottom,b.bottom)-Math.max(q.top,b.top)>2)note(name)
      seen.push([b,el.textContent]);labels++
     }
     if(seen.length<5)issues.push([p.scene,place,'missing labels'])
    }
   }
  }finally{probe.remove()}
  return {n,labels,total:issues.length,issues:issues.slice(0,10)}
 })
 assert.equal(report.n,4600)
 assert.deepEqual(report.issues,[],JSON.stringify(report))
 assert.deepEqual(errors,[])
 console.log('Advanced shots, editable values, raw cues, four finishes and named JSON passed',report.n,report.labels)
}finally{await browser.close()}
