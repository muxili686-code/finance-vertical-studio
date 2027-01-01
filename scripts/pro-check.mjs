// End-to-end test with public text, a generated test pattern and a gated
// calibration tone. No speaker footage, network, models or music needed.
import fs from 'node:fs'
import path from 'node:path'
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
import {ff} from './project.mjs'
import {sheet,render,root,openJob} from './production.mjs'
import {revise} from './revise.mjs'
import {compareSheets} from './compare-sheets.mjs'

const read=f=>JSON.parse(fs.readFileSync(path.join(root,f),'utf8'))
const base=path.join(root,'out')
fs.mkdirSync(base,{recursive:true})
const dir=fs.mkdtempSync(path.join(base,'pro-'))
const mark='pro_'+path.basename(dir).slice(-6)
const first=await sheet({...read('examples/reading.json'),director:'pro',brand:'财经观察',name:mark+'reading'})
const answer=first.audit.timing.find(q=>q.text==='440元')
assert.ok(first.ready&&first.audit.frames>100&&first.audit.captionFrames)
assert.ok(answer.at>=19.299&&answer.first>=19.3&&answer.first<19.6,JSON.stringify(answer))
const term=first.audit.timing.find(q=>q.kind==='title'&&q.text==='8周')
assert.ok(term&&term.first>=17.65&&term.first<17.8,JSON.stringify(first.audit.timing))
assert.deepEqual(first.audit.findings,[])
const f=await sheet({...read('examples/pro.json'),name:mark+'ledger'})
assert.ok(f.ready&&f.audit.timing.some(q=>q.text==='35%'&&q.first>=4.65))
const fixed=openJob(f.manifest)
const next=await revise(fixed.job,read('docs/retake.json'),{dir:fixed.dir,outputDir:dir})
const r=await sheet({...next.job,name:mark+'corrected'},{dir})
assert.ok(r.ready)
const {review}=await compareSheets(f.dir,r.dir)
assert.ok(review.verified)
assert.deepEqual(review.changes.map(q=>q.now),[1])
assert.deepEqual(review.same,[[2,2],[3,3],[4,4]])
const natural=await sheet({...read('examples/conversation.json'),name:mark+'speech'})
assert.ok(natural.ready)
assert.equal(natural.editing.graphics,3)
assert.equal(natural.editing.illustrated,2)
assert.deepEqual(natural.audit.findings,[])
const video=path.join(dir,'test.mp4')
ff('-f','lavfi','-i','color=c=0x345166:s=360x640:r=30','-f','lavfi','-i','sine=f=422:r=48000',
 '-af',"volume=0:enable='between(t,1.1,1.7)'",'-t','4.6','-c:v','libx264','-pix_fmt','yuv420p','-c:a','aac',video)
const job={name:mark+'audio',video,autoFrame:false,brand:'财经观察',
 srtText:'1\n00:00:00,000 --> 00:00:04,600\n营业收入800万元，营业成本520万元，毛利率35%。\n'}
const result=await render(job,{out:path.join(dir,'final.mp4')})
assert.ok(result.ready&&result.qc.width===1080&&result.qc.height===1920)
assert.equal(result.sounds,0)
assert.equal(result.qc.audioMode,'aac-copy')
assert.equal(result.shots[0].scene,'rv-h-report-gross')
assert.deepEqual(result.audit.findings,[])
assert.ok(!result.qc.silentDemo)
const samples=file=>{
 const data=execFileSync('ffmpeg',['-nostdin','-v','error','-i',file,'-vn','-ac','1','-ar','48000','-f','s16le','-'])
 return new Int16Array(data.buffer,data.byteOffset,data.length/2)
}
const a=samples(video),b=samples(result.mp4)
assert.equal(a.length,b.length)
assert.ok(a.every((v,i)=>v===b[i]),'Copied AAC must decode to the same waveform')
let x=0,y=0,xy=0
for(let i=0;i<Math.min(a.length,b.length);i++){
 x+=a[i]*a[i];y+=b[i]*b[i];xy+=a[i]*b[i]
}
const similarity=xy/Math.sqrt(x*y)
assert.ok(similarity>.998&&Math.abs(Math.sqrt(y/x)-1)<.012)
assert.ok(b.slice(48*1250,48*1450).every(v=>Math.abs(v)<4))
assert.ok(result.audit.portraitFrames)
console.log('Pro director passed',JSON.stringify({clock:answer.first,checked:first.audit.frames+f.audit.frames+r.audit.frames+result.audit.frames,
 changed:review.changes.length,kept:review.same.length,audio:similarity,level:Math.sqrt(y/x),output:result.qc.width}))
