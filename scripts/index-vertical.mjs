import fs from 'node:fs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import {catalog,detail,counts} from './components.mjs'
const root=fileURLToPath(new URL('..',import.meta.url))
const lines=['# 竖屏组件索引','','这个索引从渲染器生成。直接给 Agent 一个文件时，先读 [出片流程](agent.md) 与 [真人工作流](presenter.md)。先看[多素材构图与实拍拆数](composition.md)。要换录像或图片，见 [图视频用法](media.md)。门店和 AI 计价、原文摘录见 [真人算账与原件](desk.md)。交货实拍、合同分期与订阅见 [签约到回款](contract.md)。','','用 `node agent.mjs show ID 类别` 取可执行示例，类别写在各节标题末尾。镜头里的“素材”可以是照片名、图片路径或视频对象。可变的行数写在字段前。','','[财经组合](#formats) · [图视频](#media) · [全部场景](#scenes) · [叠加图层](#layers) · [镜头组合](#recipes) · [音效](#sounds) · [内置图](#photos)']
const esc=x=>String(x).replaceAll('|','\\|').replaceAll('\n',' ').replaceAll('<','&lt;')
const code=x=>'`'+x+'`'
function section(id,title,cols,rows){
 lines.push('','<a id="'+id+'"></a>','','## '+title+' · '+rows.length+' '+id,'','| '+cols.join(' | ')+' |','| '+cols.map(()=>'---').join(' | ')+' |')
 for(const row of rows)lines.push('| '+row.map(esc).join(' | ')+' |')
}
const all=k=>catalog(k).map(({id})=>detail(id,k))
section('formats','填一组参数生成多镜',['组合','ID','输入','用途'],all('formats').map(d=>[d.label,code(d.id),d.fields.filter(x=>!x.optional).map(k=>k.key).join('、'),d.use]))
const scenes=all('scenes')
section('media','给官网、新闻和相关视频选镜头',['画面','ID','素材位','切入方法'],scenes.filter(d=>d.media).map(d=>[d.label,code(d.id),d.media.slots.join('、')+(d.media.rows>1?' × '+d.media.rows:''),d.use]))
const type={number:'数值',media:'素材',prop:'抠图',text:''}
section('scenes','可独立调用的场景',['分类','画面','ID','建议秒数','字段','用法'],scenes.map(d=>{
 const fields=d.columns?.map(c=>c.name+(type[c.type]?'（'+type[c.type]+'）':'')).join('、')
 const n=d.rows
 return [d.group,d.label,code(d.id),d.seconds,fields?(n[1]>1?(n[0]===n[1]?n[0]:n.join('–'))+' 行 · ':'')+fields:'见 JSON',d.use||d.label]
}))
section('layers','叠加图层',['名称','ID','示例值'],all('layers').map(d=>[d.label,code(d.id),d.example.value]))
section('recipes','带样例数据的镜头组合',['标题','ID','顺序'],all('recipes').map(d=>[d.label,code(d.id),d.scenes.join(' → ')]))
section('sounds','联动音效',['声音','ID','适合的动作','秒数','主落点（秒）','dBFS'],all('sounds').map(d=>[d.label,code(d.id),d.use,d.duration.toFixed(3),d.lead.toFixed(3),d.peak]))
for(const k of ['photos','props'])section(k,k==='photos'?'照片和场景底图':'透明物件',['名称','ID'],catalog(k).map(d=>[d.label,code(d.id)]))
lines.push('','用 `npm run catalog` 重新生成此页。示例中的数字均供演示。','')
const result=lines.join('\n'),file=path.join(root,'docs','vertical-index.md')
if(process.argv.includes('--check')){
 if(fs.readFileSync(file,'utf8').replaceAll('\r','')!==result)throw Error('请更新组件索引')
}else fs.writeFileSync(file,result)
console.log(counts)
