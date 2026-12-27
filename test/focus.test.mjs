import {test} from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {R} from '../scripts/components.mjs'
import {buildLibrary,compile,example,detail,expand} from '../agent.mjs'
import {grounded} from '../scripts/intent.mjs'

test('F series covers 24 full-height shots, with a fixed subtitle corridor and 12 media shots',()=>{
 const defs=Object.values(R.catalog).filter(x=>x.feature)
 assert.equal(defs.length,24)
 assert.equal(defs.filter(x=>x.media).length,12)
 const speaker={src:'host-frame.jpg',w:1080,h:1920,cx:445,cy:623,fh:498}
 for(const d of defs){
  const p=d.example
  const f=R.render({...p,source:'内部资料'},.93,{speaker})
  assert.match(f,/rv-feature/)
  assert.doesNotMatch(f,/NaN|undefined|Infinity|内部资料|示意画面/)
  assert.equal(f.includes('host-frame.jpg'),!['rv-f-chapters','rv-f-cross'].includes(p.scene),p.scene)
 }
})
test('the ledger on a hard cut preserves the same sign, unit and geometry',()=>{
 const p=detail('f-months','formats').example
 const seq=expand(p.format,{...p.values,三期付款:60})
 const ends=seq.slice(1,4).map(s=>{
  assert.deepEqual(R.validate(s),['净额','−12万元'])
  const f=R.render(s,1)
  return f.slice(f.lastIndexOf('left:51px;top:1282px;'))
 })
 assert.equal(ends[0],ends[1]);assert.equal(ends[0],ends[2])
 assert.match(ends[0],/−12/)
 assert.throws(()=>expand(p.format,{...p.values,一期付款:-1}))
})
test('dates, percentage inputs and original page coordinates are checked',()=>{
 const calc=(k,data)=>R.validate({...example('rv-f-'+k),data})
 assert.deepEqual(calc('term',[['货款',30,'借款',30]]),['同日到期','0天'])
 assert.deepEqual(calc('rollup',[[100,5,3]]),['期末本息','115.7625万元'])
 assert.throws(()=>calc('brief',[['书桌',.4,.8,.3]]))
 assert.throws(()=>calc('quote',[['工厂',0,10,20,30]]))
 assert.throws(()=>calc('share',[['甲',0],['乙',0]]))
})
test('spoken words can cut at exact beats and return to the matching speaker frame',async()=>{
 const p={...example('rv-f-reel'),cuts:['@b02','@b03'],returnAt:'@b04'}
 const ctx={at:k=>({'@b02':12,'@b03':16,'@b04':18})[k],d:10,t0:10}
 assert.deepEqual(R.focusCuts(p,ctx),[0,.2,.6,.8])
 const env={ctx,frameAt:(id,f)=>id+'-'+f+'.jpg',speaker:{src:'room.jpg',w:1080,h:1920,cx:500,cy:620}}
 p.data=['first','middle','last'].map(clip=>[{clip}])
 assert.match(R.render(p,.2,env),/middle-0\.jpg/)
 assert.match(R.render(p,.6,env),/last-0\.jpg/)
 assert.match(R.render(p,.8,env),/room\.jpg/)
 await assert.rejects(compile({...example('rv-f-reel'),cuts:[.8,.3]}),/递增/)
})
test('only unambiguous Chinese operands trigger the F calculations',()=>{
 const cases=['本月收款48万元，付款34万元','同日起算，货款账期90天，借款期限30天','本金100元，每期利率5%，按复利计算3期','今天支付100元，收到120元']
 assert.deepEqual(cases.map(s=>grounded(s)?.scene),['rv-f-ledger','rv-f-term','rv-f-rollup','rv-f-duet'])
 for(const s of ['收款约48万元，付款34万元','收款48万元，付款34美元','不一定收款48万元，付款34万元'])assert.notEqual(grounded(s)?.scene,'rv-f-ledger')
})
test('media folder groups numbered B-roll without changing source text',t=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'finance-f-'))
 t.after(()=>fs.rmSync(dir,{recursive:true,force:true}))
 for(const f of ['【连剪】装箱_02.mp4','【连剪】装箱_01.jpg','【划线32-8-82】回款.png','【圆窗】设备.mp4'])fs.writeFileSync(path.join(dir,f),'')
 const lib=buildLibrary(dir)
 const s=lib.broll.find(k=>k.when.includes('装箱')).shot
 assert.equal(s.scene,'rv-f-reel')
 assert.equal(s.data.length,2)
 assert.equal(typeof s.data[0][0],'string')
 assert.equal(lib.broll.find(k=>k.when.includes('回款')).shot.scene,'rv-f-brief')
 assert.equal(lib.broll.find(k=>k.when.includes('设备')).layout,'rv-f-orbit')
})
