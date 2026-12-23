import fs from 'node:fs'
const src=fs.readFileSync('template/lib/finance-fx.js','utf8')
const assets=Object.fromEntries(['atlas','cup','industry'].map(n=>['assets/studio/'+n+'.png',fs.readFileSync('template/assets/studio/'+n+'.png').toString('base64')]))
fs.writeFileSync('gallery.html',fs.readFileSync('scripts/gallery.html','utf8').replace('/*COMPONENTS*/',()=>src).replace('/*EMBEDDED*/{}',()=>JSON.stringify(assets)))

