import fs from 'node:fs'
const src=['finance-fx.js','finance-geo-doc.js'].map(f=>fs.readFileSync('template/lib/'+f,'utf8')).join('\n;\n')
const assets=Object.fromEntries(['atlas','cup','industry','webshot-sample','docpage-sample'].map(n=>['assets/studio/'+n+'.png',fs.readFileSync('template/assets/studio/'+n+'.png').toString('base64')]))
fs.writeFileSync('gallery.html',fs.readFileSync('scripts/gallery.html','utf8').replace('/*COMPONENTS*/',()=>src).replace('/*EMBEDDED*/{}',()=>JSON.stringify(assets)))

