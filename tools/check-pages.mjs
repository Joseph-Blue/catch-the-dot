// npm run build:pages, then node tools/check-pages.mjs [site-directory | site-URL]
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {dirname,resolve} from 'node:path';
import {setTimeout as delay} from 'node:timers/promises';
import {fileURLToPath} from 'node:url';
import puppeteer from 'puppeteer-core';
import {preview} from 'vite';
import {browserExecutable,gpuArgs} from './chrome.mjs';

const target=process.argv[2] || fileURLToPath(new URL('../.work/pages/',import.meta.url));
let server,browser;
async function site(){
  if(/^https?:\/\//i.test(target))return new URL(target.endsWith('/')?target:target+'/');
  const outDir=resolve(target),base='/catch-the-dot/';
  assert.ok(existsSync(resolve(outDir,'index.html')),'Missing '+outDir+'/index.html. Run npm run build:pages first.');
  // Vite preview serves the built files with byte ranges, without a dev
  // client or SPA fallback that could mask a broken path on GitHub Pages.
  server=await preview({root:dirname(outDir),base,appType:'mpa',configFile:false,envDir:false,publicDir:false,
    build:{outDir},preview:{host:'127.0.0.1',port:0,cors:false,open:false}});
  return new URL(base,'http://127.0.0.1:'+server.httpServer.address().port);
}

const errors=[];
try{
  const home=await site();
  browser=await puppeteer.launch({executablePath:browserExecutable,headless:true,
    args:[...gpuArgs,'--disable-background-networking','--disable-sync','--mute-audio']});
  const page=await browser.newPage();
  await page.setViewport({width:1366,height:825});
  await page.setRequestInterception(true);
  page.on('request',request=>{
    const url=new URL(request.url());
    if(['data:','blob:'].includes(url.protocol))return void request.continue();
    if(url.origin!==home.origin || !url.pathname.startsWith(home.pathname) ||
      /\/status\/?$|\.mp4$/i.test(url.pathname) || !['GET','HEAD'].includes(request.method())){
      errors.push('Unexpected request: '+url);
      return void request.abort();
    }
    void request.continue();
  });
  page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())});
  page.on('pageerror',e=>errors.push(String(e)));
  const wait=fn=>page.waitForFunction(fn);
  const open=async suffix=>{
    await page.goto(home.href+suffix,{waitUntil:'domcontentloaded'});
    await wait(()=>window.film && !stage.hidden && movie.hidden && !cc.hidden && msg.hidden &&
      !stage.hasAttribute('aria-busy') && audio.readyState>=1 && !audio.seeking);
  };
  const picture=()=>page.evaluate(()=>{
    const c=document.createElement('canvas'),ctx=c.getContext('2d');
    c.width=144;c.height=81;
    ctx.drawImage(stage,0,0,c.width,c.height);
    const pixels=ctx.getImageData(0,0,c.width,c.height).data;
    if(new Set(pixels).size<16)throw Error('Blank preview frame');
    return c.toDataURL();
  });
  console.log('Checking',home.href,await browser.version());
  await open('');
  assert.equal(await page.title(),'稳稳地接住你');
  assert.equal(await page.$eval('header small + #deployment',el=>el.textContent),'Github Page 在线预览');
  assert.ok(await page.$('header #shortcutButton + #aboutLink'));
  await page.click('#shortcutButton');
  await wait(()=>shortcuts.open && shortcutButton.getAttribute('aria-expanded')==='true');
  await page.click('#shortcuts .close');
  await wait(()=>!shortcuts.open && shortcutButton.getAttribute('aria-expanded')==='false');
  const summary=()=>page.$eval('#settingsSummary',el=>el.textContent);
  assert.equal(await summary(),'1080P 60 优化');
  assert.ok(await page.evaluate(()=>{
    const icon=document.querySelector('h1 img');
    return icon.naturalWidth>0 && icon.currentSrc===document.querySelector('link[rel="icon"]').href;
  }),'title and tab share 小红');
  const deadline=Date.now()+12500; // Observe at least one local /status polling interval.
  assert.ok(await page.evaluate(()=>film.worker && audio.paused && download.hidden &&
    document.getElementById('frames').textContent==='#00000' &&
    document.querySelector('[value="optimized"]').getAttribute('aria-pressed')==='true'),'optimized first frame');
  assert.equal(await page.evaluate(()=>audio.currentSrc),new URL('audio/master.m4a',home).href);
  const first=await picture();
  const worker=page.workers().find(w=>new URL(w.url()).pathname.endsWith('/preview.js'));
  assert.ok(worker && await worker.evaluate(()=>['Block','Page'].every(family=>
    [...self.fonts].some(f=>f.family===family && f.status==='loaded'))),'preview worker and fonts');
  await page.click('#fpsToggle');
  await page.click('#play');
  await wait(()=>!audio.paused && audio.currentTime>1 && parseFloat(fps.textContent)>0 &&
    document.getElementById('frames').textContent!=='#00000');
  assert.ok(first!==await picture(),'picture did not advance');
  const rightClick=()=>page.click('#screen',{button:'right'});
  await rightClick();
  assert.equal(await page.$eval('#copyFrame',el=>el.textContent.trim()),'复制当前帧数值');
  assert.ok(await page.$('#copyFrame + #copyHash + #saveFrame'));
  const frame=await page.$eval('#frames',el=>el.textContent);
  await page.waitForFunction(frame=>!audio.paused && document.getElementById('frames').textContent!==frame,{},frame);
  // Keep the test off the system clipboard, including on a deployed site.
  const copyResult=selector=>page.$eval(selector,button=>{
    const original=Object.getOwnPropertyDescriptor(navigator,'clipboard');
    const displayed=document.getElementById('frames').textContent;
    let result;
    Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:text=>{result=text}}});
    try{button.click();return {displayed,result}}
    finally{
      if(original)Object.defineProperty(navigator,'clipboard',original);
      else delete navigator.clipboard;
    }
  });
  const copied=await copyResult('#copyFrame');
  assert.notEqual(copied.displayed,frame);
  assert.equal(copied.result,String(Number(copied.displayed.slice(1))));
  const revision=await page.$eval('#revisionValue',el=>el.textContent);
  const version=await page.$eval('#playerVersion',el=>el.textContent);
  assert.equal(await page.$eval('#projectVersion',el=>el.textContent),version);
  console.log('Player',version,revision);
  if(/^[a-f0-9]{7}$/i.test(revision)){
    await rightClick();
    assert.equal((await copyResult('#copyHash')).result,revision);
    assert.ok(await page.evaluate(()=>!frameMenu.open && !audio.paused));
  }else assert.ok(await page.$('#copyHash:disabled'));
  await rightClick();
  await page.click('#frameMenu a');
  const about=()=>location.hash==='#about' && aboutPage.open && audio.paused && artwork.naturalWidth>0;
  const playing=()=>!location.hash && !aboutPage.open && !audio.paused;
  await wait(about);
  await page.click('#aboutPage .close');
  await wait(playing);
  await page.goForward();await wait(about);
  await page.goBack();await wait(playing);
  assert.equal(await page.$('#mix'),null);
  await page.keyboard.press('m');
  assert.ok(await page.evaluate(()=>audio.muted && !audio.paused));
  await page.keyboard.press('m');
  await page.click('#play');
  await wait(()=>audio.paused);
  await page.click('#settings');
  for(const mode of ['standard','optimized']){
    await page.click('#settingsPanel button[value="'+mode+'"]');
    await page.waitForFunction(worker=>window.film?.worker===worker && !stage.hasAttribute('aria-busy'),{},mode==='optimized');
    assert.equal(await summary(),mode==='optimized'?'1080P 60 优化':'1080P 60 标准');
  }
  await page.keyboard.press('Escape');
  await page.keyboard.press('f');
  await wait(()=>player.classList.contains('expanded'));
  for(const bar of ['header','#transport']){
    await page.hover(bar);
    await delay(750);
    assert.ok(await page.$eval(bar,el=>el.matches(':hover') && getComputedStyle(el).opacity==='1'),bar+' stays visible');
    await page.hover('#screen');
    await page.waitForSelector('main.idle',{timeout:2000});
  }
  await rightClick();
  await page.click('#showShortcuts');
  await wait(()=>shortcuts.open && !frameMenu.open);
  await page.keyboard.press('Escape');
  await wait(()=>!shortcuts.open && player.classList.contains('expanded'));
  await page.click('#chapters');
  await wait(()=>chapterMenu.open && chapterList.children.length===32);
  const selected=await page.$eval('#chapterList [aria-selected=true]',row=>row.value);
  await page.keyboard.press('End');
  await delay(700);
  assert.ok(await page.evaluate(()=>!player.classList.contains('idle') &&
    document.activeElement===chapterList.lastElementChild && chapterList.scrollTop>0));
  await page.keyboard.press('Escape');
  await wait(()=>!chapterMenu.open && player.classList.contains('expanded'));
  assert.equal(await page.$eval('#chapterList [aria-selected=true]',row=>row.value),selected);
  await page.keyboard.press('f');
  await wait(()=>!player.classList.contains('expanded'));
  await delay(Math.max(0,deadline-Date.now()));

  // Seek directly into a subtitled shot. Switching captions on the paused
  // frame must change the picture and keep the rest of the deep link intact.
  await open('?t=68.98&cc=0&w=960#about');
  assert.equal(await summary(),'540P 60 优化');
  await wait(()=>aboutPage.open && artwork.naturalWidth>0);
  assert.ok(await page.evaluate(()=>stage.width===960 && Math.abs(audio.currentTime-68.98)<.04));
  await page.keyboard.press('Escape');
  await wait(()=>!aboutPage.open && !location.hash && audio.paused);
  const clean=await picture();
  await page.click('#cc');
  await wait(()=>cc.getAttribute('aria-pressed')==='true' && !stage.hasAttribute('aria-busy'));
  assert.equal(page.url(),home.href+'?cc=1&w=960');
  assert.ok(clean!==await picture(),'caption toggle did not repaint');
  await page.click('#chapters');
  await page.keyboard.press('Home');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await wait(()=>!chapterMenu.open && chapterName.textContent==='爵士乐团' && audio.paused &&
    document.getElementById('frames').textContent==='#00898');
  await page.click('#settings');
  await page.click('#settingsPanel button[value="30"]');
  await page.keyboard.press('Escape');
  await open('?t=23.183333&w=960');
  assert.deepEqual(await page.evaluate(()=>[chapterName.textContent,document.getElementById('frames').textContent]),
    ['纸剧场','#00696']);
  assert.deepEqual(errors,[]);
  console.log('Static player passed: WebGL, fonts, audio, FPS, display settings, fullscreen, chapters, frame menu, captions and #about.');
}catch(error){
  if(errors.length)console.error(errors);
  throw error;
}finally{
  try{await browser?.close()}finally{await server?.close()}
}
