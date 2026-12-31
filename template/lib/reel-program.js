// Column packaging is a render layer. New overlays cannot move the brand
// or caption baseline, and switching back to an archive leaves it untouched.
(function(g){
 'use strict'
 function install(config){
  const stage=document.getElementById('stage')
  stage.classList.add('director-pro')
  const lockup=config.program.footer!=='source',frame=document.createElement('div')
  frame.className='program-floor'
  const ruler=document.createElement('div')
  ruler.className='program-rule'
  if(config.brand){
   const title=document.createElement('div')
   title.className='program-sign'
   title.textContent=config.brand
   ruler.append(title)
  }else ruler.classList.add('plain')
  frame.append(ruler)
  const fit=(el,w,initial,minimum)=>{
   if(!el)return
   el.style.setProperty('font-size',initial+'px','important')
   el.style.removeProperty('transform')
   delete el.dataset.squeezed
   const range=document.createRange()
   range.selectNodeContents(el)
   const factor=stage.getBoundingClientRect().width/1080
   const width=range.getBoundingClientRect().width/Math.max(.005,factor)
   if(width<=w)return
   const px=initial*w/width
   el.style.setProperty('font-size',Math.max(minimum,Math.floor(px))+'px','important')
   if(px<minimum){el.style.transform='scaleX('+px/minimum+')';el.dataset.squeezed='true'}
  }
  const sign=frame.querySelector('.program-sign')
  stage.style.setProperty('--column-accent',config.accent||'#f7cb78')
  let signed=false
  return {
   attach(){
    if(lockup)stage.append(frame)
   },
   measure(){
    if(lockup&&sign&&!signed){fit(sign,740,48,33);signed=true}
    fit(stage.querySelector('.sub'),984,62,51)
   }
  }
 }
 g.StudioProgram={install}
})(globalThis)
