import {build} from 'esbuild';
import {webBuildOptions} from './web-build.mjs';
import fs from 'node:fs';
const dir='.work/live/';
fs.mkdirSync(dir,{recursive:true});
const entries=['live',...(fs.existsSync('web/render.ts')?['render']:[])];
await build({...webBuildOptions,entryPoints:entries.map(e=>'web/'+e+'.ts'),outdir:dir+'new',logLevel:'info'});
for (const e of entries)fs.renameSync(dir+'new/'+e+'.js',dir+e+'.js');
