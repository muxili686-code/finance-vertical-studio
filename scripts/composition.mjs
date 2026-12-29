// Only dimensions and normalized shot envelopes enter the local render config.
// No frame, landmark or path needs to be shipped with a reusable template.
import {R} from './components.mjs'
import {probe} from './project.mjs'
const fix=x=>+x.toFixed(4)
const names={below:'下颌以下',full:'满幅实拍',shoulder:'肩侧留白',behind:'真人前后分层',clear:'仅留真人'}
const map={flanks:'双幅对照',stack:'主画面叠特写',excerpt:'下方原文条'}
export const compositions=schedule=>schedule.plan.filter(({shot})=>R.compositionTypes[shot.scene])
function sourceRatio(file){
 try{
  const s=probe(file).streams.find(s=>s.codec_type==='video'&&!s.disposition?.attached_pic)
  if(!s?.width||!s.height)return 1
  const turn=Number(s.side_data_list?.find(x=>x.rotation!=null)?.rotation??s.tags?.rotate??0)
  return fix(Math.abs(turn)%180===90?s.height/s.width:s.width/s.height)
 }catch{return 1}
}
export function stageCompositions(p,framing,clock){
 const host=p.config.host,byFile=new Map(),table={},report=[]
 function ratio(value){
  const key=typeof value==='string'?value:value?.image
  const file=value?.clip?p.clips[value.clip]?.file:key?.startsWith('assets/img/')?p.images[key.slice(11)]:null
  if(!file)return 1
  if(!byFile.has(file))byFile.set(file,sourceRatio(file))
  return byFile.get(file)
 }
 for(const [i,{shot,t0,seconds}] of p.schedule.plan.entries()){
  const spec=R.compositionTypes[shot.scene]
  if(!spec)continue
  const cols=R.catalog[shot.scene].columns,n=Math.round(t0*30),guard=framing?.guards?.[n]
  const aspects=shot.data.flatMap(row=>row.flatMap((val,j)=>['%','*'].includes(cols[j][0])?[ratio(val)]:[]))
  const measurements=table[n]={aspects,...guard?{guard}:{}}
  const sp=host?{w:1080,h:1920,cx:host.cx,cy:host.faceY,fh:host.faceH,mask:host.foreground,...measurements}:null
  const info=R.compositionPlan(shot,sp,{t0,d:seconds,at:clock})
  const {pattern,zone,side,starts,boxes,back}=info
  let why=names[zone]
  if(zone==='shoulder')why+=pattern==='flanks'?' · 双侧':side==='left'?' · 左侧':' · 右侧'
  if(pattern!==spec.id)why+=' · '+map[pattern]
  if(zone==='below'&&guard?.moving)why+=guard.known?' · 讲者移动':' · 人脸位置不确定'
  if(zone==='clear')p.warnings.push('第 '+(i+1)+' 镜的脸部和字幕之间没有足够空间，已保留真人。请查看原片取景。')
  const layout={n:i+1,scene:shot.scene,pattern,zone,side,back,why,
   at:starts.map(k=>fix(t0+seconds*k)),regions:boxes.map(({x,y,w,h,kind})=>({x,y,w,h,kind}))}
  report.push(layout)
  const entry=p.direction?.log[i]
  if(entry)entry.composition={why,at:layout.at}
 }
 if(host&&report.length)host.compositions=table
 return report
}
// Minimum display time is measured after each clip's actual entrance.
export function clipSeconds(p,ref,ctx){
 const spec=R.compositionTypes[p.scene]
 if(!spec)return ctx.d
 const entries=R.compositionCues(p,ctx)
 const slots=p.data.flatMap(row=>row.filter((v,j)=>R.catalog[p.scene].columns[j][0]==='%'))
 const i=slots.indexOf(ref)
 if(i<0)return ctx.d
 const at=['twin','routepic'].includes(spec.id)?0:entries[i]||0
 const until=spec.id==='passes'?(entries[i+1]??1):1
 return ctx.d*(until-at)
}
