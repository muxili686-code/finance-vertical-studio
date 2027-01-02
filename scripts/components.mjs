// A single registry shared by TypeScript/JS callers, the CLI and the stdio bridge.
import {formats} from './formats.mjs'
import '../template/lib/finance-fx.js'
import '../template/lib/finance-geo-doc.js'
import '../template/lib/xy-data.js'
import '../template/lib/xy-motion.js'
import '../template/lib/reel-catalog.js'
import '../template/lib/reel-sounds.js'
import '../template/lib/reel-core.js'
import '../template/lib/reel-topics.js'
import '../template/lib/reel-media.js'
import '../template/lib/reel-focus.js'
import '../template/lib/reel-focus-view.js'
import '../template/lib/reel-presenter.js'
import '../template/lib/reel-desk.js'
import '../template/lib/reel-desk-view.js'
import '../template/lib/reel-composition.js'
import '../template/lib/reel-finance-film.js'
import '../template/lib/reel-finance-film-view.js'
import '../template/lib/reel-analysis.js'
import '../template/lib/reel-analysis-biz.js'
import '../template/lib/reel-analysis-report.js'
import '../template/lib/reel-analysis-deal.js'
import '../template/lib/reel-analysis-macro.js'
import '../template/lib/reel-analysis-market.js'
import '../template/lib/reel-analysis-story.js'
import '../template/lib/reel-analysis-tech.js'
import '../template/lib/reel-analysis-view.js'
import '../template/lib/reel-composition-view.js'
import '../template/lib/reel-collage-view.js'
import '../template/lib/reel-presenter-view.js'
import '../template/lib/reel-recipes.js'
import '../template/lib/reel.js'
import './reel-mix.js'
const R=globalThis.Reels
export {R}
const scenes={}
for(const [id,d] of Object.entries(R.catalog)){
 const {label,group,use,columns,example,seconds,sounds}=d
 const host=R.hostIds.has(id.slice(3))
 scenes[id]={id,label,group,use,host,seconds,...(d.feature||d.presenter)?{portrait:true}:{},...d.media?{media:d.media}:{},...(d.composition?{composition:d.composition}:{}),...(d.analysis?{analysis:d.analysis,namedExample:R.namedAnalysis(example),reading:R.analysisRead(example)}:{}),columns:columns.map(k=>({
  name:k.replace(/^[#%*]/,''),type:({'#':'number','%':'media','*':'prop'})[k[0]]||'text'
 })),rows:R.variable[id.slice(3)]||[example.data.length,example.data.length],sounds:sounds.map(R.soundId),example}
}
for(const example of FinanceFX.examples()){
 const id=example.scene,{label,group,shape}=FinanceFX.list[id]
 scenes[id]={id,label,group:'图解 · '+group,use:shape,seconds:4,example}
}
for(const [id,d] of Object.entries(XYStudio.catalog)){
 scenes[id]={id,label:d.label,group:'同步动效',use:d.guide,example:d.example,seconds:+Math.min(12,Math.max(2,d.t1-d.t0)).toFixed(3)}
}
const registries={
 scenes,
 formats:Object.fromEntries(Object.entries(formats).map(([k,{make,...f}])=>[k,f])),
 layers:Object.fromEntries(Object.entries(R.layers).map(([id,[label,value]])=>[id,{id,label,example:{kind:id,value,x:68,y:115,w:420,h:100,from:.12,to:1}}])),
 sounds:Object.fromEntries(R.bank.map(({id,name,kind,note,file,lead,duration,peak})=>[id,{id,label:name,group:kind,use:note,file,lead,duration,peak}])),
 recipes:Object.fromEntries(Object.entries(R.recipes).map(([id,{name,shots}])=>[id,{id,label:name,scenes:shots.map(s=>s.scene),example:{name:id,shots:R.prepare(id).map(({shot,seconds})=>({...shot,seconds}))}}])),
 photos:Object.fromEntries(Object.keys(R.photos).map(id=>[id,{id,label:id}])),
 props:Object.fromEntries(Object.keys(R.props).map(id=>[id,{id,label:id}]))
}
export const counts=Object.fromEntries(Object.entries(registries).map(([k,v])=>[k,Object.keys(v).length]))
const synonyms={
 同比:'同比 增幅 同期',客单价:'均价 单价',盈亏:'保本 毛利 利润',利润:'利润 毛利 毛利率',现金流:'现金 月净流出',
 股权:'增发 持股 穿透',成本:'成本 开支 贡献 拆账',销量:'数量 量价 销量',增速:'同比 增长 复合',政策:'公告 生效 适用 条款',
 采访:'对话 评论 回复',证据:'来源 资料 摘录 原文 取证',科普:'概念 术语 例子',供应链:'物流 产地 仓库 串联',开场:'问题 设问 反差 开头 悬念',
 结尾:'回扣 收尾 条件 结论',口播:'真人 讲者 人物',历史:'年表 年鉴 时期',地图:'航线 地图',回本:'回收 保本',
 资金流:'资金 方向 出资 传导 资金卡',连剪:'按句连剪 相关视频',小窗:'讲者 圆窗 下讲者',底表:'底表 净额',原图:'原文 定位 资料',利息:'利息 本金',
 跟踪:'移动 引线 定位',跟随:'引线 移动 实物',签约:'合同 首款 交付',尾款:'合同 分笔 收款',续费:'续约 新签 订阅',年费:'预付 均摊 订阅',订阅:'续约 预付 服务期',交货:'交付 履约 在手',
 抽成:'佣金 抽佣 扣佣',费率:'费率 佣金 平台',打平:'保本 销量',合同对比:'原文 对照 条款',截图:'原件 高亮 划线',ai:'token 模型 调用 计费',算力:'token 计费 服务',进度:'完成 计划 交付',偿付:'到期 资金 覆盖',细节:'放大 局部',
 数字:'数值 读数 数字',电商:'销售 单价 订单 优惠券',用户:'转化 复购 客户',对照:'比较 对照 对比',比较:'对照 对比 差额'
}
function score(item,q){
 if(!q)return 1
 const fields=[item.id,item.label,item.group,item.use,item.analysis?.terms.join(' '),item.analysis?.measure.name,item.analysis?.series==='tech'?'AI':'',item.analysis?.layout,item.example?.title,item.example?.says,item.columns?.map(x=>x.name).join(' ')]
 const text=fields.filter(Boolean).join(' ').toLowerCase()
 if(q===item.id||q===item.label)return 500
 const match=w=>w==='ai'?/(?:^|[^a-z])ai(?:$|[^a-z])/.test(text):text.includes(w)
 let s=match(q)?80:0
 if(s&&item.label.toLowerCase().includes(q))s+=16
 const names=q.split(/[和与及、]/u).filter(k=>k.length>=2)
 if(names.length>1&&names.every(match))s+=70
 if(item.analysis){
  const {terms,measure}=item.analysis
  const alias=[...terms,measure.name].map(t=>t.toLowerCase())
  if(alias.includes(q))s+=210
  else if(alias.some(t=>t.length>=3&&q.includes(t)))s+=105
 }
 const parts=new Set(q.split(/[\s，。？、,!?和与的]+/u).filter(Boolean))
 for(const [k,words] of Object.entries(synonyms))if(q.includes(k))for(const w of words.split(' '))parts.add(w)
 for(let i=0;i<q.length-1;i++)if(/^[\p{Script=Han}]{2}$/u.test(q.slice(i,i+2)))parts.add(q.slice(i,i+2))
 for(const w of parts)if(match(w))s+=(item.label.includes(w)?6:1)*Math.min(w.length,8)
 return s
}
export function catalog(type='scenes',q='',limit=500){
 R.must(Object.hasOwn(registries,type),'选择 '+Object.keys(registries).join(' / '))
 R.must(typeof q==='string'&&q.length<=5000&&Number.isInteger(limit)&&limit>0&&limit<=500,'请输入简短的查询词和正整数条数')
 return Object.values(registries[type]).map(item=>[score(item,q.trim().toLowerCase()),item]).filter(([k])=>k>0).sort(([a],[b])=>b-a)
  .slice(0,limit).map(([,item])=>{const {id,label,group}=item;return {id,label,...group?{group}:{}}})
}
// Standalone scene and layer jobs never inherit example provenance or URLs.
// Keep example(id) unchanged for callers that use the original positional data.
export function portableShot(shot){
 const {source,showSource,...rest}=shot
 if(rest.scene==='fx-webshot')delete rest.url
 if(rest.scene==='fx-docpage')delete rest.page
 return rest
}
export function layerShot(item){
 const layer=structuredClone(item.example)
 if(item.id==='source')layer.value='同一报告期'
 return {scene:'rv-rest',img:'书桌',title:'',data:[],says:'这笔钱最后去了哪里？',_layers:[layer]}
}
export const surfaces=['auto','open','ink','paper','type']
function singleJob(item,isLayer,surface){
 const shot=isLayer?layerShot(item):portableShot(structuredClone(item.namedExample||item.example))
 if(surface!==undefined){
  R.must(item.analysis&&surfaces.includes(surface),'只有高级财经图解可选衬底 '+surfaces.join(' / '))
  shot.surface=surface
  if(surface==='type')for(const key of item.media.slots)shot.data[key]=null
 }
 if(!isLayer)shot.seconds=item.seconds
 return {schema:'vertical/1',director:'pro',sound:'off',shots:[shot]}
}
export function detail(id,type,surface){
 const found=type?Object.hasOwn(registries,type)&&registries[type]:Object.values(registries).find(o=>Object.hasOwn(o,id))
 R.must(found&&Object.hasOwn(found,id),'未找到 '+id+'，请用 catalog 查询')
 const item=structuredClone(found[id])
 if(found===scenes||found===registries.layers)item.job=singleJob(item,found===registries.layers,surface)
 else R.must(surface===undefined,'只有高级财经图解可选衬底')
 return item
}
// Preserve the historical precedence of formats and recipes on ambiguous IDs.
export function taskExample(id='coffee',type,surface){
 const order=['formats','recipes','scenes','layers']
 const key=type??order.find(k=>Object.hasOwn(registries[k],id))
 R.must(order.includes(key),'未找到可执行的模板 '+id+'，请用 catalog 查询 '+order.join(' / '))
 const item=detail(id,key,surface)
 return item.job??item.example
}
export const example=id=>detail(id,'scenes').example
export const recipe=id=>detail(id,'recipes').example
export const lookup=scene=>Object.hasOwn(scenes,scene)?scenes[scene]:null
export function overview(){
 return {schema:'vertical/1',counts,themes:Object.keys(R.themes),commands:[
  'node agent.mjs render speech.mp4 [--srt speech.srt] [--out done.mp4]',
  'node agent.mjs inspect speech.mp4 [--pace calm|balanced|brisk|classic] [--out draft.json]',
  'node agent.mjs inspect speech.mp4 --srt speech.srt --outline plan.private.md',
  'node agent.mjs inspect examples/conversation.json --topic earnings --focus "@b07"',
  'node agent.mjs sheet speech.mp4 --srt speech.srt [--library 素材目录]',
  'node agent.mjs compare projects/上轮工程 projects/本轮工程',
  'node agent.mjs revise projects/上轮工程/edit.agent.json 修改.private.json --out v2.private.json',
  'node agent.mjs render speech.mp4 --srt speech.srt --director pro [--profile 栏目.private.json]',
  'node agent.mjs catalog scenes 利润 8','node agent.mjs show rv-price',
  'node agent.mjs show rv-h-report-fcf','node agent.mjs example h-capround',
  'node agent.mjs example rv-h-report-gross --surface type --out gross.private.json',
  'node agent.mjs example <id> [scenes|layers|recipes|formats] [--out task.private.json]',
  'node agent.mjs capture <https-url> --when 口播词 --mark 网页原文 --out evidence.json',
  'node agent.mjs setup-vision','node agent.mjs index-media folder','node agent.mjs find folder "画面描述" [--kind video] [--board matches.private.html]',
  'node agent.mjs render speech.mp4 --media-dir folder','node agent.mjs scout speech.mp4','node agent.mjs render speech.mp4 --find-media local [--pool stock.private.json]','node agent.mjs render speech.mp4 --find-media web',
  'node agent.mjs catalog scenes 视频','node agent.mjs render speech.mp4 --library 素材目录 [--media-mode auto|single]','node agent.mjs library 素材目录 --out materials.json',
  'node agent.mjs render speech.mp4 --library materials.json','node agent.mjs catalog formats','node agent.mjs show cashflow formats','node agent.mjs example earnings','node agent.mjs validate job.json',
  'node agent.mjs render job.json [--size 720|1080] [--out video.mp4]',
  'node agent.mjs doctor','node agent.mjs setup-asr','node agent.mjs mcp-config'
 ]}
}
