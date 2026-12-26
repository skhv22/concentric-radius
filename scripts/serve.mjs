import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {resolve,sep} from 'node:path';
const root=process.cwd();
createServer(async(req,res)=>{
  try{
    const path=resolve(root,'.'+(new URL(req.url,'http://localhost').pathname==='/'?'/tests/browser/fixture.html':new URL(req.url,'http://localhost').pathname));
    if(!path.startsWith(root+sep))throw Error('invalid path');
    const data=await readFile(path);
    res.setHeader('content-type',path.endsWith('.js')?'text/javascript':path.endsWith('.css')?'text/css':'text/html');
    res.end(data);
  }catch{res.writeHead(404);res.end('Not found');}
}).listen(4173,'127.0.0.1');
