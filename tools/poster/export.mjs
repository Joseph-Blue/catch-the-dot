// From project root: node tools/poster/export.mjs
import {build} from 'esbuild';
import {mkdir,readFile,writeFile,rename,rm} from 'node:fs/promises';
import {dirname} from 'node:path';
import puppeteer from 'puppeteer-core';
import {fileURLToPath} from 'node:url';
process.chdir(fileURLToPath(new URL('../..',import.meta.url)));
const w=+(process.env.W||3840);
if(!Number.isInteger(w/16)||w<320)throw Error('Width needs to be a multiple of 16.');
const sample=process.env.TEST||w!==3840;
const file=process.env.POSTER_OUT||(sample?'.work/poster/sample.jpg':'out/稳稳地接住你 - 封面.jpg');
await mkdir(dirname(file),{recursive:true});
const {outputFiles}=await build({entryPoints:['tools/poster/shot.ts'],bundle:true,write:false,format:'iife',target:'chrome120',
  define:{FONT:JSON.stringify((await readFile('public/fonts/Block.woff2')).toString('base64'))}});
const browser=await puppeteer.launch({executablePath:process.env.CHROME??'/usr/bin/google-chrome',headless:true,
 args:['--disable-dev-shm-usage','--use-gl=angle','--use-angle=gl','--ignore-gpu-blocklist','--enable-gpu']});
try{
 const tab=await browser.newPage();
 const errors=[];
 tab.on('console',m=>{if(m.type()==='error')errors.push(m.text());else console.log(m.text())});
 tab.on('pageerror',e=>errors.push(String(e)));
 await tab.setContent('<!doctype html><meta charset="utf-8"><html lang="zh-CN"><body></body></html>');
 await tab.addScriptTag({content:outputFiles[0].text});
 const data=await tab.evaluate((w)=>window.poster(w),w);
 if(errors.length)throw Error(errors.join('\n'));
 const jpg=Buffer.from(data.split(',')[1],'base64');
 if(jpg.length<w*30)throw Error('Empty rendering');
 const tmp=file+'.'+process.pid+'.tmp';
 try{
  await writeFile(tmp,jpg);
  await rename(tmp,file);
 }finally{await rm(tmp,{force:true})}
 console.log(file,w,w*9/16,jpg.length);
}finally{await browser.close()}
