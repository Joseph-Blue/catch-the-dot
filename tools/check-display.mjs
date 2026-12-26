// Exercise the actual web renditions. Run while the preview server is up.
import assert from 'node:assert/strict';
import {setTimeout as sleep} from 'node:timers/promises';
import puppeteer from 'puppeteer-core';
import {mkdir} from 'node:fs/promises';

const base=process.env.PLAYER_URL || 'http://localhost:7522/2178';
const dir='.work/player-test/display';
await mkdir(dir,{recursive:true});
const chrome=await puppeteer.launch({
  executablePath:process.env.CHROME||'/usr/bin/google-chrome',headless:true,
  args:['--disable-dev-shm-usage','--use-gl=angle','--use-angle=gl','--ignore-gpu-blocklist',
    '--enable-gpu','--autoplay-policy=no-user-gesture-required'],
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
  async function meter(rate){
    await p.waitForFunction(rate=>{
      const n=parseFloat(fps.textContent);
      return n>0 && n<rate+5;
    },{},rate);
    console.log('Playing',rate,await p.evaluate(()=>fps.textContent));
  }
  const full=(state=true)=>p.waitForFunction(state=>player.classList.contains('expanded')===state,{},state);
  async function idle(paused){
    assert.equal(await p.evaluate(()=>movie.paused),paused);
    await p.mouse.move(130,191);
    await sleep(280);
    assert.equal(await p.evaluate(()=>player.classList.contains('idle')),false);
    await p.waitForSelector('main.idle',{timeout:650});
    await p.mouse.move(171,201);
    await p.waitForSelector('main:not(.idle)');
  }
  const noFocus=async()=>assert.equal(await p.evaluate(()=>document.activeElement?.id),'');
  const readFrame=()=>p.$eval('#frames',el=>el.textContent);
  await p.setViewport({width:1366,height:768});
  await p.goto(base+'?t=110.8&cc=1',{waitUntil:'domcontentloaded'});
  await ready('/film.mp4');
  assert.equal(await p.evaluate(async()=>(await (await fetch('/status')).json()).media.length),22);
  const t=await at(); near(t,110.8);
  assert.equal(await readFrame(),'#06648');
  assert.equal(await p.evaluate(()=>getComputedStyle(document.querySelector('h1')).userSelect),'none');
  await click('#settings');
  await image('settings');
  await select(720); await ready('/media/film-720-60-high.mp4');
  await select(30); await ready('/media/film-720-30-high.mp4');
  await select('lite'); await ready('/media/film-720-30-lite.mp4');
  await click('#settingsPanel .close');
  await noFocus();
  assert.deepEqual(await p.evaluate(()=>[movie.videoHeight,movie.paused,settingsInfo.textContent]),[720,true,'省流 · 1280 × 720 · 30 FPS']);
  near(await at(),t);
  assert.equal(await readFrame(),'#03324');
  await key('Period'); await ready(); near(await at(),t+1/30);
  assert.equal(await readFrame(),'#03325');
  await key('Comma'); await ready();
  await key('c'); await ready('/media/clean-720-30-lite.mp4');
  assert.equal(await p.evaluate(()=>download.getAttribute('href')),'/clean.mp4');
  near(await at(),t);
  await p.reload({waitUntil:'domcontentloaded'});
  await ready('/media/clean-720-30-lite.mp4');
  near(await at(),t);
  await key('Space'); await meter(30);
  await click('#mix');
  await p.waitForFunction(()=>!audio.paused && movie.muted && !audio.muted && Math.abs(audio.currentTime-movie.currentTime)<.13);
  const start=await at();
  await click('#settings'); await select(60);
  await ready('/media/clean-720-60-lite.mp4');
  await select(1080); await ready('/media/clean-1080-60-lite.mp4');
  await select('high'); await ready('/clean.mp4');
  await key('Escape'); await key('c'); await ready('/film.mp4');
  await p.waitForFunction(()=>!movie.paused && !audio.paused && Math.abs(audio.currentTime-movie.currentTime)<.15);
  assert.ok((await at())>=start-.04);
  await meter(60);
  await click('#mix'); await key('Space');
  await p.waitForFunction(()=>movie.paused && audio.paused && fps.textContent==='— FPS');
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
  await image('about');
  await click('#sources summary');
  await p.waitForFunction(()=>sources.open);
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
  await p.mouse.click(4,4);
  await p.waitForFunction(()=>!aboutPage.open && !movie.paused);
  await key('Space');
  await p.goto(base+'/about',{waitUntil:'domcontentloaded'});
  await p.waitForFunction(()=>aboutPage.open);
  await click('#aboutPage .close');
  await p.waitForFunction(()=>!aboutPage.open && location.pathname==='/2178');
  await ready('/film.mp4');
  for(const [width,height] of [[320,740],[375,812],[390,844],[600,760],[650,500],[780,450],
                               [845,390],[1024,768],[1366,768],[1920,1080]]){
    await p.setViewport({width,height});
    const ok=await p.evaluate(()=>{
      const rect=id=>document.getElementById(id).getBoundingClientRect();
      const a=rect('frames'),b=rect('fps');
      return a.right<b.left && Math.abs(a.top-b.top)<3 && b.right<rect('chapters').left &&
        rect('full').right<=innerWidth && document.documentElement.scrollWidth<=innerWidth;
    });
    assert.ok(ok,'layout '+width+' × '+height);
    if(width===390){await click('#settings');await image('phone');await key('Escape')}
  }
  await p.setViewport({width:1200,height:760});
  await p.goto(base+'?live&w=960&t=4.125',{waitUntil:'domcontentloaded'});
  await p.waitForFunction(()=>window.film && movie.hidden && !stage.hidden && stage.height===540);
  await click('#settings'); await select(720);
  await p.waitForFunction(()=>stage.height===720 && qualityRow.hidden);
  await select(30); await select(540);
  await p.waitForFunction(()=>stage.height===540 && settingsInfo.textContent.includes('30 FPS') && msg.hidden);
  await key('Escape');
  await key('Space');
  await meter(30);
  await key('Space');
  assert.deepEqual(errors,[]);
  console.log('Display settings, keyboard, chapters, fullscreen, about, web streams and WebGL passed.');
} finally {
  await chrome.close();
}
