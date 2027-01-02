import {checkCrop} from './vision-crop.mjs'
import {openVision} from './vision-model.mjs'
import {mediaFolder,openIndex} from './vision-index.mjs'
import {createMatcher,distinct,topicFor} from './vision-match.mjs'
import {visualPhrases} from './vision-phrases.mjs'
import {needsOriginal} from './stock-brief.mjs'

export const noMatch='没有持续匹配且画质合格的片段，保留讲者'
export const localSummary=hit=>({file:hit.label,...hit.detail})
export function checkQuery(query){
 if(typeof query!=='string'||![...query.trim()].length||[...query].length>80||/[\x00-\x1f<>]/.test(query))throw Error('请用 1–80 个字描述画面主体和动作')
 return query.trim()
}
export async function useVision({folder,exclude,notify,cache}={}){
 const model=await openVision()
 try{
  const index=openIndex(model,{notify,cache})
  const matcher=await createMatcher(model)
  if(folder)await index.scan(folder,exclude)
  const crop=(hit,query)=>checkCrop(model,hit,matcher.vector(query))
  return {index,matcher,crop,close:model.close}
 }catch(e){await model.close();throw e}
}
export async function catalogFootage(mediaDir,options={}){
 const folder=mediaFolder(mediaDir,options)
 const session=await useVision({folder,notify:options.onProgress,cache:options.visionCache})
 try{
  const {index,matcher}=session
  return {schema:'media-index/1',stats:index.stats,skippedFiles:index.skipped,items:index.items.map(matcher.scenes)}
 }finally{await session.close()}
}
export async function findFootage({mediaDir,query,limit=5,kind='all',minSeconds=1.7},options={}){
 const q=checkQuery(query)
 if(!Number.isInteger(limit)||limit<1||limit>20)throw Error('limit 应为 1–20 的整数')
 if(!['all','image','video'].includes(kind))throw Error('kind 应为 all、image 或 video')
 if(!Number.isFinite(minSeconds)||minSeconds<1.7||minSeconds>7)throw Error('minSeconds 应为 1.7–7 秒')
 const folder=mediaFolder(mediaDir,options)
 const session=await useVision({folder,notify:options.onProgress,cache:options.visionCache})
 try{
  const {index,matcher}=session
  const topic=topicFor(q),description=visualPhrases[topic]||q
  const hits=distinct(await matcher.match(index.items,description,{topic,strict:false,kind,minSeconds}),[],limit)
  const results=[]
  for(const hit of hits)results.push({...localSummary(hit),crop:await session.crop(hit,description)})
  const result={schema:'media-find/1',query:q,description,stats:index.stats,skippedFiles:index.skipped,results}
  if(!results.length)result.reason=noMatch
  if(needsOriginal(q))result.review='仅按视觉相似度供查找，不能证明身份、时间、出处或事件。请核对原件。'
  if(options.board&&!options.allowRoot){
   const {makeBoard}=await import('./vision-board.mjs')
   result.board=makeBoard(options.board,{name:q,rows:hits.map((hit,i)=>({word:q,file:hit.file,label:hit.label,...hit.detail,crop:results[i].crop,rank:i+1})),gaps:result.reason?[{reason:result.reason}]:[],stats:index.stats,review:result.review})
  }
  return result
 }finally{await session.close()}
}
