// Keep the original row, its character clock and its SRT intact. Only the
// currently visible part of the burnt-in subtitle changes at a reading.
const numeric=String.raw`(?:\d+(?:,\d{3})*(?:\.\d+)?|[零〇一二两三四五六七八九十百千]+(?:点[零〇一二三四五六七八九]+)?)`
const suffix=String.raw`(?:个?万亿|个?亿|千万|百万|万)?(?:美元|人民币|港元|欧元|日元|元|块钱?|件|份|杯|人|单|家|台|辆|吨|张|组|卡时|股|户|次|套|度|颗|片|部)|个百分点|个基点|基点|[%％]|个?万亿|个?亿|万|倍|分钟|个?小时|个月|天|周|年|岁|页|成(?!本)`
const amounts=new RegExp('第[零一二两三四五六七八九十百\\d]+(?:天|年|个月|周)|[负正+−-]?百分之'+numeric+'|[负正+−-]?'+numeric+'\\s*(?:'+suffix+')','gu')
// ASR can repeat character starts. Never interpolate a different time
// when a real timestamp is present.
export const characterAt=(b,k)=>+(b.chars?.[k]?.[1]??(b.start+(b.end-b.start)*k/b.text.length)).toFixed(6)
export const readings=b=>Array.from(b.text.matchAll(amounts),m=>({text:m[0],at:characterAt(b,m.index)}))
export function subtitleClock(time,strict=false){
 const gates={}
 for(const b of time.beats){
  const from=[]
  for(const m of b.text.matchAll(amounts)){
   // Date ordinals, common classifiers and single occurrences of 一 in
   // idioms should not cause flashing one-character prefixes.
   if(/^(第|一(?:个|张|组|天|年|次|家|份|杯|台|件|单|套|周|人)$)/u.test(m[0]))continue
   from.push([m.index,m.index+m[0].length])
  }
  if(strict)for(const m of b.text.matchAll(/[+−-]?\d+(?:[.,]\d+)*/gu)){
   if(!from.some(([start,end])=>m.index>=start&&m.index<end)&&!/第$/.test(b.text.slice(0,m.index)))from.push([m.index,m.index+m[0].length])
  }
  if(strict)for(const m of b.text.matchAll(/(?:降|少|涨|多|跌|减少|增长|上升|增加)了一半/gu)){
   const end=m.index+m[0].length
   from.push([end-2,end])
  }
  const rows=[]
  for(const [pos,end] of from.sort((a,b)=>a[0]-b[0])){
   const at=characterAt(b,pos)
   if(!pos||at<=b.start||at>=b.end)continue
   rows.push([pos,at,end])
  }
  if(rows.length)gates[b.id]=rows
 }
 if(Object.keys(gates).length)time.captionGates=gates
}

// Avoid an orphan unit on a new line. Keep the spoken clock even when the
// editor chooses to wrap a long cue without changing the source SRT.
export function readingPages(time){
 const map={}
 for(const b of time.beats){
  const cuts=[]
  let start=0
  for(const [stop,when] of [...(time.captionBreaks?.[b.id]||[]),[b.text.length,b.end]]){
   const left=b.text.slice(start,stop)
   const words=Array.from(left.matchAll(/(?:第|百分之|[负正+−-])?[0-9]+(?:[.,][0-9]+)*(?:个?亿|万|千)?(?:美元|人民币|港元|个百分点|个?小时|个?月|卡时|[%％元台天周人张倍年])?|[a-zA-Z]+|./gu))
   const widths=words.map(m=>[...m[0]].reduce((n,ch)=>n+(/[\u0000-\u007f]/.test(ch) ? .6 : 1),0))
   let i=0
   while(i<words.length){
    let width=0,j=i,best=-1
    for(;j<words.length;j++){
     if(j>i&&width+widths[j]>14)break
     width+=widths[j]
     if(width>=4&&/[，。？！；：,;?!：、]$/.test(words[j][0]))best=j+1
    }
    if(j===words.length)break
    if(best>i)j=best
    else if(words.length-j===1&&j-i>=4)j-=2
    while(j<words.length&&/^[，。？！；：,;?!：、]$/.test(words[j][0]))j++
    if(j>=words.length)break
    const pos=start+words[j].index,at=characterAt(b,pos)
    if(at>(cuts.at(-1)?.[1]??b.start)&&at<when)cuts.push([pos,at])
    i=j
   }
   if(stop<b.text.length)cuts.push([stop,when])
   start=stop
  }
  if(cuts.length)map[b.id]=cuts
 }
 if(Object.keys(map).length)time.captionPages=map
 time.program=true
}

// A number embedded in a lead-in (for instance the term in "B选项8周后")
// must not appear with the tag at the start of the shot. Derive a separate
// clock from the original text even when burned-in captions are disabled.
export function titleClock(time,schedule){
 const table={}
 let first=0
 for(const {shot:p,t0,seconds} of schedule.plan){
  if(!p.spoken||!p.title||!['rv-h-figure','rv-h-question','rv-h-verdict','rv-h-contrast','rv-numberpair'].includes(p.scene))continue
  const title=p.title,spans=Array.from(title.matchAll(amounts),m=>[m.index,m[0]])
  for(const m of title.matchAll(/[+−-]?\d+(?:[.,]\d+)*/gu)){
   if(!spans.some(([i,s])=>i<=m.index&&m.index<i+s.length))spans.push([m.index,m[0]])
  }
  if(!spans.length)continue
  while(first<time.beats.length&&time.beats[first].end<=t0+.000001)first++
  let text=''
  const clocks=[]
  for(let j=first;j<time.beats.length&&time.beats[j].start<t0+seconds-.000001;j++){
   const b=time.beats[j]
   for(let n=0;n<b.text.length;n++){
    const stamp=characterAt(b,n)
    if(stamp<t0-.000001||stamp>=t0+seconds-.000001||/\s/u.test(b.text[n]))continue
    text+=b.text[n];clocks.push(stamp)
   }
  }
  const key=title.replace(/\s+/gu,''),offset=text.indexOf(key)
  const entries=[]
  for(const [index,word] of spans.sort((a,b)=>a[0]-b[0])){
   const token=word.replace(/\s+/gu,'')
   const pos=offset>=0&&text.lastIndexOf(key)===offset?offset+title.slice(0,index).replace(/\s+/gu,'').length:
    text.indexOf(token)===text.lastIndexOf(token)?text.indexOf(token):-1
   if(pos<0||clocks[pos]==null)continue
   entries.push({index,word,at:clocks[pos]})
  }
  if(entries.length)table[Math.round(t0*time.fps)]=entries
 }
 if(Object.keys(table).length)time.titleGates=table
}
