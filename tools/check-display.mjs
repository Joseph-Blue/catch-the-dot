// Exercise the actual web renditions. Run while the preview server is up.
import assert from 'node:assert/strict';
import {setTimeout as sleep} from 'node:timers/promises';
import puppeteer from 'puppeteer-core';
import {browserExecutable,gpuArgs} from './chrome.mjs';
import {mkdir} from 'node:fs/promises';
import project from '../package.json' with {type:'json'};
import {revision} from './export/version.mjs';
import {fileURLToPath} from 'node:url';

const base=process.env.PLAYER_URL || 'http://localhost:7522/2178';
const dir='.work/player-test/display';
await mkdir(dir,{recursive:true});
const chrome=await puppeteer.launch({
  executablePath:browserExecutable,headless:true,
  args:[...gpuArgs,'--autoplay-policy=no-user-gesture-required'],
});
const errors=[];
const near=(actual,desired,delta=.018)=>assert.ok(Math.abs(actual-desired)<delta,actual+' vs '+desired);
try {
  const p=await chrome.newPage();
  p.setDefaultTimeout(12000);
  p.on('pageerror',err=>errors.push(String(err)));
  p.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())});
  const at=()=>p.evaluate(()=>movie.currentTime);
  const click=selector=>p.click(selector);
  const key=code=>p.keyboard.press(code);
  const image=name=>p.screenshot({path:dir+'/'+name+'.jpg',quality:92});
  async function ready(path) {
    await p.waitForFunction(path=>window.film!==undefined && !cc.hidden && held.hidden &&
      !movie.hidden && movie.readyState>=2 && !movie.seeking &&
      (!path || new URL(movie.currentSrc).pathname===path),{},path);
  }
  const select=value=>click('#settingsPanel button[value="'+value+'"]');
  const mode=async expected=>assert.deepEqual(
    await p.$$eval('[data-option=mode] [aria-pressed=true]',buttons=>buttons.map(b=>b.value)),[expected]);
  async function overlay(visible) {
    assert.deepEqual(await p.evaluate(()=>[fpsToggle.getAttribute('aria-pressed'),fpsOverlay.hidden,
      fpsToggle.getAttribute('aria-controls'),fpsToggle.title]),
      [String(visible),!visible,'fpsOverlay',visible?'隐藏 FPS':'显示 FPS']);
    if(!visible)return;
    const details=await p.evaluate(()=>{
      const style=getComputedStyle(fpsOverlay);
      const box=fpsOverlay.getBoundingClientRect(),area=document.getElementById('screen').getBoundingClientRect();
      const w=Math.min(area.width,area.height*16/9),h=w*9/16;
      const x=box.left-area.left-(area.width-w)/2,y=box.top-area.top-(area.height-h)/2;
      return {
        clear:[fpsOverlay,...fpsOverlay.querySelectorAll('*')].every(el=>{
          const s=getComputedStyle(el);
          return s.backgroundColor==='rgba(0, 0, 0, 0)' && s.backgroundImage==='none';
        }),
        passive:style.pointerEvents==='none',
        visible:fpsOverlay.checkVisibility({checkOpacity:true,checkVisibilityCSS:true}),
        inside:box.width>0 && box.height>0 && x>=-1 && y>=-1 && x+box.width<=w+1 && y+box.height<=h+1,
        topLeft:x<=32 && y<=32+(player.matches('.expanded:not(.idle)')?56:0),
      };
    });
    assert.deepEqual(details,{clear:true,passive:true,visible:true,inside:true,topLeft:true});
  }
  async function meter(rate){
    await p.waitForFunction(rate=>{
      const n=parseFloat(fps.textContent),hi=parseFloat(fpsHigh.textContent),lo=parseFloat(fpsLow.textContent);
      return n>0 && n<rate+5 && hi>=lo && lo>=0 && parseFloat(fpsTime.textContent)>0;
    },{},rate);
    const info=await p.evaluate(()=>({
      stats:fpsOverlay.innerText,source:fpsInfo.textContent,drops:fpsDrops.textContent,
      size:movie.hidden?stage.height:movie.videoHeight,
    }));
    assert.match(info.stats,/HI/); assert.match(info.stats,/LO/); assert.match(info.stats,/ms/);
    assert.ok(info.source.includes(String(info.size)) && info.source.includes(String(rate)),info.source);
    assert.match(info.drops,/\d/);
    console.log('Playing',rate,info.stats.replaceAll('\n',' '));
  }
  const full=(state=true)=>p.waitForFunction(state=>player.classList.contains('expanded')===state,{},state);
  async function idle(paused){
    assert.equal(await p.evaluate(()=>movie.paused),paused);
    await p.mouse.move(130,191);
    await sleep(280);
    assert.equal(await p.evaluate(()=>player.classList.contains('idle')),false);
    await p.waitForSelector('main.idle',{timeout:2000});
    await overlay(true);
    await p.mouse.move(171,201);
    await p.waitForSelector('main:not(.idle)');
  }
  const noFocus=async()=>assert.equal(await p.evaluate(()=>document.activeElement?.id),'');
  const readFrame=()=>p.$eval('#frames',el=>el.textContent);
  await p.setViewport({width:1366,height:768});
  await p.goto(base+'?t=110.8&cc=1',{waitUntil:'domcontentloaded'});
  await ready('/film.mp4');
  await mode('optimized');
  await overlay(false);
  assert.equal(await p.evaluate(async()=>(await (await fetch('/status')).json()).media.length),22);
  const t=await at(); near(t,110.8);
  assert.equal(await readFrame(),'#06648');
  const bar=await p.$eval('#progress',el=>el.getBoundingClientRect().toJSON());
  await p.mouse.move(bar.x+bar.width*.88,bar.y+bar.height/2);
  const titles=await p.$$eval('#chapters option',items=>items.map(option=>({
    time:Number(option.value),name:option.text.replace(/^\d\d:\d\d\s+/,''),
  })));
  const titleAt=time=>titles.findLast(c=>c.time<=time).name;
  const hovered=titleAt(await p.evaluate(()=>movie.duration*.88));
  assert.doesNotMatch(hovered,/^(?:片段\s*\d+|第\s*\d+\s*段)$/);
  assert.ok((await p.$eval('#tip',el=>el.innerText)).endsWith(hovered));
  assert.equal(await p.$eval('#progress',el=>el.getAttribute('aria-valuetext')),'01:50 '+titleAt(t));
  assert.equal(await p.evaluate(()=>getComputedStyle(document.querySelector('h1')).userSelect),'none');
  await click('#settings');
  await image('settings');
  await select('standard'); await mode('standard');
  await ready('/film.mp4'); near(await at(),t);
  await select(720); await ready('/media/film-720-60-high.mp4');
  await select(30); await ready('/media/film-720-30-high.mp4');
  await select('lite'); await ready('/media/film-720-30-lite.mp4');
  assert.equal(await p.evaluate(()=>download.getAttribute('href')),'/film.mp4');
  assert.match(await p.evaluate(()=>download.title),/带字幕.*1080p60/);
  await click('#settingsPanel .close');
  await noFocus();
  assert.deepEqual(await p.evaluate(()=>[movie.videoHeight,movie.paused,settingsInfo.textContent]),[720,true,'省流 · 1280 × 720 · 30 FPS']);
  near(await at(),t);
  assert.equal(await readFrame(),'#03324');
  assert.equal(await p.$eval('#playerVersion',el=>el.textContent),'v'+project.version);
  await key('Period'); await ready(); near(await at(),t+1/30);
  assert.equal(await readFrame(),'#03325');
  await key('Comma'); await ready();
  await key('c'); await ready('/media/clean-720-30-lite.mp4');
  assert.equal(await p.evaluate(()=>download.getAttribute('href')),'/clean.mp4');
  assert.match(await p.evaluate(()=>download.title),/无字幕.*1080p60/);
  near(await at(),t);
  await p.reload({waitUntil:'domcontentloaded'});
  await ready('/media/clean-720-30-lite.mp4');
  await mode('standard');
  near(await at(),t);
  // A beat on an odd master frame must land inside the chosen 30 fps chapter.
  const mark=await p.$eval('#chapters',el=>Array.from(el.options).find(o=>Math.round(+o.value*60)%2===1).value);
  await p.select('#chapters',mark);
  await ready();
  const frame=Math.ceil(Math.round(+mark*60)/2);
  assert.equal(Math.floor(30*await at()),frame);
  assert.equal(await readFrame(),'#'+String(frame).padStart(5,'0'));
  assert.equal(await p.$eval('#chapters',el=>el.value),mark);
  await click('#fpsToggle'); await overlay(true);
  assert.equal(await p.$eval('#fps',el=>el.textContent),'— FPS');
  await key('Space'); await meter(30);
  await image('fps');
  await click('#fpsToggle'); await overlay(false);
  const hiddenText=await p.$eval('#fpsOverlay',el=>el.textContent);
  await p.waitForFunction(before=>movie.currentTime>before+.6,{},await at());
  assert.equal(await p.$eval('#fpsOverlay',el=>el.textContent),hiddenText);
  await click('#fpsToggle'); await overlay(true); await meter(30);
  await click('#mix');
  await p.waitForFunction(()=>!audio.paused && movie.muted && !audio.muted && Math.abs(audio.currentTime-movie.currentTime)<.13);
  const start=await at();
  await click('#settings');
  // Playback mode affects scheduling only. The MP4 decoder must keep running.
  await p.evaluate(()=>movie.addEventListener('loadstart',()=>window.reloaded=true,{once:true}));
  await select('optimized'); await mode('optimized');
  await ready('/media/clean-720-30-lite.mp4');
  assert.ok(await p.evaluate(()=>!movie.paused && !audio.paused && !window.reloaded));
  await select(60);
  await ready('/media/clean-720-60-lite.mp4');
  await select(1080); await ready('/media/clean-1080-60-lite.mp4');
  await select('high'); await ready('/clean.mp4');
  await key('Escape'); await key('c'); await ready('/film.mp4');
  await p.waitForFunction(()=>!movie.paused && !audio.paused && Math.abs(audio.currentTime-movie.currentTime)<.15);
  assert.ok((await at())>=start-.04);
  await meter(60);
  await click('#mix'); await key('Space');
  await p.waitForFunction(()=>movie.paused && audio.paused && fps.textContent==='— FPS' &&
    !/\d/.test(fpsHigh.textContent+fpsLow.textContent));
  for(const control of ['#sound','#sound','#vol','#progress']){
    await click(control); await ready(); await noFocus();
    const now=await at(); await key('ArrowRight'); await ready(); near(await at(),now+3);
  }
  await key('f'); await full(); await idle(true);
  await key('Space'); await idle(false);
  await click('#settings'); await sleep(720);
  assert.equal(await p.evaluate(()=>settingsPanel.open && !player.classList.contains('idle')),true);
  await click('#settingsPanel .close'); await key('f'); await full(false);
  await click('#aboutLink');
  await p.waitForFunction(()=>aboutPage.open && movie.paused && artwork.naturalWidth>0 && location.pathname==='/2178/about');
  assert.equal(await p.$eval('#projectVersion',el=>el.textContent),'v'+project.version);
  assert.equal(await p.$eval('#projectRevision',el=>el.textContent),revision(fileURLToPath(new URL('../',import.meta.url))));
  assert.ok(await p.$('#aboutPage .tech #projectVersion'));
  assert.doesNotMatch(await p.$eval('#aboutPage',el=>el.innerText),/1920|1080p|我在/);
  assert.equal(await p.$('#resolutionLabel'),null);
  assert.equal(await p.$eval('#aboutPage .address',el=>el.textContent),'[7522] [2178]');
  assert.equal(await p.evaluate(()=>document.querySelectorAll('#aboutPage details[open]').length+references.childElementCount),0);
  await image('about');
  await click('#rights>summary');
  await p.waitForFunction(()=>document.getElementById('rights').open);
  assert.ok(await p.$('#rights a[href="https://openai.com/brand/"]'));
  await p.evaluate(()=>aboutPage.scrollTop=aboutPage.scrollHeight);
  await image('licenses');
  await click('#rights details summary');
  const notices=await p.$eval('#licenseText',el=>el.textContent);
  for(const label of ['MIT License','three.js authors','Mapbox','Paper.js','SIL Open Font License'])assert.ok(notices.includes(label),label);
  await click('#rights>summary');
  await click('#sources summary');
  await p.waitForFunction(()=>sources.open && references.childElementCount>0);
  assert.equal(await p.evaluate(()=>references.innerText.includes('Claude Opus 5.6 Max')),true);
  assert.deepEqual(await p.evaluate(()=>[
    references.querySelectorAll('article polyline').length,references.querySelectorAll('article dd').length,
    references.querySelectorAll('.hardware a').length,
    Array.from(references.querySelectorAll('h3 span'),el=>el.textContent),
  ]),[4,28,0,['01','02','03','04','05','06']]);
  await p.evaluate(()=>aboutPage.scrollTop=aboutPage.scrollHeight);
  await image('charts');
  await key('Escape');
  await p.waitForFunction(()=>!aboutPage.open && !movie.paused);
  await p.goForward();
  await p.waitForFunction(()=>aboutPage.open && movie.paused);
  assert.equal(await p.evaluate(()=>document.querySelectorAll('#aboutPage details[open]').length),0);
  await p.mouse.click(4,4);
  await p.waitForFunction(()=>!aboutPage.open && !movie.paused);
  await key('Space');
  await p.goto(base+'/about',{waitUntil:'domcontentloaded'});
  await p.waitForFunction(()=>aboutPage.open);
  await click('#aboutPage .close');
  await p.waitForFunction(()=>!aboutPage.open && location.pathname==='/2178');
  await ready('/film.mp4');
  await click('#fpsToggle');
  for(const [width,height] of [[320,740],[375,812],[390,844],[515,990],[516,990],[600,760],
                               [625,990],[626,990],[650,500],[780,450],[781,992],[845,390],
                               [956,1050],[1024,768],[1366,768],[1920,1080]]){
    await p.setViewport({width,height});
    await overlay(true);
    const collisions=await p.evaluate(()=>{
      const controls=[...document.querySelectorAll('footer > :not(.spacer)')].filter(el=>el.offsetWidth);
      const boxes=controls.map(el=>el.getBoundingClientRect());
      return controls.filter((_,i)=>{
        const a=boxes[i];
        return a.left<-.5 || a.right>innerWidth+.5 || boxes.slice(i+1).some(b=>
          Math.min(a.right,b.right)-Math.max(a.left,b.left)>.5 &&
          Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>.5);
      }).map(el=>el.id||el.tagName);
    });
    assert.deepEqual(collisions,[],'layout '+width+' × '+height+' '+collisions);
    assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth &&
      fpsToggle.offsetWidth>0 && chapters.offsetWidth>=110),'controls '+width+' × '+height);
    if(width===320 || width===390){
      await click('#aboutLink');
      await p.waitForFunction(()=>aboutPage.open);
      await image('about-'+width);
      await click('#rights>summary');
      await click('#rights details summary');
      assert.ok(await p.evaluate(()=>aboutPage.scrollWidth<=aboutPage.clientWidth && !document.getElementById('sources').open),'about layout '+width);
      await key('Escape');
      await p.waitForFunction(()=>!aboutPage.open);
    }
    if(width===390){
      // The top-left of the picture moves far below the viewport edge.
      await key('f'); await full(); await overlay(true);
      await key('f'); await full(false);
      await click('#settings');await image('phone');await key('Escape');
    }
  }
  await p.setViewport({width:1200,height:760});
  await p.goto(base+'?live&w=960&t=4.125',{waitUntil:'domcontentloaded'});
  await p.waitForFunction(()=>window.film && movie.hidden && !stage.hidden && stage.height===540 && !stage.hasAttribute('aria-busy') && msg.hidden);
  await mode('optimized');
  const worker=await p.evaluate(()=>window.film.worker),liveFrame=await readFrame();
  await click('#fpsToggle'); await overlay(true);
  await click('#settings');
  for(const value of ['standard','optimized']){
    await select(value); await mode(value);
    const background=value==='optimized' && worker;
    await p.waitForFunction(expected=>window.film?.worker===expected && !stage.hasAttribute('aria-busy') &&
      !stage.hidden && held.hidden && audio.paused && msg.hidden,{},background);
    assert.equal(await readFrame(),liveFrame);
    assert.match(await p.$eval('#fpsInfo',el=>el.textContent),background?/后台预绘/:/主线程/);
  }
  await select(720);
  await p.waitForFunction(()=>stage.height===720 && qualityRow.hidden);
  await select(30); await select(540);
  await p.waitForFunction(()=>stage.height===540 && settingsInfo.textContent.includes('30 FPS') && !stage.hasAttribute('aria-busy') && msg.hidden);
  await key('Escape');
  await overlay(true);
  await key('Space');
  await meter(30);
  await key('Space');
  assert.deepEqual(errors,[]);
  console.log('Display settings, playback modes, FPS overlay, chapters, fullscreen, about, web streams and WebGL passed.');
} finally {
  await chrome.close();
}
