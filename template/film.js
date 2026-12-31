window.ready=(async()=>{
 const read=async path=>{const r=await fetch(path);if(!r.ok)throw Error('缺文件 '+path);return r.json()}
 const [config,shots]=await Promise.all(['config.json','shots.json'].map(read))
 if(config.captions===false){
  const css=document.createElement('style');css.textContent='#stage .sub{display:none!important}';document.head.append(css)
 }
 if(config.blend){
  document.getElementById('stage').classList.add('studio-blend')
  document.getElementById('stage').style.setProperty('--topic',config.accent||'#f7cb78')
 }
 const F=await FB.init({counts:['assets/clips/counts.json'],fonts:KIT.FONTS,subMax:16})
 if(config.program)FB.program=StudioProgram.install(config)
 const K=await KIT.use(F)
 await KIT_VERT.use(K,{skin:'dark',pattern:'chart',brand:config.brand||'',host:config.host})
 KIT_VPRO.theme({accent:config.accent||'#edb95a'})
 for(const s of shots){
   if(!s.says)throw Error('每镜写 says 说明信息点')
   if(/^v-host|^vp-(ask|words|reject|voices|number)$/.test(s.scene)&&config.host&&s.host!==false&&!(s.zoom>=1.25))throw Error('真人背景需 zoom >= 1.25')
   if(/^(fx|rv)-/.test(s.scene))s.theme??=config.theme||'gold'
 }
 const resolved=FinanceFX.resolve(shots)
 await K.film(config.blend?resolved.map(Reels.displayShot):resolved)
 window.reelShots=shots
 return K.go()
})()

