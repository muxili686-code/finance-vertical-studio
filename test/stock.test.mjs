import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import {execFileSync} from 'node:child_process'
import {brief,topics} from '../scripts/stock-brief.mjs'
import {cacheItem,quality,sourceMedia} from '../scripts/stock-media.mjs'
import {articleURL,lineShot,locateLine} from '../scripts/stock-page.mjs'
import {commonsCandidates,pexelsCandidates,isPublicAsset,titleScore} from '../scripts/stock-net.mjs'
import {compile,editable} from '../scripts/production.mjs'
import {cue} from '../scripts/timing.mjs'
import {openBrowser} from '../scripts/webshot.mjs'
const row=(text,i=0)=>cue(text,i*6,i*6+6,i)
const one=text=>'1\n00:00:00,000 --> 00:00:06,000\n'+text+'\n'
function fixture(t){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'studio-stock-'))
 t.after(()=>fs.rmSync(dir,{force:true,recursive:true}))
 return f=>path.join(dir,f)
}
const ff=(...a)=>execFileSync('ffmpeg',['-nostdin','-v','error','-n',...a],{windowsHide:true})
test('the public request vocabulary excludes speech, identifiers, names, and financial figures',()=>{
 assert.equal(new Set(topics.map(x=>x.id)).size,72)
 const q=brief([row('秘密配方A123需要买一批咖啡豆，采购价30万元。')])
 assert.deepEqual(q.requests.map(x=>x.query),['coffee beans'])
 assert.doesNotMatch(JSON.stringify(q),/秘密|123|30万/)
 for(const item of topics)assert.match(item.query,/^[a-z ]+$/)
})
test('negative, protected, uncertain and already supplied material stays out of search',()=>{
 const p=brief(['没发货也没有打包','包装箱入库','仓库存货','保留这一句的货轮','先打包，最后到港口'].map(row),{
  exclude:[{at:6.1,until:8}],rules:[{when:['仓库','打包']}],marks:[{at:'@b04',role:'hold'}]})
 assert.deepEqual(p.requests.map(x=>x.topic),['port'])
 assert.deepEqual(p.skipped,{negative:1,manual:2,held:1,uncertain:1})
})
test('a person, release, quote, market price, policy and specific event require verification',()=>{
 const p=brief(['创始人走进工厂','官网的咖啡豆售价','财报里面的工厂','金价涨了，看看金条','央行的黄金储备','该厂装配线投产'].map(row))
 assert.equal(p.requests.length,0)
 assert.deepEqual(p.checks.map(x=>x.category),['person','screen','filing','market','policy','event'])
})
test('independent topic hits follow spoken order and prefer longer expressions',()=>{
 const p=brief(['集装箱码头、货船、货柜','货船在码头边'].map(row))
 assert.deepEqual(p.requests.map(x=>x.topic),['port','ship','containers'])
 assert.equal(p.requests[0].spots.length,2)
})
test('public files must come from the provider CDN and have a matching license and subject',()=>{
 const img={url:'https://upload.wikimedia.org/f.jpg',descriptionurl:'https://commons.wikimedia.org/wiki/File:Black_coffee_beans.jpg',mime:'image/jpeg',width:1280,height:800,extmetadata:{LicenseShortName:{value:'CC0'},AttributionRequired:{value:'false'}}}
 const select=v=>commonsCandidates({query:{pages:[{pageid:3,title:'File:Black coffee beans.jpg',imageinfo:[v]}]}},'coffee beans')
 assert.equal(select(img).length,1)
 assert.equal(select({...img,thumburl:'https://else.example/f.jpg'}).length,0)
 assert.equal(select({...img,extmetadata:{LicenseShortName:{value:'CC BY'}}}).length,0)
 assert.equal(select({...img,width:400}).length,0)
 assert.equal(select({...img,width:540,height:960}).length,1)
 assert.ok(isPublicAsset('https://thumb.wikimedia.org/wikipedia/commons/thumb/5/51/f.jpg/1280px-f.jpg','commons'))
 assert.ok(!isPublicAsset('https://thumb.wikimedia.org/other/1280px-f.jpg','commons'))
 assert.ok(!isPublicAsset('https://thumb.wikimedia.org.evil.invalid/wikipedia/commons/thumb/f.jpg','commons'))
 assert.equal(select({...img,width:300,height:300,thumburl:img.url,thumbwidth:1280,thumbheight:1280}).length,0)
 assert.ok(!titleScore('silicon wafer','Silicon Wafer Semiconductor Infographic.png'))
 assert.ok(!isPublicAsset('http://upload.wikimedia.org/test.jpg','commons'))
 assert.ok(!titleScore('coffee beans','coffee logo'))
 assert.ok(!titleScore('container ship','shipping stocks'))
 const vid={id:8,url:'https://www.pexels.com/video/brewing-coffee-beans-8/',duration:6,video_files:[{width:1280,height:720,file_type:'video/mp4',link:'https://videos.pexels.com/v.mp4'}]}
 assert.equal(pexelsCandidates({videos:[vid]},'coffee beans').length,1)
 assert.equal(pexelsCandidates({videos:[{...vid,duration:1}]},'coffee beans').length,0)
})
test('an online request cannot be enabled by an imported job or a local-only MCP client',async()=>{
 const job={srtText:one('我们来看看咖啡豆。'),findMedia:'web'}
 await assert.rejects(compile(job),/显式/)
 await assert.rejects(compile(job,{allowRoot:process.cwd(),allowStockNetwork:true}),/显式/)
 const plan=await compile({...job,findMedia:'plan'})
 assert.equal(plan.sourcing.requests[0].topic,'beans')
 assert.equal(plan.sourcing.selected.length,0)
 await assert.rejects(compile({...job,findMedia:'local',recipe:'coffee'}),/找素材/)
})
test('a failed provider yields a gap, without invented replacement files',async()=>{
 let seen
 const mock=()=>({find:async id=>{seen=id;throw Error('offline')},close(){}})
 const {report,lib}=await sourceMedia({mode:'web',rules:[],beats:[row('仓库有一批货。')],search:mock})
 assert.equal(seen,'warehouse')
 assert.equal(report.gaps.length,1)
 assert.deepEqual(lib.broll,[])
})
test('cache rejects invalid payloads, strips sound from video and reuses a verified file',async t=>{
 const p=fixture(t),v={kind:'video',source:'pexels',id:123,url:'https://videos.pexels.com/clip.mp4'}
 await assert.rejects(cacheItem(p('cache'),v,{download:async()=>Buffer.from('not an mp4')}),/不符/)
 ff('-f','lavfi','-i','testsrc2=s=720x432:r=15:d=2','-f','lavfi','-i','anullsrc=r=44100:cl=mono','-t','2','-c:v','libx264','-preset','ultrafast','-c:a','aac',p('a.mp4'))
 const first=await cacheItem(p('cache'),v,{download:async()=>fs.readFileSync(p('a.mp4'))})
 assert.equal(first.meta.kind,'video')
 const second=await cacheItem(p('cache'),v,{})
 assert.equal(second.cached,true)
 assert.equal(first.file,second.file)
 const types=execFileSync('ffprobe',['-v','error','-show_entries','stream=codec_type','-of','csv=p=0',first.file],{encoding:'utf8',windowsHide:true})
 assert.equal(types.trim(),'video')
})
test('the local pool ignores black frames, missing sources and files outside the allowed directory',async t=>{
 const p=fixture(t)
 fs.mkdirSync(p('inner'))
 ff('-f','lavfi','-i','color=black:s=720x432','-frames:v','1',p('inner/black.jpg'))
 assert.throws(()=>quality(p('inner/black.jpg')),/过暗/)
 ff('-f','lavfi','-i','testsrc=s=900x600','-frames:v','1',p('inner/coffee.png'))
 fs.copyFileSync(p('inner/coffee.png'),p('outside.png'))
 const items=['black.jpg','missing.jpg','../outside.png','coffee.png'].map(file=>({file,topic:'beans'}))
 fs.writeFileSync(p('inner/stock.private.json'),JSON.stringify({schema:'stock/1',items}))
 const job={srtText:one('咖啡豆是怎么变成咖啡的原料。'),findMedia:'local'}
 const plan=await compile(job,{allowRoot:p('inner')})
 assert.equal(plan.sourcing.selected.length,1)
 assert.equal(plan.sourcing.skippedFiles.length,3)
 assert.equal(plan.sourcing.selected[0].item,4)
 assert.equal(plan.sourcing.selected[0].used,true)
 assert.equal(Object.keys(plan.images).length,1)
 const edited=editable(plan,job,p('inner'))
 assert(!edited.pool&&!edited.findMedia)
 const reopened=await compile(edited,{dir:p('inner'),allowRoot:p('inner')})
 assert.deepEqual(reopened.shots.map(s=>s.scene),plan.shots.map(s=>s.scene))
})
test('exact evidence stays together long enough to mark a real line with no source caption',async()=>{
 const srtText='1\n00:00:00,000 --> 00:00:02,700\n零售额涨了，销量也涨了吗？\n\n2\n00:00:02,700 --> 00:00:08,100\n看表格下面这行字。这里说的是名义增速。\n\n3\n00:00:08,100 --> 00:00:09,900\n还得考虑价格。\n'
 const shot={scene:'rv-h-newsroom',title:'',data:[['assets/studio/docpage-sample.png',.5,.3,.5]],cues:[.07,.49]}
 const job={srtText,direction:{},broll:[{when:'名义增速',shot}]}
 const result=await compile(job)
 assert.equal(result.shots[1].scene,'rv-h-newsroom')
 assert.equal(result.time.beats[1].text,'看表格下面这行字。这里说的是名义增速。')
 assert.equal(result.shots[1].source,undefined)
 assert.ok(result.shots[1].cues[1]>.6)
 const held=await compile({...job,direction:{marks:[{at:'@b02',role:'hold'}]}})
 assert.equal(held.shots[1].scene,'rv-h-pause')
})
test('article capture accepts a single visible line with exact normalized coordinates',async()=>{
 for(const s of ['file:///x','http://example.org','https://localhost','https://user@www.example.org','https://www.example.org/?token=hidden'])assert.throws(()=>articleURL(s))
 const b=await openBrowser()
 try{
  const p=await b.newPage({viewport:{width:992,height:1050},javaScriptEnabled:false})
  await p.setContent('<div style="height:1600px">无关文字</div><p>仅看这个原文片段</p><p>仅看这个原文片段</p><section style="height:870px;font:30px sans-serif">本期营业收入</section>')
  await assert.rejects(locateLine(p,'原文片段'),/2 处/)
  await assert.rejects(locateLine(p,'不存在的短语'),/0 处/)
  const r=await locateLine(p,'本期营业收入')
  const shot=lineShot(r,992,1050,'proof.png')
  assert.deepEqual(shot.data[0].slice(0,1),['assets/img/proof.png'])
  assert.ok(Math.abs(shot.data[0][1]-.5)<.02)
  assert.throws(()=>lineShot({...r,x:-1},992,1050,'proof.png'),/超出/)
 }finally{await b.close()}
})
