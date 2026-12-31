// An offline read-through for editors. Escape both table delimiters and
// Markdown syntax in untrusted subtitles, including links and image embeds.
const cell=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
 .replace(/[\\|`*_\[\]~!]/gu,'\\$&').replace(/[\r\n]+/g,' ')
function clock(t){
 const cs=Math.round(t*100)
 return String(Math.floor(cs/6000)).padStart(2,'0')+':'+String(Math.floor(cs/100)%60).padStart(2,'0')+'.'+String(cs%100).padStart(2,'0')
}
export function outline({name,direction,shots}){
 if(!direction)throw Error('--outline 需要自动真人编排，请使用原始任务和非 classic 节奏')
 const {stats,log}=direction
 const lines=['# '+cell(name)+' · 逐句排镜','',
  [clock(stats.duration),stats.beats+' 条字幕',stats.shots+' 镜',stats.graphics+' 处图解',stats.media+' 处实拍插入',stats.camera+' 处真人原景或推近'].join('　·　'),'',
  '画面按口播顺序列出。出字时间以秒级时间码标注，SRT 行内按字估时。建议只供剪辑复核，不会显示在画面中。','']
 if(stats.review.length)lines.push('**需回听的镜号**　'+stats.review.join('、'),'')
 if(stats.revisit.length)lines.push('**建议复核画面的镜号**　'+stats.revisit.join('、'),'')
 for(const r of log){
  const p=shots[r.n-1]
  lines.push('## '+r.n+'　'+clock(r.from)+' – '+clock(r.to)+'　'+r.label+(r.hero?' · 主落点':''),'',
   '**'+r.view+'**　`'+r.scene+'`　'+cell(r.reason),'')
  if(r.onsets){
   const words=r.scene==='rv-numberpair'?p.data.map(row=>row.join(' ')):r.scene==='rv-h-contrast'?p.data[0]:[p.data[0][0]]
   lines.push('**'+cell(p.title)+'**　'+r.onsets.map((t,i)=>clock(t)+' '+cell(words[i])).join('　→　'),'')
  }
  if(r.reads)lines.push('读数 '+r.reads.map(clock).join('、')+'　结果 '+clock(r.resultAt),'')
  lines.push('| 字幕 | 时间 | 作用 | 原话 | 数字与条件 |','|---|---|---|---|---|')
  for(const b of r.sentences){
   const refs=b.values.map(v=>cell(v.text)+' @ '+clock(v.at))
   if(b.condition)refs.push('条件 @'+b.condition)
   lines.push('| @'+b.id+' | '+clock(b.from)+' | '+b.label+' | '+cell(b.text)+' | '+refs.join('、')+' |')
  }
  lines.push('')
  if(r.advice)lines.push('> '+cell(r.advice),'')
 }
 return lines.join('\n')
}
