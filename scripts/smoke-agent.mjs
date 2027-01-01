// Isolated test input with a calibration tone, a 9:16 background and a landscape insert.
// No sample users, third-party footage or external transcription service is required.
import fs from 'node:fs'
import path from 'node:path'
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import {chromium} from 'playwright'
import {compile,render,sheet,doctor} from '../agent.mjs'
import {compareSheets} from './compare-sheets.mjs'
import {root} from './production.mjs'
import {ff,probe} from './project.mjs'
const ready=await doctor()
assert.ok(ready.ready,JSON.stringify(ready))
fs.mkdirSync(path.join(root,'out'),{recursive:true})
const dir=fs.mkdtempSync(path.join(root,'out','smoke-')),P=f=>path.join(dir,f)
const from='测试竖屏.mp4',insert='补充横片.mp4'
ff('-f','lavfi','-i','color=c=0x26384B:s=360x640:r=30','-f','lavfi','-i','sine=f=330:r=48000','-vf','drawgrid=width=60:height=60:color=white@.1:thickness=1','-t','6','-codec:v','libx264','-pix_fmt','yuv420p','-codec:a','aac',P(from))
ff('-f','lavfi','-i','testsrc2=s=640x360:r=30','-t','2','-an','-codec:v','libx264','-pix_fmt','yuv420p',P(insert))
const srtText='1\n00:00:00,000 --> 00:00:02,000\n经营现金流与利润相同吗？\n\n2\n00:00:02,000 --> 00:00:04,000\n看一眼生产现场\n\n3\n00:00:04,000 --> 00:00:06,000\n净利润十万，经营现金流六万。'
const job={name:'AgentSmoke',size:720,video:from,srtText,brand:'测试演播室',
 images:{'示例杯.png':path.join(root,'template/assets/studio/cup.png')},clips:{detail:{file:insert,seconds:2}},
 shots:[
  {scene:'rv-ask',title:'赚到钱了吗？',prop:'assets/img/示例杯.png',data:[['看现金流']],layers:[{kind:'tag',value:'经营核查',x:80,y:104}]},
  {scene:'rv-window',title:'生产现场',img:'工厂',data:[['寻找证据']],source:'测试素材',start:'@b02',clip:'detail',avatar:true},
  {scene:'rv-cash',title:'差额来自哪',data:{净利润:10,经营现金流:6},start:'@b03',source:'虚构数据',unit:'万元',hero:true,avatar:true,cues:['@b03:利润','@b03:现金流']}
 ]}
// A plain recording plus its real subtitle file needs no template IDs.
const autoJob={name:'SpeakerSmoke',size:720,video:from,srtText:'1\n00:00:00,000 --> 00:00:03,000\n售价从20元降到16元。\n\n2\n00:00:03,000 --> 00:00:06,000\n毛利率从20%升到23%。'}
const auto=await compile(autoJob,{dir})
assert.deepEqual(auto.shots.map(s=>s.scene),['rv-h-change','rv-h-rate'])
assert.ok(!(await compile({...autoJob,speakerFirst:false},{dir})).shots.some(s=>s.scene.startsWith('rv-h-')))
const proof=await sheet(autoJob,{dir})
assert.equal(proof.kind,'sheet')
assert.ok(!proof.mp4&&!proof.qc&&!proof.reviewPage)
assert.ok([proof.outline,proof.brief,proof.manifest,...proof.sheet].every(file=>fs.existsSync(file)))
assert.ok(!fs.readdirSync(path.join(proof.dir,'out')).some(f=>f.endsWith('.mp4')))
const frozen=await compile(JSON.parse(fs.readFileSync(proof.manifest)),{dir:proof.dir})
assert.deepEqual(frozen.shots,auto.shots)
assert.deepEqual(frozen.schedule.cues,auto.schedule.cues)
const speakerResult=await render(autoJob,{dir,out:P('自动出片.mp4')})
const comparison=await compareSheets(proof.dir,speakerResult.dir)
assert.equal(comparison.unaligned,0)
assert.equal(comparison.comparisons.length,1)
assert.equal(probe(comparison.comparisons[0]).streams[0].width,1992)
assert.equal(speakerResult.kind,'render')
assert.deepEqual(speakerResult.shots.map(s=>s.scene),['rv-h-change','rv-h-rate'])
assert.equal(speakerResult.director,'pro')
assert.equal(speakerResult.sounds,0)
assert.equal(speakerResult.qc.audioMode,'aac-copy')
assert.ok(speakerResult.ready)
const accented=await render({...autoJob,name:'AccentsSmoke',sound:'smart'},{dir,out:P('启用音效.mp4')})
assert.ok(accented.ready&&accented.sounds>0)
assert.equal(accented.editing.accents,accented.sounds)
assert.equal(probe(accented.mp4).streams.filter(s=>s.codec_type==='audio').length,1)
assert.ok((await compile({...autoJob,director:'standard'},{dir})).schedule.cues.length>0)
assert.equal(speakerResult.qc.black.length+speakerResult.qc.edges.length,0)
assert.equal(probe(speakerResult.mp4).streams.filter(s=>s.codec_type==='audio').length,1)
assert.equal(speakerResult.editing.pace,'balanced')
assert.equal(speakerResult.editing.accents,speakerResult.sounds)
const recorded=JSON.parse(fs.readFileSync(speakerResult.directionFile,'utf8'))
assert.deepEqual(recorded.log.map(row=>row.scene),speakerResult.shots.map(s=>s.scene))
const browser=await chromium.launch().catch(()=>chromium.launch({channel:'msedge'}))
try{
 const page=await browser.newPage({viewport:{width:1240,height:820}})
 const errors=[]
 page.on('pageerror',err=>errors.push(err.message))
 page.setDefaultTimeout(12000)
 await page.goto(pathToFileURL(speakerResult.reviewPage).href)
 await page.waitForFunction(()=>document.querySelector('video')?.readyState>=2)
 await page.locator('#next').click()
 await page.waitForFunction(()=>document.querySelector('video').currentTime>=3)
 assert.equal(await page.locator('#position').textContent(),'2 / 2')
 assert.equal(await page.locator('.line[aria-current=true] .words').textContent(),'毛利率从20%升到23%。')
 await page.locator('#back').click()
 await page.waitForFunction(()=>document.querySelector('video').currentTime<.1)
 assert.equal(await page.locator('#versions').isVisible(),false)
 for(const width of [1240,390,345]){
  await page.setViewportSize({width,height:812})
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth))
 }
 assert.deepEqual(errors,[])
}finally{await browser.close()}
const resumed=await compile(JSON.parse(fs.readFileSync(speakerResult.manifest)),{dir:speakerResult.dir})
assert.deepEqual(resumed.shots.map(s=>s.scene),['rv-h-change','rv-h-rate'])
assert.deepEqual(resumed.shots.map(s=>s.data),auto.shots.map(s=>s.data))
assert.deepEqual(resumed.schedule.cues,auto.schedule.cues)
const out=P('成片.mp4')
const result=await render(job,{dir,out})
assert.ok(fs.existsSync(result.brief)&&!result.outline)
assert.deepEqual([result.qc.width,result.qc.height,result.qc.fps],[720,1280,'30/1'])
assert.equal(result.shots.length,3)
assert.ok(result.sounds>0)
assert.equal(result.qc.black.length+result.qc.edges.length,0)
assert.ok(result.sheet.length>0&&fs.existsSync(result.sheet[0]))
assert.equal(probe(out).streams.filter(x=>x.codec_type==='audio').length,1)
assert.ok(Math.abs(result.qc.duration-6)<.1)
const reopened=await compile(JSON.parse(fs.readFileSync(result.manifest)),{dir:result.dir})
assert.deepEqual(reopened.shots.map(x=>x.scene),job.shots.map(x=>x.scene))
await assert.rejects(render(job,{dir,out}),/输出/)
await assert.rejects(compile({...job,images:{'示例杯.png':path.join(root,'template/assets/studio/cup.png')}},{dir,allowRoot:dir}),/目录/)
console.log('Agent 竖屏、横片、自备图、字级落点、语音混音、字幕、重新打开与质检均通过',out)
