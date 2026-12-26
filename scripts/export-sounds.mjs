// Export an independent, searchable local sound library. No network or browser service.
import fs from 'node:fs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import {R} from './components.mjs'
import {ff,probe} from './project.mjs'
const home=fileURLToPath(new URL('..',import.meta.url))
const dest=path.resolve(process.argv[2]||'out/finance-sfx')
const csv=[['ID','名称','使用时机','分类','时长 秒','主落点 秒','峰值 dBFS','WAV','MP3']]
const quote=s=>'"'+String(s).replaceAll('"','""')+'"'
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const save=(f,body)=>fs.writeFileSync(path.join(dest,f),body,{flag:'wx'})
if(fs.existsSync(dest))throw Error('请指定一个新的音效输出目录')
for(const ext of ['WAV','MP3'])fs.mkdirSync(path.join(dest,ext),{recursive:true})
const rows=[]
for(const x of R.bank){
 const wav='WAV/'+x.file,mp3='MP3/'+x.id+'.mp3'
 const file=path.join(home,'template/assets/sfx',x.file)
 const decoded=ReelMix.pcm(fs.readFileSync(file))
 if(Math.abs(decoded.byteLength/192000-x.duration)>.004)throw Error('时长不一致 '+x.id)
 fs.copyFileSync(file,path.join(dest,wav),fs.constants.COPYFILE_EXCL)
 ff('-i',file,'-c:a','libmp3lame','-q:a','2','-metadata','title='+x.name,'-metadata','comment='+x.note,path.join(dest,mp3))
 const s=probe(path.join(dest,mp3)).streams[0]
 if(s.codec_name!=='mp3'||s.channels!==2||Math.abs(+s.duration-x.duration)>.12)throw Error('请核对 MP3 '+x.id)
 csv.push([x.id,x.name,x.note,x.kind,x.duration.toFixed(4),x.lead.toFixed(4),x.peak,wav,mp3])
 rows.push('<article><button data-src="'+wav+'" aria-label="试听'+esc(x.name)+'">▶</button><div><strong>'+esc(x.name)+'</strong> <code>'+x.id+'</code><p>'+esc(x.note)+'</p></div><span>'+x.duration.toFixed(2)+' s</span><a href="'+wav+'" download>WAV</a><a href="'+mp3+'" download>MP3</a></article>')
}
save('音效索引.csv','\uFEFF'+csv.map(row=>row.map(quote).join(',')).join('\r\n'))
save('sounds.json',JSON.stringify(R.bank.map(({id,file,name,note,lead,duration,peak,kind})=>({id,name,note,lead,duration,peak,kind,wav:'WAV/'+file,mp3:'MP3/'+id+'.mp3'})),null,2)+'\n')
save('试听.html',`<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>口播音效库</title>
<style>
*{box-sizing:border-box}body{background:#0b1519;color:#f2f1e9;max-width:900px;margin:0 auto;padding:26px 5%;font:16px/1.5 system-ui,sans-serif}
header{position:sticky;top:0;background:#0b1519f7;padding:10px 0 19px}h1{font-size:clamp(23px,5vw,33px);margin:0 0 10px;letter-spacing:.035em}
input{color:white;padding:11px 15px;background:#182a30;border:1px solid #3f5b62;width:100%;border-radius:9px;font:inherit}
article{display:flex;align-items:center;gap:15px;border-top:1px solid #344448;padding:17px 0}article div{flex:1}strong{font-weight:650}p,code,span{color:#abc0c0;font-size:13px;margin:3px 0 0}code{white-space:nowrap}
article[hidden]{display:none}button{font-size:18px;border:0;border-radius:50%;width:41px;height:41px;cursor:pointer;color:#0b1519;background:#ffcf80}
a{color:#77dfc9;font-size:13px;text-decoration:none}a:hover{text-decoration:underline}
@media(max-width:520px){article{gap:9px}span{display:none}code{display:block;font-size:11px}body{padding:12px}p{font-size:12px}}
</style>
<header><h1>口播音效库　<span id="count"></span></h1><input id="query" placeholder="搜索用途、名称或 ID" aria-label="搜索音效"></header>
<main>${rows.join('\n')}</main><script>
const q=document.getElementById('query'),all=[...document.querySelectorAll('article')],a=new Audio()
function filter(){let n=0;for(const r of all){r.hidden=!r.textContent.toLowerCase().includes(q.value.trim().toLowerCase());if(!r.hidden)n++}document.getElementById('count').textContent=n+' / '+all.length}
q.oninput=filter;filter()
let last=null
const reset=()=>{if(last)last.textContent='▶';last=null}
a.onended=reset;a.onerror=reset
for(const btn of document.querySelectorAll('button'))btn.onclick=async()=>{
 const same=btn===last&&!a.paused;a.pause();reset();if(same)return
 last=btn;btn.textContent='Ⅱ';a.src=btn.dataset.src
 try{await a.play()}catch{reset()}
}
</script></html>`)
save('使用说明.md','# 竖屏口播音效库\n\n解压后直接打开「试听.html」。WAV 是 48 kHz、双声道、16 位 PCM。MP3 便于试听，二者为同一批声音。\n\n优先用 rv_key 标记数字，rv_ink 圈重点，rv_turn 过文件，rv_lock 收结论。整段真人讲解可以留白。\n\nAgent 读取 sounds.json 或音效索引.csv。lead 是从文件开头到主落点的秒数，手工混音时应提前 lead 秒播放。工作室会自动补偿。\n\n在单个镜头中写入 "sfx": [["rv_ink", 0.53, -4]] 即可让笔划主落点对齐本镜的 53%。如果要静音，用 "sfx": []。作品带口播时，默认还会统一降 5 dB。\n')
console.log(dest,rows.length+' WAV + MP3')
