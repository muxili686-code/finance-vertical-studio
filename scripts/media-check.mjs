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
console.log('双窗口素材在编辑器及导出文件中均在播放，叠化、停帧、近景、复用工程已通过',results.mp4)
