import {compile,render,inspect} from './production.mjs'
process.once('message',async({dir,render:run,data})=>{
 const notify=msg=>{if(process.connected)process.send(msg)}
 const opts={dir,allowRoot:dir,allowDownload:false,onProgress:m=>notify({progress:m.trim().slice(-140)||'正在渲染'})}
 try{notify({result:run?await render(data,opts):inspect(await compile(data,opts))})}
 catch(e){notify({error:e.message})}
 finally{if(process.connected)process.disconnect()}
})
