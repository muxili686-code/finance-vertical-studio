import {usedMedia} from './materials.mjs'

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
  [clock(stats.duration),stats.beats+' 条字幕',stats.shots+' 镜',stats.graphics+' 处图解',stats.media+' 处素材入镜'+(stats.illustrated?'（其中 '+stats.illustrated+' 处配合图解）':''),stats.camera+' 处真人原景或推近'].join('　·　'),'',
  '画面按口播顺序列出。出字时间以秒级时间码标注，SRT 行内按字估时。建议只供剪辑复核，不会显示在画面中。','']
 if(direction.story){
  const {brief,links,materials}=direction.story
  if(brief){
   lines.push('## 导演安排 · '+cell(brief.label),'',cell(brief.guide),'')
   if(brief.keywords.length)lines.push('原话线索　'+brief.keywords.map(cell).join('、'),'')
   if(brief.focus)lines.push('全片重点　第 '+brief.focus+' 镜'+(brief.applied?'　按 '+brief.requested+' 指定':''),'')
   if(links.length)lines.push('问题与接续　'+links.map(x=>'第 '+x.question+' 镜 → 第 '+x.response+' 镜').join('　·　'),'')
   if(materials.length)lines.push('建议补看素材　'+materials.map(x=>'第 '+x.n+' 镜 @'+x.at+' '+x.need).join('　·　'),'')
  }
  lines.push('## 全片结构','',direction.story.sections.map(s=>clock(s.from)+' '+s.purpose+'（'+(s.first===s.last?s.first:s.first+'–'+s.last)+'）').join(' → '),'')
 }
 if(stats.review.length)lines.push('**需回听的镜号**　'+stats.review.join('、'),'')
 if(stats.revisit.length)lines.push('**建议复核画面的镜号**　'+stats.revisit.join('、'),'')
 for(const r of log){
  const p=shots[r.n-1]
  lines.push('## '+r.n+'　'+clock(r.from)+' – '+clock(r.to)+'　'+r.label+(r.hero?' · 主落点':''),'',
   '**'+r.view+'**　`'+r.scene+'`　'+cell(r.reason),'')
  if(r.transition)lines.push('衔接　'+cell(r.transition),'')
  if(r.alternatives?.length)lines.push('比较过的备选　'+r.alternatives.map(a=>cell([a.variant,a.scene].filter(Boolean).join(' · '))+(a.word?'（'+cell(a.word)+'）':'')).join('、'),'')
  if(r.match?.items)lines.push('素材进场　'+r.match.items.map(m=>clock(m.show??m.at)+' '+cell(m.word)).join('　→　'),'')
  if(r.onsets){
   const words=r.scene==='rv-numberpair'?p.data.map(row=>row.join(' ')):r.scene==='rv-h-contrast'?p.data[0]:[p.data[0][0]]
   lines.push('**'+cell(p.title)+'**　'+r.onsets.map((t,i)=>clock(t)+' '+cell(words[i])).join('　→　'),'')
  }
  if(r.reads)lines.push('读数 '+r.reads.map(clock).join('、')+'　结果 '+clock(r.resultAt)+(r.holdSeconds!=null?'　停留 '+r.holdSeconds.toFixed(2)+' 秒':''),'')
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

// Count resolved external files once per shot, even when aliases differ.
// An image/video composition contributes to both shot counts.
export function mediaCounts(p){
 const tracks={images:new Map(),clips:new Map()},shots={images:0,clips:0}
 for(const [i,shot] of p.shots.entries()){
  const refs=usedMedia([shot])
  for(const kind of Object.keys(tracks)){
   const files=new Set()
   for(const alias of refs[kind]){
    const ref=p[kind][alias],file=ref?.file||ref
    if(file)files.add(process.platform==='win32'?file.toLowerCase():file)
   }
   if(files.size)shots[kind]++
   for(const file of files){
    if(!tracks[kind].has(file))tracks[kind].set(file,[])
    tracks[kind].get(file).push(i+1)
   }
  }
 }
 const result={}
 for(const [kind,map] of Object.entries(tracks))result[kind]={shots:shots[kind],files:map.size,reused:[...map.values()].filter(ids=>ids.length>1)}
 return result
}
export function projectBrief(p,r){
 const media=mediaCounts(p),counts=new Map()
 for(const shot of p.shots)counts.set(shot.scene,(counts.get(shot.scene)||0)+1)
 const lines=['# '+cell(r.project)+' · '+(r.qc?'成片检查':'联系表审阅'),'',
  [clock(r.duration),r.beats+' 条字幕',r.shots.length+' 镜',counts.size+' 种组件',r.sheet.length+' 页联系表'].join('　·　'),'',
  '- '+(r.qc?r.qc.width+' × '+r.qc.height+'，'+r.qc.fps+' fps':'仅生成审片材料。尚未输出 MP4，音轨、黑帧和黑边待成片检查。'),
  '- '+(p.video?'保留主片音轨':p.voice?'使用提供的录音':'没有口播音轨')+'，计划音效 '+r.sounds+' 次。',
  '- '+[...counts].map(([scene,n])=>'`'+scene+'` × '+n).join('、'),'',
  '## 外部素材','',
  '| 类别 | 使用镜数 | 文件数 | 同文件跨镜复用的镜号 |','|---|---:|---:|---|']
 for(const [kind,caption] of [['images','图片'],['clips','视频']]){
  const {shots,files,reused}=media[kind]
  lines.push('| '+caption+' | '+shots+' | '+files+' | '+(reused.map(ids=>ids.join('、')).join(' / ')||'未发现')+' |')
 }
 if(r.mediaAudit){
  lines.push('','以上按已解析的文件路径统计，图和视频同镜时各计一次。另按文件内容核对了 '+r.mediaAudit.unique+' 份外部素材，发现 '+r.mediaAudit.repeated.length+' 组复用。重新编码、裁切后的副本和内置图需人工比对。')
  for(const m of r.mediaAudit.repeated)lines.push('- 第 '+m.shots.join('、')+' 镜　'+m.aliases.map(cell).join(' / ')+(m.host?' 与主片相同':''))
 }else lines.push('','按已解析的文件路径统计，图和视频同镜时两列各计一次。主片、内置素材及相同内容的异名副本需另行核对。')
 lines.push('',
  '## 审片','',r.sheet.map((_,i)=>'[第 '+(i+1)+' 页](out/sheet'+(i?'-'+String(i+1).padStart(3,'0'):'')+'.png)').join(' · '),'')
 if(r.sourcingBoard)lines.push('[检查实拍候选、切点和竖裁](sourcing.private.html)','')
 if(r.outline)lines.push('[打开逐句排镜表](outline.private.md)','')
 if(r.editing?.review.length)lines.push('- 回听第 '+r.editing.review.join('、')+' 镜。')
 if(r.editing?.revisit.length)lines.push('- 复核第 '+r.editing.revisit.join('、')+' 镜的画面与条件。')
 if(r.audit){
  const a=r.audit
  lines.push('- [栏目检查](out/program-review.json)　浏览器检查 '+a.frames+' / '+a.totalFrames+' 帧，含读数前后。发现 '+a.findings.length+' 项。')
  lines.push('- 仅检测可见文字和布局，未核实真实发音、人脸身份和素材语义。')
 }
 if(r.qc)lines.push('- 每 60 帧抽检，疑似黑帧 '+r.qc.black.length+' 处，疑似左右黑边 '+r.qc.edges.length+' 处。')
 for(const w of r.warnings)lines.push('- '+cell(w))
 lines.push('','以下项目由审片者核对后填写。','',
  '- [ ] 逐镜看完全部页面，确认画面、人物、字幕、栏目条和数字无遮挡。',
  '- [ ] 复核数字、期间、限定词和揭晓时间，检查动画开始、落定与退场。',
  '- [ ] 记录本轮修改与仍需核对的位置。成片阶段另做全程回看和试听。','')
 return lines.join('\n')
}
