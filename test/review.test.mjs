import {test} from 'node:test'
import assert from 'node:assert/strict'
import {sheet} from '../agent.mjs'
import {alignSheets} from '../scripts/compare-sheets.mjs'
import {mediaCounts} from '../scripts/outline.mjs'

const starts=(...times)=>times.map(start=>({start}))
test('an inserted cut, a removed cut and a small timing change preserve later matches',()=>{
 const a=starts(0,2,5,8,12),b=starts(0,1,2.12,8,12.1,16)
 assert.deepEqual(alignSheets(a,b),[[0,0],[null,1],[1,2],[2,null],[3,3],[4,4],[null,5]])
 assert.deepEqual(alignSheets(b,a),alignSheets(a,b).map(([a,b])=>[b,a]))
})
test('a sheet never accepts an MP4 destination',async()=>{
 await assert.rejects(sheet({},{out:'unused.mp4'}),/sheet/)
})
test('review summary counts aliases once per file and flags reuse between shots',()=>{
 const p={
  images:{'a.png':'a.png','b.png':'a.png'},clips:{detail:{file:'item.mov'},other:{file:'item.mov'}},
  shots:[
   {scene:'rv-h-flanks',data:[['assets/img/a.png','细节'],[{clip:'detail'},'现场']]},
   {scene:'rv-h-cut',data:[['assets/img/a.png'],['assets/img/b.png']]},
   {scene:'rv-h-float',data:[[{clip:'other'}]]},
   {scene:'rv-h-pause',data:[]}
  ]
 }
 assert.deepEqual(mediaCounts(p),{images:{shots:2,files:1,reused:[[1,2]]},clips:{shots:2,files:1,reused:[[1,3]]}})
})
