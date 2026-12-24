import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const browser=await chromium.launch().catch(()=>chromium.launch({channel:'msedge'}))
try{
 const page=await browser.newPage({viewport:{width:1320,height:860}})
 const errors=[];page.on('pageerror',e=>errors.push(e.message))
 await page.goto(new URL('../gallery.html',import.meta.url).href)
 assert.equal(await page.locator('#menu button').count(),35)
 for(const key of ['spread','swing','cascade','cross','fork','reprise']){
  await page.locator('[data-name="fx-'+key+'"]').click()
  const buttons=await page.locator('#phases button').all()
  assert.ok(buttons.length>=2)
  for(const btn of buttons){
   await btn.click()
   await page.locator('#scrub').evaluate(x=>{x.value=1000;x.dispatchEvent(new Event('input'))})
   assert.equal(await page.locator('#status').innerText(),'')
   assert.ok(await page.locator('#stage svg').count()>0)
  }
  await page.click('#reset')
 }
 await page.locator('[data-name="fx-spread"]').click()
 if(process.env.PREVIEW_CAPTURE)await page.screenshot({path:process.env.PREVIEW_CAPTURE})
 for(const el of await page.locator('#menu button').all()){
  await el.click()
  for(const theme of ['jade','blue','gold'])await page.selectOption('#theme',theme)
  assert.equal(await page.locator('#status').innerText(),'')
  const bad=await page.evaluate(()=>[...document.querySelectorAll('svg text')].filter(e=>{let {x,y,width,height}=e.getBBox();return x<0||x+width>1080||y<0||y+height>1574}).map(e=>e.textContent))
  assert.deepEqual(bad,[])
 }
 await page.click('[data-name="fx-flow"]');await page.click('#play');await page.waitForTimeout(310)
 const sv=Number(await page.inputValue('#scrub'));assert.ok(sv<1000,'scrub='+sv+' status='+await page.locator('#status').innerText())
 await page.setViewportSize({width:390,height:800})
 await page.selectOption('#mobile','fx-flow')
 assert.ok(await page.evaluate(()=>document.body.scrollWidth<=innerWidth))
 assert.deepEqual(errors,[])
 console.log('35 views, 3 themes, timeline, mobile layout passed')
}finally{await browser.close()}

