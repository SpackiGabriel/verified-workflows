import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { resolve, sep, extname, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = resolve(dirname(fileURLToPath(import.meta.url)), '../site');
const types = {'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.json':'application/json; charset=utf-8','.txt':'text/plain; charset=utf-8','.log':'text/plain; charset=utf-8','.cfg':'text/plain; charset=utf-8','.png':'image/png'};
export function startServer(port = 0) {
  const server = createServer(async (request,response)=>{
    try {
      const pathname = decodeURIComponent(new URL(request.url,'http://localhost').pathname);
      const path = resolve(root, '.' + (pathname === '/' ? '/index.html' : pathname));
      if(!path.startsWith(root+sep)) throw Error('Outside site root');
      const body = await readFile(path);
      response.writeHead(200,{'Content-Type':types[extname(path)]??'application/octet-stream'});
      response.end(body);
    } catch { response.writeHead(404); response.end('Not found'); }
  });
  return new Promise((resolve,reject)=>{
    server.once('error',reject);
    server.listen(port,'127.0.0.1',()=>resolve(server));
  });
}
if(process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const server=await startServer(Number(process.env.PORT??4173));
  console.log('http://127.0.0.1:'+server.address().port);
}
