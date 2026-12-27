import {grounded} from './intent.mjs'
import {R,catalog,lookup} from './components.mjs'
import {timer} from './xy-track.mjs'
import {cue,id} from './timing.mjs'

const round=n=>Math.round(n*1e6)/1e6
const within=(x,min,max)=>Math.min(max,Math.max(min,x))
const keyword=/自由现金流|经营现金流|资产负债率|毛利率|净利率|复购率|市占率|销售额|营业收入|净利润|利润率|收入|利润|现金流|毛利|单位成本|固定成本|成本|价格|销量|保本|库存|周转|产能|增长|增速|回款|折扣|费率|利率|通胀|汇率|合同|政策|条件|周期|风险|转化率|市场份额|竞争|技术|效率|芯片|能源|供应链|制造|配送|交易|用户|订单|平台|行业|消费|时间|注意|关键|核心|结果|原因|证据|区别|应收账期|赎回|出资|收款|付款|融资|回购|收购|估值|交付|周转|资金|本金/
const measure=/[+＋负−-]?(?:\d+(?:,\d{3})*(?:\.\d+)?|[零〇一二两三四五六七八九十百千万亿]+(?:点[零一二三四五六七八九]+)?)(?:百万|千万|亿|万)?(?:元|美元|欧元|人民币|%|％|个基点|个百分点|倍|天|月|年|小时|分钟|秒|家|人|份|辆|件|吨|杯|单|公里|千瓦时|股|桶|次)/
const clean=s=>s.replace(/[，。；？！、,!?;\s]+$/g,'').trim()
const cut=(s,n=15)=>[...s].slice(0,n).join('')
const beatsOf=s=>s.map(x=>x.text).join('')
const plainHost=says=>({scene:'rv-rest',title:'',data:[],says,img:'街景',_audio:[]})
function contextAt(group,term){
 const hit=group.find(x=>x.text.includes(term))||group[0]
 return clean(hit.text)
}
function fraction(group,term,t0,d,def=.21){
 const hit=group.find(b=>b.text.includes(term))
 if(!hit)return def
 const t=hit.chars?.[hit.text.indexOf(term)]?.[1]??hit.start
 return +within((t-t0)/d,.06,.81).toFixed(4)
}
function info(group,t0,d){
 const str=beatsOf(group),num=str.match(measure)?.[0],word=str.match(keyword)?.[0]
 const question=/[?？]|为什么|怎么|到底|多少|是否|能不能|有什么/.test(str)
 return {str,num,word,question,where:term=>fraction(group,term,t0,d)}
}
// Extract only literal observations. Calculated charts require complete operands in the same passage.
function fromText(group,t0,d,i,previous,hasHost){
 const {str,num,word,question,where}=info(group,t0,d)
 const says=cut(str,116),img=hasHost?'街景':/港|航|船|运输/.test(str)?'码头':/生产|工厂|工业/.test(str)?'工厂':/办公|报告|政策|公告/.test(str)?'书桌':'街景'
 const rest={...plainHost(says),img}
 if(d<1.45)return rest
 const begin=s=>({...s,says})
 const chart=d>=2.8?grounded(str):null
 if(chart){
  if(hasHost&&!R.hostIds.has(chart.scene.slice(3)))chart.avatar=true
  return begin(chart)
 }
 const short=clean(group[0].text)
 if(question&&short.length>=6&&short.length<=26&&previous!=='rv-hook'){
  const k=short.search(/，|,|为什么|怎么|多少|到底/)
  const j=k>1&&k<short.length-1?k:Math.ceil(short.length/2)
  const left=clean(short.slice(0,j)),right=short.slice(j).replace(/^[，,]/,'')
  if(left&&right&&left.length<=16&&right.length<=20)return begin({scene:'rv-hook',img,title:left,data:[[right]],cues:[.1,within(where(right),.3,.68)]})
 }
 if(num&&num.length<=14&&previous!=='rv-big'){
  const line=contextAt(group,num),pos=line.indexOf(num)
  // Keep the qualifier and its direction with the figure. Never enlarge an isolated number inside an ambiguous comparison.
  const prefix=pos>=0?line.slice(0,pos):''
  const ambiguous=pos<0||/(?:没有|并非|不是|不止|负|约|近|超过|左右|不到|至少|最多|高于|低于|多于|不足|百分之|将近|可能|假设|或许|如果|预计|上限|下限)/.test(str)||measure.test(str.replace(num,''))||/^[一二两三四五六七八九](?:家|次|人|杯|年|月|天|份|件|单)$/.test(num)
  if(!ambiguous&&prefix.length<=12&&line.length<=16&&line!==num){
   const t=where(num)
   return begin({scene:'rv-big',img,title:word&&line.includes(word)?word:'',data:[[num,line]],source:'口播原句',cues:[t,Math.min(.92,round(t+.22))]})
  }
 }
 if(i&&i%3===2&&hasHost)return rest
 if(word&&previous!=='rv-cueword'){
  const line=contextAt(group,word)
  if(line.length<=16&&line!==word){
   const k=where(word)
   return begin({scene:'rv-cueword',img,title:'',data:[[word,line]],cues:[k,Math.min(.95,round(k+.26))]})
  }
 }
 if(!i||!hasHost||previous==='rv-rest'||i%3===0){
  const term=word||str.match(/(?:第一|第二|第三|最后|首先|其次|然后|接下来|回到|所以|但是|不过|如果|只要|也就是说)/)?.[0]
  if(term||!hasHost||!i){
   const value=term||cut(short,14)
   const x=68,w=within(64+value.length*48,232,886)
   if(value)return {...rest,_layers:[{kind:term?'tag':'note',x,y:!i?140:1030,w,h:99,value,from:term?where(term):.09,to:.91}],_audio:[['rv_key',term?where(term):.09,-7]]}
  }
 }
 return rest
}
export function selectShots(time,hasHost=true,sections=[]){
 const {beats,duration}=time
 R.must(beats.length,'字幕为空')
 const parts=[]
 function arrange(lo,hi){
  if(hi<=lo)return
  const stop=beats[hi]?.start??duration
  let start=lo
  for(let i=lo+1;i<hi;i++){
   const t=beats[i].start,t0=start?beats[start].start:0,secs=t-t0
   if(stop-t<1.9)break
   if(secs<2.45)continue
   // Keep operands together when the next caption completes an expression.
   const current=beatsOf(beats.slice(start,i))
   if(secs<7.8&&beats[i].end-t0<10.8&&!grounded(current)&&!grounded(beats[i].text)&&grounded(current+beats[i].text))continue
   if(secs>=5.4||/[。！？?！]$/.test(beats[i-1].text)||secs>=3.5&&/^(但是|那么|最后|第一|第二|第三|所以|然而|其实|问题|举个)/.test(beats[i].text)||beats[i].start-beats[i-1].end>=.4){
    parts.push([start,i]);start=i
   }
  }
  parts.push([start,hi])
 }
 let next=0
 for(const {lo,hi,shot} of sections){
  R.must(Number.isInteger(lo)&&Number.isInteger(hi)&&lo>=next&&hi>lo&&hi<=beats.length,'请检查真人口播分段')
  arrange(next,lo)
  parts.push([lo,hi,shot]);next=hi
 }
 arrange(next,beats.length)
 const shots=[]
 for(const [i,[lo,hi,selected]] of parts.entries()){
  const t0=lo?beats[lo].start:0,t1=beats[hi]?.start??duration
  const p=selected?structuredClone(selected):fromText(beats.slice(lo,hi),t0,t1-t0,i,shots.at(-1)?.scene,hasHost)
  if(i)p.start='@'+beats[lo].id
  if(hasHost&&R.hostIds.has(p.scene.slice(3)))p.zoom=i%3===1?1.29:1.25
  shots.push(p)
 }
 if(!shots.some(x=>x.hero)){
  const key=shots.find(x=>x.scene==='rv-big')||shots.find(x=>x.scene!=='rv-rest')
  if(key)key.hero=true
 }
 return shots
}
export function suggest(beats){
 return beats.map(b=>({id:b.id,start:+b.start.toFixed(3),end:+b.end.toFixed(3),text:b.text,candidates:catalog('scenes',b.text,4).map(x=>x.id)}))
}
export function fromScript(spec){
 let t=0
 const beats=spec.map((p,i)=>{
  const len=p.seconds??lookup(p.scene)?.seconds??4
  R.must(Number.isFinite(len)&&len>=.35&&len<=120,'第 '+(i+1)+' 镜 seconds 应为 0.35–120 秒')
  const a=t;t=round(t+len)
  return cue(p.says,a,t,i)
 })
 return {beats,duration:t,fps:30,inserts:[],pre:0}
}
export function sequence(parts,time,synthetic=false){
 const at=timer(time)
 const direct=parts.some(x=>x.until!=null)
 R.must(!(direct&&parts.some(x=>x.start!=null)),'start 和 until 只能选一种')
 R.must(parts.at(-1).until==null,'末镜不写 until，自动延伸到片尾')
 if(!direct&&parts.some(x=>x.start!=null)){
  R.must(parts.slice(1).every(x=>x.start!=null),'指定切点时，从第二镜起每镜都要写 start')
  if(parts[0].start!=null)R.must([0,time.beats[0].start].includes(at(parts[0].start)),'首镜从片头开始')
 }
 return parts.map((item,i)=>{
  const q=structuredClone(item)
  delete q.start;delete q.seconds
  if(i<parts.length-1){
   if(direct)R.must(q.until!=null,'第 '+(i+1)+' 镜缺少 until')
   else if(parts[i+1].start!=null)q.until=parts[i+1].start
   else{
    R.must(time.beats.length>=parts.length,'字幕少于镜头数。可使用秒数 start 设置切点')
    q.until='@'+(synthetic?id(i+1):time.beats[Math.floor((i+1)*time.beats.length/parts.length)].id)
   }
  }
  return q
 })
}
