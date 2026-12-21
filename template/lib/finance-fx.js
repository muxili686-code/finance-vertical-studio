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
 if(spec.group!=='图像'&&!['fx-evidence','fx-footage','fx-chapter'].includes(p.scene)&&p.img)throw Error('此场景不支持图片');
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
const pages=['harvest','roast','street','brew']
const photo=(key,x,y,w,h,scale=1)=>{
 const i=pages.indexOf(key)
 if(i<0)return media(key,x,y,w,h,scale-1)
 const s=Math.max(w,h)*scale*1.012
 return `<svg x="${x}" y="${y}" width="${w}" height="${h}" overflow="hidden"><image x="${(w-s)/2-i%2*s}" y="${(h-s)/2-Math.floor(i/2)*s}" width="${s*2}" height="${s*2}" href="${atlas}"/></svg>`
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


function examples(){return Object.entries(list).map(([scene,s])=>({scene,...JSON.parse(JSON.stringify(s.example)),says:s.example.summary}))}
function frame(p,sec,duration){
 let start=p.delay??0,span=p.span??(duration-start)
 if(num(start)<0||num(span)<=0||start+span>duration+.001)throw Error('delay 与 span 必须落在镜内')
 return draw({...p,_sec:Math.max(0,sec)},(sec-start)/span)
}
g.FinanceFX={list,draw,examples,frame,themes}
if(g.KIT_VERT) for(const [scene,s] of Object.entries(list)){
 g.KIT_VERT.S(scene,{av:true,real:p=>!!(p.img||p.clip),minDur:2,says:s.label,
 need:['title','data','summary','source'],help:{title:'标题',data:s.shape,summary:'结论',source:'来源或示例说明',avatar:'右上角头像',labels:'辅助标签',base:'基准值',unit:'单位',theme:'gold jade blue',accent:'强调色',decimals:'保留小数',focus:'重点行索引',img:'本地图片',region:'[原宽,原高,x,y,标记宽,标记高]',brow:'眉题',at:'字幕时间锚点',delay:'镜内延迟秒',span:'动画秒数',clip:'实拍帧序列',prop:'透明商品图',reveal:'揭晓进度',presenter:'真人底图'},
 draw(p,c){
   const cfg={...p}; if(p.presenter&&['fx-object','fx-pass'].includes(scene)&&g.KIT_VERT.HOST.on){p._av=false;p._hostOn=true}
   if(p.at!=null){
    cfg.delay=c.at(p.at)-c.t0
    if(cfg.delay<0||cfg.delay>=c.d)throw Error('at 必须在本镜内')
   }
   frame(cfg,0,c.d);return t=>frame(cfg.presenter&&['fx-object','fx-pass'].includes(scene)&&g.KIT_VERT.HOST.on?{...cfg,_hostSrc:g.KIT_VERT.roomSrc(t)}:cfg,t-c.t0,c.d)
  }
 })
}
})(globalThis)

