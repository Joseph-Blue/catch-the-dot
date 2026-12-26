import puppeteer from 'puppeteer-core';
import fs from 'node:fs';
import path from 'node:path';
const width=+(process.env.W||1280);
const dir=process.env.DIR||'.work/stills';
const port=process.env.PORT||7522;
const format=process.env.FORMAT||'jpg';
const browser=await puppeteer.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome',headless:true,args:['--disable-dev-shm-usage','--use-gl=angle','--use-angle=gl','--ignore-gpu-blocklist','--enable-gpu','--disable-gpu-vsync','--disable-frame-rate-limit','--disable-background-timer-throttling']});
try{
 fs.mkdirSync(dir,{recursive:true});
 const page=await browser.newPage();
 page.on('pageerror',err=>console.error('Frame error',err));page.on('console',m=>{if(m.type()!=='debug')console.log(m.text().slice(0,1400))});
 await page.setViewport({width,height:width*9/16,deviceScaleFactor:1});
 await page.goto('http://127.0.0.1:'+port+'/render?w='+width);
 await page.waitForFunction(()=>typeof window.snap==='function',{timeout:10000});
 const times=process.argv.slice(2).map(Number);
 if(!times.length)times.push(.1,2.4,6.5,15,20,24,27.9,28.1,33,44,53.1,68.3,75,105,122,145,166,202,204,212,229,238,251,255,268);
 await page.evaluate(t=>{window.draw(t);window.draw(t)},times[0]);
 for(const t of times){
  const start=Date.now();
  const [img,mem]=await page.evaluate(([t,m])=>[window.snap(t,m),window.stats()],[t,format==='jpg'?'jpeg':format]);
  const data=Buffer.from(img,'base64');
  fs.writeFileSync(path.join(dir,t+'.'+format),data);
  console.log(t,Date.now()-start,Math.round(data.length/1024)+'k',mem)
 }
}finally{await browser.close()}
