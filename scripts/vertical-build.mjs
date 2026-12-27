// Pack the same editor for offline use outside of the source folder.
import fs from 'node:fs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import {execFileSync} from 'node:child_process'
import '../template/lib/xy-data.js'
import '../template/lib/reel-sounds.js'
const root=fileURLToPath(new URL('..',import.meta.url))
const dest=path.resolve(process.argv[2]||'out/vertical-studio.html')
const read=f=>fs.readFileSync(path.join(root,f),'utf8')
const assets={}
for(const folder of ['assets/studio','assets/studio/xy']){
 for(const file of fs.readdirSync(path.join(root,'template',folder)).filter(x=>x.endsWith('.png'))){
  const key=folder+'/'+file
  const bytes=execFileSync(process.env.FFMPEG||'ffmpeg',['-nostdin','-v','error','-i',path.join(root,'template',key),'-vf',"scale='min(iw,1280)':-2",'-quality','88','-frames:v','1','-c:v','libwebp','-f','webp','pipe:1'],{maxBuffer:12*1024*1024})
  assets[key]=bytes.toString('base64')
 }
}
for(const {file} of [...XYData.bank,...ReelSounds]){
 assets['assets/sfx/'+file]=fs.readFileSync(path.join(root,'template/assets/sfx',file)).toString('base64')
}
const page=read('vertical.html').replace(/<link rel="stylesheet" href="([^"]+)">/g,(_,f)=>'<style>'+read(f)+'</style>')
 .replace(/<script src="([^"]+)"><\/script>/g,(_,f)=>{
  const source=read(f).replace(/<\/script/gi,'<\\/script')
  return '<script>'+(f==='scripts/vertical.js'?'window.ReelFiles='+JSON.stringify(assets)+';\n':'')+source+'</script>'
 })
fs.mkdirSync(path.dirname(dest),{recursive:true})
fs.writeFileSync(dest,page)
console.log(dest,Object.keys(assets).length,'assets')
