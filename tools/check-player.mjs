import {buildPlayer} from './web-build.mjs';
import puppeteer from 'puppeteer-core';
import {browserExecutable,gpuArgs} from './chrome.mjs';
import assert from 'node:assert/strict';
import {constants,existsSync} from 'node:fs';
import {chmod,copyFile,cp,link,mkdir,mkdtemp,realpath,rm,stat,symlink,unlink} from 'node:fs/promises';
import {spawn,execFileSync} from 'node:child_process';
import {once} from 'node:events';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {setTimeout as wait} from 'node:timers/promises';
import film from '../src/data/film.json' with {type:'json'};
import features from '../src/data/features.json' with {type:'json'};
import score from '../src/data/beat.json' with {type:'json'};

const fps=film.fps,frames=Math.round(fps*features.duration)+film.tailFrames;
const duration=frames/fps, endClock=new Date(duration*1000).toISOString().slice(14,19);
const label=f=>'#'+String(f).padStart(5,'0');
const at=(s,step=0)=>label(Math.floor(s*fps)+step);
const last=label(frames-1);
const filmBadge=`成片 · ${fps} FPS`;

// Smoke test both local MP4s and the real-time fallback. Never reuse a
// previous run's output directory when simulating a missing export.
process.chdir(fileURLToPath(new URL('../',import.meta.url)));
const own=path.resolve('.work/player-test')+'/';
const base=path.resolve('.');
const port=Number(process.env.CC_PORT||15964);
const url='http://127.0.0.1:'+port;
const normal='稳稳地接住你 - MV.mp4',clean='稳稳地接住你 - 无字幕.mp4';
const cleanSrc=path.resolve('out/'+clean);
if(!existsSync(cleanSrc)||!existsSync(path.resolve('out/'+normal))) throw Error('Export both 1080p movies before the player test.');
for(const file of [path.resolve('out/'+normal),cleanSrc]){
  const {streams,format}=JSON.parse(execFileSync('ffprobe',['-v','error','-show_entries',
    'stream=codec_type,avg_frame_rate,nb_frames,duration:format=duration','-of','json',file],{encoding:'utf8'}));
  const stream=streams.find(s=>s.codec_type==='video'), audio=streams.filter(s=>s.codec_type==='audio');
  const [rate,scale]=stream.avg_frame_rate.split('/').map(Number);
  assert.equal(rate/scale,fps,file+' frame rate');
  assert.equal(Number(stream.nb_frames),frames,file+' frame count');
  assert.equal(audio.length,1,file+' audio stream count');
  assert.ok(Math.abs(Number(audio[0].duration)-features.duration)<=.001,file+' mastered audio duration');
  assert.ok([stream,format].every(s=>Math.abs(Number(s.duration)-duration)<=.001),file+' extended picture duration');
}
async function stageMovie(file,to){
 if(process.platform!=='win32')return symlink(file,to);
 // Hard links need no developer privileges. Only read and unlink them:
 // Windows cleanup of a read-only hard link could change the source mode.
 const source=await realpath(file);
 if((await stat(source)).mode&0o200){
  try{return await link(source,to)}
  catch(err){if(err.code==='EEXIST')throw err}
 }
 // Different volumes and filesystems without hard links need a private copy.
 await copyFile(source,to,constants.COPYFILE_EXCL);
 await chmod(to,0o600);
}
await mkdir(own,{recursive:true});
const dir=await mkdtemp(own+'isolated-');
let browser,server;
try{
for(const d of ['tools','web','out','.work/live'])await mkdir(dir+'/'+d,{recursive:true});
for(const p of ['web/index.html','tools/serve.mjs'])await copyFile(p,dir+'/'+p);
if(process.platform==='win32'){
 await cp(base+'/public',dir+'/public',{recursive:true,dereference:true,force:false,errorOnExist:true});
}else await symlink(base+'/public',dir+'/public','dir');
await stageMovie(base+'/out/'+normal,dir+'/out/'+normal);
await stageMovie(cleanSrc,dir+'/out/'+clean);
await buildPlayer(dir+'/.work/live');
server=spawn(process.execPath,['tools/serve.mjs'],{stdio:['ignore','pipe','inherit'],env:{...process.env,PORT:String(port)},cwd:dir});
await Promise.race([once(server.stdout,'data'),once(server,'exit').then(()=>{throw Error('test server stopped')})]);
const index=await (await fetch(url+'/')).text();
for(const path of ['/2178','/2178/?t=4&cc=1']){
 const player=await fetch(url+path,{redirect:'error'});
 assert.equal(player.status,200);
 assert.equal(await player.text(),index);
}
assert.equal((await fetch(url+'/21780')).status,404);
const status=await(await fetch(url+'/status')).json();
assert.ok(status.clean&&status.film);
const range=await fetch(url+'/clean.mp4',{headers:{Range:'bytes=2051-3051'}});
assert.equal(range.status,206);assert.equal((await range.arrayBuffer()).byteLength,1001);
console.log('HTTP',status);
browser=await puppeteer.launch({executablePath:browserExecutable,headless:true,args:[...gpuArgs,'--disable-background-timer-throttling']});
const page=await browser.newPage();
page.setDefaultTimeout(30000);
const errors=[];
page.on('pageerror',err=>{errors.push(err);console.error('PAGE ERROR',err)});
page.on('console',m=>{
 if(m.type()==='error'&&m.text().includes('404')&&m.location().url?.endsWith('/clean.mp4')&&!existsSync(dir+'/out/'+clean))return;
 if(m.type()==='error'||m.type()==='warning')console.error(m.type(),m.text().slice(0,140));
 if(m.type()==='error')errors.push(m.text());
});
const size=(width,height)=>page.setViewport({width,height,deviceScaleFactor:1});
const key=k=>page.keyboard.press(k);
const click=s=>page.click('#'+s);
const waitReady=()=>page.waitForFunction(()=>window.film!==undefined&&cc.hidden===false&&held.hidden&&
    (movie.hidden?stage.width>0 && !stage.hasAttribute('aria-busy'):movie.readyState>=2&&!movie.seeking)&&msg.hidden);
const open=async q=>{await page.goto(url+'/'+q,{waitUntil:'domcontentloaded'});await waitReady()};
const previewLoaded=()=>page.evaluate(()=>performance.getEntriesByType('resource').some(e=>new URL(e.name).pathname==='/preview.js'));
const shot=label=>page.screenshot({path:own+label+'.jpg',quality:90});
const value=()=>page.evaluate(()=>{
  let video=!!movie.getAttribute('src'), m=video?movie:audio;
  const source=movie.src.split('/').pop();
  const v=document.getElementById('frames').textContent;
  const elem=document.querySelector('#cc');
  // Narrow layouts place controls on two rows, in a different visual order.
  const geometry=Array.from(document.querySelectorAll('footer > :is(button,input,select,time,#frames)'),e=>e.getBoundingClientRect())
    .filter(r=>r.width && r.height);
  const overlap=geometry.some((a,i)=>geometry.slice(i+1).some(b=>
    Math.min(a.right,b.right)-Math.max(a.left,b.left)>.1 &&
    Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>.1));
  return {src:source,mode:badge.textContent,visible:!movie.hidden,time:m.currentTime,paused:m.paused,frame:v,rate:m.playbackRate,position:sessionStorage.getItem('position'),isCc:elem.getAttribute('aria-pressed')==='true',cached:localStorage.getItem('mv-captions'),audio:mix.textContent,muted:m.muted,vol:m.volume,originalPaused:audio.paused,extraMuted:audio.muted,at:audio.currentTime,aRate:audio.playbackRate,full:!!document.fullscreenElement,ready:m.readyState,seek:m.seeking,held:!held.hidden,dl:download.hidden?'none':download.href.split('/').pop(),name:download.download,width:document.documentElement.scrollWidth,screen:innerWidth,overlap,notice:msg.hidden?'':msg.textContent};
});
const expect=async(label,props={},sync=false)=>{
   await waitReady();
   if(sync)await page.waitForFunction(()=>!movie.paused&&!audio.paused&&!audio.seeking&&Math.abs(movie.currentTime-audio.currentTime)<.1&&audio.playbackRate===movie.playbackRate);
   const s=await value();
   console.log(label,s.src,s.frame,s.time,s.paused?'paused':'playing',s.audio,s.rate,s.isCc,s.dl);
   try{
    for(const [k,v]of Object.entries(props))assert.equal(s[k],v,label+' '+k);
    assert.ok(s.width<=s.screen,label+' width');assert.equal(s.overlap,false,label+' overlap');
    if(sync)assert.ok(Math.abs(s.at-s.time)<.1,'offset '+(s.at-s.time));
   }catch(e){console.error('STATE',s);throw e}
   return s;
};
const filmOn={mode:filmBadge,isCc:true,src:'film.mp4',dl:'film.mp4',name:normal,visible:true};
const filmOff={mode:filmBadge,isCc:false,src:'clean.mp4',dl:'clean.mp4',name:clean,visible:true};
const capture=async()=>page.evaluate(()=>{
   const source=movie.hidden?stage:movie;
   const snap=document.createElement('canvas');snap.width=320;snap.height=180;
   const c=snap.getContext('2d'); c.drawImage(source,0,0,320,180);
   return Array.from(c.getImageData(0,0,320,180).data.filter((v,i)=>i%4===1))
});
const compare=(a,b)=>a.reduce((sum,v,i)=>sum+Math.abs(v-b[i]),0)/a.length;
const checkEnd=async(name,props)=>{
  await expect(name,{...props,frame:last,paused:true,originalPaused:true});
  // Inspect the displayed frame itself. A correct timestamp can still leave
  // a stale video image or a blank live canvas after the audio decoder stops.
  const result=await page.evaluate(()=>{
    const canvas=document.createElement('canvas');canvas.width=1920;canvas.height=1080;
    const ctx=canvas.getContext('2d',{willReadFrequently:true});
    ctx.imageSmoothingEnabled=false;
    ctx.drawImage(movie.hidden?stage:movie,0,0,1920,1080);
    const corner=ctx.getImageData(1520,960,320,64).data;
    let ink=0,cursor=0;
    for(let i=0;i<corner.length;i+=4){
      const x=(i/4)%320,r=corner[i],g=corner[i+1],b=corner[i+2];
      if(x<292&&r>180&&g>180)ink++;
      if(x>=297&&r>180&&r-g>65&&r-b>90)cursor++;
    }
    return {ink,cursor,center:Math.max(...ctx.getImageData(960,540,1,1).data.slice(0,3)),
      position:stamp.textContent,total:document.querySelector('.length').textContent.trim(),
      action:play.getAttribute('aria-label'),progress:progress.getAttribute('aria-valuenow')};
  });
  assert.equal(result.position,endClock,name+' position');
  assert.equal(result.total,'/ '+endClock,name+' total');
  assert.equal(result.action,'播放',name+' replay');
  assert.equal(result.progress,'100',name+' progress');
  assert.ok(result.center<12&&result.ink>600&&result.cursor>=20,name+' signoff '+JSON.stringify(result));
};
const playOut=async(name,query,props)=>{
  await open('?t=270&'+query);
  await page.evaluate(seconds=>{
    window.tailReplay=false;
    audio.addEventListener('playing',()=>{
      if(!movie.hidden&&movie.currentTime>seconds+.05)window.tailReplay=true;
    });
  },features.duration);
  await key('Space');
  await page.waitForFunction(end=>document.getElementById('frames').textContent===end&&
    play.getAttribute('aria-label')==='播放',{},last);
  await checkEnd(name,props);
  assert.equal(await page.evaluate(()=>window.tailReplay),false,name+' restarted original audio');
};
await size(1366,768);
await open('2178?t=68.98');
assert.equal(new URL(page.url()).pathname,'/2178');
await expect('film initial',{...filmOn,frame:at(68.98),paused:true});await shot('on');
assert.equal(await previewLoaded(),false,'MP4 playback loaded the WebGL renderer');
const main=await capture();
await click('cc');await expect('film clean',{...filmOff,frame:at(68.98),paused:true,cached:'0'});await shot('off');
const alt=await capture();
console.log('difference',compare(main,alt));assert.ok(compare(main,alt)>.35);
await key('Period');await expect('frame forward',{frame:at(68.98,1),paused:true});
await key('c');await expect('caption key',{...filmOn,frame:at(68.98,1),paused:true});
await key('Comma');await expect('frame backward',{frame:at(68.98),paused:true});
await page.evaluate(()=>{movie.playbackRate=1.25;vol.value='.37';vol.dispatchEvent(new Event('input'))});
await key('Space');await wait(280);
const a=await expect('running',{...filmOn,paused:false,rate:1.25});
await click('cc');await page.waitForFunction(prev=>movie.currentTime>prev+.025,{},a.time);
const b=await expect('running swap',{...filmOff,paused:false,rate:1.25,vol:.37});
assert.ok(b.time>a.time&&b.time<a.time+2);
await click('mix');await wait(450);
await expect('mp3 before',{...filmOff,paused:false,rate:1.25,audio:'原曲',muted:true,extraMuted:false},true);
await key('c');await wait(320);
await expect('mp3 after',{...filmOn,paused:false,rate:1.25,audio:'原曲',muted:true,extraMuted:false},true);
await click('full');await key('m');await key('c');await wait(200);
await expect('fullscreen muted',{...filmOff,full:true,paused:false,rate:1.25,extraMuted:true},true);
await key('f');await key('m');await click('mix');await wait(200);
const c=await expect('aac',{...filmOff,paused:false,originalPaused:true,muted:false,extraMuted:true});
await page.evaluate(()=>{for(let i=0;i<11;i++)cc.click()});
await wait(150);
const d=await expect('11 swaps',{...filmOn,paused:false,vol:.37,rate:1.25});
assert.ok(d.time>=c.time&&d.time<c.time+2,'11 swaps jumped');
await key('Space');await key('End');await checkEnd('at end',filmOn);await click('cc');
await checkEnd('swap last frame',filmOff);
await key('Period');await expect('no overrun',{frame:last});
await key('Comma');await expect('penultimate',{frame:label(frames-2)});
await key('Home');await expect('home',{frame:'#00000'});await click('cc');await expect('swap first frame',{...filmOn,frame:'#00000',paused:true});
const cues=await page.$$eval('#chapters option',items=>items.map(o=>({time:Number(o.value),text:o.text})));
const chapterTimes=cues.map(cue=>cue.time);
assert.equal(chapterTimes.length,32);
assert.ok(chapterTimes.every((s,i)=>Math.abs(s*fps-Math.round(s*fps))<1e-6&&(!i||s>chapterTimes[i-1])));
const titles=cues.map(({time,text})=>{
 const clock=new Date(time*1000).toISOString().slice(14,19);
 assert.ok(text.startsWith(clock+' '),text);
 const title=text.slice(clock.length).trim();
 assert.match(title,/\p{Script=Han}/u);
 assert.doesNotMatch(title,/^(?:第\s*\d+\s*段|片段\s*\d+|章节\s*\d+)$/);
 return title;
});
assert.equal(new Set(titles).size,titles.length,'distinct chapter titles');
const expectChapter=async i=>{
 const {selected,time,description}=await page.evaluate(()=>({
   selected:chapters.selectedIndex,time:stamp.textContent,description:progress.getAttribute('aria-valuetext')
 }));
 assert.equal(selected,i);
 assert.equal(description,time+' '+titles[i]);
};
assert.ok((await page.$eval('#frames',e=>e.title)).includes(fps+' fps'));
await click('next');await expect('brass start',{frame:label(Math.ceil(score.beats[36]*fps))});
await click('next');await expect('title start',{frame:label(Math.ceil(score.beats[56]*fps))});
await click('back');await expect('previous chapter',{frame:label(Math.ceil(score.beats[36]*fps))});
await expectChapter(1);
await page.select('#chapters',String(chapterTimes[22]));
await expect('seven strokes lead-in',{frame:label(Math.ceil(score.beats[459]*fps))});
await expectChapter(22);
await page.select('#chapters',String(chapterTimes.at(-1)));
await expect('last chapter',{frame:label(Math.ceil(score.beats[652]*fps))});
await expectChapter(chapterTimes.length-1);
await playOut('mastered track end','cc=1',filmOn);
await playOut('original track end','cc=0&original',{...filmOff,audio:'原曲'});
await open('?t=206.5&cc=0');
await expect('query clean',{...filmOff,frame:at(206.5),vol:.37});
await click('cc');await expect('query toggle',{...filmOn,frame:at(206.5),cached:'1'});
await click('cc');await expect('stored',{...filmOff,cached:'0'});
await open('?t=116.5');await expect('preference',{...filmOff,frame:at(116.5)});
for(const [w,h] of [[390,844],[320,568],[360,740],[550,716],[551,741],[667,375],[730,410],[783,405],[896,414],[1024,768]]){
 await size(w,h);await wait(80);await shot('w'+w);await expect('size '+w);
 await page.evaluate(()=>update.hidden=false);await expect('with update '+w);
 await page.evaluate(()=>update.hidden=true)
}
await size(1280,800);
// Simulate a slow first frame. A click during compilation must queue play
// without skipping the opening, and a second click should cancel it.
const delayWorker=await page.evaluateOnNewDocument(()=>{
 if(typeof Worker==='undefined')return;
 const send=Worker.prototype.postMessage,pending=[];
 Worker.prototype.postMessage=function(...args){pending.push(()=>send.apply(this,args))};
 window.releaseFrames=()=>{Worker.prototype.postMessage=send;pending.forEach(f=>f())};
});
await page.goto(url+'/?live&t=0&w=960&cc=1',{waitUntil:'domcontentloaded'});
await page.waitForFunction(()=>window.film && !cc.hidden);
if(await page.evaluate(()=>window.film.worker)){
 await key('Space');
 assert.equal(await page.evaluate(()=>audio.paused && audio.currentTime===0 && play.getAttribute('aria-label')==='暂停'),true);
 await key('Space');
 assert.equal(await page.evaluate(()=>audio.paused && play.getAttribute('aria-label')==='播放'),true);
 await key('Space');
 await page.evaluate(()=>window.releaseFrames());
 await waitReady();
 await page.waitForFunction(()=>!audio.paused && audio.currentTime>.1);
 await key('Space');
 await expect('live early play',{paused:true});
}
await page.removeScriptToEvaluateOnNewDocument(delayWorker.identifier);
// Reuse a live dialog across seeks. A stale texture still shows the right
// frame number, so compare the actual pixels with a cold, main-thread draw.
await open('?live&t=95.5&w=960&cc=1');
assert.equal(await previewLoaded(),true,'live preview did not fetch the renderer');
const coldDialog=await capture();
await page.evaluate(()=>{audio.currentTime=96.5});
await page.waitForFunction(label=>document.getElementById('frames').textContent===label&&!audio.seeking,{},at(96.5));
const updatedDialog=await capture();
assert.ok(compare(coldDialog,updatedDialog)>1,'dialog did not move');
const hideWorker=await page.evaluateOnNewDocument(()=>{Object.defineProperty(window,'Worker',{value:undefined})});
await open('?live&t=96.5&w=960&cc=1');
assert.equal(await page.evaluate(()=>window.film.worker),false);
const dialogDelta=compare(updatedDialog,await capture());
assert.ok(dialogDelta<.5,'dialog pixels differ from direct draw: '+dialogDelta);
await page.removeScriptToEvaluateOnNewDocument(hideWorker.identifier);
console.log('Live texture and main-thread fallback',dialogDelta);
await open('2178/?t=206.5&cc=1&live&w=960');
await expect('live',{src:'',frame:at(206.5),visible:false,isCc:true,paused:true});await shot('liveon');
const before=await capture();
await key('c');await expect('live clean',{src:'',frame:at(206.5),visible:false,isCc:false,paused:true});await shot('liveoff');
const after=await capture();
const change=compare(before,after);
console.log('live difference',change);assert.ok(change>.35,'no live difference');
await click('cc');await expect('live on',{frame:at(206.5),isCc:true});
const back=await capture();console.log('replay delta',compare(before,back));assert.ok(compare(before,back)<.2);
await key('Period');await expect('live step',{frame:at(206.5,1),isCc:true});
await key('Period');await page.waitForFunction(()=>!audio.seeking);
await expect('live fractional timestamp',{frame:at(206.5,2)});
await key('Comma');await expect('live reverse',{frame:at(206.5,1)});
await click('mix');await key('Space');await wait(300);await click('cc');await wait(200);
await expect('live playing',{audio:'原曲',isCc:false,paused:false});
await key('Space');await expect('live paused',{paused:true});
// An odd cut is visible one source frame later at 30 fps. Compare the
// actual live images, including when the chapter title crosses the cut.
const odd=chapterTimes.findIndex(t=>Math.round(t*fps)%2===1);
assert.ok(odd>0);
const cut=String(chapterTimes[odd]),start=Math.round(chapterTimes[odd]*fps);
const setRate=async rate=>{
 await click('settings');
 await page.click('#settingsPanel [data-option="rate"] button[value="'+rate+'"]');
 await key('Escape');
 await waitReady();
};
await page.select('#chapters',cut);
await expect('live chapter at 60 fps',{frame:label(start),paused:true});
await expectChapter(odd);
await key('Period');await expect('live next sample',{frame:label(start+1)});
const reference=await capture();
await key('Home');await expect('live home',{frame:label(0)});
await setRate(30);
await page.select('#chapters',cut);
await expect('live chapter at 30 fps',{frame:label((start+1)/2),paused:true});
await expectChapter(odd);
assert.ok(compare(reference,await capture())<.5,'30 fps chapter differs from matching 60 fps picture');
await key('Comma');await expect('live before cut',{frame:label((start-1)/2)});
await expectChapter(odd-1);
await setRate(60);
await open('?cc=1&t=206.5&w=960');
await key('Space');await wait(280);
await unlink(dir+'/out/'+clean);
await click('cc');await page.waitForFunction(()=>!stage.hidden);
await expect('clean removed during playback',{visible:false,src:'film.mp4',dl:'none',isCc:false,paused:false});
await key('Space');
await open('?cc=1&t=206.5&w=960');
await expect('only main',{...filmOn,frame:at(206.5)});
assert.equal(await previewLoaded(),false,'renderer loaded before the clean view was requested');
await click('cc');await page.waitForFunction(()=>!stage.hidden);
await expect('clean hybrid',{visible:false,src:'film.mp4',frame:at(206.5),dl:'none',isCc:false});
assert.equal(await previewLoaded(),true,'missing clean export did not trigger the renderer');
await key('Space');await wait(200);await click('cc');
await expect('hybrid return',{...filmOn,paused:false});
await unlink(dir+'/out/'+normal);
await open('?cc=1&t=206.5&w=960');
await expect('no exports',{visible:false,frame:at(206.5),dl:'none',isCc:true});
await key('c');await expect('no exports clean',{visible:false,frame:at(206.5),dl:'none',isCc:false});
await key('End');await page.waitForFunction(()=>!audio.seeking);
await checkEnd('live last frame',{visible:false,isCc:false});
await key('Comma');await expect('live penultimate',{frame:label(frames-2),paused:true});
await key('Period');await checkEnd('live final step',{visible:false,isCc:false});
await playOut('live silent tail','cc=1&live&w=960',{visible:false,isCc:true});
assert.equal(errors.length,0);
console.log('OK');
}finally{
 try{await browser?.close()}finally{
  server?.kill();
  await rm(dir,{recursive:true,force:true,maxRetries:5,retryDelay:100});
 }
}
