import {test} from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import {openJob,compile,catalog} from '../agent.mjs'
import {root} from '../scripts/production.mjs'

const read=file=>fs.readFileSync(path.join(root,file),'utf8')
test('the documented practice job waits for the actual choice outcome',async()=>{
 const {job,dir}=openJob(path.join(root,'examples/reading.json'))
 const p=await compile(job,{dir,allowDownload:false})
 assert.equal(p.time.beats.length,10)
 assert.equal(p.time.duration,23.4)
 const answer=p.direction.log.find(r=>r.hero)
 assert.deepEqual(answer.beatIds,['b09'])
 assert.equal(answer.replyTo,'b01')
 assert.ok(Math.abs(answer.onsets[0]-19.3)<.001)
 assert.equal(p.shots[answer.n-1].data[0][0],'440元')
 assert.doesNotMatch(JSON.stringify(p.shots.slice(0,answer.n-1)),/440元/)
 assert.equal(p.schedule.cues.length,0)
})

test('local handbook links and named scene choices resolve from a checkout',()=>{
 const files=['README.md','AGENTS.md','SKILL.md','CONTRIBUTING.md','Finance-Templates/README.md',
  '.agents/skills/finance-vertical-studio/SKILL.md','.codebuddy/skills/finance-vertical-studio/SKILL.md',
  ...fs.readdirSync(path.join(root,'docs'),{recursive:true}).filter(f=>f.endsWith('.md')).map(f=>'docs/'+f)]
 for(const file of files){
  const text=read(file).replace(/```[\s\S]*?```/g,'')
  for(const m of text.matchAll(/\]\(([^)\n]+)\)/g)){
   if(/^(https?:|mailto:)/.test(m[1]))continue
   const [href]=m[1].split('#')
   if(!href)continue
   const absolute=path.resolve(root,path.dirname(file),decodeURIComponent(href))
   assert.ok(fs.existsSync(absolute),file+' → '+m[1])
  }
 }
 const ids=new Set(['scenes','formats','recipes'].flatMap(k=>catalog(k).map(v=>v.id)))
 for(const file of ['docs/house-style.md','docs/shot-guide.md']){
  for(const m of read(file).matchAll(/`((?:rv|xy|fx|h)-[a-z0-9-]+)`/g))assert.ok(ids.has(m[1]),file+' → '+m[1])
 }
})
