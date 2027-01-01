// Editorial guidance for the agent. Evidence comes from the script and
// registered scene families. These notes never become on-screen copy.
const topics={
 founder:['人物与创业',/创始人|联合创始|创业|接班|辞职|创立|掌门人|董事长|创办|接手|CEO/gi,'从关键选择切入，区分当时的选项和后来才知道的结果','story'],
 business:['企业与竞争',/竞争|门店|对手|市场份额|用户留存|获客|复购|转化率|扩张|销量|供应链|售罄/g,'先看业务动作，再用同口径的客户、单价或销量解释差距','biz'],
 earnings:['财报与盈利',/财报|营收|营业收入|利润|毛利率|净利率|现金流|现金周期|周转|资本开支|资本支出/g,'分开讲利润、现金和周转，在切换口径时回到讲者','report'],
 equity:['融资与股权',/增资|融资|投前|投后|持股|稀释|股份|股权|认购|表决权|并购|回购/g,'先说明谁出资和谁收款，再分开比较持股和表决权','deal'],
 macro:['宏观与政策',/央行|通胀|基点|汇率|货币政策|财政政策|降息|加息|关税|贸易差额|GDP|CPI|PMI/gi,'政策原文和生效时间单独展示，传导路径保留说话人的条件','macro'],
 market:['市场与金融事件',/股价|大盘|市值|市盈率|市净率|分红|回撤|净值|涨停|暴跌|股息|ETF/gi,'分清事件时间和行情区间，回到真人解释尚未证实的关系','market'],
 product:['AI 公司与产品',/大模型|模型调用|推理价格|词元|上下文窗口|智能体|对话模型|生成式|人工智能|\b(?:AI|API|token|LLM)s?\b/gi,'让实测画面对应操作，价格与效果分别核对版本和计费单位','tech'],
 compute:['算力与芯片',/算力|芯片|每卡时|卡时|晶圆|机架|机柜|良率|封装|显存|数据中心|GPU|HBM/gi,'区分单价、用量和总账单，核对设备、利用率和计费周期','tech']
}
export const topicNames=Object.keys(topics)
export function briefFor(passages,topic){
 const text=passages.map(s=>s.line).join('\n')
 const ranked=Object.entries(topics).map(([key,[label,pattern,guide,series]])=>{
  const terms=text.match(pattern)||[]
  const keywords=[...new Set(terms)].slice(0,6)
  const family=passages.filter(s=>s.selected?.scene.startsWith('rv-h-'+series+'-')).length
  const score=keywords.length*3+Math.min(4,terms.length)+family*3
  return {key,label,keywords,guide,score}
 }).sort((a,b)=>b.score-a.score)
 const best=topic?ranked.find(item=>item.key===topic):ranked[0]
 if(!topic&&(!best.score||!best.keywords.length&&['compute','product','founder'].includes(best.key)))return {
  topic:'general',label:'财经口播',keywords:[],guide:'先听问题，核对必要的原件或读数，把判断交还讲者',selected:'auto'}
 return {topic:best.key,label:best.label,keywords:best.keywords,guide:best.guide,selected:topic?'specified':'auto'}
}
export function priority(s,p,score,brief){
 if(!brief||!p||p.scene==='rv-h-pause'||s.caution||!s.safe)return score
 const relevant=brief.keywords.some(k=>s.line.includes(k))
 const short=p.thirdAt!=null&&(1-p.thirdAt)*s.d<.82
 const answer=s.replyTo&&s.role!=='question'
 // A verified answer to a pending question outranks an isolated number.
 // Optional focus affects emphasis only. It cannot unlock a blocked shot.
 return score+(s.focus?1000:0)+(answer?14:0)+(relevant?4:0)-(short?5:0)
}
export function connect(log,brief,focus){
 const links=[],materials=[]
 let lastQuestion=null
 for(const [i,r] of log.entries()){
  const prior=log[i-1]
  if(r.replyTo&&lastQuestion?.beatIds.includes(r.replyTo)&&lastQuestion.n<r.n){
   r.continues=lastQuestion.n
   links.push({question:lastQuestion.n,response:r.n})
   lastQuestion=null
  }
  if(['question','turn'].includes(r.role))lastQuestion=r
  if(r.role==='evidence'&&!r.match&&!r.review&&!r.marked)materials.push({n:r.n,at:r.beatIds[0],need:'核对原件',kind:'original'})
  if(r.role==='action'&&!r.match&&!r.review&&!r.marked&&!r.alternatives)materials.push({n:r.n,at:r.beatIds[0],need:'匹配原话动作',kind:'action'})
  const face=r.scene==='rv-h-pause'
  r.transition=!prior?face?'真人开场':'随第一句入画':
   face&&prior.scene!=='rv-h-pause'?'撤下前景，回到真人':
   face?'保持真人':r.continues?'承接第 '+r.continues+' 镜，按原话揭晓':
   r.role==='evidence'?'对准原件':r.match?.to?'动作结束回切':r.calculation?'按读数逐项建立':'跟随原话切换'
 }
 const hero=log.find(r=>r.hero)
 return {brief:{...brief,opening:1,focus:hero?.n??null,closing:log.at(-1).n,
  ...(focus?{requested:'@'+focus,applied:!!hero?.beatIds.includes(focus)}:{})},links,materials}
}
