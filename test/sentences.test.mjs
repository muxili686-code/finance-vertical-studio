import {test} from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {compile,editable,toSrt,root} from '../scripts/production.mjs'
import {R} from '../scripts/components.mjs'
import {outline} from '../scripts/outline.mjs'

const srt=(lines,d=2)=>toSrt(lines.map((text,i)=>({text,start:i*d,end:(i+1)*d})))
const plan=(lines,d,direction={})=>compile({srtText:srt(lines,d),direction,sound:'off'})
const units=p=>p.direction.log.flatMap(r=>r.sentences)
const checkCoverage=p=>{
 const fragments=units(p)
 assert.equal(fragments.length,p.direction.stats.fragments)
 assert.equal(new Set(fragments.map(b=>b.id)).size,p.time.beats.length)
 for(const beat of p.time.beats){
  const parts=fragments.filter(b=>b.id===beat.id)
  assert.equal(parts.map(b=>b.text).join(''),beat.text)
  assert.equal(parts[0].from,beat.start)
  assert.equal(parts.at(-1).to,beat.end)
  for(const [i,b] of parts.entries()){
   if(i)assert.equal(b.from,parts[i-1].to)
   assert.equal(beat.text.slice(b.offset,b.offset+b.text.length),b.text)
   assert.ok(b.values.every(v=>v.at>=b.from&&v.at<b.to))
  }
 }
}

test('read-through covers split and joined subtitles, including a repeated value',async()=>{
 const p=await plan(['这家公司赚了五个亿，但你猜怎么着？结果却没钱。','当月存下5元又花了5元。'],8)
 checkCoverage(p)
 assert.ok(units(p).length>2)
 const [a,b]=units(p).at(-1).values
 assert.equal(a.text,b.text)
 assert.ok(b.at>a.at)
 assert.ok(p.direction.log.some(l=>l.role==='turn'))
})
test('question, alternatives, period amounts and final answer stay separate',async()=>{
 const p=await plan(['现在有两个选项','你会选哪个','A每周领50元','连续8周','合计400元','B每周领20元','第二周领30元','第三周领40元','B选项8周合计600元'])
 checkCoverage(p)
 const rows=p.direction.log
 assert.deepEqual(rows[0].beatIds,['b01','b02'])
 assert.equal(rows[0].scene,'rv-h-question')
 const a=rows.find(r=>r.beatIds.includes('b03'))
 assert.deepEqual(a.beatIds,['b03','b04','b05'])
 assert.equal(a.scene,'rv-numberpair')
 assert.deepEqual(p.shots[a.n-1].data,[['每周领','50元'],['连续8周合计','400元']])
 assert.ok(rows.some(r=>r.scene==='rv-numberpair'&&r.beatIds.includes('b07')))
 assert.doesNotMatch(JSON.stringify(p.shots.slice(0,-1)),/600元/)
 assert.equal(p.shots.at(-1).data[0][0],'600元')
 assert.equal(p.schedule.cues.length,0)
})
test('two different percentages keep the denominator and qualifier on their own cue',async()=>{
 const p=await plan(['每月存下收入','的15%','年化收益率约为5%左右'])
 checkCoverage(p)
 const shot=p.shots[0],row=p.direction.log[0]
 assert.equal(row.scene,'rv-numberpair')
 assert.deepEqual(shot.data,[['每月存下','收入的15%'],['年化收益率','约为5%左右']])
 assert.ok(!shot.img&&!shot.source&&!shot.reads)
 const env={speaker:{src:'person.jpg',w:1080,h:1920,cx:540,cy:440,fh:440},ctx:{t0:0,d:6}}
 for(const [i,b] of units(p).slice(1).entries()){
  assert.ok(Math.abs(b.values[0].at-row.onsets[i])<.00001)
  const before=R.render(shot,shot.cues[i]-.001,env)
  assert.ok(!before.includes(shot.data[i][1]))
  const after=R.render(shot,shot.cues[i]+.08,env)
  assert.ok(after.includes(shot.data[i][1])&&after.includes('person.jpg'))
  assert.equal(before,R.render(shot,shot.cues[i]-.001,env))
 }
 const replay=await compile(editable(p,{}))
 assert.deepEqual(replay.shots,p.shots)
 assert.deepEqual(replay.time,p.time)
 assert.equal(replay.direction,null)
 const doc=outline(p)
 assert.match(doc,/收入的15%/)
 assert.match(doc,/约为5%左右/)
})
test('quoted operating metrics keep their separate bases and do not imply a difference',async()=>{
 const p=await plan(['转化率为8%','复购率约为32%'],2.5)
 assert.equal(p.shots[0].scene,'rv-numberpair')
 assert.deepEqual(p.shots[0].data,[['转化率','为8%'],['复购率','约为32%']])
 assert.equal(p.direction.log[0].resultAt,undefined)
 const brief=await plan(['第二天收6元第三天收9元'],3)
 assert.equal(brief.shots[0].scene,'rv-h-pause')
})
test('a named outcome, not the first option, closes the choice',async()=>{
 const p=await plan(['下面两个方案你会选哪个','方案A每天领20元','方案B每周领50元','实际上B选项8周后能领到400元'],3.25)
 const rows=p.direction.log
 assert.equal(rows[0].scene,'rv-h-question')
 assert.equal(rows.find(r=>r.beatIds.includes('b02')).replyTo,undefined)
 assert.equal(rows.at(-1).replyTo,'b01')
 assert.equal(rows.at(-1).hero,true)
})
test('a complete option can use one cue, and a repeated amount waits for its second occurrence',async()=>{
 for(const line of ['方案A每天付12元，连续3天合计36元','第二年收800元，第三年收800元']){
  const p=await plan([line],6)
  const row=p.direction.log[0],values=units(p)[0].values
  assert.equal(row.scene,'rv-numberpair',line)
  assert.ok(Math.abs(row.onsets[1]-values.at(-1).at)<.00001)
 }
})
test('conditions carry forward for review without turning a scenario into a claim',async()=>{
 const p=await plan(['假如按月投入200元','年收益率约为4%','两年后至少有5,000元','换成另一种算法','同样的条件下只能拿到4000元'])
 checkCoverage(p)
 assert.equal(units(p).at(-1).condition,'b01')
 assert.equal(p.direction.stats.graphics,0)
 assert.ok(p.direction.stats.revisit.length)
 assert.match(p.direction.log.at(-1).advice,/@b01/)
 assert.ok(p.warnings.some(w=>w.includes('全片只有真人')))
 assert.match(outline(p),/5,000元/)
 assert.equal(units(await plan(['如果明天开工。','年收益率约为4%'],3))[1].condition,undefined)
})
test('never manufacture a comparison, silently change units or bypass an explicit hold',async()=>{
 for(const line of ['第二年收500元第三年付600元','第二天拿10元第三天拿20美元','第二周领30元第三天领50元',
  'A每周付20元连续4年合计80元','A每天付20元连续7天','预计年化收益率为8%','并非80%的人会选择退款']){
  assert.equal((await plan([line],5)).shots[0].scene,'rv-h-pause',line)
 }
 const hold=await plan(['每月拿出工资','的20%','年化收益率约为6%'],2,{marks:[{at:'@b02',role:'hold'}]})
 const h=hold.direction.log.find(r=>r.marked)
 assert.equal(h.scene,'rv-h-pause')
 assert.deepEqual(h.beatIds,['b02'])
 assert.ok(!hold.shots.some(p=>p.scene==='rv-numberpair'))
})
test('the CLI can export a private read-through from SRT alone and refuses overwrites',t=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'sentence-plan-'))
 t.after(()=>fs.rmSync(dir,{recursive:true,force:true}))
 fs.writeFileSync(path.join(dir,'in.srt'),srt(['客户 | 退款 [原文](demo)','第二天收6元第三天收9元'],5))
 const inspect=()=>JSON.parse(execFileSync(process.execPath,[path.join(root,'agent.mjs'),'inspect','in.srt','--outline','read.private.md'],{cwd:dir,encoding:'utf8'}))
 const result=inspect()
 const text=fs.readFileSync(result.outline,'utf8')
 assert.equal(result.editing.beats,2)
 assert.ok(text.includes('\\|')&&!text.includes('[原文](demo)'))
 assert.match(text,/rv-numberpair/)
 assert.throws(inspect)
 assert.equal(fs.readFileSync(result.outline,'utf8'),text)
})
