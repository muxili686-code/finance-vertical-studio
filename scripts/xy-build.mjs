import fs from 'node:fs'
import {execFileSync} from 'node:child_process'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('..',import.meta.url)))
const read=p=>fs.readFileSync(p,'utf8').replaceAll('\r','')
const catalog=JSON.parse(read('docs/xy/motion.json'))
const bank=JSON.parse(read('docs/xy/bank.json'))
const data='globalThis.XYData='+JSON.stringify({catalog,bank})+';\n'
fs.writeFileSync('template/lib/xy-data.js',data)
const assets={}
for (const f of fs.readdirSync('template/assets/studio/xy').filter(x=>x.endsWith('.png')).sort()){
 const key='assets/studio/xy/'+f
 const buf=execFileSync('ffmpeg',['-nostdin','-v','error','-i',path.join('template',key),'-vf',f==='cup.png'?'scale=540:-2':'scale=960:960','-quality','86','-frames:v','1','-c:v','libwebp','-f','webp','pipe:1'],{maxBuffer:8*1024*1024})
 assets[key]=buf.toString('base64')
}
for(const {file} of bank){
 if(!/^xy\d{2}_[a-z]+\.wav$/.test(file))throw Error(file)
 assets[file]=fs.readFileSync('template/assets/sfx/'+file).toString('base64')
}
const page=read('scripts/xy-gallery.html')
 .replace('__LOOK__',()=>read('template/lib/xy.css'))
 .replace('__ENGINE__',()=>data+read('template/lib/xy-motion.js'))
 .replace('__ASSETS__',()=>JSON.stringify(assets))
fs.writeFileSync('xy-gallery.html',page)
console.log('xy-gallery.html',Object.keys(catalog).length,'scenes',bank.length,'WAV')
