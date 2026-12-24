/* Finance Studio | Universal vertical charts & editorial scenes. MIT.
   Pure SVG, no wall clock: draw(spec, progress) is seekable, 1080 x 1574.
   Data shapes use tuples so existing KIT versions can validate scene parameters. */
(function (g) {
'use strict'
const list={}, clamp=x=>Math.min(1,Math.max(0,x)),ease=x=>1-(1-clamp(x))**3
const txt=(v,n=50)=>{if(typeof v!=='string'||!v.trim()||[...v].length>n)throw Error('需要 1–'+n+' 字文本：'+v);return v}
const num=v=>{if(!Number.isFinite(v)||Math.abs(v)>1e12)throw Error('数值应为有限数字，过大时请换算单位');return v}
const rows=(v,min,max)=>{if(!Array.isArray(v)||v.length<min||v.length>max)throw Error('需要 '+min+'–'+max+' 项');return v}
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]))
const color=c=>{if(!/^#[\da-f]{6}$/i.test(c))throw Error('颜色格式 #RRGGBB');return c}
const themes={gold:['#10151b','#f1c77c','#6dd2c3','#9ab6ef','#e29583','#aba7d4'],jade:['#0b1c20','#72e0c5','#edc78d','#85b9eb','#ed9585','#ccb1ed'],blue:['#0c172a','#a0c1ff','#70d6cf','#e7c48d','#f4a7a2','#c5a7ed']}
const white='#f4f5f2',grey='#b1bcc8',rule='#374451',soft='#1c2934'
const t=(x,y,s,size=42,c=white,a='start',w=600,max=905)=>{
 const len=[...String(s)].reduce((n,ch)=>n+(/[ -~]/.test(ch)?.68:1.03),0)
 return `<text x="${x}" y="${y}" fill="${c}" font-size="${Math.min(size,max/Math.max(len,1))}" font-weight="${w}" text-anchor="${a}">${esc(s)}</text>`
}
const mid=(x,y,s,z,c,m)=>t(x,y,s,z,c,'middle',650,m)
const end=(x,y,s,z,c,m)=>t(x,y,s,z,c,'end',650,m)
const box=(x,y,w,h,c,r=0,op=1)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}" opacity="${op}"/>`
const dot=(x,y,r,c,op=1)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" opacity="${op}"/>`
const path=(d,c,w=3,extra='')=>`<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linejoin="round" ${extra}/>`
const line=(x,y,X,Y,c=rule,w=2)=>path(`M${x} ${y} L${X} ${Y}`,c,w)
const part=(k,s,dy=22)=>`<g opacity="${k}" transform="translate(0 ${(1-k)*dy})">${s}</g>`
const loop=(a,f)=>a.map(f).join('')
const safeMedia=s=>{if(!/^assets\/(?:[\p{L}\p{N}_ -]+\/)*[\p{L}\p{N}_ -]+\.(png|jpe?g|webp)$/iu.test(s))throw Error('图片使用 assets/ 下的 PNG、JPEG 或 WebP');return esc(s)}
const media=(s,x,y,w,h,k,fit='slice')=>`<svg x="${x}" y="${y}" width="${w}" height="${h}" overflow="hidden"><image href="${safeMedia(s)}" x="${-w*k/2}" y="${-h*k/2}" width="${w*(1+k)}" height="${h*(1+k)}" preserveAspectRatio="xMidYMid ${fit}"/></svg>`
const def=(key,label,group,shape,example,paint)=>{list['fx-'+key]={label,group,shape,example,paint}}
const sample=(title,summary,data,unit='',labels=[])=>({title,summary,data,unit,labels,source:'模拟数据 · 仅作演示'})
function draw(p,u=1) {
 const spec=list[p.scene];if(!Object.hasOwn(list,p.scene))throw Error('未知场景')
 if(spec.group!=='图像'&&!['fx-evidence','fx-footage','fx-chapter','fx-webshot','fx-docpage','fx-worldmap'].includes(p.scene)&&p.img)throw Error('此场景不支持图片');
 const pal=themes[p.theme||'gold'];if(!Object.hasOwn(themes,p.theme||"gold")||!Array.isArray(pal))throw Error('主题 gold / jade / blue')
 const [bg,,B,C,D,E]=pal,A=color(p.accent||pal[1]),colors=[A,B,C,D,E]
 const n=p.decimals??1
 if(!Number.isInteger(n)||n<0||n>4)throw Error('decimals 取 0–4')
 const fmt=x=>(Math.abs(num(x))<0.5*10**-n?0:x).toLocaleString('en-US',{maximumFractionDigits:n}),unit=p.unit||'',v=x=>fmt(x)+unit
 if(unit)txt(unit,6)
 if(p.labels!==undefined&&!Array.isArray(p.labels))throw Error("labels 使用数组")
 const d=rows(p.data,1,100),l=p.labels||[]
 const title=txt(p.title,9),source=txt(p.source,32),sum=txt(p.summary,23)
 const progress=clamp(num(u)),k=(at,len=.18)=>ease((progress-at)/len),step=(i,count)=>k(.06+i*.54/Math.max(1,count-1),.24)
 const focus=p.focus??-1
 if(!Number.isInteger(focus)||focus< -1||focus>=d.length)throw Error('focus 为从 0 开始的数据索引')
 if(p.reveal!=null&&(num(p.reveal)<0||p.reveal>.84))throw Error('reveal 取 0–0.84')
 if(p.region && (!p.img || p.scene!=='fx-evidence'))throw Error('region 需与财报截图一起使用')
 if(p.cues!=null){
  const cc=rows(p.cues,1,7)
  if(cc.some((x,i)=>num(x)<0||x>.98||(i>0&&x<=cc[i-1])))throw Error('cues 应在 0 到 0.98 之间递增，词锚点仅可用于工程')
 }
 const body=spec.paint({p,d,l,k,step,focus,colors,A,B,C,D,E,fmt,v,unit,progress})
 const brow=txt(p.brow||spec.label,14)
 if(spec.group==='图像')return full(p,A,body)
 return `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1574" viewBox="0 0 1080 1574" style="display:block;position:absolute;top:0;left:0;font-family:Mont,Mi,'Noto Sans SC',sans-serif;font-variant-numeric:tabular-nums">
 <defs><pattern id="fxDots" width="26" height="26" patternUnits="userSpaceOnUse"><circle cx="3" cy="3" r="1.15" fill="white" opacity=".12"/></pattern><radialGradient id="fxLight" cx=".15" cy=".18" r=".83"><stop stop-color="${B}" stop-opacity=".08"/><stop offset="1" stop-color="${B}" stop-opacity="0"/></radialGradient></defs>
 ${box(0,0,1080,1574,bg)+box(0,0,1080,1574,'url(#fxLight)')+box(0,0,1080,1574,'url(#fxDots)')}
 ${box(80,139,52,6,A)+t(153,155,brow,34,A,'start',600,510)}
 ${part(.65+.35*k(0),t(76,283,title,85,white,'start',750,610))}
 ${line(80,369,662,369)+body}
 ${part(k(.58,.18),line(80,1130,1000,1130)+box(80,1172,8,57,A)+t(112,1218,sum,47,white,'start',600,868))}
 ${t(80,1492,source,30,grey,'start',500,912)}</svg>`
}
// Editorial primitives: use local images only when present.
def('chapter','章节开篇','叙事','[序号, 上行, 下行]',sample('产业观察','规模扩大之后，利润去了哪里？',['01','收入增长','利润为何放缓']),({d,k,A,B,p})=>{
 rows(d,3,3);txt(d[0],4);txt(d[1],10);txt(d[2],10)
 return (p.img?media(p.img,80,420,920,305,.06*(1-k(0,.9)))+box(80,420,920,305,'#07121c',0,.45):
 loop(Array.from({length:16}),(_,i)=>path(`M82 ${720-i*12} Q480 ${770-i*27} 1000 ${429+i*13}`,i===7?A:rule,i===7?5:2,`pathLength="1" stroke-dasharray="${k(i*.012,.52)} 1"`)))+
 part(k(0),t(78,594,d[0],163,A,'start',700,440))+part(k(.13),t(75,882,d[1],101,white,'start',750,916))+part(k(.28),t(75,1028,d[2],101,A,'start',750,916))
})
def('thesis','核心观点','叙事','[观点第一行, 第二行, 可选第三行]',sample('经营笔记','看企业，先看它如何创造现金。',['利润写在报表里','现金留在账上']),({d,k,A,step,focus})=>{
 rows(d,2,3)
 return box(80,461,109,10,A)+loop(d,(s,i)=>part(step(i,d.length),t(76,620+i*162,txt(s,12),94,i===(focus<0?d.length-1:focus)?A:white,'start',720,920)))+line(80,1054,80+320*k(.42),1054,A,5)
})
function documentImage(p,k,A){
 const hi=p.region
 if(!hi)return media(p.img,122,563,836,292,0,'meet')
 const [w,h,x,y,r,b]=rows(hi,6,6).map(num)
 if(Math.min(w,h,r,b)<=0||x<0||y<0||x+r>w||y+b>h)throw Error('region 须在原图内')
 const ratio=Math.min(836/w,292/h)
 return media(p.img,122,563,836,292,0,'meet')+box(540+(x-w/2)*ratio,709+(y-h/2)*ratio,r*ratio*k(.19,.37),b*ratio,A,0,.48)
}
def('evidence','资料取证','叙事','[出处或文件名, 2–4 行摘录]，focus 指定行索引，可配 img',sample('原文怎么看','核对会计期间，再比较两个数字。',['示例年报  /  附注 03','报告期截至十二月末','本表金额均以万元列示','比较数字已按同口径调整']),({d,p,focus,k,A})=>{
 rows(d,3,5);const f=focus<1?2:focus
 return part(k(.01),box(80,428,920,629,'#eeeae0',10)+t(122,511,txt(d[0],22),38,'#304151','start',700,832)+line(122,546,958,546,'#a9aba4')+
 (p.img?documentImage(p,k,A)+box(119,902,841*k(.21,.38),87,A,2,.73)+t(135,964,txt(d[f],21),44,'#172329','start',650,793):
 loop(d.slice(1),(s,i)=>box(114,589+i*109,i+1===f?846*k(.22,.38):0,84,A,3,.75)+t(135,648+i*109,txt(s,21),42,'#172329','start',i+1===f?720:450,800))))
})
def('timeline','时间脉络','叙事','[[时间, 事件, 补充说明] × 3–5]',sample('公司进程','从单一产品走向多市场经营。',[['2017','首店开业','探索产品与客群'],['2020','拓展线上','建立自营渠道'],['2024','跨区经营','统一采购与物流']]),({d,k,A,B,step,focus})=>{
 rows(d,3,5);const h=520/(d.length-1)
 return line(283,478,283,998)+line(283,478,283,478+520*k(.06,.81),B,4)+loop(d,([date,title,note],i)=>{
 const y=478+h*i,c=(focus<0?i===d.length-1:i===focus)?A:B
 return part(step(i,d.length),end(238,y+12,txt(date,9),39,c,163)+dot(283,y,17,c,.24)+dot(283,y,8,c)+t(335,y+13,txt(title,13),49,white,'start',650,655)+t(335,y+66,txt(note,20),34,grey,'start',450,655))
 })
})
def('compare','多维对照','分析','labels 为两列名称，data 为 [[维度, 左, 右] × 2–5]',sample('策略对照','比较两条路径，需要看相同维度。',[['核心投入','固定资产','研发人才'],['获客渠道','线下门店','线上平台'],['扩张约束','开店周期','边际成本']],'',['模式 A','模式 B']),({d,l,A,B,step,focus})=>{
 rows(d,2,5);rows(l,2,2);let h=520/d.length
 return mid(469,484,txt(l[0],8),49,A,296)+mid(831,484,txt(l[1],8),49,B,296)+loop(d,([a,b,c],i)=>part(step(i,d.length),line(80,539+h*i,1000,539+h*i)+(focus===i?box(80,540+h*i,920,h-2,A,6,.09):'')+t(91,555+h*(i+.5),txt(a,7),37,grey,'start',500,200)+mid(469,555+h*(i+.5),txt(b,9),42,white,310)+mid(831,555+h*(i+.5),txt(c,9),42,white,310)))
})
def('map','关系拆解','分析','labels 为中心节点，data 为 [[节点, 关系] × 2–4]，均由左指向右',sample('产业链','同一个平台连接多种角色。',[['生产方','采购订单'],['物流方','履约委托'],['消费者','商品交付']],'',['平台']),({d,l,k,A,B,step})=>{
 rows(d,2,4);rows(l,1,1)
 return box(80,644,267,149,A,12)+mid(214,736,txt(l[0],6),47,'#10202b',232)+loop(d,([s,r],i)=>{
 const y=480+i*481/(d.length-1),a=step(i,d.length)
 return path(`M347 719 C430 719 435 ${y} 558 ${y} H698`,B,4,`pathLength="1" stroke-dasharray="${a} 1"`)+part(a,path(`M680 ${y-11} l18 11 -18 11`,B,4)+box(716,y-54,282,108,soft,10)+mid(857,y+15,txt(s,7),42,white,248)+mid(599,y-25,txt(r,6),32,B,192),0)
 })
})
def('matrix','二维定位','分析','labels 为横纵轴，data 为 [[名称, x, y] × 2–7]，坐标 0–100',sample('业务组合','相同投入下，业务的位置各不同。',[['业务 A',21,72],['业务 B',68,82],['业务 C',31,23],['业务 D',80,31]],'',['成长性','现金贡献']),({d,l,A,B,step,focus})=>{
 rows(d,2,7);rows(l,2,2)
 return box(551,476,443,266,B,4,.07)+line(110,478,110,1016)+line(110,1016,995,1016)+path('M552 476V1016 M110 746H994',grey,2,'stroke-dasharray="9 10"')+t(91,441,txt(l[1],12)+' ↑',34,grey)+end(992,1080,txt(l[0],12)+' →',34,grey)+loop(d,([s,x,y],i)=>{
 if(Math.min(num(x),num(y))<0||Math.max(x,y)>100)throw Error('定位数值范围为 0–100')
 const X=110+x*8.84,Y=1016-y*5.4,c=focus===i?A:B
 return part(step(i,d.length),dot(X,Y,28,c,.17)+dot(X,Y,12,c)+t(X+(x>75?-28:28),Y+11,txt(s,7),35,white,x>75?'end':'start',600,213))
 })
})

function amounts(d,min=2,max=5) {
 rows(d,min,max)
 const total=d.reduce((s,[label,x])=>{txt(label,9);if(num(x)<0)throw Error('金额不能为负');return s+x},0)
 if(total<=0)throw Error('合计必须大于零')
 return total
}
def('flow','资金流向','机制','labels 为资金来源，data 为 [[去向, 金额] × 2–5]',sample('资金去向','流带宽度代表金额，合计自动生成。',[['产业投资',56],['偿还债务',28],['现金储备',16]],'亿元',['融资款']),({d,l,A,B,step,colors,k,v,fmt})=>{
 const total=amounts(d);rows(l,1,1);let sy=613
 return t(85,465,txt(l[0],9),42,grey)+t(82,561,v(total),79,A,'start',700,545)+box(83,613,23,245,A,4)+loop(d,([label,x],i)=>{
 const y=426+i*636/d.length,h=245*x/total,w=(636-28*d.length)*x/total,c=colors[i],a=step(i,d.length),q=sy;sy+=h
 const center=y+304/d.length,z=426+(q-613)/245*(636-28*d.length)+28*i
 return part(a,`<path d="M108 ${q} C350 ${q} 370 ${z} 633 ${z} v${w} C370 ${z+w} 350 ${q+h} 108 ${q+h}Z" fill="${c}" opacity=".38"/>`+box(635,z,14,w,c)+line(651,z+w/2,671,center,c,2)+t(680,center-10,label,38,white,'start',600,307)+t(680,center+41,v(x),40,c,'start',700,312),0)
 })
})
def('cost','成本拆解','机制','labels 为总额名称、余额名称，base 为收入，data 为 [[成本项, 金额] × 1–4]',{...sample('收入拆解','利润等于收入减去各项成本。',[['原料',32],['渠道',21],['履约',15]],'元',['单件收入','剩余利润']),base:100},({p,d,l,A,B,D,v,k,step})=>{
 rows(l,2,2);const total=amounts(d,1,4),net=num(p.base)-total
 if(p.base<0)throw Error('收入不能为负')
 const all=[[l[0],p.base],...d,[l[1],net]],w=910/all.length,scale=437/Math.max(total,p.base),zero=536+p.base*scale
 let val=p.base
 return line(80,zero,1000,zero,grey)+loop(all,([label,x],i)=>{
 const last=i===all.length-1,first=i===0,c=last?(net<0?D:B):first?A:'#c38d78'
 const from=first||last?0:val,to=first?p.base:last?net:val-x;val=to
 const X=86+w*i,Y=zero-from*scale,H=(from-to)*scale,a=step(i,all.length)
 return part(a,box(X,Math.min(Y,Y+H*a),w-34,Math.max(1,Math.abs(H*a)),c,3)+
 (!last?path(`M${X+w-34} ${Y+H} h34`,grey,2,'stroke-dasharray="5 4"'):'')+
 mid(X+(w-34)/2,Math.min(Y,Y+H)-22,(first||last?'':'−')+v(x),39,c,w-8)+mid(X+(w-34)/2,1055,txt(label,7),36,white,w-9),0)
 })
})
def('ledger','动态账单','机制','[[项目, 单价, 数量] × 1–5]，负单价表示抵扣，labels 可自定义总计',sample('年度账本','按实际数量逐项核算支出。',[['服务订阅',45,12],['课程学习',159,2],['交通出行',80,6],['年度优惠',-120,1]],'元',['年度合计']),({d,l,A,B,k,step,v,fmt})=>{
 rows(d,1,5);let total=0
 const h=402/d.length
 return t(85,451,'项目',34,grey)+mid(552,451,'单价 × 数量',34,grey)+end(995,451,'金额',34,grey)+
 loop(d,([s,x,q],i)=>{if(num(q)<0)throw Error('数量不能为负');total+=num(x)*q;const y=490+(i+.5)*h
 return part(step(i,d.length),line(83,490+i*h,997,490+i*h)+t(85,y+14,txt(s,8),42,white,'start',600,292)+mid(549,y+14,fmt(x)+' × '+fmt(q),37,grey,288)+end(995,y+14,v(x*q),42,x<0?B:white,282))})+
 part(k(.68),line(80,912,1000,912,A,3)+t(83,1025,txt(l[0]||'合计',9),43,white,'start',600,330)+end(998,1029,v(total),80,A,570))
})
def('packing','排列模拟','机制','data 为 [列数, 行数]，labels 为方形和圆形名称。等宽正交排列',sample('空间利用','仅比较等宽截面的正交排列。',[5,4],'',['方形截面','圆形截面']),({d,l,A,B,k,step})=>{
 rows(d,2,2);rows(l,2,2);const [cols,rs]=d
 if(!d.every(x=>Number.isInteger(x)&&x>=1&&x<=12))throw Error('行列为 1–12 的整数')
 const w=Math.min(420/cols,386/rs)
 return loop(l,(s,i)=>{const cx=300+480*i,x=cx-cols*w/2,y=712-rs*w/2,c=i?A:B
 return mid(cx,468,txt(s,9),44,white,400)+box(x,y,w*cols,w*rs,i?'#704d39':'#364353')+
 loop(Array.from({length:cols*rs}),(_,j)=>{const X=x+j%cols*w,Y=y+Math.floor(j/cols)*w
 return part(k(.04+i*.19+.32*j/(cols*rs),.17),i?dot(X+w/2,Y+w/2,w/2,c):box(X,Y,w,w,c),0)+line(X,Y,X+w,Y,soft,1.5)+line(X,Y,X,Y+w,soft,1.5)})+
 part(k(.64),mid(cx,998,i?'78.54%':'100%',63,c)+mid(cx,1061,'截面覆盖率',32,grey))})
})
def('pricing','价格筛选','机制','base 为原价，data 为 [[路径, 条件, 优惠额, 附加费] × 2–4]',{...sample('同品不同价','优惠和额外费用都要计入实付。',[['直接购买','无条件',0,0],['领取优惠','限时领券',25,0],['会员购买','含本次分摊费',38,9]],'元'),base:120},({d,k,step,A,B,p,v})=>{
 rows(d,2,4);if(num(p.base)<0)throw Error('原价不能为负')
 return t(85,467,'统一标价',41,grey)+end(994,476,v(p.base),65,A,618)+loop(d,([name,cond,cut,fee],i)=>{
 const a=step(i,d.length),y=529+i*564/d.length
 if(num(cut)<0||cut>p.base||num(fee)<0)throw Error('请检查优惠或附加费')
 return part(a,line(85,y,997,y)+t(85,y+62,txt(name,7),41,white,'start',650,296)+t(85,y+114,txt(cond,12),31,grey,'start',450,325)+mid(547,y+80,'−'+v(cut)+'  +'+v(fee),36,grey,280)+end(995,y+86,v(p.base-cut+fee),55,B,280))
 })
})
def('supply','供需推演','机制','data 为 [需求截距, 需求斜率绝对值, 供给截距, 供给斜率, 需求截距改变量]，线性模型',sample('需求变动','供给不变时，观察新均衡点。',[90,1,10,1,30]),({d,k,A,B,C,fmt})=>{
 rows(d,5,5);d.forEach(num)
 const [a,b,c,m,delta]=d
 if(b<=0||m<=0||c<0||Math.min(a,a+delta)<=c)throw Error('需正斜率系数、非负供给截距和正均衡量')
 const q0=(a-c)/(b+m),q1=(a+delta-c)/(b+m),qx=Math.max(q0,q1)*1.57,py=Math.max(a,a+delta,c+m*qx)*1.05
 const X=q=>155+795*q/qx,Y=y=>974-462*y/py,h=k(.18,.58),q=q0+(q1-q0)*h
 const demand=(a,col,ds='')=>path(`M155 ${Y(a)}L${X(Math.min(qx,a/b))} ${Y(Math.max(0,a-b*qx))}`,col,5,ds)
 return line(155,501,155,974,grey)+line(155,974,971,974,grey)+t(84,468,'价格',32,grey)+end(972,1027,'数量',32,grey)+t(310,456,'供给',36,B)+t(481,456,'需求',36,A)+
 line(155,Y(c),X(qx),Y(c+m*qx),B,6)+demand(a,grey,'stroke-dasharray="10 11"')+demand(a+delta*h,A)+dot(X(q0),Y(c+m*q0),9,grey)+dot(X(q),Y(c+m*q),14,A)+
 path(`M155 ${Y(c+m*q)}H${X(q)}V974`,grey,2,'stroke-dasharray="6 6"')+
 mid(540,1085,'均衡量  '+fmt(q0)+' → '+fmt(q1)+'     均衡价  '+fmt(c+m*q0)+' → '+fmt(c+m*q1),39,white,907)
})
def('footage','纪录片镜头','叙事','[地点或主题, 镜头说明]，img 为本地图片，clip 为 [帧目录名, fps, 帧数]，不传时显示构图参考线',{...sample('现场观察','实拍画面应与此刻讲述的动作一致。',['生产现场','从组装到出货']),source:'构图示意 · 请替换为授权素材'},({p,d,k,A,B})=>{
 rows(d,2,2);let s=p.img
 if(p.clip){const [dir,fps,n]=rows(p.clip,3,3)
 if(!/^[a-zA-Z0-9_-]+$/.test(dir)||num(fps)<=0||!Number.isInteger(n)||n<1)throw Error('检查 clip 目录和帧数')
 s='assets/clips/'+dir+'/'+String(Math.min(n,1+Math.floor((p._sec||0)*fps))).padStart(4,'0')+'.jpg'
 }
 return (s?media(s,70,420,940,646,p.clip?0:.08*k(0,1)):
 box(70,420,940,646,soft)+loop([1,2],i=>line(70+940*i/3,420,70+940*i/3,1066)+line(70,420+646*i/3,1010,420+646*i/3))+mid(540,751,'实景素材位',39,grey))+
 path('M70 514V420H164 M916 420H1010V514 M70 972V1066H164 M916 1066H1010V972',A,5)+part(k(.1),box(88,453,330,68,'#0c151e',3,.9)+t(112,501,txt(d[0],10),36,A,'start',600,280))+
 part(k(.39),box(88,941,904,106,'#07121c',2,.84)+t(119,1011,txt(d[1],18),46,white,'start',600,843))
})

def('trend','多线趋势','数据','labels 为等距时间点，data 为 [[名称, ...数字] × 1–3]',sample('增长轨迹','共用同一纵轴，保留真实波动。',[['业务甲',30,42,38,61,78],['业务乙',50,39,46,51,56]],'亿',['第一年','第二年','第三年','第四年','第五年']),({d,l,colors,k,v,fmt})=>{
 rows(l,2,24);rows(d,1,3);d.forEach(r=>rows(r,l.length+1,l.length+1))
 const vals=d.flatMap(r=>r.slice(1)).map(num),lo=Math.min(0,...vals),hi=Math.max(0,...vals)||(+!lo)
 const X=i=>257+702*i/(l.length-1),Y=x=>954-367*(x-lo)/(hi-lo)
 return loop([lo,(lo+hi)/2,hi],x=>line(248,Y(x),994,Y(x))+end(226,Y(x)+10,fmt(x),31,grey,140))+
 loop(l,(s,i)=>i===0||i===l.length-1||l.length<=6?mid(X(i),1027,txt(s,8),32,grey,133):'')+
 loop(d,([label,...values],i)=>{const c=colors[i],r=k(.04+.09*i,.62)
 return t(84+i*306,467,txt(label,8),37,c,'start',600,271)+part(k(.63),t(84+i*306,526,v(values.at(-1)),47,white,'start',700,270))+
 path(values.map((x,j)=>(j?'L':'M')+X(j)+' '+Y(x)).join(' '),c,6,`pathLength="1" stroke-dasharray="${r} 1"`)+part(k(.69),dot(959,Y(values.at(-1)),10,c),0)
 })
})
def('rank','规模排名','数据','[[项目, 非负数值] × 2–6]，自动降序',sample('业务排名','按同一期间的收入降序排列。',[['企业服务',82],['零售业务',59],['授权收入',33],['其他',12]],'亿'),({d,A,B,step,v,focus})=>{
 amounts(d,2,6);const a=[...d].sort((x,y)=>y[1]-x[1])
 return loop(a,(r,i)=>{const [s,x]=r,y=457+i*638/a.length,c=(focus<0?i===0:d.indexOf(r)===focus)?A:B
 return part(step(i,a.length),t(85,y,'0'+(i+1),32,grey)+t(163,y,s,42,white,'start',600,501)+end(995,y,v(x),46,c,320)+box(85,y+28,909,17,rule,5)+box(85,y+28,909*x/a[0][1]*step(i,a.length),17,c,5))})
})
def('mix','结构占比','数据','[[类别, 非负数值] × 2–5]，由总额计算占比',sample('收入结构','每项金额除以所有项目之和。',[['订阅',43],['服务',29],['硬件',18],['其他',10]],'万元'),({d,colors,A,B,v,step,fmt})=>{
 const total=amounts(d);let x=85
 return t(85,450,'合计',36,grey)+end(995,454,v(total),57,A,679)+loop(d,([s,m],i)=>{
 const w=910*m/total,y=715+i*388/d.length,c=colors[i],X=x;x+=w
 return part(step(i,d.length),box(X,514,w*step(i,d.length),104,c)+dot(104,y-13,10,c)+t(146,y,s,40,white,'start',600,366)+end(729,y,v(m),38,grey,250)+end(994,y,fmt(m/total*100)+'%',45,c,218))
 })
})
def('kpi','指标变化','数据','labels 为两个时期，data 为 [[名称, 基期值, 本期值] × 1–4]，基期非正时显示差额',sample('经营表现','先看基数，再判断增幅。',[['收入',180,234],['净利润',20,19],['经营现金流',-4,16]],'亿元',['上年','本年']),({d,l,A,B,D,v,fmt,step})=>{
 rows(d,1,4);rows(l,2,2)
 return mid(412,459,txt(l[0],7),35,grey,170)+mid(642,459,txt(l[1],7),35,grey,170)+end(995,459,'变动',35,grey)+loop(d,([s,a,b],i)=>{
 const h=550/d.length,y=507+i*h,change=num(b)-num(a),c=change<0?D:B
 return part(step(i,d.length),line(80,y,1000,y)+t(81,y+h*.57,txt(s,8),40,white,'start',650,224)+mid(412,y+h*.57,v(a),40,grey,195)+mid(642,y+h*.57,v(b),43,A,208)+end(995,y+h*.57,(a<=0?'差额 ':'')+(change>0?'+':'')+(a>0?fmt(change/a*100)+'%':v(change)),43,c,213))})
})

// Photo-led scenes use the same clock + typography but own their entire composition.
const atlas='assets/studio/atlas.png',cup='assets/studio/cup.png'
const pages=['harvest','roast','street','brew','bullion','cargo','factory','warehouse']
const photo=(key,x,y,w,h,scale=1)=>{
 const idx=pages.indexOf(key),i=idx%4
 if(i<0)return media(key,x,y,w,h,scale-1)
 const s=Math.max(w,h)*scale*1.012
 return `<svg x="${x}" y="${y}" width="${w}" height="${h}" overflow="hidden"><image x="${(w-s)/2-i%2*s}" y="${(h-s)/2-Math.floor(i/2)*s}" width="${s*2}" height="${s*2}" href="${idx<4?atlas:'assets/studio/industry.png'}"/></svg>`
}
const cinema=(key,scale=1)=>photo(key,0,0,1080,1574,scale)+box(0,0,1080,1574,'url(#wash)')
const hang=(s,x,y,r=0)=>`<g transform="translate(${x},${y}) rotate(${r})">${s}</g>`
const cap=(x,y,msg,c)=>box(x,y-38,51,6,c)+t(x+72,y-21,msg,32,white,'start',600,490)
const samplePhoto=(title,summary,data,img,extra={})=>({...sample(title,summary,data),source:'AI 配图  /  假设案例',img,...extra})
const banner=(x,y,str,w,c,angle)=>hang(box(0,0,w,97,c,3)+mid(w/2,68,str,56,'#14201d',w-35),x,y,angle)
const paper='#fff3d8',ink='#1b2926',accent='#ffcf6b'
const full=(p,c,body)=>`<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1574" viewBox="0 0 1080 1574" style="position:absolute;left:0;top:0;font-family:Mont,Mi,'Noto Sans SC',sans-serif">
<defs><linearGradient id="wash" x2="0" y2="1"><stop stop-color="#061717" stop-opacity=".74"/><stop offset=".46" stop-color="#0b1915" stop-opacity=".05"/><stop offset=".78" stop-color="#08110f" stop-opacity=".84"/><stop offset="1" stop-color="#071213" stop-opacity=".98"/></linearGradient>
<linearGradient id="low" x2="0" y2="1"><stop stop-color="#041310" stop-opacity="0"/><stop offset="1" stop-color="#03130e" stop-opacity=".96"/></linearGradient>
<filter id="sh" x="-30%" y="-40%" width="160%" height="200%"><feDropShadow dx="1" dy="16" stdDeviation="19" flood-color="#071110" flood-opacity=".68"/></filter></defs>
${box(0,0,1080,1574,'#101d1b')+body+box(0,1420,1080,154,'url(#low)')+t(70,1512,p.source,29,'#e0e3db','start',500,912)}</svg>`
const shaded=s=>`<g filter="url(#sh)">${s}</g>`
const art=(name,label,shape,ex,fn)=>def(name,label,'图像',shape,ex,fn)
art('object','实物压字','data 为 [主数字或大字, 追问]。img 为背景，prop 为透明物件。presenter 可用真人替代背景。',samplePhoto('一杯咖啡','钱都去哪了？',['30元','钱都去哪了？'],'street',{prop:cup,brow:'一杯咖啡',avatar:false}),({p,d,k,A,progress})=>{
 rows(d,2,2)
 const host=!!p._hostSrc,z=k(.01,.24),a=k(.12,.28),y=host?978:545
 return (host?photo(p._hostSrc,0,0,1080,1574)+box(0,555,1080,1019,'url(#low)'):cinema(p.img,1+progress*.06))+
 (host?'':cap(78,198,p.brow||p.title,A))+
 shaded(part(z,mid(540,y,txt(d[0],7),host?202:327,paper,940),56))+
 (p.prop?shaded(part(a,media(p.prop,host?49:135,host?953:431,host?356:812,host?356:812,0,'meet'),114)):'')+
 part(k(.37),banner(host?373:190,host?1118:1140,txt(d[1],12),host?615:700,A,-4))
})
art('stages','画面接力','2–4 组 [图片, 标题, 补充]，可换为 assets/ 图片',samplePhoto('从产地到门店','每一段都在增加成本。',[['harvest','采摘','咖啡鲜果'],['roast','烘焙','加工与运输'],['street','门店','租金与人工']],'street'),({p,d,k,A})=>{
 rows(d,2,4);let h=1222/d.length
 return loop(d,([image,s,sub],i)=>{
 const r=i===0?1:k(.06+.43*i/d.length,.24),y=60+h*i
 return `<svg x="0" y="${y}" width="1080" height="${(h-6)*r}" overflow="hidden">${photo(image,0,0,1080,h,1.03)+box(0,0,1080,h,'url(#low)')+box(0,0,1080,h,ink,0,.15)+t(77,h-63,'0'+(i+1),47,A)+t(179,h-61,txt(s,8),72,white,'start',700,487)+end(995,h-62,txt(sub,9),39,paper,315)}</svg>`
 })+box(0,1276,1080,148,'url(#low)')+box(0,0,1080,63,ink)
})
art('ticket','悬挂价签','data 为 [前标签, 前价格, 后标签, 后价格]，两张票可按 reveal 切换',samplePhoto('同一杯咖啡','领取优惠会改变实付价格。',['直接购买','30元','使用优惠券','9元'],'brew',{prop:cup,reveal:.5,avatar:false}),({p,d,k,A,B,progress})=>{
 rows(d,4,4)
 const r=p.reveal??.5;if(num(r)<0||r>.84)throw Error('reveal 取 0–0.84')
 const ticket=(i,x,y,rot,c)=>{
 const a=k(i?r:.02,.18)
 return part(a,hang(shaded(box(0,0,405,308,c,15)+dot(202,28,10,ink)+mid(202,102,txt(d[i*2],8),42,ink,370)+path('M19 136H387','#3c524a',2,'stroke-dasharray="10 9"')+mid(202,258,txt(d[i*2+1],8),108,ink,360)),x,y-170*(1-a),rot+(1-a)*16),0)}
 return cinema(p.img,1.06)+box(0,0,1080,1574,'#091d1a',0,.33)+cap(77,186,p.brow||'消费观察',A)+t(68,322,p.title,98,paper,'start',720,880)+
 (p.prop?shaded(media(p.prop,146,555,795,797,0,'meet')):'')+
 ticket(0,77,453,-6,paper)+ticket(1,598,394,8,A)+part(k(r+.03,.13),line(146,673,414,611,'#bc4832',9))
})
art('receipt','实景票据','base 为总额，2–5 组 [支出, 金额]，自动计算差额，labels 为总额与余额的名称',samplePhoto('一杯的账单','这里只计算列出的费用。',[['原料与包材',7],['门店租金',5],['人工分摊',6],['其他开支',4]],'roast',{base:30,unit:'元',labels:['成交价','剩余金额'],avatar:false}),({p,d,l,step,A,k,v})=>{
 const diff=num(p.base)-amounts(d),n=d.length
 const slip=box(0,0,840,954,paper,3)+loop(Array.from({length:28}),(_,i)=>`<path d="M${i*30} 953l15 15 15 -15Z" fill="${paper}"/>`)+
 t(57,107,p.title,65,ink,'start',750,720)+path('M57 161H782','#717360',3,'stroke-dasharray="11 10"')+
 t(57,246,txt(l[0]||'总额',8),48,ink)+end(781,246,v(p.base),54,ink,310)+
 loop(d,([s,x],i)=>part(step(i,n),t(57,337+i*366/n,s,42,ink,'start',550,401)+end(781,337+i*366/n,'− '+v(x),46,ink,303)))+
 path('M57 691H782','#717360',3,'stroke-dasharray="11 10"')+part(k(.68),box(47,744,746*k(.68),112,A)+t(60,819,txt(l[1]||'差额',8),51,ink,'start',700,359)+end(766,826,v(diff),74,ink,343))+
 loop(Array.from({length:72}),(_,i)=>box(215+i*5.7,888,(i*7)%4+1,31,ink))
 return cinema(p.img)+part(k(0),hang(shaded(slip),94,231+180*(1-k(0)), -3),0)
})
art('overlay','情境曲线','图片上绘制带单位与端点的趋势，data 是等距数列，labels 是首末期',samplePhoto('每日销量','单店日销量从一百杯涨到两百杯。',[100,119,112,139,163,158,175,200],'street',{unit:'杯',labels:['1 月','8 月']}),({d,l,p,k,A,v,progress})=>{
 rows(d,2,60);d.forEach(num);rows(l,2,2)
 const lo=Math.min(...d),hi=Math.max(...d),X=i=>104+866*i/(d.length-1),Y=x=>1077-383*(x-lo)/(hi-lo||1)
 const r=k(.06,.73),x=X((d.length-1)*r)
 return cinema(p.img,1+.05*progress)+box(0,0,1080,1574,'#081520',0,.39)+cap(79,188,p.brow||'趋势观察',A)+t(73,320,p.title,81,white,'start',700,614)+
 part(k(.52),t(69,501,v(d.at(-1)),142,A,'start',720,848))+
 loop([0,.333,.666,1],a=>path('M104 '+(1077-383*a)+' H970',grey,1.4,'stroke-dasharray="8 10"'))+
 `<svg x="0" y="0" width="${x+6}" height="1160" overflow="hidden">${path(d.map((n,i)=>(i?'L':'M')+X(i)+' '+Y(n)).join(' '),A,9)}</svg>`+
 dot(104,Y(d[0]),12,A)+t(93,Y(d[0])-38,v(d[0]),46,paper)+part(k(.65),dot(970,Y(d.at(-1)),38,A,.28)+dot(970,Y(d.at(-1)),15,A))+
 t(93,1174,txt(l[0],8),41,paper)+end(986,1174,txt(l[1],8),41,paper)
})
art('duet','双景抉择','两组 [照片, 条件, 结论]，reveal 控制第二幅画面的进入',samplePhoto('两种选择','同样的商品，选择可以不同。',[['street','直接下单','省时间'],['brew','花时间找券','省预算']],'street',{reveal:.45,avatar:false}),({p,d,k,A,B})=>{
 rows(d,2,2)
 const a=k(p.reveal??.45,.19)
 return loop(d,([key,s,sub],i)=>{
 const y=i?637:0,h=i?937:1273-636*a
 return `<svg x="0" y="${y}" width="1080" height="${i?937*a:h}" overflow="hidden">${photo(key,0,0,1080,i?937:1273,1.03)+box(0,0,1080,i?937:h,'#061719',0,.29)+box(0,0,1080,i?885:h,'url(#low)')+cap(74,i?388:h-213,txt(s,12),i?A:B)+t(70,i?509:h-90,txt(sub,8),102,i?A:paper,'start',750,899)}</svg>`
 })+part(a,box(0,634,1080,6,A)+hang(box(0,0,166,88,A,2)+mid(83,63,'VS',51,ink),451,601,-6),0)
})


art('pass','条件揭晓','data 为 [凭证标题, 条件, 结果]。在实拍或照片上沿虚线揭开结果。',samplePhoto('价格门槛','把优惠条件和优惠金额同时摆出来。',['会员专享','每月领取一次','立减 6 元'],'roast',{reveal:.38,avatar:false}),({p,d,k,A,B})=>{
 rows(d,3,3);const a=k(p.reveal??.38,.19),z=k(.03,.17),y=p._hostSrc?927:744
 const face=box(0,0,910,272,paper,21)+box(588,0,322,272,A,21)+box(588,0,50,272,A)+
 path('M588 8V264',ink,3,'stroke-dasharray="11 9"')+t(50,113,txt(d[0],9),66,ink,'start',750,500)+t(51,201,txt(d[1],13),40,ink,'start',500,500)+
 mid(746,159,txt(d[2],9),64,ink,275)+box(605+296*a,12,296*(1-a),248,ink,12)+part(1-a,mid(746,168,'？',85,paper),0)
 return (p._hostSrc?photo(p._hostSrc,0,0,1080,1574)+box(0,763,1080,811,'url(#low)'):cinema(p.img)+cap(78,201,p.brow||'条款拆解',A)+t(74,377,p.title,97,paper,'start',700,850))+
 part(z,hang(shaded(face),76,y,-3),85)+(!p._hostSrc?part(k(.62),mid(540,1200,p.summary,43,paper,923)):'')
})



// A named plate carries its content, never its timing or local animation state.
const contentFields=['scene','title','summary','data','labels','labelsTop','source','img','prop','brow','unit','base','marks','theme','accent','decimals','avatar']
function resolve(shots){
 const saved=new Map(),id=v=>{if(typeof v!=='string'||!/^[\p{L}\p{N}_-]{1,36}$/u.test(v))throw Error('plate 与 recall 需为 1–36 字标识');return v}
 return shots.map(s=>{
  if(s.plate==null&&s.recall==null)return s
  let o={...s}
  if(s.recall!=null){
   const prev=saved.get(id(s.recall))
   if(!prev||s.scene!==prev.scene)throw Error('recall 必须引用前面同类镜头的 plate')
   o={...JSON.parse(JSON.stringify(prev)),...s}
  }
  if(s.plate!=null){
   if(!Object.hasOwn(list,s.scene)||saved.has(id(s.plate)))throw Error('plate 仅用于 fx 场景，名称不能重复')
   saved.set(s.plate,Object.fromEntries(contentFields.filter(x=>Object.hasOwn(o,x)).map(x=>[x,o[x]])))
  }
  delete o.plate;delete o.recall
  return o
 })
}
const beat=(p,k,i,fallback,len)=>{
 const at=p.cues?.[i]??fallback,next=p.cues?.[i+1]??1
 return k(at,Math.min(len,Math.max(.001,next-at),1-at))
}
const tint=(a,s)=>a===0?'':`<g opacity="${clamp(a)}">${s}</g>`
const scaleAt=(s,x,y,z)=>`<g transform="translate(${x} ${y}) scale(${z}) translate(${-x} ${-y})">${s}</g>`
const hostLayer=p=>photo(p._hostSrc,0,0,1080,1574)+box(0,680,1080,894,'url(#low)')
const broad=(p,z=1)=>p._hostSrc?hostLayer(p):cinema(p.img,z)
const checkPhase=(p,allowed)=>{if(p.phase!=null&&!allowed.includes(p.phase))throw Error('phase 可选 '+allowed.join(' / '))}
const strokeIn=(d,c,q,w=6)=>path(d,c,w,`pathLength="1" stroke-dasharray="1" stroke-dashoffset="${1-q}" stroke-linecap="round"`)

// A single cutout bridges the question in the host's hands and the comparison.
art('spread','实物价差','两组 [名称, 数值]，prop 传透明物件。phase 用 ask 提问或 answer 定量。三次 cues 分别对应左值、右值、差额。',
 samplePhoto('同一杯咖啡','两种买法，差多少钱？',[['直接购买',32],['领券购买',9]],'brew',
 {prop:cup,avatar:false,unit:'元',brow:'价格拆解',cues:[.05,.4,.74]}),({p,d,A,B,k,progress,v})=>{
 rows(d,2,2);checkPhase(p,['ask','answer'])
 d.forEach(r=>{rows(r,2,2);txt(r[0],7);if(num(r[1])<0)throw Error('实物价差只支持非负数')})
 const ask=p.phase==='ask',host=!!p._hostSrc,qty=d.map(r=>r[1]),peak=Math.max(1e-10,...qty),a=beat(p,k,0,.05,.23),b=beat(p,k,1,.4,.22),c=beat(p,k,2,.74,.16)
 const scale=10**(p.decimals??1),q=qty.map(x=>Math.round(x*scale))
 if(!q.every(Number.isSafeInteger)||qty.some((x,i)=>Math.abs(x-q[i]/scale)>1e-9))throw Error('请调整 decimals 使显示精度与原值一致')
 const obj=(cx,cy,size)=>shaded(media(p.prop,cx-size/2,cy-size/2,size,size,0,'meet'))
 if(ask){
  return broad(p,1.05)+(!host?cap(78,157,p.brow||p.title,A)+t(72,311,p.title,103,paper):'')+
   part(a,obj(343,host?1060:758,host?505:630),115)+
   part(b,hang(shaded(box(0,0,470,170,paper,3)+dot(28,86,11,ink)+mid(250,111,txt(p.labels?.[0]||'差多少？',9),76,ink,392)),495,host?943:771,-6),83)+
   part(c,strokeIn('M550 1092Q740 1050 944 1060',A,c,9),host?0:-172)
 }
 if(host)throw Error('实物价差的真人版请用 phase: ask')
 const leftH=405*qty[0]/peak*a,rightH=405*qty[1]/peak*b,Y=997
 const stack=(i,h,u,col)=>{
  const x=i?884:196,top=Y-h
  return part(u,box(x-102,top,204,h,col,0,.18)+
   loop(Array.from({length:Math.floor(h/14)}),(_,j)=>box(x-102,Y-9-14*j,204,8,col,1,.56+j*.014))+
   box(x-107,top-4,214,7,col)+mid(x,top-50,v(qty[i]),96,col,273)+mid(x,1085,d[i][0],46,paper,267),30)
 }
 const y1=Y-leftH,y2=Y-rightH
 const delta=v(Math.abs(q[0]-q[1])/scale)
 return cinema(p.img,1.03+.08*progress)+box(0,0,1080,1574,'#071414',0,.56)+
 cap(78,164,p.brow||'价格对照',A)+t(72,298,p.title,99,paper,'start',750,925)+
 tint(c,`<path d="M298 ${y1} L782 ${y2} H298Z" fill="${A}" opacity=".18"/>`+
 strokeIn(`M298 ${y1} L782 ${y2}`,paper,c,3))+
 line(72,Y,1008,Y,'#e9e7df',2)+stack(0,leftH,a,B)+stack(1,rightH,b,A)+
 obj(540,906-33*a,382+30*a)+
 part(c,mid(540,1234,'相差 '+delta,81,A,598)+line(104,1206,217,1206,A,3)+line(863,1206,976,1206,A,3),25)
})

// Row and column views use exactly the same cell order in every cut.
art('cross','逐项对照表','labels 填 2–4 项列名，data 各行为 [对象, ...各格文字]。phase 可用 ask、row、board。from/to 为已展示行数，column 指定总结列。',
 samplePhoto('到货方式怎么选','急单先看时效，常规单再比价。',[
  ['整车','次日','整批','1,800 元'],['零担','3 天','拼车','950 元'],['快递','2 天','小件','按重计费']
 ],'warehouse',{labels:['时效','装载','运费'],column:0,brow:'运输方案',avatar:false}),
 ({p,d,l,k,A,B,focus,progress})=>{
 const n=rows(d,2,5).length,m=rows(l,2,4).length
 checkPhase(p,['ask','row','board'])
 l.forEach(x=>txt(x,6));d.forEach(r=>rows(r,m+1,m+1).forEach(x=>txt(x,9)))
 const ask=p.phase==='ask',single=p.phase==='row',host=!!p._hostSrc
 if(host&&!single)throw Error('真人底图仅支持单行 phase: row')
 if(single&&focus<0)throw Error('单行对照需指定 focus')
 const from=p.from??0,to=p.to??n,col=p.column??-1
 if(![from,to,col].every(Number.isInteger)||from<0||from>to||to>n||col< -1||col>=m)throw Error('请检查对照表 from / to / column')
 if(p.lift&&(!Number.isInteger(p.from)||from!==1||single||ask))throw Error('lift 用在已讲完第一行的总表，设置 from 为 1')
 const lift=p.lift?k(0,.26):1
 const left=65,tab=244,w=(950-tab)/m,X=j=>left+tab+w*(j+.5),Y=single?1028:1028-540*lift,h=single?192:192+(Math.min(243,632/n)-192)*lift,hdr=95
 const reveal=ask?0:single?0:beat(p,k,to-from,.78,.13)
 const shift=1-Math.min(1,progress*4),dark='#0b2124'
 const head=box(left,Y-hdr,950,hdr,paper)+t(left+26,Y-32,txt(p.labelsTop||'方式',6),42,ink,'start',760,196)+
 loop(l,(s,j)=>box(X(j)-w/2,Y-hdr,w,hdr,A,0,j===col?reveal:0)+mid(X(j),Y-32,s,43,ink,w-15))
 const band=(i,row)=>{
  const y=Y+row*h,active=single||(!ask&&i<to&&i>=from),u=single?1:ask||i>=to?0:i<from?1:beat(p,k,i-from,.05+.53*(i-from)/Math.max(1,to-from-1),.16)
  const highlight=active?u*(1-(single?0:i+1<to?beat(p,k,i+1-from,.05+.53*(i+1-from)/Math.max(1,to-from-1),.18):reveal)):0
  const rowCol=[A,B,'#adc7f7','#e6b69c','#c8c0e1'][i]
  return box(left,y,950,h-2,dark,0,.96)+box(left,y,950,h-2,rowCol,0,.06+.18*highlight)+box(left,y,8,h-2,rowCol)+
   t(left+24,y+h/2+16,d[i][0],48,rowCol,'start',720,198)+
   loop(l,(_,j)=>{
    const r=single?beat(p,k,j,.06+.62*j/(m-1),.16):u
    return line(X(j)-w/2,y+16,X(j)-w/2,y+h-17,'#456161')+
    box(X(j)-w/2+2,y,w-3,h-2,A,0,col===j?.91*reveal:0)+
    tint(1-r,mid(X(j),y+h/2+17,'?',53,'#819595'))+
    (r>0?part(r,mid(X(j),y+h/2+16,d[i][j+1],48,col===j&&reveal>.52?ink:white,w-17),35):'')
   })
 }
 const group=head+(single?band(focus,0):loop(d,(_,i)=>!i||!p.lift?band(i,i):tint(k(.20,.12),band(i,i))))
 const base=broad(p,1.05+progress*.035)
 return base+(!host?box(0,0,1080,1574,'#041115',0,single?.14:.45)+cap(78,156,p.brow||'逐项对照',A)+t(71,292,p.title,94,paper,'start',750,923):'')+
  hang(shaded(group),single?0:24*shift,single?54*shift:0,single?0:1.3*shift)+
  (!ask&&!single&&to===n?part(reveal,mid(540,1230,p.summary,50,paper,944)):'')
})

// Turn a pair of photo captions into field footage, then bring them back over the host.
art('fork','双线实景','两组 [图片, 关键词, 解释]。先点亮左侧，再切换右侧。phase 为 both 时两侧同时保留。可换真人底图。',
 samplePhoto('交付卡在哪里','先找到延误的环节。',[['factory','生产端','产线排期'],['cargo','运输端','船期延误']],'warehouse',{brow:'现场追踪',avatar:false}),
 ({p,d,k,A,B,progress})=>{
 rows(d,2,2);checkPhase(p,['both','each'])
 d.forEach(r=>{rows(r,3,3);txt(r[1],7);txt(r[2],11)})
 const host=!!p._hostSrc,both=p.phase==='both'
 const a=beat(p,k,0,.035,.17),b=beat(p,k,1,.5,.17),fin=beat(p,k,2,.85,.13)
 const top=host?915:908
 const face=host?hostLayer(p):cinema(p.img,1.04+progress*.04)+
   tint(a,photo(d[0][0],0,0,1080,1574,1.02+.15*progress))+
   tint(b,photo(d[1][0],0,0,1080,1574,1.14-.1*progress))+
   box(0,0,1080,1574,'url(#wash)')+cap(76,159,p.brow||'现场',A)+t(68,292,p.title,96,paper,'start',730,933)
 const cards=loop(d,([key,name,why],i)=>{
  const u=i?b:a,c=i?B:A,q=both?u:i?b:a*(1-b+b*fin)
  const x=i?563:68,y=top+(1-q)*29,rot=(i?1:-1)*(2.3+1.4*(1-u))
  const piece=box(-6,-6,464,311,paper)+photo(key,0,0,452,299,1.09+.04*q)+
  box(0,0,452,299,'#051110',0,.27)+box(0,0,452,299,'url(#low)')+
  box(0,0,87,65,c)+mid(43,48,'0'+(i+1),38,ink)+
  mid(226,184,name,65,white,408)+mid(226,259,why,39,c,404)
  return part(u,hang(shaded(piece)+box(0,0,452,300,'#0c1718',0,.47*(1-q)),x,y,rot),76)
 })
 return face+cards
})

// Retain a quote, then strike only the assertion and stamp the revised finding.
art('reprise','观点回扣','data 为 [提问或原说法, 结论]。phase 用 ask 留出悬念，复用该镜后用 answer 揭示。支持真人底图。',
 samplePhoto('库存复盘','下一步要核对订单和发货记录。',['库存多就是滞销？','先看周转天数'],'warehouse',{avatar:false,brow:'经营观察'}),
 ({p,d,k,A,progress})=>{
 rows(d,2,2);txt(d[0],14);txt(d[1],14);checkPhase(p,['ask','answer'])
 const ask=p.phase==='ask',host=!!p._hostSrc
 const a=beat(p,k,0,.02,.16),q=ask?0:beat(p,k,1,.38,.12),r=ask?0:beat(p,k,2,.55,.16)
 const y=host?932:731,dy=host?0:120
 const lead=host?'':cap(77,164,p.brow||'回到问题',A)+t(70,299,p.title,93,paper,'start',750,915)
 const w=Math.min(864,Math.max(365,Array.from(d[0]).length*74)),x=540-w/2
 return broad(p,1+progress*.075)+(!host?box(0,0,1080,1450,'#080f0d',0,.25):'')+lead+
   part(a,shaded(mid(540,y,d[0],82,white,906)),50)+
   tint(q,strokeIn(`M${x} ${y-17} Q492 ${y-33} ${x+w} ${y-54}`,'#ff775f',q,12))+
   part(r,hang(shaded(box(0,0,861,165,A,1)+mid(430,115,d[1],86,ink,812)),96,y+102+dy,-3.2+10*(1-r)),50)
})



// The event, band and points share a moving time axis. The path is built only up to the playhead.
art('swing','走势转折','data 为 [[时间, 数值], …]。marks 指定事件和转折的下标，labels 填事件名。五个 cues 依次标记、展开、报数、继续、再报数。',
 samplePhoto('门店日销量','新券上线后，销量先涨后回落。',[
 ['6月1日',84],['6月2日',94],['6月3日',89],['6月4日',103],['6月5日',91],['6月6日',100],
 ['6月7日',112],['6月8日',107],['6月9日',136],['6月10日',129],['6月11日',150],
 ['6月12日',146],['6月13日',119],['6月14日',124],['6月15日',105]
 ],'street',{unit:'杯',marks:[5,10],labels:['新券上线'],brow:'促销复盘',avatar:false,cues:[0,.2,.43,.58,.84]}),
 ({p,d,l,k,A,B,D,fmt,v,unit,progress})=>{
 rows(d,3,100);rows(l,1,1);txt(l[0],7);txt(unit,6)
 const [a,b]=rows(p.marks,2,2),z=d.length-1
 if(![a,b].every(Number.isInteger)||a<0||a>=b||b>=z)throw Error('marks 要依次指定事件、转折，转折后至少留一个点')
 const vals=d.map(row=>{const [label,val]=rows(row,2,2);txt(label,9);if(num(val)<0)throw Error('走势转折仅支持非负值');return val})
 if(!vals[a]||!vals[b])throw Error('两个区间的起始值都需大于零')
 if(new Set(d.map(r=>r[0])).size!==d.length)throw Error('请按时间顺序填写不同的日期或时段')
 const [pin,one,first,two,last]=[0,.2,.43,.58,.84].map((f,i)=>beat(p,k,i,f,[.14,.22,.11,.25,.12][i]))
 const pos=a+(b-a)*one+(z-b)*two,ix=Math.floor(pos),mix=(x,y,q)=>x+(y-x)*q
 const now=mix(vals[ix],vals[Math.min(ix+1,z)],pos-ix)
 const left=76,right=840,top=637,bottom=1049,W=right-left,H=bottom-top
 // Slide toward the left and widen the visible window while retaining the event.
 const anchor=.68-.3*one-.22*two,span=mix(b-a,z-a,two)
 const dx=Math.min(W*(1-anchor)/span,W/Math.max(1,pos))
 const loc=Math.min(W*anchor,dx*a),X=i=>left+loc+dx*(i-a)
 const lo=Math.min(...vals),hi=Math.max(...vals),pad=(hi-lo)*.15||hi*.1
 const raw=(hi+pad-Math.max(0,lo-pad))/4,mag=10**Math.floor(Math.log10(raw))
 const tick=Math.max(10**-(p.decimals??1),[1,1.5,2,2.5,3,4,5,6,8,10].find(x=>x*mag>=raw)*mag)
 const min=Math.max(0,Math.floor((lo-pad)/tick)*tick),max=Math.ceil((hi+pad)/tick)*tick,Y=n=>bottom-H*(n-min)/(max-min)
 const x=X(pos),y=Y(now),xa=X(a),xb=X(b)
 const points=vals.slice(0,ix+1).map((n,i)=>(i?'L':'M')+X(i)+' '+Y(n)).join(' ')+' L'+x+' '+y
 const sign=(s,e)=>vals[e]<vals[s]?D:vals[e]>vals[s]?B:paper
 const delta=(s,e)=>{
   const n=100*(vals[e]-vals[s])/vals[s],abs=Math.abs(n)
   if(!Number.isFinite(n))throw Error('请调整数值单位')
   return (n<0?'−':n>0?'+':'')+(abs>0&&abs<.05?'<0.1':abs.toLocaleString('en-US',{maximumFractionDigits:1}))+'%'
 }
 const tag=(s,e,alpha)=>{
   if(alpha<=0)return ''
   const c=sign(s,e)
   return part(alpha,t(70,442,delta(s,e),161,c,'start',760,630)+
   end(1004,369,d[s][0]+' — '+d[e][0],35,paper,337)+
   end(1004,437,fmt(vals[s])+' → '+v(vals[e]),45,white,337),16)
 }
 const fade=first*(1-Math.min(1,two*2)),showBase=(1-first)*(1-two)
 const band=(s,e,q,opacity)=>{
   if(opacity<=0)return ''
   const c=sign(s,e),w=X(e)-X(s),fill=w*q
   return part(opacity,box(X(s),top,fill,H,c,0,.13)+box(X(s),top,fill,5,c)+
     path(`M${X(s)} ${top}v${H}M${X(s)+fill} ${top}v${H}`,c,2,'stroke-dasharray="9 8"'),0)
 }
 const axis=loop(Array.from({length:1+Math.round((max-min)/tick)},(_,i)=>i*tick/(max-min)),q=>{
   const h=bottom-H*q
   return path(`M${left} ${h}H${right}`,'#efeadb',1.5,'stroke-opacity=".28" stroke-dasharray="6 7"')+
     end(1005,h+11,fmt(mix(min,max,q)),32,'#d0d7d5',139)
 })
 const ex=Math.max(190,xa),endLabel=pos>=z?z:pos>=b&&two<.01?b:ix
 return cinema(p.img,1.06+progress*.08)+
 `<defs><linearGradient id="swDark" x2="0" y2="1"><stop stop-color="#030f13" stop-opacity=".24"/><stop offset=".43" stop-color="#041214" stop-opacity=".73"/><stop offset="1" stop-color="#040d10" stop-opacity=".91"/></linearGradient>
 <linearGradient id="swGold" x2="0" y2="1"><stop stop-color="${A}" stop-opacity=".42"/><stop offset="1" stop-color="${A}" stop-opacity="0"/></linearGradient>
 <clipPath id="swClip"><rect x="${left}" y="${top-3}" width="${W+4}" height="${H+7}"/></clipPath></defs>`+
 box(0,0,1080,1450,'url(#swDark)')+cap(78,139,p.brow||'走势观察',A)+t(73,247,p.title,100,paper,'start',740,910)+
 part(showBase,t(74,438,v(vals[a]),141,A,'start',750,740),0)+tag(a,b,fade)+tag(b,z,last)+
 part(Math.min(1,two*2)*(1-last),t(74,436,v(vals[b]),135,A,'start',750,740),0)+
 line(77,518,1005,518,'#9ba69d',1.6)+t(76,581,d[a][0]+'   /   '+l[0],39,white,'start',620,637)+end(1004,580,'单位 · '+unit,32,'#d0d7d5',248)+axis+
 `<g clip-path="url(#swClip)">`+
 band(a,b,one,fade)+band(b,z,two,last)+
 `<path fill="url(#swGold)" d="${points} L${x} ${bottom} L${X(0)} ${bottom}Z"/>`+
 path(points,A,20,'stroke-opacity=".11"')+path(points,A,6,'stroke-linecap="round"')+'</g>'+
 part(pin,path(`M${xa} ${top}V1106 L${ex} 1142`,paper,2.5,'stroke-dasharray="7 6"')+
 dot(xa,Y(vals[a]),12,ink)+dot(xa,Y(vals[a]),8,paper)+
 box(ex-126,1142,252,78,paper,3)+mid(ex,1195,l[0],38,ink,224),0)+
 (two>0?dot(xb,Y(vals[b]),10,A):'')+dot(x,y,29,A,.23)+dot(x,y,13,A)+dot(x,y,6,white)+
 (x-ex>392?end(x+15,1113,d[endLabel][0],35,paper,237):'')
})



// Progressive image chain. Hold a partial state across a cut by starting the
// next shot at the previous 'to'. Geometry is a pure function of local time.
art('cascade','图解传导链','2–5 组 [图片, 动作, 短说明]。from / to 为起止已讲项数，cues 对应本镜新增项，最后可加回全景时间。',
 samplePhoto('一杯咖啡为何涨价','门店也可以自行承担部分成本。',[
  ['harvest','产地减产','可供出口的咖啡豆减少'],
  ['roast','采购价上涨','烘焙商买豆更贵'],
  ['brew','原料成本增加','每杯咖啡用豆量不变'],
  ['street','门店可能提价','部分成本转给顾客']
 ],'street',{brow:'成本传导',avatar:false}),
 ({p,d,k,A})=>{
 rows(d,2,5)
 const n=d.length,from=p.from??0,to=p.to??n,m=to-from
 if(!Number.isInteger(from)||!Number.isInteger(to)||from<0||to>n||from>to)throw Error('传导链须满足 0 ≤ from ≤ to ≤ 项数')
 const pad=x=>String(x).padStart(2,'0')
 const start=i=>.036+.655*i/Math.max(1,m-1)
 const reveal=d.map((row,i)=>{
  const [key,label,detail]=rows(row,3,3)
  if(!pages.includes(key))safeMedia(txt(key,220))
  txt(label,8);txt(detail,14)
  return i<from?1:i>=to?0:beat(p,k,i-from,start(i-from),.08)
 })
 const close=m?beat(p,k,m,.835,.155):1
 const zoom=reveal.map((v,i)=>i>=from&&i<to?v*(1-(i===to-1?close:reveal[i+1])):0)
 const lit=zoom.reduce((a,b)=>a+b,0),count=reveal.reduce((s,q)=>s+q,0)
 const gap=12,span=880,unit=(span-gap*(n-1))/n,stretch=Math.min(162,unit*.77)
 const X=107,top=275
 let y=top
 const panels=d.map((_,i)=>{
  const h=unit+(zoom[i]-lit/n)*stretch
  const row={y,h,mid:y+h*.5};y+=h+gap
  return row
 })
 const dark='#08171b',hi='#fdf9ee'
 const defs=`<defs>
 <linearGradient id="chainInk"><stop stop-color="${dark}"/><stop offset=".29" stop-color="${dark}" stop-opacity=".95"/><stop offset=".58" stop-color="${dark}" stop-opacity=".45"/><stop offset=".84" stop-color="${dark}" stop-opacity=".02"/></linearGradient>
 <linearGradient id="chainFlare"><stop stop-color="${A}" stop-opacity=".68"/><stop offset=".55" stop-color="${A}" stop-opacity=".12"/><stop offset="1" stop-color="${A}" stop-opacity="0"/></linearGradient>
 <pattern id="chainHatch" width="15" height="15" patternUnits="userSpaceOnUse"><path d="M0 15L15 0" stroke="white" stroke-width="1.4" opacity=".1"/></pattern>
 </defs>`
 const header=line(76,102,137,102,A,6)+t(159,114,p.brow||'传导路径',35,A,'start',650,570)+
 end(1000,116,pad(Math.round(count))+' / '+pad(n),43,A,215)+
 t(70,224,p.title,85,hi,'start',750,919)
 const rail=loop(panels,({mid:cy},i)=>{
  if(!i)return ''
  const a=panels[i-1].mid+18,b=cy-18,Y=a+(b-a)*reveal[i]
  return path(`M${X} ${a} V${b}`,'#92a3a8',2,'stroke-dasharray="4 7"')+
   line(X,a,X,Y,A,3)+part(reveal[i],path(`M${X-9} ${Y-15} l9 12 9 -12`,A,4),0)
 })
 const strips=loop(d,([key,label,detail],i)=>{
  const {y,h,mid:cy}=panels[i],q=reveal[i],z=zoom[i],x=167-11*z,w=843+22*z
  const wait=box(x,y,w,h,dark,0,.72)+box(x,y,w,h,'url(#chainHatch)')+
   t(x+33,cy+18,pad(i+1),57,'#8d9c9e','start',700,123)+
   line(x+158,cy,x+350,cy,'#354447',8)+line(x+367,cy,x+415,cy,'#354447',8)
  const marker=dot(X,cy,14,'#3e5052')+dot(X,cy,8+6*q,A,q)+
   dot(X,cy,25,A,.17*z)+`<circle cx="${X}" cy="${cy}" r="${24+3*z}" opacity="${z}" fill="none" stroke="${A}" stroke-width="2"/>`
  if(q===0)return marker+wait
  const slide=1-q,flow=cy+2,zoomPic=1.03+z*.105+slide*.085
  const artboard=box(0,0,w,h,dark)+photo(key,w*.24,0,w*.76,h,zoomPic)+box(0,0,w,h,'url(#chainInk)')+
   box(0,0,w,h,dark,(0),.28*lit*(1-z))+
   box(0,0,w,2+2*z,'url(#chainFlare)')+box(0,0,4+3*z,h,A,0,.33+.67*z)+
   t(37,h*.5-6-7*z,label,61+11*z,z>.5?A:hi,'start',750,506+39*z)+
   t(39,h*.5+48+9*z,detail,37+5*z,'#dbe5e1','start',520,510+25*z)
  return marker+(q<1?wait:'')+
   `<svg x="${x}" y="${y}" width="${w*q}" height="${h}" overflow="hidden">${artboard}</svg>`+
   box(x+w*q-3,y,3,h,A,0,4*q*slide)
 })
 const takeaway=to<n||close===0?'':part(close,line(76,1214,119,1214,A,5)+t(146,1229,p.summary,43,hi,'start',620,862),16)
 return defs+cinema(p.img||d[0][0],1.04+.055*lit)+box(0,0,1080,1574,dark,0,.78)+header+rail+strips+takeaway
})


function examples(){return Object.entries(list).map(([scene,s])=>({scene,...JSON.parse(JSON.stringify(s.example)),says:s.example.summary}))}
function frame(p,sec,duration){
 let start=p.delay??0,span=p.span??(duration-start)
 if(num(start)<0||num(span)<=0||start+span>duration+.001)throw Error('delay 与 span 必须落在镜内')
 return draw({...p,_sec:Math.max(0,sec)},(sec-start)/span)
}
g.FinanceFX={list,draw,examples,frame,themes,resolve}
if(g.KIT_VERT) for(const [scene,s] of Object.entries(list)){
 g.KIT_VERT.S(scene,{av:true,real:p=>!!(p.img||p.clip),minDur:2,says:s.label,
 need:['title','data','summary','source'],help:{title:'标题',data:s.shape,summary:'结论',source:'来源或示例说明',avatar:'右上角头像',labels:'辅助标签',base:'基准值',unit:'单位',theme:'gold jade blue',accent:'强调色',decimals:'保留小数',focus:'重点行索引',img:'本地图片',region:'[原宽,原高,x,y,标记宽,标记高]',brow:'眉题',at:'字幕时间锚点',delay:'镜内延迟秒',span:'动画秒数',clip:'实拍帧序列',prop:'透明商品图',reveal:'揭晓进度',presenter:'真人底图',from:'已讲项数',to:'讲完项数',cues:'时间点数组',marks:'事件和转折的索引',column:'高亮列',phase:'镜头阶段',labelsTop:'行头名称',lift:'把首行升入总表'},
 draw(p,c){
   const cfg={...p}
   const useHost=p.presenter&&['fx-object','fx-pass','fx-spread','fx-cross','fx-fork','fx-reprise'].includes(scene)&&g.KIT_VERT.HOST.on
   if(useHost){p._av=false;p._hostOn=true}
   if(p.at!=null){
    cfg.delay=c.at(p.at)-c.t0
    if(cfg.delay<0||cfg.delay>=c.d)throw Error('at 必须在本镜内')
   }
   if(cfg.cues!=null){
    const delay=cfg.delay??0,span=cfg.span??(c.d-delay)
    cfg.cues=rows(cfg.cues,1,7).map(x=>typeof x==='string'&&x.startsWith('@')?(c.at(x)-c.t0-delay)/span:x)
   }
   frame(useHost?{...cfg,_hostSrc:g.KIT_VERT.roomSrc(c.t0)}:cfg,0,c.d);return t=>frame(useHost?{...cfg,_hostSrc:g.KIT_VERT.roomSrc(t)}:cfg,t-c.t0,c.d)
  }
 })
}
})(globalThis)

