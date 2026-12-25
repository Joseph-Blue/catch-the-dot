import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const base=fileURLToPath(new URL('..',import.meta.url));
const port=Number(process.env.PORT || 5173);
const locations={'/':'web/index.html','/live.js':'.work/live/live.js','/audio/source.mp3':'public/audio/source.mp3','/audio/master.m4a':'public/audio/master.m4a','/film.mp4':'out/稳稳地接住你 - MV.mp4','/clean.mp4':'out/稳稳地接住你 - 无字幕.mp4','/render':'web/render.html','/render.js':'.work/live/render.js'};
const mimes={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.mp3':'audio/mpeg','.m4a':'audio/mp4','.mp4':'video/mp4','.woff2':'font/woff2'};
const stamp=p=>fs.statSync(path.join(base,locations[p]),{throwIfNoEntry:false})?.mtimeMs||0;
http.createServer((req,res)=>{
 const url=new URL(req.url,'http://localhost');
 const p=url.pathname;
 if(p==='/status'){
  res.writeHead(200,{'Content-Type':'application/json','Cache-Control':'no-store'});
  return res.end(JSON.stringify({stamp:stamp('/live.js'),film:stamp('/film.mp4'),clean:stamp('/clean.mp4')}));
 }
 const name=locations[p]||(/^\/fonts\/[a-zA-Z0-9_-]+\.woff2$/.test(p)?'public'+p:null);
 if(!name){res.writeHead(404);return res.end()}
 const file=path.join(base,name), stat=fs.statSync(file,{throwIfNoEntry:false});
 if(!stat?.isFile()){res.writeHead(404);return res.end()}
 const rg=req.headers.range?.match(/^bytes=(\d+)-(\d*)/);
 const start=rg?Number(rg[1]):0, end=rg?.[2]?Math.min(stat.size-1,Number(rg[2])):stat.size-1;
 if(start>end||!Number.isSafeInteger(start)){res.writeHead(416);return res.end()}
 const head={'Cache-Control':'no-cache','Accept-Ranges':'bytes','Content-Type':mimes[path.extname(file)],'Content-Length':end-start+1};
 if(rg)head['Content-Range']='bytes '+start+'-'+end+'/'+stat.size;
 res.writeHead(rg?206:200,head);
 if(req.method==='HEAD')return res.end();
 const stream=fs.createReadStream(file,{start,end});
 stream.on('error',()=>res.destroy());res.on('close',()=>stream.destroy());stream.pipe(res)
}).listen(port,'127.0.0.1',()=>console.log('Music video • http://127.0.0.1:'+port+'/'));
