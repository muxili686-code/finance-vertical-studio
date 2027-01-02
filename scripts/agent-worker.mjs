import {findFootage} from './vision-search.mjs'
import {revise} from './revise.mjs'
import {compile,render,sheet,inspect} from './production.mjs'
process.once('message',async({dir,action,data})=>{
 const notify=msg=>{if(process.connected)process.send(msg)}
 const opts={dir,allowRoot:dir,allowDownload:false,onProgress:m=>notify({progress:m.trim().slice(-140)||'正在渲染'})}
 try{
  const result=action==='find'?await findFootage(data,opts):action==='revise'?await revise(data.job,data.notes,opts):action==='render'?await render(data,opts):action==='sheet'?await sheet(data,opts):inspect(await compile(data,opts))
  notify({result})
 }
 catch(e){notify({error:e.message})}
 finally{if(process.connected)process.disconnect()}
})
