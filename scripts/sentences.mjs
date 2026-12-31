// Read each subtitle fragment before scoring cuts. Never normalise a quoted
// value into another currency, a new period, or a calculated result.
const values=/第[零一二两三四五六七八九十百\d]+(?:天|年|个月|周)|百分之[零〇一二两三四五六七八九十百千点\d.]+|[+−-]?(?:\d+(?:,\d{3})*(?:\.\d+)?|[零〇一二两三四五六七八九十百千]+(?:点[零〇一二三四五六七八九]+)?)\s*(?:(?:个?万亿|个?亿|千万|百万|万)?(?:美元|人民币|港元|欧元|日元|元|块钱?|件|份|杯|人|单|家|台|辆)|个百分点|个基点|[%％]|个?万亿|个?亿|万|倍|分钟|小时|个月|天|周|年|岁|页)/gu
const option=/^(?:选项|方案)?[AB甲乙](?:选项|方案|[，、：:]|每|第|先|一次|拿|付|存|投|领)/i
const choice=/两个(?:方案|选项|选择)|二选一|选哪(?:一)?个|怎么选|选哪种|你选谁/
const illustration=/举个例子|打个比方|比如|就像|案例|故事|有个(?:人|年轻人|朋友|客户)|有一(?:位|家)/
const explanation=/核心|本质|秘诀|关键|归根结底|这就是|这叫|所谓|称为|意味着|也就是说|的[\u4e00-\u9fff]{2,4}是/
const contrast=/^(?:前期|后期|原来|现在|一边|另一边|一方面|另一方面|相比|而是|同样的条件|明明|却选择)|不等于|并不代表|而不是/
const scenario=/假设|假如|如果|倘若|假定|设想一下|打个比方/
const step=/^第[零一二两三四五六七八九十百\d]+(?:天|年|个月|周)/
const end=/[。！？?!；;][”’」]?$/u
const bare=s=>s.replace(/[\s，。？！；！?!：:、]/gu,'')

function intent(b,line){
 if(b.mark||b.unsure)return b.unsure?'hold':b.mark
 if(b.role==='turn'||b.role==='evidence')return b.role
 if(choice.test(line))return 'choice'
 if(b.role==='question')return 'question'
 if(scenario.test(line))return 'condition'
 if(option.test(line))return 'option'
 if(illustration.test(line))return 'case'
 if(contrast.test(line))return 'compare'
 if(explanation.test(line))return 'concept'
 if(step.test(line))return 'sequence'
 if(/^(?:总共|总计|累计|合计|实际[上收到]|结果是)/.test(line))return 'answer'
 if(b.values.length&&b.role==='setup')return 'number'
 return b.role
}
const intentions={choice:'选择题',option:'选项',case:'案例',concept:'概念',compare:'对照',sequence:'分期读数',condition:'条件'}

// The raw index is local to this fragment, including repeated words.
export function readSentences(units){
 let condition,pendingChoice
 for(const [i,b] of units.entries()){
  const prev=units[i-1],line=bare(b.text)
  b.values=Array.from(b.text.matchAll(values),m=>({
   text:m[0],at:+(b.chars?.[m.index]?.[1]??(b.start+(b.end-b.start)*m.index/b.text.length)).toFixed(6)
  }))
  b.intent=intent(b,line)
  const adjacent=prev&&b.start-prev.end<=.68&&!prev.mark&&!b.mark&&!prev.unsure&&!b.unsure
  // An option is not the answer to the preceding choice. Only move the
  // reply marker when a later, explicit outcome names one of the options.
  if(pendingChoice&&(!adjacent||b.start-pendingChoice.start>25||b.risk||
     ['question','case','turn','close','condition'].includes(b.intent)))pendingChoice=null
  if(b.intent==='choice'&&!b.risk)pendingChoice={id:b.id,start:b.start,options:[]}
  if(pendingChoice&&b.intent==='option')pendingChoice.options.push(b)
  if(pendingChoice&&b.intent==='answer'&&b.values.length){
   const key=line.match(/^(?:实际上|最后|结果是|最终|答案是)(?:方案|选项)?([AB甲乙])/i)?.[1]
   if(key&&pendingChoice.options.some(u=>bare(u.text).replace(/^(?:方案|选项)/,'')[0].toUpperCase()===key.toUpperCase())){
    for(const item of pendingChoice.options)if(item.replyTo===pendingChoice.id)delete item.replyTo
    b.replyTo=pendingChoice.id
    pendingChoice=null
   }
  }
  if(condition&&(!adjacent||end.test(prev.text)||i-condition.index>5||b.start-condition.start>14||
     ['choice','question','turn','case','close'].includes(b.intent)))condition=null
  if(scenario.test(line))condition={index:i,id:b.id,start:b.start}
  if(condition)b.condition=condition.id
  if(!adjacent||prev.risk||b.risk||end.test(prev.text))continue
  const before=bare(prev.text)
  // Keep incomplete clauses and explicit conditions with their own outcome.
  // These are preferences, never a reason to cross a protected calculation.
  if(/^的(?:\d|百分之)/.test(line)&&/工资|收入|利润|本金|成本|销售额|预算/.test(before)||
     /[%％]/.test(before)&&/^(?:年化|年|月)?(?:收益率|回报率|利率|毛利率|净利率|转化率|复购率)/.test(line)||
     /(?:关键|答案|秘诀|核心)(?:就)?是(?:[两二三四五六七八]个字)?$/.test(before)||
     /^连续\d+(?:天|周|个月|年)$/.test(line)&&/每|翻倍/.test(before)||
     /^(?:累计|总共|合计|总计)/.test(line)&&/^连续/.test(before)||
     /^同样的条件/.test(line)&&/开始$/.test(before)||
     /^后期/.test(line)&&/^前期/.test(before)||
     step.test(before)&&(step.test(line)||/^每[天周年月](?:翻倍|递增|递减|增加|减少)/.test(line))||
     b.intent==='choice'&&prev.intent==='choice')b.link=true
  if(b.intent==='option'||b.intent==='sequence'&&prev.intent==='option'||b.intent==='choice'&&prev.intent!=='choice'||
     b.intent==='case'&&/^(?:比如|举个|就像|打个)/.test(line)||
     /^(?:前期|每[月周年](?:固定)?(?:拿出|存下|投入|用))/.test(line)||
     prev.link&&i>=2&&/个字$/.test(bare(units[i-2].text))||
     prev.intent==='choice'&&b.intent!=='choice'||prev.intent==='sequence'&&b.intent!=='sequence'||
     /^(?:实际[上收到]|答案是|最终|结果是)/.test(line))b.newIdea=true
 }
}

export function sentenceLog(b,roles){
 return {id:b.id,offset:b.offset,from:b.start,to:b.end,text:b.text,role:b.role,
  intent:b.intent,label:intentions[b.intent]||roles[b.intent],values:b.values,
  ...(b.condition?{condition:b.condition}:{}),...(b.risk||b.unsure?{review:true}:{})}
}

// High confidence editorial opportunities which still need a human decision.
// Suggestions stay in the plan. They never supply data or invented props.
export function suggestion(s){
 if(!s.safe||s.mark==='hold'||s.locked)return
 const has=k=>s.units.some(b=>b.intent===k)
 const condition=s.units.find(b=>b.condition)?.condition
 if(condition&&s.units.some(b=>b.values.length))
  return '回看 @'+condition+' 的条件，核对期间、单位及限定语后再做对照'
 if(has('choice'))return '先问选择，等各选项说完再揭晓'
 if(has('option')||has('sequence'))return '按口播顺序分步呈现，分清单期和累计'
 if(has('case'))return '案例先核实人物和场景，缺少材料时留真人'
 if(has('compare'))return '核对对照对象和口径，保留转折和限制'
 if(has('concept'))return '提取原话中的定义或关键词，避免整句上屏'
 if(s.units.some(b=>b.values.some(v=>!/岁|分钟|小时|个月|天|周|年|页/.test(v.text))))return '核对数字、单位和前后条件，不补算未讲的结果'
}
