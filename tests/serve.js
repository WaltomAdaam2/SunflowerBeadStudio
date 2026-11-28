import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {resolve,sep,extname} from 'node:path';

const root=resolve('dist'),base='/SunflowerBeadStudio/';
const types={'.html':'text/html','.js':'application/javascript','.css':'text/css','.svg':'image/svg+xml'};
createServer(async(req,res)=>{
  try{
    const pathname=new URL(req.url,'http://localhost').pathname;
    if(!pathname.startsWith(base))throw Error();
    const path=resolve(root,decodeURIComponent(pathname.slice(base.length))||'index.html');
    if(!path.startsWith(root+sep))throw Error();
    const data=await readFile(path);
    res.writeHead(200,{'Content-Type':types[extname(path)]||'application/octet-stream'});res.end(data);
  }catch{res.writeHead(404);res.end();}
}).listen(Number(process.env.PW_PORT||4178),'127.0.0.1');
