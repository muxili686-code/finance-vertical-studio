// Local integration smoke test for the optional model. No external footage,
// user inbox, search API, model download or real narration is required.
import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {catalogFootage,findFootage,compile,editable} from '../agent.mjs'
import {visionStatus} from './vision-model.mjs'
import {sourceMedia} from './stock-media.mjs'
import {cue} from './timing.mjs'
import {productionBoard} from './vision-board.mjs'

if(!visionStatus().ready)throw Error('请先运行 npm run setup:vision')
const studio=fileURLToPath(new URL('../template/assets/studio/',import.meta.url))
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'studio-vision-check-'))
const local=f=>path.join(tmp,f)
const picture=f=>path.join(studio,f+'.png')
const options={dir:tmp,allowRoot:tmp,visionCache:local('vision')}
try{
 const mediaDir='实拍素材'
 fs.mkdirSync(local(mediaDir))
 const f=local('实拍素材/001.mp4')
 execFileSync('ffmpeg',['-nostdin','-v','error','-n',
  '-loop','1','-t','3','-i',picture('docpage-sample'),
  '-loop','1','-t','5','-i',picture('cup'),
  '-filter_complex','[0:v]scale=750:750,setsar=1,format=yuv420p[a];[1:v]scale=750:750,setsar=1,format=yuv420p[b];color=black:s=750x750:r=25:d=1[k];[a][k][b]concat=n=3:v=1:a=0[v]',
  '-map','[v]','-an','-c:v','libx264','-preset','veryfast','-crf','17',f],{windowsHide:true})
 fs.copyFileSync(picture('cup'),local('实拍素材/002.png'))
 fs.copyFileSync(f,local('实拍素材/加油站.mp4'))
 const catalog=await catalogFootage(mediaDir,options)
 assert.equal(catalog.stats.duplicates,1)
 assert.equal(catalog.stats.indexed,2)
 const video=catalog.items.find(x=>x.kind==='video')
 assert.equal(video.scenes.length,2)
 assert.ok(video.scenes[0].end<3&&video.scenes[1].start>=4)
 const find=await findFootage({mediaDir,query:'盛满咖啡的杯子',kind:'video',minSeconds:2.5},options)
 assert.equal(find.stats.reused,2)
 assert.equal(find.results.length,1)
 assert.equal(find.results[0].file,'001.mp4')
 assert.ok(find.results[0].start>4&&find.results[0].end<=9)
 assert.equal((await findFootage({mediaDir,query:'加油站'},options)).results.length,0)
 const srtText='1\n00:00:00,000 --> 00:00:03,800\n一杯咖啡，就这样端到顾客面前。\n'
 const job={srtText,director:'pro',mediaDir,profile:{media:'video'}}
 const plan=await compile(job,options)
 const used=plan.sourcing.selected.find(x=>x.used)
 assert.ok(used&&used.kind==='video'&&used.start>4)
 const draft=editable(plan,job,tmp)
 assert.ok(!draft.mediaDir&&!draft.findMedia)
 const locked=await compile(draft,options)
 assert.ok(!locked.sourcing)
 assert.deepEqual(locked.clips,plan.clips)
 assert.deepEqual(locked.shots,plan.shots)
 const sheet=fs.readFileSync(productionBoard(local('board.private.html'),plan),'utf8')
 assert.equal(sheet.split('data:image/jpeg;base64,').length-1,3)
 // Shuffled titles from a stub provider. Only the second image contains the
 // desired subject. A local phrase and an evidence cue never leave the job.
 const sent=[]
 const search=()=>({
  async find(id){
   sent.push(id)
   return ['docpage-sample','cup'].map((image,i)=>({source:'commons',kind:'image',id:String(i),image,
    title:'coffee cup',page:image,url:'https://upload.wikimedia.org/test/'+i+'.png'}))
  },
  async download(v){return fs.readFileSync(picture(v.image))},
  close(){}
 })
 const beats=['一杯咖啡','官网上的咖啡机','这一段链路'].map((s,i)=>cue(s,i*4,i*4+4,i))
 const {report}=await sourceMedia({mode:'web',beats,hints:[{at:'@b03',word:'链路',query:'一排排服务器机柜'}],
  search,cache:local('verified'),visionCache:options.visionCache})
 assert.deepEqual(sent,['cup'])
 assert.equal(report.selected[0].method,'vision')
 assert.equal(report.selected[0].topic,'cup')
 assert.equal(report.selected[0].kind,'image')
 assert.equal(report.selected[0].page,'cup')
 assert.equal(report.checks.length,1)
 console.log('Visual retrieval passed: scene boundaries, negative control, cache, ranking, edit, board and provider isolation.')
}finally{
 if(path.dirname(tmp)===os.tmpdir()&&path.basename(tmp).startsWith('studio-vision-check-'))fs.rmSync(tmp,{recursive:true,force:true})
}
