(function(g){
'use strict'
// UTF-8 SRT. Timestamps are authoritative, glyph positions are estimates.
const id=i=>'b'+String(i+1).padStart(2,'0')
function cue(text,start,end,i,verbatim=false){
 const clean=text.replace(/<[^>]*>/g,'').replace(/\s+/g,' ').replace(/[<>]/g,'').trim()
 if(!clean)throw Error('空字幕 '+id(i))
 // Keep one beat per cue. Add split markers only when necessary.
 let s=verbatim?clean:''
 if(!verbatim)for(let part of clean.split(/(?<=[，？：。；！、])/)){
  while(part.length>16){
   // Protect grouped amounts, rates, dates, decimals and Latin product names.
   const locked=[...part.matchAll(/(?:(?:但是|可是|不过|然而|但)?(?:你猜怎么着|万万没想到|问题来了|重点来了|转折来了|先别急|有意思的是|奇怪的是|结果呢|然后呢)|百分之[零〇一二两三四五六七八九十百千点\d.]+|[零〇一二两三四五六七八九十百千点]+(?:个?万亿|个?亿|万元|美元|人民币|元|个百分点|个月)|[+\-−￥$]?\d+(?:,\d{3})*(?:\.\d+)?(?:[-/年]\d{1,4})*(?:\s?(?:个?百分点|个?基点|[%％]|[百千万亿]?[美欧日]?元|[年月日天倍股杯辆家吨]|万亿|亿|万))?|[a-zA-Z]+(?:[-.][a-zA-Z0-9]+)*)/g)]
   const safe=i=>!/[\uD800-\uDBFF]/.test(part[i-1])&&!locked.some(m=>i>m.index&&i<m.index+m[0].length)
   const cuts=Array.from({length:16},(_,k)=>16-k).filter(safe)
   const j=cuts.find(i=>i>=6&&/[、。；！ ,，]/.test(part[i-1]))??
     cuts.find(i=>i>=5&&i<=14&&/^(?:但是|但你猜|你猜怎么着|所以|同时|其中|只是|实际|结果|增长|下降|剩下|还要|也就|如果|那么|而且|可能|就能|需要|升到|升至|增至|从百分之|降到|降至|变成|涨到|跌到)/.test(part.slice(i)))??
     cuts.find(i=>i<=14&&i>=5)??cuts[0]??locked[0]?.[0].length??14
   if(j>=part.length)break
   s+=part.slice(0,j)+(/[,，、。；！：？]/.test(part[j-1])?'':'，');part=part.slice(j)
  }
  s+=part
 }
 return {id:id(i),start,end,text:s,wav:'',chars:s.split('').map((c,j)=>[c,start+(end-start)*j/s.length])}
}
function parseSrt(src,duration=Infinity,verbatim=false){
 const stamp=s=>{const m=s.match(/^(\d+):([0-5]\d):([0-5]\d)[,.](\d{1,3})$/)
 if(!m)throw Error('SRT 时间格式错误 '+s)
 return +m[1]*3600 + +m[2]*60 + +m[3]+Number('0.'+m[4])}
 let prev=0
 return src.replace(/^\uFEFF/,'').replace(/\r/g,'').trim().split(/\n[ \t]*\n+/).map((block,i)=>{
  const lines=block.split('\n')
  if(/^\d+$/.test(lines[0].trim()))lines.shift()
  const m=lines.shift()?.trim().match(/^(\S+)\s*-->\s*(\S+)/)
  if(!m)throw Error('SRT 第 '+(i+1)+' 段缺时间码')
  const start=stamp(m[1]),end=stamp(m[2])
  if(start<prev-1e-6||end<=start||start>=duration||end>duration+.1)throw Error('请校对字幕重叠或越界 '+id(i))
  prev=end
  return cue(lines.join(''),start,Math.min(end,duration),i,verbatim)
 })
}


// The standalone preview has no word timestamps until a transcript is imported.
// Keep currency and percentages intact, prefer a whole clause to an arbitrary midpoint.
function phraseAt(text,progress){
 if(!text)return ''
 const width=s=>[...s].reduce((sum,c)=>sum+(/[0-9,.$% ]/.test(c)?.64:1),0)
 const line=text.split(/(?<=[，？：。；！、])/).map(part=>width(part)<=15.8?part:cue(part,0,1,0).text).join('')
 if(width(line)<=15.8)return line.replace(/。$/,'')
 const chunks=[]
 for(const part of line.split(/(?<=[，？：。；！、])/).filter(Boolean)){
  if(chunks.length&&width(chunks.at(-1)+part)<=15.8)chunks[chunks.length-1]+=part
  else chunks.push(part)
 }
 const pos=Math.max(0,Math.min(line.length-1,Math.floor(progress*line.length)))
 let end=0
 for(const chunk of chunks)if((end+=chunk.length)>pos)return chunk.replace(/[，。：]$/,'')
 return ''
}
g.ReelCaptions={id,cue,parseSrt,phraseAt}
})(globalThis)
