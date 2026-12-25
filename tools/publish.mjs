import {build} from 'esbuild';
import fs from 'node:fs';
const dir='.work/live/';
fs.mkdirSync(dir,{recursive:true});
const entries=['live',...(fs.existsSync('web/render.ts')?['render']:[])];
await build({entryPoints:entries.map(e=>'web/'+e+'.ts'),bundle:true,format:'esm',target:'chrome120',outdir:dir+'new',minify:true,logLevel:'info',define:{'process.env.NODE_ENV':'"production"'}});
for (const e of entries)fs.renameSync(dir+'new/'+e+'.js',dir+e+'.js');
