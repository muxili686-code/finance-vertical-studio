import {R} from './components.mjs'
// If the graphic itself is a word-for-word caption, do not print a second
// identical copy below it. No synonym matching or financial paraphrases.
// The full transcript is still used for timing and for the SRT sidecar.
export function graphicCaptions(time,schedule){
 const marks={},segments=[]
 for(const beat of time.beats){
  const {id,text}=beat
  let start=beat.start,offset=0
  for(const [k,at] of [...(time.captionBreaks?.[id]||[]),[text.length,beat.end]]){
   segments.push({id,start,end:at,text:text.slice(offset,k)})
   start=at;offset=k
  }
 }
 let i=0
 for(const q of schedule.plan){
  if(!q.shot.spoken)continue
  const end=q.t0+q.seconds
  while(i<segments.length&&segments[i].end<=q.t0+.0001)i++
  const parts=[]
  for(let j=i;j<segments.length&&segments[j].start<end-.0001;j++)parts.push(segments[j])
  if(!parts.length||parts[0].start<q.t0-.001||parts.at(-1).end>end+.001)continue
  if(!R.showsCaption(q.shot,parts.map(s=>s.text).join('')))continue
  for(const s of parts){
   const ranges=marks[s.id]??=[]
   const last=time.captionBreaks?.[s.id]?.at(-1)
   const tail=!last||last[1]<=s.start ? .15 : 0
   ranges.push([s.start,s.end+tail])
  }
 }
 return marks
}
