// From project root: node tools/poster/export.mjs
import {build} from 'esbuild';
import {mkdir,readFile,writeFile,rename} from 'node:fs/promises';
import puppeteer from 'puppeteer-core';
import {fileURLToPath} from 'node:url';
process.chdir(fileURLToPath(new URL('../..',import.meta.url)));
const w=+(process.env.W||3840);
if(!Number.isInteger(w/16)||w<320)throw Error('Width needs to be a multiple of 16.');
const cache='.work/poster';
await mkdir(cache,{recursive:true});
await mkdir('out',{recursive:true});
const sample=process.env.TEST||w!==3840;
const file=sample?cache+'/sample.jpg':'out/稳稳地接住你 - 封面.jpg';
const {outputFiles}=await build({entryPoints:['tools/poster/shot.ts'],bundle:true,write:false,format:'iife',target:'chrome120',
  define:{FONT:JSON.stringify((await readFile('public/fonts/Page.woff2')).toString('base64'))}});
const browser=await puppeteer.launch({executablePath:process.env.CHROME??'/usr/bin/google-chrome',headless:true,
 args:['--disable-dev-shm-usage','--use-gl=angle','--use-angle=gl','--ignore-gpu-blocklist','--enable-gpu']});
try{
 const tab=await browser.newPage();
 tab.on('console',m=>console.log(m.text()));
 tab.on('pageerror',e=>console.error(e));
 await tab.setContent('<!doctype html><meta charset="utf-8"><html lang="zh-CN"><body></body></html>');
 await tab.addScriptTag({content:outputFiles[0].text});
 const data=await tab.evaluate((w)=>window.poster(w),w);
 const jpg=Buffer.from(data.split(',')[1],'base64');
 if(jpg.length<w*30)throw Error('Empty rendering');
 await writeFile(cache+'/new.jpg',jpg);
 await rename(cache+'/new.jpg',file);
 console.log(file,w,w*9/16,jpg.length);
}finally{await browser.close()}
