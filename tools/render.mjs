// Render the same instrument used by the webpage in Remotion's frame scheduler.
// A scratch directory allows replacing one shot without re-rendering the whole film.
import {FPS,FRAMES} from './settings.mjs';
import {bundle} from '@remotion/bundler';
import {renderFrames,selectComposition} from '@remotion/renderer';
import fs from 'node:fs';
import path from 'node:path';
const id=process.env.ID||'MV-4K';
const outputDir=path.resolve(process.env.DIR||(id==='Clean'?'.work/frames-clean':id==='Clean-4K'?'.work/frames-clean-4k':'.work/frames'));
const imageFormat=process.env.FORMAT||'png';
const start=Number(process.env.FROM||0),end=Number(process.env.TO??(FRAMES-1));
const frames=process.argv.slice(2).map(s=>Math.round(FPS*Number(s)));
const concurrency=Number(process.env.JOBS||4);
fs.mkdirSync(outputDir,{recursive:true});
const serveUrl=await bundle({entryPoint:path.resolve('src/index.ts'),onProgress:p=>{if(p===100)console.log('Bundled')},enableCaching:process.env.NO_CACHE!=='1'});
const browserExecutable=process.env.CHROME||'/usr/bin/google-chrome';
const chromiumOptions={gl:'angle',enableMultiProcessOnLinux:true,flags:{'use-angle':'gl','enable-gpu':true,'disable-gpu-vsync':true,'disable-frame-rate-limit':true}};
const shared={serveUrl,browserExecutable,chromeMode:'chrome-for-testing',chromiumOptions,timeoutInMilliseconds:120000,logLevel:'warn',inputProps:{}};
const composition=await selectComposition({...shared,id});
if(composition.fps!==FPS || composition.durationInFrames!==FRAMES)throw Error('Composition timing mismatch');
console.log(id,composition.width,composition.height,composition.fps,'fps',composition.durationInFrames,frames.length?frames:[start,end]);
const total=frames.length||end-start+1;
let clock=Date.now(),last=clock;
try{
 await renderFrames({...shared,composition,outputDir,imageFormat,concurrency,muted:true,
  ...(imageFormat==='jpeg'?{jpegQuality:100}:{}),...(frames.length?{frames}:{frameRange:[start,end]}),
  onStart:()=>{clock=Date.now();console.log('Starting',concurrency,'workers')},
  onBrowserLog:log=>{if(log.type==='error'||log.type==='warn')console.log(log.text?.slice(0,400))},
  onFrameUpdate:(n,i,ms)=>{const now=Date.now();if(now-last>5000||n===total||n===1){last=now;console.log(new Date().toISOString().slice(11,19),n+'/'+total,'frame',i,Math.round(ms)+'ms',(n*1000/(now-clock)).toFixed(1)+'fps')}}
 });
}finally{if(serveUrl.startsWith('/tmp/')&&serveUrl.includes('remotion'))fs.rmSync(serveUrl,{recursive:true,force:true})}
