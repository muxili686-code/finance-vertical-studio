// Price × volume is common to retail and compute billing. Require all
// three clauses. Quote movements as spoken, never replace "涨了" with "涨到".
import {amount} from './intent.mjs'
import {positionOf,round,caution} from './story.mjs'
import {R} from './components.mjs'

const families=[
 [/^(?:每卡时的?租金|每卡时的?价格|卡时单价)$/, /^(?:用的卡时数|卡时数|计费卡时|卡时用量)$/, /^(?:总账单|租卡账单|总租金)$/],
 [/^(?:调用单价|每次调用的?价格)$/, /^(?:调用量|调用次数)$/, /^(?:总账单|调用总费用|调用费用)$/],
 [/^(?:平均售价|销售单价|单价|每件售价)$/, /^(?:销量|销售量)$/, /^(?:销售额|总销售额)$/],
 [/^客单价$/, /^(?:订单量|成交订单数)$/, /^(?:销售额|总销售额|成交金额)$/],
 [/^(?:每度电价|电价)$/, /^用电量$/, /^(?:总电费|电费账单)$/]
]
const move=/^(?:但(?:是)?|而|可|结果)?([\u3400-\u9fff]{2,9}?)[，,]?(?:反而|却|反倒|又)?((?:降了|下降了?|少了|减少了?|跌了|降低了?|上涨了?|增长了?|涨了|增加了?|多了)(?:一半|百分之[零〇一二两三四五六七八九十百千点\d.]+|[\d.]+[%％])|(?:翻到|增至|增加到|变成|涨到|降到|是)了?原来的[零〇一二两三四五六七八九十百千点\d.]+倍)$/du
function read(text){
 const m=move.exec(text.replace(/\s+/gu,'').replace(/[，,。！!；;]+$/u,''))
 if(!m||m[2].length>10)return
 const quantity=/(一半|百分之[零〇一二两三四五六七八九十百千点\d.]+|[\d.]+[%％]|[零〇一二两三四五六七八九十百千点\d.]+倍)$/u.exec(m[2])
 if(!quantity)return
 const word=quantity[0],raw=word.replace(/^百分之|[%％倍]$/gu,'')
 if(raw!=='一半'&&!/^(?:\d+(\.\d{1,4})?|[零〇一二两三四五六七八九十百千]+(?:点[零〇一二两三四五六七八九]{1,4})?)$/u.test(raw))return
 const n=raw==='一半'?50:amount(raw)
 const multiple=word.endsWith('倍'),drop=/^(?:降|下|减|少|跌)/.test(m[2])
 const factor=multiple?n:1+(drop?-n:n)/100
 if(!Number.isFinite(factor)||factor<0||factor>1000)return
 return {name:m[1],value:m[2],factor,index:m.indices[2][0]+quantity.index}
}
export function drivers(units,lo,duration,avoid){
 const rows=units.slice(lo,lo+3)
 if(rows.length!==3||rows.some((u,i)=>u.mark&&u.mark!=='number'||i&&u.start-rows[i-1].end>.68||caution(u.text)))return
 const facts=rows.map(b=>read(b.text))
 if(!facts.every(Boolean)||!families.some(group=>group.every((re,k)=>re.test(facts[k].name))))return
 const [a,b,c]=facts,cut=rows[0].cut,reveal=rows[2].cut
 const end=units[lo+3]?.cut??duration,span=reveal-cut,tail=end-reveal
 if(Math.abs(a.factor*b.factor-c.factor)>1e-7)return {concern:'单价和数量变化与总额变化不一致，回听口径及其他费用'}
 if(avoid.includes('rv-numberpair')||avoid.includes('rv-h-figure'))return {skip:'栏目排除了量价对照中的组件'}
 const at=facts.map((f,i)=>positionOf([rows[i]],rows[i].text.replace(/\s+/gu,'')[f.index],f.index))
 if(at.some(x=>x==null)||span<2.7||span>10||tail<1.65||tail>7||at[1]-at[0]<.72||reveal-at[1]<.62||end-at[2]<.6)
  return {concern:'量价对照停留不足，保留原话'}
 const last=round((at[2]-reveal)/tail)
 const pair={scene:'rv-numberpair',title:'单价与用量',data:[[a.name,a.value],[b.name,b.value]],spoken:true,
  cues:at.slice(0,2).map(t=>round((t-cut)/span))}
 const result={scene:'rv-h-figure',title:c.name,data:[[c.value,c.name]],spoken:true,cues:[last,round(Math.min(.97,last+.29/tail))]}
 try{R.events(pair);R.events(result)}catch{return {concern:'量价对照无法完整显示，保留原话'}}
 return {pair,result}
}
