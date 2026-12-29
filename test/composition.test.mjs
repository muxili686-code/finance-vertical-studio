import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {R,detail} from '../scripts/components.mjs'
import {directions} from '../scripts/story.mjs'
import {direct} from '../scripts/auto-edit.mjs'
import {faceGuard,verifiedBoxes} from '../scripts/framing.mjs'
import {requiresMatte,maskFrames} from '../scripts/matte.mjs'
import {compile,editable} from '../scripts/production.mjs'
import {buildLibrary,grouped,mediaRule} from '../scripts/materials.mjs'
import {stageCompositions,clipSeconds} from '../scripts/composition.mjs'
import {parseSrt} from '../scripts/timing.mjs'
const sample=k=>structuredClone(R.catalog['rv-h-'+k].example)
const pose={w:1080,h:1920,cx:556,cy:550,fh:436,src:'portrait.jpg'}
const at=(p,sp=pose)=>R.compositionPlan(p,sp,{d:5})
const draw=(p,u,sp=pose,more={})=>R.render(p,u,{speaker:sp,ctx:{d:5},...more})
const stock=[{when:'工厂',image:'工厂'},{when:'仓库',image:'仓库'},{when:'码头',image:'码头'}]
const tc=t=>new Date(t*1000).toISOString().slice(11,23).replace('.',',')
const caption=(lines,d=6)=>lines.map((s,i)=>(i+1)+'\n'+tc(d*i)+' --> '+tc(d*i+d)+'\n'+s).join('\n\n')
const cut=(line,rules=stock,d=6,prefs={},extra={})=>{
 const lines=Array.isArray(line)?line:[line]
 return direct({beats:parseSrt(caption(lines,d)),duration:d*lines.length},directions(prefs),{rules,...extra})
}
const all=Object.entries(R.compositionTypes)
test('all 30 new media compositions are queryable in the Agent registry',()=>{
 assert.equal(all.length,30)
 for(const [scene,spec] of all){
  assert.deepEqual(detail(scene).composition,spec)
  const d=R.catalog[scene]
  assert.ok(d.presenter&&d.media&&d.use&&d.seconds>=spec.min)
  assert.equal(d.media.rows,d.example.data.length)
  assert.ok(R.hostIds.has(scene.slice(3)))
  assert.equal(spec.slots,d.example.data.length*d.columns.filter(k=>/^[*%]/.test(k)).length)
 }
})
test('final, fallback and alpha renders seek backwards without retaining earlier state',()=>{
 for(const [scene] of all){
  const p=structuredClone(R.catalog[scene].example)
  for(const sp of [null,pose,{...pose,mask:'mask.png'}]){
   const stable=draw(p,.731,sp)
   for(const t of [.01,.25,.5,1,.85,.02])
    assert.doesNotMatch(draw(p,t,sp),/undefined|NaN|Infinity|示意画面|来源[:：]/)
   assert.equal(draw(p,.731,sp),stable)
   assert.doesNotMatch(draw(p,.76,sp,{transparent:true}),/portrait\.jpg|mask\.png/)
  }
 }
})
test('reserved chin, rotated bounds and right controls are respected across scales and off-centre takes',()=>{
 let n=0
 for(const [id,type] of all)for(const cx of [165,293,395,530,675,780,917])for(const cy of [225,429,650,849,1180])
 for(const fh of [182,335,490,617,798])for(const place of ['auto','left','right','below'])for(const masked of [false,true]){
  if(type.full||!type.back&&masked)continue
  const sp={...pose,cx,cy,fh,aspects:[.563],mask:masked?'mask.png':null}
  const {boxes,face,pattern}=at({...R.catalog[id].example,place},sp)
  for(const {x,y,w,h,a,kind} of boxes){
   if(kind==='back'||pattern==='newsroom')continue
   const rad=Math.abs(a)*Math.PI/180
   const dx=(h*Math.sin(rad)-w*(1-Math.cos(rad)))/2,dy=(w*Math.sin(rad)-h*(1-Math.cos(rad)))/2
   assert.ok(w>=128&&h>=99&&x-dx>=34&&x+w+dx<=974&&y+h+dy<=1452,id)
   assert.ok(x-dx>=face.r||x+w+dx<=face.l||y-dy>=face.b+8,id)
  }
  n++
 }
 assert.equal(n,21000)
})
test('a tall single image can use the free shoulder without covering the face',()=>{
 const p=sample('float'),sp={...pose,cx:795,fh:290,aspects:[.56]}
 assert.equal(at(p,sp).zone,'shoulder')
 assert.equal(at(p,sp).side,'left')
 assert.equal(at({...p,place:'right'},sp).zone,'below')
 assert.equal(at({...p,place:'below'},sp).zone,'below')
 assert.equal(at(p,{...sp,cx:238}).side,'right')
})
test('moving or missing faces use stable fallback regions and excessive occupation clears material',()=>{
 const box={x:.45,y:.35,h:.215,w:.233}
 const steady=faceGuard([[box],[box]]),motion=faceGuard([[box],[{...box,x:.64,y:.5}]])
 assert.ok(steady.known&&!steady.moving&&motion.known&&motion.moving&&motion.b>.5)
 assert.equal(faceGuard([[],[],[box]]).known,false)
 const moving={...pose,guard:motion,mask:'mask.png'}
 assert.equal(at(sample('wings'),moving).pattern,'flanks')
 assert.equal(at(sample('depth'),moving).pattern,'stack')
 assert.equal(at(sample('stack'),{...pose,guard:{...motion,b:.84}}).zone,'clear')
})
test('only rear projections request mattes and below always forces a normal host layout',()=>{
 const list=all.filter(([,type])=>type.back).map(([,type])=>type.id)
 assert.deepEqual(list.sort(),['depth','newsroom','studio','wings'])
 for(const k of list){
  const p=sample(k)
  assert.ok(requiresMatte(p))
  assert.ok(!requiresMatte({...p,place:'below'}))
  const frames=maskFrames([{t0:3,seconds:1,shot:p}],201)
  assert.ok(frames.includes(91)&&frames.includes(120)&&!frames.includes(70))
  assert.equal(at(p,{...pose,mask:'a.png'}).zone,'behind')
  assert.doesNotMatch(draw(p,.82),/mask-image:url/)
  assert.match(draw(p,.82,{...pose,mask:'a.png'}),/mask-image:url/)
 }
})
test('new material positions, text, rows, focal points and sequence times are validated',()=>{
 const m=sample('mosaic')
 assert.throws(()=>R.validate({...m,place:'top'}))
 assert.throws(()=>R.validate({...m,edge:'untrusted'}))
 assert.throws(()=>R.validate({...m,thirdAt:.1}))
 assert.throws(()=>R.validate({...m,thirdAt:1}))
 assert.throws(()=>R.validate({...m,data:[...m.data,['工厂','另一份']]}))
 assert.throws(()=>R.validate({...sample('twin'),data:[['仓库',.53,.38,.31,.4,'一','二']]}))
 assert.throws(()=>R.validate({...sample('routepic'),data:[['码头',.6,.6,.6,.6,'这边','那边']]}))
 assert.throws(()=>R.validate({...sample('detail'),data:[['工厂',.01,.86,9]]}))
 assert.throws(()=>R.validate({...sample('iris'),place:'below'}))
 assert.throws(()=>R.validate({...sample('newsroom'),data:[['工厂',.55,.8,.2]]}))
 assert.throws(()=>R.validate({...sample('headlines'),data:[['工厂',.5,.1,.5,'五个汉字啊'],['码头',.3,.2,.4,'乙']]}))
})
test('each inset starts its own clock and does not show an upcoming clip',()=>{
 const p=sample('mosaic');p.cues=[.1,.34];p.thirdAt=.68
 p.data=[[{clip:'first'},'甲'],[{clip:'second'},'乙'],[{clip:'third'},'丙']]
 const frames=[]
 const render=t=>{frames.length=0;draw(p,t,pose,{frameAt:(id,n)=>{frames.push([id,n]);return id+n+'.jpg'}});return frames}
 assert.deepEqual(render(.2),[['first',15]])
 assert.deepEqual(render(.54),[['first',66],['second',30]])
 assert.deepEqual(render(.88),[['first',117],['second',81],['third',30]])
 assert.ok(Math.abs(clipSeconds(p,p.data[2][0],{d:5})-1.6)<.001)
})
test('outgoing films hold on their last frame while the next film advances',()=>{
 const p=sample('passes');p.cues=[.25,.6];p.data=['a','b','c'].map(clip=>[{clip},''])
 const frames=new Map()
 draw(p,.8,pose,{frameAt:(id,n)=>{frames.set(id,n);return id+n+'.jpg'}})
 assert.deepEqual([...frames.entries()],[['a',37],['b',52],['c',30]])
 assert.equal(clipSeconds(p,p.data[1][0],{d:5}),1.75)
})
test('detail and twin windows share exactly the same decoded frame',()=>{
 for(const k of ['detail','twin']){
  const p=sample(k);p.data[0][0]={clip:'v',offset:.4,speed:1.1}
  const frames=[]
  const html=draw(p,.75,pose,{frameAt:(id,n)=>{frames.push(n);return 'clip-'+n+'.jpg'}})
  assert.equal(new Set(frames).size,1)
  assert.equal(frames[0],k==='detail'?126:135)
  assert.ok(html.split('clip-'+frames[0]+'.jpg').length>=3)
 }
})
test('a missed profile can use the second pass and a gesture cannot erase a genuine second face',()=>{
 const a={x:.5,y:.28,w:.35,h:.24,score:.81},b={x:.65,y:.68,w:.29,h:.17,score:.56}
 const both={first:[a,b],ssd:[{...a,score:.97}]}
 assert.deepEqual(verifiedBoxes([{first:[],second:[a]},both]),[[a],[a]])
 assert.deepEqual(verifiedBoxes([{first:[b],ssd:[{...a,score:.98}]}])[0].map(v=>v.y),[a.y])
 for(const ssd of [[],[b],[a,b],[a]])assert.deepEqual(verifiedBoxes([{...both,ssd}]),[[a,b]])
 assert.equal(verifiedBoxes([{...both,first:[a,{...b,score:.94}]}])[0].length,2)
 assert.equal(verifiedBoxes([{...both,first:[a,{...b,y:.45}]}])[0].length,2)
 assert.equal(at(sample('wings'),{...pose,cx:814,mask:'matte.png'}).pattern,'flanks')
})
test('independent visual terms enter on their own times and consume every used source',()=>{
 const a=cut('仓库负责备货，码头负责装船。')
 assert.equal(a.shots[0].scene,'rv-h-stack')
 assert.deepEqual(a.insertions[0].items,[{word:'仓库',at:0},{word:'码头',at:3}])
 assert.deepEqual(a.shots[0].data,[['仓库','仓库'],['码头','码头']])
 assert.equal(a.shots[0].cues[1],.5)
 assert.equal(cut('一边是仓库，另一边是码头。').shots[0].scene,'rv-h-flanks')
 const b=cut('工厂生产，仓库备货，码头装船。')
 assert.equal(b.shots[0].scene,'rv-h-mosaic')
 assert.ok(Math.abs(b.shots[0].thirdAt*6-4)<.001)
 const c=cut('工厂出货，再到仓库，最后去码头。')
 assert.equal(c.shots[0].scene,'rv-h-chain')
 assert.deepEqual(c.shots[0].cues,[.4375,.8125])
 const d=cut(['仓库负责备货，码头负责装船。','先听我说完这一点。','码头负责装船。'])
 assert.equal(d.insertions.length,1)
})
test('automatic grouping avoids double counting, caveats, rushed shots and nonvisual terms',()=>{
 const pair='仓库负责备货，码头负责装船。'
 const files=[{when:'仓库',clip:'left'},{when:'码头',clip:'right'}]
 for(const plan of [
  cut(pair,stock,2.99),cut(pair,[{when:['仓库','码头'],image:'仓库'}]),
  cut(pair,[{when:'仓库',image:'工厂'},{when:'码头',image:'工厂'}]),
  cut(pair,files,6,{},{assets:{clips:{left:{file:'img/A.mp4'},right:'img/a.mp4'}}}),
  cut('仓库备货，可能送去码头。'),cut('仓库保管非常多的货物，最后一站是码头。'),
  cut('分拣仓库正在备货。',[stock[1],{when:'分拣仓库',image:'工厂'}]),
  cut('仓库随时要备货，文件需要审核。',[stock[1],{when:'文件',image:'码头'}])
 ])assert.ok(!plan.insertions.some(x=>x.items))
 assert.throws(()=>directions({mediaMode:'random'}),/mediaMode/)
 assert.ok(!cut(pair,stock,6,{mediaMode:'single'}).insertions[0].items)
 assert.equal(cut(pair,stock,6,{marks:[{at:'@b01',role:'hold'}]}).shots[0].scene,'rv-h-pause')
 const named=sample('diptych')
 delete named.says
 assert.equal(cut(pair,[{when:'仓库',shot:named},stock[2]],6,{mediaMode:'single'}).shots[0].scene,named.scene)
})
test('library groups of mixed video and photos respect declared slot counts and numeric order',()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'finance-mix-'))
 const put=name=>fs.writeFileSync(path.join(dir,name),'')
 try{
  for(const [i,[mark,id]] of Object.entries(grouped).entries()){
   if(!R.compositionTypes[id])continue
   const slots=R.compositionTypes[id].slots
   for(let index=slots;index;index--)put('【'+mark+'】主题'+i+'_0'+index+'_材料'+index+(index===1?'.mp4':'.jpg'))
  }
  put('【肩侧】新包.mp4')
  const {broll,clips}=buildLibrary(dir)
  for(const [i,[mark,id]] of Object.entries(grouped).entries()){
   if(!R.compositionTypes[id])continue
   const mapped=broll.find(r=>r.when[0]==='主题'+i)
   const shot=mediaRule(mapped,true).shot
   assert.equal(shot.scene,id)
   const key=shot.data[0][0].clip
   assert.equal(clips[key].file??clips[key],'【'+mark+'】主题'+i+'_01_材料1.mp4')
   R.validate(shot)
  }
  assert.equal(mediaRule(broll.find(r=>r.when[0]==='新包'),true).shot.scene,'rv-h-float')
  put('【主辅】缺席_01_第一张.jpg')
  assert.throws(()=>buildLibrary(dir),/需要同一主题/)
  put('【主辅】缺席_01_重号.png')
  assert.throws(()=>buildLibrary(dir),/序号重复/)
 }finally{fs.rmSync(dir,{recursive:true,force:true})}
})
test('automatic layout survives saving, recompilation, host framing and per-shot reporting',async()=>{
 const job={direction:{},srtText:caption(['仓库负责备货，码头负责装船。']),broll:stock}
 const p=await compile(job)
 const draft=editable(p,job),again=await compile(draft)
 assert.equal(draft.shots[0].scene,'rv-h-stack')
 assert.deepEqual(again.shots[0].data,p.shots[0].data)
 assert.deepEqual(again.shots[0].cues,p.shots[0].cues)
 assert.deepEqual(again.shots[0]._audio,p.shots[0]._audio)
 const guard=faceGuard([[{x:.5,y:.25,w:.3,h:.19}]])
 p.config.host={cx:530,faceY:475,faceH:388}
 const report=stageCompositions(p,{guards:{0:guard}})
 assert.equal(report[0].zone,'below')
 assert.equal(report[0].at[1],3)
 assert.equal(report[0].regions.length,2)
 assert.deepEqual(p.config.host.compositions[0].guard,guard)
 assert.deepEqual(p.direction.log[0].composition,{why:report[0].why,at:report[0].at})
 assert.ok(p.shots[0]._audio.length<=1)
})
