// Portable, editable jobs for agents. Only registered examples are exported.
import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import {pathToFileURL} from 'node:url'
import {catalog,detail} from './components.mjs'
import {openJob,compile} from './production.mjs'

const sections={scenes:'单镜',layers:'图层',formats:'参数化选题',recipes:'镜头组合'}
const clean=shot=>{
 const {source,showSource,...rest}=shot
 if(rest.scene==='fx-webshot')delete rest.url
 if(rest.scene==='fx-docpage')delete rest.page
 return rest
}
function job(type,x){
 if(type==='scenes')return clean(x.example)
 if(type==='layers'){
  const layer=x.example
  if(x.id==='source')layer.value='同一报告期'
  return {scene:'rv-rest',img:'书桌',title:'',data:[],says:'这笔钱最后去了哪里？',_layers:[layer]}
 }
 if(type==='formats'){
  for(const k of Object.keys(x.example.values))if(k.endsWith('来源'))delete x.example.values[k]
  return x.example
 }
 return {format:'reel/1',queue:x.example.shots.map(({seconds,...s})=>({shot:clean(s),seconds}))}
}
const asJson=x=>JSON.stringify(x,null,2)+'\n'
const csvCell=x=>'"'+String(x).replaceAll('"','""')+'"'
export async function exportTemplates(folder){
 const root=path.resolve(folder)
 fs.mkdirSync(path.dirname(root),{recursive:true})
 fs.mkdirSync(root)
 const save=(key,data)=>fs.writeFileSync(path.join(root,key),data,{flag:'wx'})
 const items=[],csv=[['类别','ID','名称','分组','使用场景','镜数','秒数','文件']]
 for(const [type,group] of Object.entries(sections)){
  fs.mkdirSync(path.join(root,type))
  for(const {id} of catalog(type)){
   const x=detail(id,type),file=type+'/'+id+'.json',data=job(type,x)
   save(file,asJson(data))
   const r=openJob(path.join(root,file))
   const plan=await compile(r.job,{dir:r.dir,allowDownload:false})
   const shots=plan.shots.length,seconds=+plan.time.duration.toFixed(2)
   const use=x.use||x.scenes?.join(' → ')||x.label
   const info={file,type,id,label:x.label,group:x.group||group,use,seconds,shots}
   if(x.media)info.media=x.media.slots
   if(x.fields)info.fields=x.fields.filter(y=>!y.optional).map(y=>y.key)
   items.push(info)
   csv.push([group,id,x.label,x.group||group,use,shots,seconds,file])
  }
 }
 const presenter=items.filter(x=>/^rv-h-|^rv-f-(screen|orbit|reel)$|^h-/.test(x.id))
 const ids=new Set(presenter.map(x=>x.id))
 save('presenter-index.json',asJson({schema:'vertical-templates/1',items:presenter}))
 save('presenter-index.csv','\uFEFF'+csv.filter((r,i)=>!i||ids.has(r[1])).map(row=>row.map(csvCell).join(',')).join('\r\n')+'\r\n')
 save('index.json',asJson({schema:'vertical-templates/1',items}))
 save('index.csv','\uFEFF'+csv.map(row=>row.map(csvCell).join(',')).join('\r\n')+'\r\n')
 save('README.md',[
  '# 财经口播模板库',
  '',
  '按用途找一份 JSON，换成本期口播、数据和素材。模板需要工作室的渲染代码、字体和音效。示例数字和文案只用于试排。',
  '',
  '[真人索引 CSV](presenter-index.csv) · [真人索引 JSON](presenter-index.json) · [全库 CSV](index.csv) · [全库 JSON](index.json)',
  '',
  '| 目录 | 使用场景 | 如何复用 |',
  '| --- | --- | --- |',
  '| [scenes](scenes/) | 一镜讲一个概念 | 保留原切点，替换 `says`、标题、数据、单位和素材 |',
  '| [layers](layers/) | 局部标记或圈画 | 将示例的 `_layers` 放进目标镜头，检查起止时刻与位置 |',
  '| [recipes](recipes/) | 一组镜头讲一件事 | 用作结构参考，重新对齐本期的原声、字幕和切点 |',
  '| [formats](formats/) | 同类选题按期换数据 | 用 `values` 联动更新整组镜头，保留原始参数文件 |',
  '',
  '高级财经 115 镜见 [高级财经手册](../docs/analysis.md)。用 node agent.mjs show rv-h-report-fcf 查中文字段、计算口径和示例结果。七套联动选题可从 h-shopmath、h-cashlens、h-capround、h-importfx、h-valuation、h-people、h-computecost 开始。正式镜头使用实测数据和自己的口播。',
  '',
  '## 找到第一份可用模板',
  '',
  'Agent 先按 `label`、`use` 和 `media` 筛选索引，再读取 `file` 指向的配置。路径从本目录起算。以下命令在包含 `agent.mjs` 的仓库根目录运行。',
  '',
  '```sh',
  'node agent.mjs catalog scenes 回款 6',
  'node agent.mjs show rv-h-receipt scenes',
  'node agent.mjs validate Finance-Templates/formats/cash-bridge.json',
  'node agent.mjs sheet Finance-Templates/recipes/coffee.json',
  '```',
  '',
  '- **真人和资料**　`rv-h-pause` 留真人，`rv-h-inset` 放单幅资料，`rv-h-stack` 叠特写，`rv-h-mosaic` 一主两辅，`rv-h-tear` 叠原文。',
  '- **经营数据**　订单、门店、财报、调用成本可选 `h-order`、`h-store`、`h-report`、`h-tokens`。合同和订阅可选 `h-contract`、`h-cohort`。',
  '- **精剪**　从仓库的 `docs/shot-guide.md` 查表达方法，`docs/house-style.md` 查版式与口播规范，`docs/delivery.md` 查验收方法。',
  '',
  '下载独立模板包时先放到工作室根目录下的 `Finance-Templates/`，或将命令里的模板路径改为实际位置。打开本地 `vertical.html` 可查看和编辑。无需上传私人素材。'
 ].join('\n')+'\n')
 return {root,count:items.length}
}
// Compare tracked jobs and freshly compiled templates including both CSV indexes.
// Normalize line endings so a Windows checkout compares with a Linux checkout.
export async function checkTemplates(folder='Finance-Templates'){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'vertical-library-'))
 const target=path.join(dir,'expected')
 try{
  const r=await exportTemplates(target)
  const paths=d=>fs.readdirSync(d,{recursive:true,withFileTypes:true}).filter(f=>f.isFile()).map(f=>path.relative(d,path.join(f.parentPath||f.path,f.name))).sort()
  const a=paths(target),b=paths(folder)
  const read=(f,k)=>fs.readFileSync(path.join(f,k),'utf8').replaceAll('\r\n','\n')
  for(const file of new Set([...a,...b])){
   if(!a.includes(file)||!b.includes(file)||read(target,file)!==read(folder,file))throw Error('请更新模板或索引 '+file)
  }
  return {templates:r.count,files:a.length,matched:true}
 }finally{fs.rmSync(dir,{force:true,recursive:true})}
}
if(process.argv[1]&&pathToFileURL(path.resolve(process.argv[1])).href===import.meta.url)
 console.log(process.argv[2]==='--check'?await checkTemplates(process.argv[3]):await exportTemplates(process.argv[2]||'out/Finance-Templates'))
