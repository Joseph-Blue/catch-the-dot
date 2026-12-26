import {FRAMES} from './settings.mjs';
import {spawn} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
const id=process.env.ID||'MV';
// Keep each composition's frame cache independent, including 4K tests.
const suffix={MV:'',Clean:'-clean','MV-4K':'-4k','Clean-4K':'-clean-4k',Draft:'-draft'}[id];
if(typeof suffix!=='string')throw Error('Unknown composition '+id);
const folder=process.env.MASTER||'.work/master'+suffix;
const label=n=>'element-'+String(n).padStart(5,'0')+'.jpeg';
fs.mkdirSync(folder,{recursive:true});
for(const range of process.argv.slice(2)){
 const [first,end]=range.split('-').map(Number);
 if(!Number.isInteger(first)||!Number.isInteger(end)||first<0||end<=first||end>FRAMES)throw Error('Use start-end, exclusive end at most '+FRAMES);
 const dir=fs.mkdtempSync(path.resolve(folder,'take-'));
 console.log('Take',first,end,dir);
 const child=spawn(process.execPath,['tools/render.mjs'],{stdio:'inherit',env:{...process.env,ID:id,FORMAT:'jpeg',DIR:dir,FROM:String(first),TO:String(end-1),JOBS:process.env.JOBS||'6'}});
 const status=await new Promise(r=>child.on('exit',r));
 if(status!==0)throw Error('Rendering failed '+range);
 const paths=fs.readdirSync(dir).filter(file=>file.endsWith('.jpeg'));
 if(paths.length!==end-first)throw Error('Incomplete take '+range);
 for(const file of paths){
  const n=Number(file.match(/(\d+)\.jpeg$/)[1]);
  if(n<first||n>=end)throw Error('Unexpected '+n);
  fs.renameSync(path.join(dir,file),path.join(folder,label(n)));
 }
 fs.rmdirSync(dir);
 console.log('Complete',range);
}
