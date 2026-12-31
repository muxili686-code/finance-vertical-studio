// Pure data layer. No DOM and no dependence on playback direction.
(function(g){
'use strict'
const {catalog,photos,props}=g.ReelData
const bank=[...g.ReelSounds,...g.XYData.bank]
const sounds=new Map(bank.map(x=>[x.id,x]))
const themes={
 gold:['#f7cb78','#80d8c6','#121b20','#25353b'],
 jade:['#81e5be','#f5c678','#0b2120','#173933'],
 blue:['#91c8ff','#7be1d6','#101d33','#253a5b']
}
const layers={
 tag:['栏目角标','行业观察'],name:['讲者姓名','研究员 · 小周'],source:['来源条','来源 · 公司公告'],
 metric:['数字强调','+12.8%'],delta:['变化对照','12% → 18%'],date:['时间标记','2026 年一季度'],
 note:['解释便签','按同一口径比较'],warning:['条件提示','情景假设'],stamp:['判断印章','待验证'],
 ring:['手绘圈注',''],arrow:['指向箭头',''],under:['荧光划线',''],
 step:['章节进度','2 / 5'],question:['问号贴纸','？'],strike:['划掉原词','误区'],quote:['短引语','现金流也要看'],
 percent:['占比圆环','68'],code:['证券标识','示例公司 / 000000'],timer:['倒计时','5'],pin:['定位标记','上海'],
 scale:['刻度进度','75'],divider:['分节线','第二部分'],ribbon:['折角标签','样本一'],compare:['并列对照','收入 / 利润'],
 frame:['取景边框',''],tick:['手写对勾',''],cross:['交叉否定',''],target:['十字定位',''],
 serial:['序号徽章','01'],versus:['对决圆标','VS'],fraction:['上下比值','净利润 / 营业收入'],chip:['代码标签','CPI'],
 legend:['图例双色','线上 / 线下'],meter:['强度指示','3'],foot:['脚注编号','1 / 数据为示例'],labelpin:['引线批注','注意这里'],
 mini:['迷你趋势','5,8,6,10,12'],type:['打字短句','再看一条证据'],receipt:['合计贴条','合计 / 320 元'],rangebar:['区间游标','64']
}
const hostIds=new Set(['ask','badges','pivot','big','quote','rule','question','close'])
const variable={badges:[2,3],chain:[2,4],bridge:[3,6],cost:[2,5],diverge:[2,5],sum:[3,6],route:[2,5],time:[2,5],check:[2,4],index:[3,6],limit:[3,6],heat:[2,5],funnel:[2,5],focus:[2,4]}
const has=(o,k)=>Object.hasOwn(o,k)
const finite=n=>Number.isFinite(n)&&Math.abs(n)<=1e10
const must=(ok,msg)=>{if(!ok)throw Error(msg)}
function plain(s,n=16,blank=false){
 must(typeof s==='string'&&(blank||s.trim())&&[...s].length<=n&&!/[<>\x00-\x1f]/.test(s),'请输入 '+n+' 字以内的纯文本')
}
const local=s=>typeof s==='string'&&/^assets\/(?:img|studio)\/[\p{L}\p{N} _-]+(?:\/[\p{L}\p{N} _-]+)*\.(?:png|jpe?g|webp)$/iu.test(s)
function media(value,isProp=false){
 if(!isProp&&value&&typeof value==='object')return g.Reels.checkMediaRef(value)
 must(typeof value==='string'&&(has(isProp?props:photos,value)||local(value)),'请选择内置素材，或填写 assets/img/ 下的 PNG、JPG、WebP 文件')
}
function calendarDate(s){
 must(/^\d{4}-\d{2}-\d{2}$/.test(s)&&Number.isFinite(Date.parse(s))&&new Date(s).toISOString().slice(0,10)===s,'请使用有效的 YYYY-MM-DD 日期')
 return Date.parse(s)
}
const sum=a=>a.reduce((s,x)=>s+x,0)
const nf=new Intl.NumberFormat('en-US',{maximumFractionDigits:4})
const fmt=n=>nf.format(Math.abs(n)<.00005?0:n).replace(/^-/, '−')
const signed=n=>(n>=.00005?'+':'')+fmt(n)
const pct=n=>fmt(Math.round(n*1e4)/100)+'%'
function compute(p){
 if(catalog[p.scene]?.presenter)return g.Reels.presenterCompute(p)
 if(catalog[p.scene]?.feature)return g.Reels.focusCompute(p)
 const id=p.scene.slice(3),rows=p.data,[a,b,c]=rows[0]||[], u=p.unit||''
 const nums=rows.flat().filter(x=>typeof x==='number'),v=rows.map(r=>r[1])
 const positive=msg=>must(nums.every(n=>n>=0),msg||'数量或金额不能为负')
 const delta=v[1]-v[0]
 switch(id){
 case 'inspect':must(b>=0&&b<=100&&c>=0&&c<=100,'放大镜坐标为 0 到 100');break
 case 'price':positive();return ['销售额',fmt(a*b)+u]
 case 'margin':return ['变动  /  '+signed(delta*100)+' 个基点',signed(delta)+' 个百分点']
 case 'surprise':return [v[0]>0?'相对预期  '+signed(delta/v[0]*100)+'%':'基准非正 · 仅看差额',signed(delta)+u]
 case 'cash':return a>0?['经营现金流 ÷ 净利润',pct(b/a)]:['净利润非正 · 现金流减利润',signed(b-a)+u]
 case 'bridge':return ['合计',fmt(sum(v))+u]
 case 'cost':positive();return [sum(v)>100?'超出金额':'未列项前余额',fmt(Math.abs(100-sum(v)))+' 元']
 case 'even':{
  positive()
  const diff=Math.round((a-b)*1e6)/1e6
  if(diff<=0)return ['单位贡献不为正',c===0?'零销量保本':'无法保本']
  return ['保本销量',fmt(Math.ceil(Math.round(c*1e6)/Math.round(diff*1e6)))+u]
 }
 case 'drivers':positive();return ['销售额变动',signed(rows[1][1]*rows[1][2]-b*c)+u]
 case 'compound':{
  must(a>=0&&b>=-100&&b<=1000&&Number.isInteger(c)&&c>=1&&c<=40,'起点非负，变动率 −100 至 1000，期数 1 至 40')
  const total=a*(1+b/100)**c
  must(total<1e13,'数值过大，请换算单位');return ['第 '+c+' 期末',fmt(total)+u]
 }
 case 'budget':positive();return [a>=b+c?'月度结余':'月度缺口',fmt(Math.abs(a-b-c))+u]
 case 'scenario':positive();return ['基准情景',fmt(rows[1][1]*rows[1][2])+u]
 case 'dilution':positive();must(b>0&&a<=b,'总股须为正，持股不能超过总股');return ['增发后持股',pct(a/(b+c))]
 case 'saving':must(a>=0,'额外投入不可为负');return ['静态回收期',a===0?'无需回收':b<=0?'无法回收':fmt(a/b)+' 个月']
 case 'distance':must(a>=0&&b>0,'已完成非负，目标为正');return [a>b?'超出 '+fmt(a-b)+u:'还差 '+fmt(b-a)+u,pct(a/b)]
 case 'bottle':positive();return ['串联产能上限',fmt(Math.min(...v))+u]
 case 'route':positive();return ['全程用时',fmt(sum(v))+u]
 case 'range':must(a<c&&a<=b&&b<=c,'下限必须小于上限，当前值应在范围内');return ['距下限占区间长度',pct((b-a)/(c-a))]
 case 'mix':positive();must(sum(v)>0&&sum(rows.map(x=>x[2]))>0,'两期总量均须大于零');break
 case 'rank':for(let j of [1,2])must(rows.map(x=>x[j]).sort().join(',')==='1,2,3','两期名次均须是 1、2、3 且不重复');break
 case 'grid':must(a>=0&&a<=b&&b>0,'总数为正，部分介于零和总数间');return ['占比',pct(a/b)]
 case 'index':positive();must(b>0&&c>0,'首期数值均须为正');break
 case 'sum':positive();return ['累计总量',fmt(sum(v))+u]
 case 'limit':{
  must(finite(p.base),'请输入有效阈值')
  const i=v.findIndex(n=>n>p.base)
  return ['首次高于 '+fmt(p.base)+u,i<0?'未超过':rows[i][0]]
 }
 case 'before':positive();return ['后者减前者',signed(delta)+u]
 case 'calendar':{const days=(calendarDate(b)-calendarDate(a))/86400000;must(days>=0,'生效日不能早于公布日');return ['相隔自然日',fmt(days)+' 天']}
 case 'heat':positive();return ['最高读数',fmt(Math.max(...nums))]
 case 'funnel':positive();must(v[0]>0&&v.every((n,i)=>!i||n<=v[i-1]),'首项须为正，后续人数不能增加');return ['首尾转化率',pct(v.at(-1)/v[0])]
 case 'poll':positive();must(sum(v)>0,'总票数须为正');return ['有效票',fmt(sum(v))+' 票']
 }
 return g.Reels.extraCompute?.(p)??null
}
// The last reading point reveals the result. All prior points are operands.
const readings={'h-change':2,'h-cash':2,'h-rate':2,'h-term':2,'h-receipt':2,'h-share':2,'h-volume':3,'h-unit':2,
 'h-coverage':2,'h-target':2,'h-commission':2,'h-prepaid':3,'h-breakeven':3,'h-renewal':3,'h-backlog':4,'h-interest':3,'h-installments':3,
 cash:2,gross:2,debt:2}
const supportsSpeech=scene=>!!catalog[scene]?.presenter||scene==='rv-numberpair'||has(readings,scene.slice(3))
function validate(p){
 const def=catalog[p.scene]
 must(def&&has(catalog,p.scene),'未知竖屏组件 '+p.scene)
 const id=p.scene.slice(3),ex=def.example
 plain(p.title,16,def.presenter&&!def.example.title||def.feature&&!!def.media||['rest','big','cueword','roll','dissolve','hostcut','softwide','objectcut','relay','cutins','browser','pagepan'].includes(id))
 if(p.brow!=null)plain(p.brow,14,true)
 if(p.says!==undefined)plain(p.says,120)
 if(p.source!=null)plain(p.source,80,true)
 if(ex.unit!==undefined||p.unit!==undefined)plain(p.unit,6)
 if(ex.img&&!p.spoken||p.img)media(p.img)
 if(ex.prop||p.prop)media(p.prop,true)
 if(p.clip!=null)must(['window','field'].includes(id)&&typeof p.clip==='string'&&/^[a-zA-Z0-9_-]+$/.test(p.clip),'clip 只能填本地实拍目录名')
 if(p.theme!=null)must(has(themes,p.theme),'主题可选 gold / jade / blue')
 if(p.avatar!=null)must(typeof p.avatar==='boolean','avatar 需要 true 或 false')
 if(p.push!=null)must(id==='h-pause'&&finite(p.push)&&p.push>=0&&p.push<=.09,'推近幅度只适用于真人留白，范围 0–0.09')
 if(p.cutIn!=null)must(id==='h-cut'&&finite(p.cutIn)&&p.cutIn>=0&&p.cutIn<1,'实拍切入需要镜内时间比例')
 if(p.spoken!=null)must(supportsSpeech(p.scene)&&typeof p.spoken==='boolean','spoken 仅用于真人镜头并使用布尔值')
 if(p.reads!=null){
  must(p.spoken&&has(readings,id)&&Array.isArray(p.reads)&&p.reads.length===readings[id]+1&&
   p.reads.every((t,i)=>finite(t)&&t>=0&&t<1&&(!i||t>p.reads[i-1])),'reads 应按原话填入各项读数和结果的递增时间比例')
  const first=id==='h-breakeven'?1:0
  must(p.cues?.[0]===p.reads[first]&&p.cues[1]===p.reads[first+1],'reads 和 cues 的读数位置必须一致')
  if(id==='h-breakeven'||id==='h-receipt')must(p.resultAt===p.reads.at(-1),'请对齐最后一项读数和结果时间')
 }
 if(p.zoom!=null)must(finite(p.zoom)&&p.zoom>=1.25&&p.zoom<=2.5,'口播 zoom 范围 1.25 到 2.5')
 const [lo,hi]=variable[id]||[ex.data.length,ex.data.length]
 must(Array.isArray(p.data)&&p.data.length>=lo&&p.data.length<=hi,'数据行数应为 '+(lo===hi?hi:lo+'–'+hi))
 for(const row of p.data){
  must(Array.isArray(row)&&row.length===def.columns.length,'每行需填写 '+def.columns.join(' / '))
  for(const [j,k] of def.columns.entries()){
   const x=row[j]
   if(k[0]==='#')must(finite(x)&&Math.abs(x*1e6-Math.round(x*1e6))<.0001,k.slice(1)+' 需要有效数字，最多六位小数')
   else if(def.analysis&&k[0]==='%'&&p.surface==='type')must(x===null,'纯图解的素材位应填 null，使用素材时选其他衬底')
   else if(k[0]==='*'||k[0]==='%')media(x,k[0]==='*')
   else plain(x,def.columns.length===1?20:16,def.composition&&(k==='短注'||k==='物件名称')||id==='browser'||id==='pagepan'||id==='f-print'&&j===1||id==='f-strip'&&j===2)
  }
 }
 if(def.media)g.Reels.checkMediaScene(p)
 return compute(p)
}
function position(x,ctx){
 if(typeof x==='string'){
  must(x.startsWith('@')&&ctx?.at&&ctx.d>0,'字幕锚点需要本片时间轴')
  x=(ctx.at(x)-ctx.t0)/ctx.d
 }
 must(Number.isFinite(x)&&x>=0&&x<=1,'落点须在镜内，比例范围 0–1')
 return x
}
function cues(p,ctx){
 const def=catalog[p.scene]
 const a=p.cues??(def?.composition?def.example.cues:[.15,.61])
 must(Array.isArray(a)&&a.length===2,'cues 填入两个递增的比例或字幕锚点')
 const [first,last]=a.map(x=>position(x,ctx))
 must(first<last&&last<1,'两次落点须递增且早于镜尾')
 return [first,last]
}
const soundId=s=>sounds.has(s)?s:'rv_'+s
function events(p,ctx){
 let list=p._audio
 if(has(catalog,p.scene)){
  validate(p)
  const times=cues(p,ctx)
  if(catalog[p.scene].composition){
   const schedule=g.Reels.compositionCues(p,ctx)
   if(catalog[p.scene].composition.finance)times[1]=schedule[2]
  }
  if(p.scene==='rv-h-receipt'||p.scene==='rv-h-interval'){
   const result=g.Reels.resultTime(p,ctx)
   // Mark the written result. The second date alone is not the conclusion.
   if(p.scene==='rv-h-receipt')times[1]=result
   else times[0]=result
  }
  if(p.scene==='rv-h-breakeven'&&p.priceFirst)times[1]=g.Reels.resultTime(p,ctx)
  if(p.scene==='rv-f-reel'||p.scene==='rv-h-cut')g.Reels.focusCuts(p,ctx)
  if(p.reads)times[1]=p.reads.at(-1)
  list??=catalog[p.scene].sounds.map((s,i)=>[soundId(s),times[i],i?-1:-3])
 }
 list??=[]
 must(Array.isArray(list),'_audio 需要数组')
 return list.map(row=>{
  must(Array.isArray(row)&&row.length>=2&&row.length<=3&&sounds.has(row[0]),'找不到音效 ID')
  const [id,t,db=0]=row,k=position(t,ctx)
  must(k<1&&finite(db)&&db>=-48&&db<=9,'音效不能落在镜尾，增益 −48 至 +9 dB')
  return [id,k,db]
 })
}
function layerSettings(list=[],ctx){
 must(Array.isArray(list)&&list.length<=12,'每镜最多放置 12 个挂件')
 return list.map(x=>{
  must(x&&has(layers,x.kind),'未知挂件类型')
  const {kind,value=layers[kind][1],x:left=70,y=120,w=420,h=92,from=.12,to=1}=x
  plain(value,kind==='mini'?72:22,['ring','arrow','under','frame','tick','cross','target'].includes(kind))
  if(['percent','scale','rangebar'].includes(kind))must(finite(+value)&&+value>=0&&+value<=100,'占比数值在 0 到 100 之间')
  if(kind==='timer')must(Number.isInteger(+value)&&+value>0&&+value<=99,'倒计时需要 1 至 99 的整数')
  if(kind==='pin'||kind==='ribbon')must(w>=h+40,'请将挂件宽度调大到至少比高度多 40 像素')
  if(kind==='meter')must(Number.isInteger(+value)&&+value>=0&&+value<=5,'强度等级为 0–5 的整数')
  if(kind==='mini'){
   const parts=value.split(',')
   must(parts.length>=2&&parts.length<=12&&parts.every(s=>s.trim()&&finite(+s)),'趋势使用 2–12 个逗号分隔的数字')
  }
  if(['compare','legend','fraction','receipt','foot'].includes(kind))must(value.split('/').length===2&&value.split('/').every(s=>s.trim()),'请用 / 分隔两个标签')
  if(kind==='step'){
   const items=value.split('/').map(Number)
   must(items.length===2&&items.every(Number.isInteger)&&items[0]>=0&&items[1]>0&&items[0]<=items[1],'进度格式为 当前 / 总数')
  }
  must([left,y,w,h].every(finite)&&left>=0&&y>=0&&w>=64&&h>=28&&left+w<=1080&&y+h<=1310,'挂件超出画面或压住字幕，请调整坐标')
  const start=position(from,ctx),end=position(to,ctx)
  must(end>start,'挂件结束须晚于开始')
  return {kind,value,x:left,y,w,h,from:start,to:end}
 })
}
const readable=s=>s.replace(/[\s，。！？；：、？,!?;:]/gu,'').replace(/≠/g,'不等于')
function displayed(p){
 if(!p.spoken||!p.data?.length)return ''
 const [a,b]=p.data[0]
 if(p.scene==='rv-h-contrast')return a+'不等于'+b
 if(['rv-h-question','rv-h-verdict'].includes(p.scene))return p.title+a
 if(p.scene==='rv-h-figure'&&(b===p.title||p.title.includes(b)))return p.title+a
 return ''
}
function showsCaption(p,text){
 const shown=displayed(p)
 return !!shown&&readable(shown)===readable(text)
}
g.Reels={showsCaption,supportsSpeech,catalog,photos,props,calendarDate,hostIds,layers,variable,bank,sounds,themes,plain,local,has,must,fmt,pct,signed,sum,validate,compute,cues,events,soundId,layerSettings}
})(globalThis)
