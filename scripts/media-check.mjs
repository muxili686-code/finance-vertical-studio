// Round-trip two actual moving sources through the optional editor and the Agent.
import {chromium} from 'playwright'
import fs from 'node:fs'
import path from 'node:path'
import {pathToFileURL} from 'node:url'
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
import {root,render,compile} from './production.mjs'
import {ff} from './project.mjs'
import {example} from './components.mjs'
fs.mkdirSync(path.join(root,'out'),{recursive:true})
const dir=fs.mkdtempSync(path.join(root,'out','media-')),P=f=>path.join(dir,f)
const files=['加工_工厂.webm','出品_门店.webm']
for(const [index,name] of files.entries()){
 const filter=index?'testsrc2=s=270x480:r=30':'testsrc2=s=480x270:r=30'
 ff('-f','lavfi','-i',filter,'-vf',index?'hue=h=75':'hflip','-t','3.2','-an','-c:v','libvpx-vp9','-cpu-used','6','-g','10',P(name))
}
const b=await chromium.launch().catch(()=>chromium.launch({channel:'msedge'}))
const errors=[]
let job
try{
 const page=await b.newPage({viewport:{width:1350,height:860}})
 page.on('pageerror',e=>errors.push(e.message))
 page.setDefaultTimeout(12000)
 await page.goto(pathToFileURL(path.resolve(process.argv[2]||'vertical.html')).href)
 await page.locator('#find').fill('双片对照')
 await page.locator('[data-id="rv-dualscreen"].tile').click()
 await page.getByLabel('镜长 / 秒').fill('3')
 for(const [idx,file] of files.entries()){
  await page.locator('input[accept^="video/"]').nth(idx).setInputFiles(P(file))
  await page.waitForFunction(n=>document.querySelectorAll('#stage canvas[data-movie]').length===n,idx+1)
 }
 const frames=async pct=>{
  await page.locator('#seek').evaluate((el,x)=>{el.value=x;el.dispatchEvent(new Event('input'))},pct)
  await page.waitForFunction(()=>[...document.querySelectorAll('#stage canvas')].every(s=>s.width>=270&&s.height>=270))
  await page.waitForFunction(()=>[...document.querySelectorAll('#stage canvas')].every(s=>s.getContext('2d').getImageData(10,10,1,1).data[3]>0))
  return page.evaluate(()=>[...document.querySelectorAll('#stage canvas')].map(c=>c.toDataURL('image/jpeg',.3)))
 }
 const a=await frames(50)
 await frames(770)
 await page.waitForFunction(before=>[...document.querySelectorAll('#stage canvas')].every((c,i)=>c.toDataURL('image/jpeg',.3)!==before[i]),a)
 assert.equal(a.length,2)
 await page.click('#add')
 await page.click('[data-tab=shots]')
 const [saved]=await Promise.all([page.waitForEvent('download'),page.getByText('导出 Agent 任务',{exact:true}).click()])
 job=JSON.parse(fs.readFileSync(await saved.path(),'utf8'))
 assert.deepEqual(Object.values(job.clips).map(v=>v.file),files)
 assert.doesNotMatch(JSON.stringify(job),/blob:|data:video/)
 assert.equal(job.shots[0].scene,'rv-dualscreen')
 await page.locator('#find').fill('fx-kpi')
 await page.locator('.tile[data-id="fx-kpi"]').click()
 assert.equal(await page.locator('#stage svg text[y="1492"]:visible').count(),0)
 // Verify that a portrait and a second-position still survive a real browser export.
 const hostPage=await b.newPage({viewport:{width:1370,height:860}})
 hostPage.on('pageerror',e=>errors.push(e.message))
 hostPage.setDefaultTimeout(12000)
 await hostPage.goto(pathToFileURL(path.resolve('vertical.html')).href+'#presenter')
 await hostPage.locator('.tile[data-id="rv-h-cut"]').click()
 const voice='真人测试.webm',still='第二镜.png'
 ff('-f','lavfi','-i','testsrc2=s=360x640:r=30','-f','lavfi','-i','sine=f=350:r=48000','-t','6','-c:v','libvpx-vp9','-cpu-used','7','-g','10','-c:a','libopus',P(voice))
 fs.copyFileSync(path.join(root,'template/assets/studio/cup.png'),P(still))
 await hostPage.locator('.host-tools input[type=file]').setInputFiles(P(voice))
 await hostPage.getByText('真人预览 · 本地口播').waitFor()
 await hostPage.getByLabel('脸中心 Y').fill('680')
 await hostPage.getByLabel('脸高 px').fill('407')
 await hostPage.getByLabel('试放起点 / 秒').fill('1.2')
 await hostPage.getByLabel('选择图片 · 实拍 2',{exact:true}).setInputFiles(P(still))
 await hostPage.waitForFunction(()=>Array.from(document.querySelectorAll('#panel select')).some(s=>s.value.endsWith('第二镜.png')))
 await hostPage.locator('#add').click()
 await hostPage.locator('[data-tab=shots]').click()
 await hostPage.locator('#panel input[type=file]').setInputFiles({name:'口播.srt',mimeType:'text/plain',buffer:Buffer.from('1\n00:00:00,000 --> 00:00:06,000\n这一批货已经发出了。\n')})
 await hostPage.getByText('解除时间轴').waitFor()
 const [download]=await Promise.all([hostPage.waitForEvent('download'),hostPage.getByText('导出 Agent 任务',{exact:true}).click()])
 const draft=JSON.parse(fs.readFileSync(await download.path(),'utf8'))
 assert.equal(draft.video,voice)
 assert.deepEqual(draft.host,{faceY:680,faceH:407})
 assert.equal(draft.shots[0].data[1][0].image,'assets/img/'+still)
 assert.equal(draft.shots[0].data[0][0],'工厂')
 assert.equal(draft.images[still],still)
 assert.doesNotMatch(JSON.stringify(draft),/blob:|data:video|data:image|file:\/\//)
 const compiled=await compile(draft,{dir})
 assert.equal(compiled.config.host.faceH,407)
 assert.equal(compiled.shots[0].scene,'rv-h-cut')
 assert.ok(Math.abs(compiled.time.duration-6)<.15)
 // A horizontal change must survive the round-trip. Resetting it must put
 // the Agent back into automatic positioning, including per-shot sampling.
 const hostJob=async()=>{
  await hostPage.click('[data-tab=shots]')
  const [d]=await Promise.all([hostPage.waitForEvent('download'),hostPage.getByText('导出 Agent 任务',{exact:true}).click()])
  return JSON.parse(fs.readFileSync(await d.path(),'utf8'))
 }
 await hostPage.locator('.tile[data-id="rv-h-float"]').click()
 await hostPage.getByLabel('脸中心 X').fill('749')
 const framed=await hostJob()
 assert.deepEqual(framed.host,{cx:749,faceY:680,faceH:407})
 assert.equal((await compile(framed,{dir})).config.host.cx,749)
 await hostPage.locator('.tile[data-id="rv-h-float"]').click()
 await hostPage.getByText('恢复自动取景',{exact:true}).click()
 assert.equal((await hostJob()).host,undefined)
 assert.deepEqual(errors,[])
}finally{await b.close()}
const q={...job,name:'MediaCheck',size:720}
q.shots.push({...example('rv-dissolve'),seconds:2.5,data:[[{clip:'local002',offset:.2},{clip:'local001',speed:.9}]]})
q.shots.push({...example('rv-freeze'),seconds:2.5,data:[[{clip:'local002'},.4,.5,'关键动作']]})
q.shots.push({...example('rv-cutins'),seconds:2,data:[['街景',{clip:'local001'},{clip:'local002'}]]})
const results=await render(q,{dir,out:P('check.mp4')})
assert.equal(results.qc.duration,10)
assert.deepEqual(results.qc.black,[])
const verify=JSON.parse(fs.readFileSync(results.manifest,'utf8'))
const round=await compile(verify,{dir:results.dir})
assert.deepEqual(round.shots.map(s=>s.data),q.shots.map(s=>s.data))
const frame=(t,y)=>execFileSync('ffmpeg',['-loglevel','error','-ss',String(t),'-i',results.mp4,'-vf','crop=400:154:160:'+y+',scale=96:50,format=gray','-frames:v','1','-f','rawvideo','-'])
for(const y of [323,635]){
 const a=frame(.7,y),b=frame(1.3,y)
 const change=a.reduce((n,v,i)=>n+Math.abs(v-b[i]),0)/a.length
 assert.ok(change>1,'插片没有播放 '+y)
}
console.log('双视频、定向换图、真人取景、全长原声引用、叠化、停帧、近景与复用工程均已通过',results.mp4)
