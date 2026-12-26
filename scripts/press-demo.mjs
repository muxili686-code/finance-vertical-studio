// A fictional local investor update. Build an actual scrolling clip and two stills
// from one page, then reuse those files in the same format as a user's materials.
import fs from 'node:fs'
import path from 'node:path'
import {chromium} from 'playwright'
import {render,root} from './production.mjs'
import {ff} from './project.mjs'

const opt=k=>process.argv.indexOf(k)>1?process.argv[process.argv.indexOf(k)+1]:null
const dest=opt('--out')
const assets=path.join(root,'out')
fs.mkdirSync(assets,{recursive:true})
const dir=fs.mkdtempSync(path.join(assets,'press-')),P=f=>path.join(dir,f)
const pageName='门店进展.png'
const cup='data:image/png;base64,'+fs.readFileSync(path.join(root,'template/assets/studio/cup.png')).toString('base64')
const html=`<!doctype html><html lang="zh-CN"><meta charset="utf-8">
<style>
*{box-sizing:border-box}body{margin:0;font-family:"Microsoft YaHei","PingFang SC",sans-serif;color:#103f3e;background:#fbf9f4}
header{height:87px;padding:0 58px;display:flex;align-items:center;gap:40px;font-size:24px;border-bottom:1px solid #ddded8}
header strong{font-size:32px;margin-right:auto;letter-spacing:.08em}header b{color:#a05429}
.top{position:relative;height:592px;padding:73px 60px;overflow:hidden;background:radial-gradient(ellipse at 79% 47%,#3b766c,#0b413e 55%,#06302f);color:#fff6de}
.top img{width:594px;position:absolute;right:6px;top:-3px;filter:drop-shadow(0 30px 30px #032323a0)}
.top small{color:#e1c195;letter-spacing:.19em;font-size:24px}h1{font-size:81px;line-height:1.19;letter-spacing:-.03em;margin:59px 0 30px}
.top p{font-size:31px;margin:0 0 36px}.top span{font-size:24px;border-bottom:2px solid #d8b17a;padding-bottom:13px}
main{height:844px;padding:70px 80px}small{font-size:25px;letter-spacing:.1em;color:#906539}
h2{margin:24px 0 21px;font-size:58px;line-height:70px}p{font-size:29px;line-height:1.6;margin:0}
figcaption{display:flex;gap:20px;padding-top:35px;margin:0 0 31px}
article{flex:1;border-top:4px solid #a4784e;padding:14px 0 9px;font-size:26px}
article b{display:block;font:bold 66px/1.28 Georgia,serif;color:#a05429}
#key{font-size:43px;line-height:70px;font-weight:bold;letter-spacing:.03em}
.note{margin-top:28px;border-top:1px solid #d6d8cf;padding-top:24px;font-size:26px;line-height:1.8;color:#4f635c}
footer{margin-top:29px;font:20px Georgia;letter-spacing:.12em}
</style>
<header><strong>◒　山岚咖啡</strong><span>产品</span><span>门店</span><b>经营动态</b></header>
<div class="top"><small>经营季报　/　第二季度</small><h1>门店拓展<br>进度更新</h1><p>从选址、签约到正式开业</p><span>查看本期详情　↓</span><img src="${cup}"></div>
<main><small>经营动态　/　门店拓展</small><h2>上半年新店进度</h2><p>本期跟踪全年计划中的同一批门店，统计截止日为六月三十日。</p>
<figcaption><article>年度计划<b>60</b></article><article>已签约<b>24</b></article><article>已开业<b>9</b></article></figcaption>
<p id="key">已开业 9 家。</p><p class="note">已签约门店包含已开业门店。其余已签约店址仍处于设计、装修或验收阶段，具体开业日期视工程进展而定。</p><footer>STORE DEVELOPMENT　/　02</footer></main></html>`
const browser=await chromium.launch().catch(()=>chromium.launch({channel:'msedge'}))
let focus
try{
 const page=await browser.newPage({viewport:{width:1200,height:844}})
 await page.setContent(html)
 await page.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.images].map(i=>i.decode()))})
 const box=await page.locator('main').boundingBox(),target=await page.locator('#key').boundingBox()
 focus=[.09,+((target.y+target.height*.69-box.y)/box.height).toFixed(4)]
 await page.locator('main').screenshot({path:P(pageName)})
 await page.screenshot({path:P('季度简报.png'),fullPage:true})
 await page.setViewportSize({width:1200,height:724})
 fs.mkdirSync(P('frames'))
 for(let i=0;i<144;i++){
  const k=Math.min(1,Math.max(0,(i-19)/88)),pos=Math.round(k*k*(3-2*k)*735)
  await page.evaluate(y=>window.scrollTo(0,y),pos)
  await page.screenshot({type:'jpeg',quality:96,path:P('frames/'+String(i).padStart(4,'0')+'.jpg')})
 }
}finally{await browser.close()}
ff('-framerate',30,'-i',P('frames/%04d.jpg'),'-an','-c:v','libx264','-pix_fmt','yuv420p','-crf',15,P('网站录屏.mp4'))
const clips={screen:{file:'网站录屏.mp4',seconds:4.8}}
for(const k of ['shop','beans'])if(opt('--'+k))clips[k]={file:path.resolve(opt('--'+k)),seconds:6}
const front=clips.shop?{clip:'shop'}:'街景',beans=clips.beans?{clip:'beans'}:'烘焙'
const original='assets/img/'+pageName
const job={schema:'vertical/1',name:'PressStory',images:{[pageName]:pageName,'季度简报.png':'季度简报.png'},clips,shots:[
 {scene:'rv-headline',title:'新开了 60 家门店？',data:[[front,'开店计划','先看数字前面的词']],says:'假如一家连锁品牌计划开60家店',seconds:3.6},
 {scene:'rv-browser',title:'看一眼经营进度',data:[[{clip:'screen'},'计划、签约、开业']],says:'这三个数说的是三件事',seconds:4.8},
 {scene:'rv-webfocus',title:'实际开业多少家',data:[[original,...focus,'已开业 9 家']],says:'开门迎客的只有9家',seconds:4.2,hero:true},
 {scene:'rv-evidence',title:'签了约就算开业吗',data:[[original,beans,'签约后还要装修验收']],says:'签约的24家已经包含这9家',cues:[.07,.45],seconds:4.5},
 {scene:'rv-funnel',title:'同一批门店',data:[['全年计划',60],['已签约',24],['已开业',9]],says:'开业进度是全年目标的15%',brow:'门店进展',seconds:4.4},
 {scene:'rv-roll',title:'再看实际开业数',data:[[front]],says:'别把目标当成实际结果',seconds:3}
]}
fs.writeFileSync(P('press.agent.json'),JSON.stringify(job,null,2)+'\n')
const result=await render(job,{dir,out:dest})
console.log(JSON.stringify({mp4:result.mp4,qc:result.qc,job:P('press.agent.json'),sheet:result.sheet}))
