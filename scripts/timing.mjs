// UTF-8 SRT. Timestamps are authoritative, glyph positions are estimates.
export const id=i=>'b'+String(i+1).padStart(2,'0')
export function cue(text,start,end,i){
 const clean=text.replace(/<[^>]*>/g,'').replace(/\s+/g,' ').replace(/[<>]/g,'').trim()
 if(!clean)throw Error('空字幕 '+id(i))
 // Keep one beat per cue. Add split markers only when necessary.
 let s=''
 for(let part of clean.split(/(?<=[，？：])/)){
  while(part.length>16){
   const pos=Math.max(...['、','。','；','！',' ', '，',','].map(c=>part.lastIndexOf(c,14)))
   let j=pos>=7?pos+1:14
   while(j>7&&/[\d.]/.test(part[j])&&/[\d.]/.test(part[j-1]))j--
   if(/[\uD800-\uDBFF]/.test(part[j-1]))j--
   s+=part.slice(0,j)+'，';part=part.slice(j)
  }
  s+=part
 }
 return {id:id(i),start,end,text:s,wav:'',chars:s.split('').map((c,j)=>[c,start+(end-start)*j/s.length])}
}
export function parseSrt(src,duration){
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
  return cue(lines.join(''),start,Math.min(end,duration),i)
 })
}

