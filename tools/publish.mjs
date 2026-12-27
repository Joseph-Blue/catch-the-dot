import {buildPlayer} from './web-build.mjs';
import fs from 'node:fs';
const dir='.work/live/';
fs.mkdirSync(dir,{recursive:true});
// /status watches live.js. Publish its dependencies before this last rename.
// Packaging and previewing can run concurrently.
const outdir=fs.mkdtempSync(dir+'publish-');
try {
  const entries=await buildPlayer(outdir,fs.existsSync('web/render.ts'));
  for(const name of entries){
    const file=outdir+'/'+name+'.js';
    console.log(name+'.js',Math.ceil(fs.statSync(file).size/1024)+' KiB');
    fs.renameSync(file,dir+name+'.js');
  }
} finally {
  fs.rmSync(outdir,{recursive:true,force:true});
}
