// Exercise the actual web renditions. Run while the preview server is up.
import assert from 'node:assert/strict';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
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
  const fourKButton=async available=>assert.deepEqual(
    await p.$eval('[data-option=height] button[value="2160"]',b=>[b.textContent.trim(),!b.disabled && !b.hidden]),
    ['4K',available]);
  const mode=async expected=>assert.deepEqual(
    await p.$$eval('[data-option=mode] [aria-pressed=true]',buttons=>buttons.map(b=>b.value)),[expected]);
  async function settingsLabel(width){
    assert.ok(await p.$eval('#settings',button=>{
      const text=button.querySelector('span'),svg=button.querySelector('svg');
      const visible={checkOpacity:true,checkVisibilityCSS:true};
      if(text?.textContent.trim()!=='画面设置' || !text.checkVisibility(visible) || !svg?.checkVisibility(visible))return false;
      const label=text.getBoundingClientRect(),icon=svg.getBoundingClientRect(),box=button.getBoundingClientRect();
      return label.width>0 && label.left>=box.left-.5 && label.right<=icon.left+.5 &&
        icon.right<=box.right+.5 && label.top<icon.bottom && icon.top<label.bottom;
    }),'settings label and icon at '+width+'px');
  }
  async function versionAbout(keyboard){
    const before=new URL(p.url()),about=new URL('/2178/about'+before.search+before.hash,before);
    const paused=await p.evaluate(()=>movie.paused);
    assert.ok(before.searchParams.has('cc'));
    assert.ok(await p.$eval('footer a#playerVersion',a=>a.offsetWidth>0 && a.pathname==='/2178/about' &&
      a.getAttribute('aria-controls')===aboutPage.id));
    if(keyboard){await p.focus('#playerVersion');await key('Enter')}
    else await click('#playerVersion');
    await p.waitForFunction(()=>aboutPage.open && movie.paused);
    assert.ok(await p.evaluate(()=>[playerVersion,aboutLink].every(a=>a.getAttribute('aria-expanded')==='true')));
    assert.equal(p.url(),about.href);
    const stopped=await at();
    await key('Escape');
    await p.waitForFunction(paused=>!aboutPage.open && movie.paused===paused,{},paused);
    assert.equal(p.url(),before.href);
    if(paused)near(await at(),stopped);
    else await p.waitForFunction(t=>movie.currentTime>t,{},stopped);
  }
  async function credits(){
    // Inspect links locally. An empty SVG viewport still has a CSS size,
    // so check its painted geometry as well as the anchor's bounding box.
    const links=await p.$eval('#aboutPage',dialog=>{
      const area=dialog.getBoundingClientRect();
      return [...dialog.querySelectorAll('#repoLink, .credit-links a')].map(a=>{
        const svg=a.querySelector('svg'),ink=svg?.getBBox(),box=a.getBoundingClientRect();
        return {
          url:a.href,label:a.getAttribute('aria-label')?.trim(),
          external:a.target==='_blank' && a.relList.contains('noopener'),
          drawn:svg?.checkVisibility({checkOpacity:true,checkVisibilityCSS:true}) && ink.width>0 && ink.height>0,
          inside:box.width>0 && box.left>=area.left && box.right<=area.right,
        };
      });
    });
    assert.deepEqual(links.map(a=>a.url),[
      'https://github.com/Joseph-Blue/catch-the-dot',
      'https://www.bilibili.com/video/BV1Haaq6ZEei/',
      'https://x.com/JosephBlue56',
      'https://space.bilibili.com/3070703',
      'https://www.youtube.com/@josephblue8517',
      'https://github.com/Joseph-Blue',
    ]);
    for(const a of links)assert.ok(a.label && a.external && a.drawn && a.inside,JSON.stringify(a));
    assert.ok(await p.$eval('#repoLink',a=>{
      const revision=document.getElementById('projectRevision').getBoundingClientRect();
      const link=a.getBoundingClientRect(),icon=a.querySelector('svg').getBoundingClientRect();
      const text=[...a.childNodes].find(node=>node.textContent.trim()==='GitHub 项目仓库');
      if(!text || !a.innerText.includes('GitHub 项目仓库'))return false;
      const range=document.createRange();
      range.selectNodeContents(text);
      const label=range.getBoundingClientRect();
      return link.top>=revision.bottom-.5 && link.top-revision.bottom<15 && label.width>0 &&
        label.left>=icon.right-.5 && label.right<=link.right+.5 && label.top<icon.bottom && label.bottom>icon.top;
    }),'repository link below Git revision with text to the right of its icon');
    assert.ok(await p.$eval('#aboutPage',dialog=>{
      const r=dialog.getBoundingClientRect();
      return r.left>=0 && r.right<=innerWidth && r.top>=0 && r.bottom<=innerHeight &&
        dialog.scrollWidth<=dialog.clientWidth;
    }),'about dialog fits the viewport');
  }
  async function revisionCopy(){
    const expected=revision(fileURLToPath(new URL('../',import.meta.url)));
    const hash=expected.match(/^[a-f0-9]{7}\b/i)?.[0];
    const text=await p.$eval('#projectRevision',el=>{
      const copy=el.cloneNode(true);
      copy.querySelector('#copyRevision')?.remove();
      return copy.textContent.replace(/\s/g,'');
    });
    assert.equal(text,expected);
    if(!hash){
      assert.ok(await p.$eval('#copyRevision',button=>!button.getClientRects().length),'no revision to copy');
      return;
    }
    assert.equal(await p.$eval('#projectRevision #revisionValue',el=>el.textContent.trim()),hash);
    const selector='#projectRevision #revisionValue + button#copyRevision';
    assert.ok(await p.$eval(selector,button=>{
      const icon=button.querySelector('svg'),ink=icon?.getBBox();
      const value=button.previousElementSibling.getBoundingClientRect(),box=button.getBoundingClientRect();
      return !button.disabled && !button.innerText.trim() && button.title.trim() &&
        button.getAttribute('aria-label')?.trim() && icon?.checkVisibility({checkOpacity:true,checkVisibilityCSS:true}) &&
        ink.width>0 && ink.height>0 && box.left>=value.right-.5 && box.top<value.bottom && box.bottom>value.top;
    }),'labelled copy icon immediately after the short revision');
    // Shadow the page's Clipboard API before dispatching the click. Never
    // read or write the system clipboard, even when the assertion fails.
    const result=await p.$eval(selector,async button=>{
      const original=Object.getOwnPropertyDescriptor(navigator,'clipboard'),writes=[];
      const stub={async writeText(value){writes.push(value)}};
      Object.defineProperty(navigator,'clipboard',{configurable:true,value:stub});
      try{
        button.click();
        await new Promise(requestAnimationFrame);
        return {writes,feedback:button.dataset.result};
      }finally{
        if(original)Object.defineProperty(navigator,'clipboard',original);
        else delete navigator.clipboard;
      }
    });
    assert.deepEqual(result,{writes:[hash],feedback:'copied'});
  }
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
  await settingsLabel(1366);
  await mode('optimized');
  await overlay(false);
  const {media,film4k,clean4k}=await p.evaluate(async()=>(await fetch('/status')).json());
  assert.equal(media.length,22);
  const t=await at(); near(t,110.8);
  assert.equal(await readFrame(),'#06648');
  // A 4K source can be present on just one side of the subtitle switch.
  // Check the decoded picture and the file's frame rate separately from
  // the measured FPS, which also depends on this machine's decoder.
  const available={film:!!film4k,clean:!!clean4k},probed=new Set();
  async function master(name,uhd=false) {
    const width=uhd?3840:1920,height=uhd?2160:1080;
    await ready('/'+name+(uhd?'-4k':'')+'.mp4');
    await fourKButton(available[name]);
    const state=await p.evaluate(()=>({
      url:movie.currentSrc,size:[movie.videoWidth,movie.videoHeight],paused:movie.paused,
      selected:document.querySelector('[data-option=height] [aria-pressed=true]')?.value,
      locked:['30','lite'].map(v=>document.querySelector('#settingsPanel button[value="'+v+'"]').disabled),
      fps:fpsInfo.textContent,
    }));
    assert.deepEqual(state.size,[width,height],state.url);
    assert.equal(state.selected,String(height));
    assert.deepEqual(state.locked,[uhd,uhd],state.url);
    assert.equal(state.paused,true);
    assert.ok(state.fps.includes(String(width)) && state.fps.includes(String(height)),state.fps);
    assert.match(state.fps,/\b60\s*fps/i);
    near(await at(),t);
    if(uhd && !probed.has(state.url)){
      const {stdout}=await promisify(execFile)('ffprobe',['-v','error','-select_streams','v:0',
        '-show_entries','stream=avg_frame_rate,r_frame_rate','-of','json',state.url],{timeout:20000});
      const [stream]=JSON.parse(stdout).streams;
      assert.deepEqual([stream.avg_frame_rate,stream.r_frame_rate],['60/1','60/1'],state.url);
      probed.add(state.url);
    }
  }
  await click('#fpsToggle');
  await master('film');
  if(film4k || clean4k){
    const [first,other]=film4k?['film','clean']:['clean','film'];
    if(!film4k){await key('c'); await master('clean')}
    await click('#settings'); await select(2160); await key('Escape');
    await master(first,true);
    await key('c'); await master(other,available[other]);
    await key('c'); await master(first,true);
    await click('#settings'); await select(1080); await key('Escape');
    await master(first);
    if(!film4k){await key('c'); await master('film')}
  }
  await click('#fpsToggle');
  console.log('4K sources verified:',[...probed].map(url=>new URL(url).pathname));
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
  // The one-off 4K link must leave the stored 720p30 preference intact.
  await p.goto(base+'?4k&cc=1&t='+t,{waitUntil:'domcontentloaded'});
  await ready(film4k?'/film-4k.mp4':'/film.mp4');
  await click('#fpsToggle'); await master('film',available.film);
  await versionAbout(true);
  await p.goto(base+'?cc=0&t='+t,{waitUntil:'domcontentloaded'});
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
  await versionAbout(false);
  await click('#aboutLink');
  await p.waitForFunction(()=>aboutPage.open && movie.paused && artwork.naturalWidth>0 && location.pathname==='/2178/about');
  assert.equal(await p.$eval('#projectVersion',el=>el.textContent),'v'+project.version);
  assert.ok(await p.$('#aboutPage .tech #projectVersion'));
  assert.doesNotMatch(await p.$eval('#aboutPage',el=>el.innerText),/1920|1080p|我在/);
  assert.equal(await p.$('#resolutionLabel'),null);
  assert.equal(await p.$eval('#aboutPage .address',el=>el.textContent),'[7522] [2178]');
  assert.equal(await p.evaluate(()=>document.querySelectorAll('#aboutPage details[open]').length+references.childElementCount),0);
  await credits();
  await image('about');
  await revisionCopy();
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
    await settingsLabel(width);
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
      await credits();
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
  // Live rendering doesn't depend on pre-encoded 4K masters.
  await fourKButton(true);
  await select(2160);
  const live4K=rate=>p.waitForFunction(rate=>stage.width===3840 && stage.height===2160 &&
    !stage.hasAttribute('aria-busy') && held.hidden && msg.hidden && fpsInfo.textContent.includes('2160') &&
    fpsInfo.textContent.toLowerCase().includes(rate+' fps'),{timeout:30000},rate);
  await live4K(60);
  await select(30); await live4K(30);
  await select(60); await live4K(60);
  assert.equal(await readFrame(),liveFrame);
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
