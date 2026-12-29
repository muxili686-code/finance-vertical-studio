// Anchor each visible operand to its own place in the transcript. This pass
// only accepts already validated formulas. It never supplies a missing value.
import {amount} from './intent.mjs'
import {positionOf,round,bounded} from './story.mjs'
import {R} from './components.mjs'

const number=String.raw`(?:\d+(?:,\d{3})*(?:\.\d+)?|[〇零一二两三四五六七八九十百千]+(?:点[〇零一二两三四五六七八九]+)?)`
const operand=new RegExp('百分之('+number+')|('+number+')(个月|亿元|万元|美元|元|万件|万吨|万单|台|单|份|家|人|户|件|辆|套|个|吨|杯|次|天|%|％)','gu')
const pct='%'
function required(p){
 const [a,b,c,d,v]=p.data[0],u=p.unit
 const alike=(...xs)=>xs.map(x=>[x,u])
 switch(p.scene){
  case 'rv-h-change':case 'rv-h-cash':return alike(b,d)
  case 'rv-h-rate':return [[b,pct],[d,pct]]
  case 'rv-h-receipt':case 'rv-h-term':return [[b,'天'],[d,'天']]
  case 'rv-h-share':return alike(d,b)
  case 'rv-h-volume':return alike(b,d,v)
  case 'rv-h-unit':case 'rv-h-coverage':return alike(a,b)
  case 'rv-h-target':return alike(b,a)
  case 'rv-h-commission':return [[a,u],[b,pct]]
  case 'rv-h-prepaid':return [[a,u],[b,'个月'],[c,'个月']]
  case 'rv-h-breakeven':case 'rv-h-renewal':return alike(a,b,c)
  case 'rv-h-backlog':return alike(a,b,c,d)
  case 'rv-h-interest':case 'rv-h-installments':return [[a,u],[b,pct],[c,pct]]
  case 'rv-cash':case 'rv-debt':case 'rv-gross':return alike(a,b)
 }
}
export function alignCalculation(s,p){
 if(!p?.data?.length)return p
 const spec=required(p)
 if(!spec)return p
 const line=s.line.replace(/\s+/g,'')
 const tokens=[...line.matchAll(operand)].filter(m=>
  !(p.scene==='rv-h-commission'&&m.index===0&&m[0]==='一单')&&
  !(m[0]==='一天'&&line[m.index-1]==='同')
 ).map(m=>({
  value:amount(m[1]??m[2]),unit:m[1]!=null||m[3]==='％'?pct:m[3],word:m[0],index:m.index
 }))
 // Disallow an extra amount, a reordered unit or incompatible literal amounts.
 // A receipt can additionally state the *checked* difference between its dates.
 if(['rv-h-rate','rv-h-volume','rv-h-change'].includes(p.scene)){
  const before=spec[0][0],after=spec[1][0]
  if((/降到|降至|下降到|降低到|下跌至|跌至|跌到|回落到/.test(line)&&after>=before)||
     (/上涨到|涨到|涨至|增长到|提高到|升至|升到|增至/.test(line)&&after<=before))return null
 }
 const receipt=p.scene==='rv-h-receipt'
 const stated=receipt&&p.resultAt!=null
 if(tokens.length!==spec.length+(stated?1:0)||spec.some(([value,u],i)=>value!==tokens[i]?.value||u!==tokens[i]?.unit))return null
 if(stated&&(tokens[2].unit!=='天'||tokens[2].value!==Math.abs(spec[0][0]-spec[1][0])))return null
 const start=t=>positionOf(s.units,t.word,t.index)
 const inputs=tokens.slice(0,spec.length).map(t=>start(t)-s.t)
 if(inputs.some((t,i)=>!Number.isFinite(t)||t<-.002||t>s.d||i&&t-inputs[i-1]<.14))return null
 const last=inputs.at(-1)
 const hold=s.d-last
 const terminal=stated?start(tokens.at(-1))-s.t:last+bounded(hold*.43,.17,.52)
 // Stop an unreadable flash when there is no time to see a result.
 if(hold<.5||s.d-terminal<.32||terminal<=last)return null
 const reads=inputs.concat(terminal).map(t=>round(Math.max(0,t/s.d)))
 const times=p.scene==='rv-h-breakeven'?[reads[1],reads[2]]:reads.slice(0,2)
 const shot={...p,spoken:true,reads,cues:times}
 if(receipt||p.scene==='rv-h-breakeven')shot.resultAt=reads.at(-1)
 try{R.events(shot)}catch{return null}
 return shot
}
