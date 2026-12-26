// From project root: node tools/poster/export.mjs [--4x3] [--small]
import {build} from 'esbuild';
import {mkdir,readFile,writeFile,rename,rm} from 'node:fs/promises';
import {dirname} from 'node:path';
import puppeteer from 'puppeteer-core';
import {browserExecutable,gpuArgs} from '../chrome.mjs';
import {fileURLToPath} from 'node:url';
process.chdir(fileURLToPath(new URL('../..',import.meta.url)));
const flags=process.argv.slice(2);
if(flags.some(flag=>!['--4x3','--small'].includes(flag)))throw Error('Usage: node tools/poster/export.mjs [--4x3] [--small]');
const classic=flags.includes('--4x3'),small=flags.includes('--small');
const width=small?1600:3840;
const w=+(process.env.W||width),h=w*(classic?3/4:9/16);
if(!Number.isInteger(w/16)||w<320)throw Error('Width needs to be a multiple of 16.');
const sample=process.env.TEST||w!==width;
const suffix=(classic?'-4x3':'')+(small?'-1600':'');
const file=process.env.POSTER_OUT||(sample?'.work/poster/sample'+suffix+'.jpg':'out/稳稳地接住你 - 封面'+suffix+'.jpg');
await mkdir(dirname(file),{recursive:true});
const {outputFiles}=await build({entryPoints:['tools/poster/shot.ts'],bundle:true,write:false,format:'iife',target:'chrome120',
  define:{FONT:JSON.stringify((await readFile('public/fonts/Block.woff2')).toString('base64'))}});
const browser=await puppeteer.launch({executablePath:browserExecutable,headless:true,args:gpuArgs});
try{
 const tab=await browser.newPage();
 const errors=[];
 tab.on('console',m=>{if(m.type()==='error')errors.push(m.text());else console.log(m.text())});
 tab.on('pageerror',e=>errors.push(String(e)));
 await tab.setContent('<!doctype html><meta charset="utf-8"><html lang="zh-CN"><body></body></html>');
 await tab.addScriptTag({content:outputFiles[0].text});
 const data=await tab.evaluate((w,h)=>window.poster(w,h),w,h);
 if(errors.length)throw Error(errors.join('\n'));
 const jpg=Buffer.from(data.split(',')[1],'base64');
 if(jpg.length<w*30)throw Error('Empty rendering');
 const tmp=file+'.'+process.pid+'.tmp';
 try{
  await writeFile(tmp,jpg);
  await rename(tmp,file);
 }finally{await rm(tmp,{force:true})}
 console.log(file,w,h,jpg.length);
}finally{await browser.close()}
