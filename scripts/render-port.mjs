import {once} from 'node:events'
import {randomInt} from 'node:crypto'

// On some Windows hosts listen(0) can return a port blocked by Chromium.
// Bind the actual server in the dynamic range and keep it bound for all workers.
export async function listenForRender(server,choose=randomInt){
 for(let attempt=0;attempt<32;attempt++){
  const port=choose(49152,65536)
  try{
   server.listen(port,'127.0.0.1')
   await once(server,'listening')
   return server.address().port
  }catch(err){
   if(!['EADDRINUSE','EACCES'].includes(err.code)||attempt===31)throw err
  }
 }
}
