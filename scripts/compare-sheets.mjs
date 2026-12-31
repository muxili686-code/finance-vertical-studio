// Compare local contact sheets without reopening either project or its media.
import fs from 'node:fs'
import path from 'node:path'
import {compareProofs} from './edit-proof.mjs'

const suffix=i=>i?'-'+String(i+1).padStart(3,'0'):''
function readProject(input){
 const dir=fs.realpathSync(input),out=path.join(dir,'out')
 const layout=path.join(out,'sheet-layout.json')
 if(!fs.existsSync(layout))throw Error('缺少联系表行坐标，请用新版 sheet 另建工程再对照。')
 const rows=JSON.parse(fs.readFileSync(layout,'utf8'))
 if(!Array.isArray(rows)||!rows.length)throw Error('联系表为空')
 const files=[]
 for(const [i,row] of rows.entries()){
  const {start,end,page,top,height}=row
  if(!Number.isFinite(start)||!Number.isFinite(end)||start<0||end<=start||i&&start<rows[i-1].start||
     page!==Math.floor(i/24)||!Number.isInteger(top)||top<0||!Number.isInteger(height)||height<1||height>1200)
   throw Error('联系表行坐标无效，请检查第 '+(i+1)+' 镜')
  if(!files[page]){
   const file=path.join(out,'sheet'+suffix(page)+'.png')
   if(!fs.existsSync(file))throw Error('缺少联系表第 '+(page+1)+' 页')
   files.push(file)
  }
 }
 return {dir,out,name:path.basename(dir),rows,files}
}

// A split should not shift the rest of the film down one row. Pair close
// start times (up to 0.12 s apart) and preserve every unmatched cut.
export function alignSheets(left,right){
 const rows=[]
 let a=0,b=0
 while(a<left.length||b<right.length){
  const before=left[a],after=right[b]
  if(!after||before&&before.start+.120001<after.start)rows.push([a++,null])
  else if(!before||after.start+.120001<before.start)rows.push([null,b++])
  else rows.push([a++,b++])
 }
 return rows
}
export async function compareSheets(previous,current){
 const projects=[readProject(previous),readProject(current)]
 const [a,b]=projects
 if(a.dir===b.dir)throw Error('请选择两个不同的工程目录')
 const pairs=alignSheets(a.rows,b.rows)
 const review=compareProofs(a.dir,b.dir,pairs)
 const {chromium}=await import('playwright')
 const browser=await chromium.launch().catch(()=>chromium.launch({channel:'msedge'}))
 try{
  const page=await browser.newPage()
  const dest=fs.mkdtempSync(path.join(b.out,'compare-'))
  const previousSheets=a.files.map((src,i)=>{
   const file=path.join(dest,'sheet_prev'+suffix(i)+'.png')
   fs.copyFileSync(src,file,fs.constants.COPYFILE_EXCL)
   return file
  })
  const comparisons=[]
  for(let i=0;i<pairs.length;i+=12){
   const images={}
   const rows=pairs.slice(i,i+12).map(pair=>pair.map((id,side)=>{
    if(id===null)return null
    const p=projects[side],{top,height,page}=p.rows[id],key=side+'-'+page
    images[key]??=fs.readFileSync(p.files[page]).toString('base64')
    return {key,top,height}
   }))
   // Only pass plain data to the page. Never load a user-supplied HTML file.
   await page.evaluate(async({rows,images,labels})=>{
    const canvas=document.createElement('canvas')
    document.body.style.margin='0'
    document.body.replaceChildren(canvas)
    const heights=rows.map(pair=>Math.max(...pair.map(r=>r?.height||0)))
    canvas.style.display='block'
    canvas.width=1992
    canvas.height=80+heights.reduce((a,b)=>a+b,0)
    const ctx=canvas.getContext('2d')
    ctx.fillStyle='#191f22'
    ctx.fillRect(0,0,canvas.width,canvas.height)
    for(const k of Object.keys(images)){
     const img=new Image()
     img.src='data:image/png;base64,'+images[k]
     await img.decode()
     if(img.width!==990)throw Error('联系表宽度与竖屏版不符')
     images[k]=img
    }
    ctx.font='bold 26px "Microsoft YaHei",sans-serif'
    labels.forEach((name,side)=>{
     ctx.fillStyle=side?'#f7cb78':'#cdd6da'
     ctx.fillText((side?'本轮　':'上轮　')+name,side*1002+24,50,940)
    })
    ctx.font='22px "Microsoft YaHei",sans-serif'
    let y=80
    rows.forEach((pair,i)=>{
     pair.forEach((row,side)=>{
      const x=side*1002
      if(row){
       const img=images[row.key]
       if(row.top+row.height>img.height)throw Error('联系表与行坐标不匹配')
       ctx.drawImage(img,0,row.top,990,row.height,x,y,990,row.height)
      }else{
       ctx.fillStyle='#adbdc3'
       ctx.fillText('此时没有对应的新切点',x+354,y+heights[i]/2)
      }
     })
     y+=heights[i]
    })
   },{rows,images,labels:projects.map(p=>p.name)})
   const file=path.join(dest,'compare'+suffix(comparisons.length)+'.png')
   await page.locator('canvas').screenshot({path:file})
   comparisons.push(file)
  }
  const result={review,previousSheets,currentSheets:b.files,comparisons,unaligned:pairs.filter(p=>p.includes(null)).length}
  fs.writeFileSync(path.join(dest,'comparison.json'),JSON.stringify({...result,pairs:pairs.map(pair=>pair.map(i=>i==null?null:i+1))},null,2),{flag:'wx'})
  return {ok:true,dir:dest,...result}
 }finally{await browser.close()}
}
