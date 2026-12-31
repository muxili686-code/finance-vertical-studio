import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import {R} from '../scripts/components.mjs'
import {compile,editable,root,toSrt} from '../scripts/production.mjs'
import {revise,reviseFile} from '../scripts/revise.mjs'
import {identities,sourceReview} from '../scripts/material-identity.mjs'
import {editProof,compareProofs} from '../scripts/edit-proof.mjs'
import {preferences} from '../scripts/director-pro.mjs'
import {readings} from '../scripts/reading-clock.mjs'
const read=f=>JSON.parse(fs.readFileSync(path.join(root,f),'utf8'))
const prepare=(lines,d=3)=>({director:'pro',srtText:toSrt(lines.map((text,i)=>({text,start:i*d,end:(i+1)*d})))})
const run=(lines,d,extra)=>compile({...prepare(lines,d),...extra})
const desk='rv-h-report-gross'
const gross=['营业收入800万元，','营业成本520万元，','毛利率35%。']
const tmp=t=>{const d=fs.mkdtempSync(path.join(os.tmpdir(),'column-'));t.after(()=>fs.rmSync(d,{recursive:true,force:true}));return d}
const defs=Object.values(R.catalog).filter(d=>d.analysis)
test('115 diagrams keep actual fields and computed results without illustrations',()=>{
 assert.equal(defs.length,115)
 for(const d of defs){
  const p=structuredClone(d.example)
  p.surface='type'
  p.data[0].fill(null,0,d.composition.slots)
  const expected=R.analysisRead(d.example).result
  const html=R.render(p,.91,{ctx:{program:true,d:d.seconds}})
  assert.ok(html.includes(expected.text),p.scene)
  assert.equal(R.mediaRefs(p).length,0)
  assert.deepEqual(R.analysisRead(p).result,expected)
  assert.deepEqual(R.analysisBeats(p,R.compositionCues(p)).mediaAt,[])
 }
})
test('every complete numeric example also works through automatic pro with no media',async()=>{
 let count=0
 for(const d of defs.filter(d=>d.analysis.inputs.every(x=>!['t','d'].includes(x.kind)))){
  const p=d.example,values=p.data[0].slice(d.composition.slots)
  const words=d.analysis.inputs.map((x,i)=>x.name+values[i]+(x.unit==='$'?p.unit:x.unit))
  const [key,out]=R.validate(p)
  const phrase=words.join('，')+'，'+key+out.replaceAll(',','')+'。'
  const plan=await run([phrase],9.6)
  const q=plan.shots[0]
  assert.equal(q.scene,p.scene,phrase)
  assert.equal(q.surface,'type')
  assert.deepEqual(q.data[0].slice(d.composition.slots),values)
  assert.equal(plan.schedule.cues.length,0)
  assert.deepEqual(R.validate(q),[key,out])
  count++
 }
 assert.equal(count,101)
})
test('calculated, quoted and conditional facts remain separate',async()=>{
 const good=await run(gross,2.3)
 assert.equal(good.shots[0].scene,desk)
 assert.equal(good.direction.log[0].calculation,'checked')
 assert.ok(Math.abs(good.direction.log[0].resultAt-(4.6+2.3*3/7))<.00001)
 assert.equal(good.direction.log[0].purpose,'拆解')
 const ask=await run([...gross.slice(0,2),'毛利率是多少？'],2.4)
 assert.equal(ask.shots[0].scene,'rv-numberpair')
 assert.doesNotMatch(JSON.stringify(ask.shots),/280万元|35%/)
 for(const lines of [[...gross.slice(0,2),'毛利率36%。'],['如果营业收入800万元，',...gross.slice(1)],['营业收入800天，营业成本520天，毛利率35%。'],[...gross,'刚才说错了。']]){
  const p=await run(lines,lines.length===1?7:2.3)
  assert.ok(p.shots.every(q=>q.scene!==desk))
 }
 const bad=await run(['A每周拿50元，连续8周合计300元。'],6.2)
 assert.match(bad.warnings.join(''),/合计不一致/)
 const term=await run(['每月拿出工资的15%买基金，','年化收益约5%。'],3.1)
 assert.deepEqual(term.shots[0].data,[['每月拿出','工资的15%'],['年化收益','约5%']])
 const choice=await run(['再开门店，','先建仓库，','她选择了后者。'],2)
 assert.ok(choice.direction.log[0].resultAt>5)
 assert.equal(choice.shots[0].scene,'rv-h-story-choice')
 const incident=await run(['六月底答应交付，','七月八日才完成，','晚了八天。'],2.3)
 assert.equal(incident.shots[0].scene,'rv-h-story-incident')
 assert.doesNotMatch(JSON.stringify(incident.shots),/20\d\d-/)
})
test('character timing survives freezing and edits, without appending punctuation to source text',async()=>{
 const text='这一期我们依次说清楚人民币货款、回款期限和税前利润的差别。'
 assert.equal((await run([text],8)).time.beats[0].text,text)
 const job=prepare(gross,2.3)
 job.characterStarts={b03:{text:gross[2],times:[4.6,4.71,4.82,5.96,6.12,6.35,6.7]}}
 const plan=await compile(job)
 assert.equal(plan.time.captionGates.b03[0][1],5.96)
 assert.ok(Math.abs(plan.direction.log[0].resultAt-5.96)<.00001)
 const copy=await compile(editable(plan,job))
 assert.deepEqual(copy.time.beats[2].chars,plan.time.beats[2].chars)
 assert.equal(copy.time.readingLinks[0].early,false)
 await assert.rejects(compile({...job,characterStarts:{b03:{text:gross[2],times:[4.6,4.75]}}}),/逐字时间/)
 const q=readings({text:'成本-1,230.5万元，转化率百分之三十五。',start:0,end:4})
 assert.deepEqual(q.map(x=>x.text),['-1,230.5万元','百分之三十五'])
})
test('a limited profile does not force a picture and cannot erase a requested hold',async()=>{
 const movie=await run(gross,2.4,{broll:[{when:'营业收入',image:'工厂'}]})
 assert.equal(movie.shots[0].data[0][0],'工厂')
 const rule={when:'营业收入',image:'工厂'}
 const job={...prepare(gross,2.4),profile:{brand:'栏目',push:false,theme:'blue',media:'none',footer:'source'},broll:[rule]}
 const p=await compile(job)
 assert.equal(p.shots[0].data[0][0],null)
 assert.equal(p.config.brand,'栏目')
 assert.equal(p.config.program.footer,'source')
 const draft=editable(p,job)
 assert.equal(draft.sound,'off')
 assert.deepEqual((await compile(draft)).shots,p.shots)
 assert.equal((await run(gross,2.4,{profile:{avoid:[desk]}})).shots[0].scene,'rv-h-pause')
 const hold=await run(gross,2.4,{direction:{marks:[{at:'@b02',role:'hold'}]}})
 assert.ok(!hold.shots.some(s=>s.scene===desk))
 for(const profile of [{unknown:true},{avoid:['rv-h-pause']},{avoid:[desk],prefer:[desk]},{push:'never'},{avoid:['fake']}])
  assert.throws(()=>preferences(profile))
 await assert.rejects(run(gross,2.4,{director:'standard',profile:{}}),/standard/)
 await assert.rejects(run(gross,2.4,{silentDemo:true}),/静音演示/)
})

test('renamed copies share one identity without conflating other same-size files',async t=>{
 const dir=tmp(t)
 for(const [f,data] of Object.entries({'one.jpg':'same','two.jpg':'same','new.jpg':'diff'}))fs.writeFileSync(path.join(dir,f),data)
 const assets={images:{'a.jpg':'one.jpg','b.jpg':'two.jpg','c.jpg':'new.jpg'}}
 const ids=await identities(assets,f=>path.join(dir,f))
 assert.equal(ids.images.get('a.jpg'),ids.images.get('b.jpg'))
 assert.notEqual(ids.images.get('a.jpg'),ids.images.get('c.jpg'))
 const words=['工厂开始生产。','我们再来看下一件事。','货物正在装箱。']
 const x={...prepare(words,3.2),...assets,broll:[{when:'工厂',image:'assets/img/a.jpg'},{when:'装箱',image:'assets/img/b.jpg'}]}
 const p=await compile(x,{dir})
 assert.equal(p.insertions.length,1)
 const usage=sourceReview([p.shots[0],{...p.shots[0],data:[['assets/img/b.jpg']]}],ids)
 assert.deepEqual(usage.repeated[0].shots,[1,2])
 x.broll[1].image='assets/img/c.jpg'
 assert.equal((await compile(x,{dir})).insertions.length,2)
})
test('targeted revisions retain neighbour identity, validate scene IDs and preserve prior files',async t=>{
 const dir=tmp(t),job=read('examples/pro.json')
 const before=await compile(job),fixed=editable(before,job,dir),notes=read('docs/retake.json')
 const result=await revise(fixed,notes,{dir})
 assert.deepEqual(result.changed,[1])
 assert.deepEqual(result.frozen,[2,3,4])
 assert.equal(result.job.shots[0].surface,'ink')
 assert.equal(fixed.shots[0].surface,'auto')
 const after=await compile(result.job,{dir})
 assert.deepEqual(before.shots.slice(1),after.shots.slice(1))
 const testNote=note=>revise(fixed,{changes:[note]},{dir})
 await assert.rejects(testNote({...notes.changes[0],n:2}),/expectScene/)
 await assert.rejects(testNote({...notes.changes[0],set:{until:2}}),/原镜时间/)
 await assert.rejects(testNote({...notes.changes[0],set:{surface:'auto'}}),/实际修改/)
 await assert.rejects(revise(fixed,{changes:[...notes.changes,...notes.changes]},{dir}),/合并/)
 const reread=await testNote({n:1,expectScene:desk,replace:{scene:'rv-h-pause',title:'',data:[]}})
 assert.equal(reread.job.shots[0].scene,'rv-h-pause')
 const docs=path.join(root,'docs/retake.json'),input=path.join(dir,'edit.agent.json'),out=path.join(dir,'v2','shot.json')
 fs.writeFileSync(input,JSON.stringify(fixed))
 await reviseFile(input,docs,out)
 assert.equal(fs.readFileSync(input,'utf8'),JSON.stringify(fixed))
 await assert.rejects(reviseFile(input,docs,out),/已存在/)
 const a=path.join(dir,'a'),b=path.join(dir,'b'),pairs=before.shots.map((_,i)=>[i,i])
 assert.equal(compareProofs(a,b,pairs).verified,false)
 for(const [folder,p] of [[a,before],[b,after]]){
  fs.mkdirSync(path.join(folder,'out'),{recursive:true})
  fs.writeFileSync(path.join(folder,'out','shot-proof.private.json'),JSON.stringify(await editProof(p)))
 }
 const compared=compareProofs(a,b,pairs)
 assert.equal(compared.verified,true)
 assert.deepEqual(compared.same,[[2,2],[3,3],[4,4]])
 assert.equal(compared.changes.length,1)
 assert.equal(compared.changes[0].now,1)
})
test('format readings can follow a common valuation but a locked cue is reported, never moved',async()=>{
 const values=read('Finance-Templates/formats/h-valuation.json').values
 const rows=['股价26元，总股本8亿股，市值208亿。','和这208亿相比，滚动归母利润16亿，市盈率13倍。','还是这笔市值，账面净资产130亿，市净率1.6倍。','再看市值和收入，滚动收入104亿，市销率2倍。']
 const job={...prepare(rows,7),format:'h-valuation',values:{...values,股价元:26,总股本亿股:8,滚动归母利润:16,普通股净资产:130,滚动收入:104}}
 const p=await compile(job)
 assert.ok(p.time.readingLinks.every(x=>x.mode==='aligned'&&!x.early))
 assert.ok(p.time.readingLinks[2].items[0].previous>0)
 const draft=editable(p,job)
 draft.shots[0].thirdAt=.61
 const q=await compile(draft)
 assert.equal(q.shots[0].thirdAt,.61)
 assert.equal(q.time.readingLinks[0].early,true)
 assert.match(q.warnings.join(''),/早于字幕/)
})
test('teaching examples in the finance handbook are executable',async()=>{
 const doc=fs.readFileSync(path.join(root,'docs','analysis.md'),'utf8')
 const examples=Array.from(doc.matchAll(/^\x60{3}json\n([\s\S]+?)\n\x60{3}/gm),m=>JSON.parse(m[1]))
 assert.equal(examples.length,3)
 for(const job of examples)assert.ok((await compile(job)).shots[0].scene.startsWith('rv-h-'))
})

test('spoken headers follow the term separately from the answer, including when captions are off',async()=>{
 const job={...read('examples/reading.json'),director:'pro'}
 const p=await compile(job)
 const lead=p.time.titleGates[480]
 assert.deepEqual(lead,[{index:3,word:'8周',at:17.65}])
 assert.equal(p.time.captionGates.b09[0][1],lead[0].at)
 assert.equal(p.time.captionGates.b09[1][1],19.3)
 const fixed=await compile(editable(p,job))
 assert.deepEqual(fixed.time.titleGates,p.time.titleGates)
 const uncaptioned=await compile({...job,captions:false})
 assert.deepEqual(uncaptioned.time.titleGates,p.time.titleGates)
 assert.equal(uncaptioned.time.captionGates,undefined)
 const legacy=await compile({...job,director:'standard'})
 assert.equal(legacy.time.titleGates,undefined)
})
