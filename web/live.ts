import {chapters, getChapter} from '../src/chapters';
import {edition, createFilm} from '../src/engine';
import {clamp, DURATION, FPS, FRAMES} from '../src/time';
import {wave} from '../src/data/features.json';

const $ = <T extends HTMLElement = HTMLElement>(id:string) => document.getElementById(id) as T;
const player = $('player'), screen = $('screen'), stage = $<HTMLCanvasElement>('stage');
const movie = $<HTMLVideoElement>('movie'), audio = $<HTMLAudioElement>('audio');
const cc = $('cc'), held = $<HTMLCanvasElement>('held'), download = $<HTMLAnchorElement>('download');
const progress = $<HTMLCanvasElement>('progress'), select = $<HTMLSelectElement>('chapters');
const play = $('play'), mix = $('mix'), sound = $('sound'), vol = $<HTMLInputElement>('vol');
const tip = $('tip'), update = $('update'), msg = $('msg'), fullscreen = $('full');
const params = new URLSearchParams(location.search);
const getStatus = async ():Promise<{film:number,stamp:number,clean?:number}> => (await fetch('/status',{cache:'no-store'})).json();
const status:Awaited<ReturnType<typeof getStatus>> = await getStatus().catch(() => ({film:0,stamp:0}));
const isFilm = !!status.film && !params.has('live');
let hasClean = !!status.clean;
let captions = (params.get('cc') ?? saved('mv-captions')) !== '0';
const media = isFilm ? movie : audio;
let film:Awaited<ReturnType<typeof createFilm>> | undefined;
let original = params.has('original');
let noticeTimer = 0;
function notice(text:string, ms=0) {
  clearTimeout(noticeTimer);
  msg.hidden = !text;
  msg.textContent = text;
  if(ms) noticeTimer = window.setTimeout(() => {msg.hidden = true},ms);
}
function saved(key:string, value?:number) {
  try {
    const storage = key==='position' ? sessionStorage : localStorage;
    if(value!==undefined) storage.setItem(key,String(value));
    return storage.getItem(key);
  } catch { return null }
}
// Allow for media clocks truncating to whole microseconds and float rounding.
const frameAt = (t:number) => clamp(Math.floor((t+2e-6)*FPS),0,FRAMES-1);
const clock = (s:number) => [Math.floor(s/60),Math.floor(s%60)].map(n=>String(n).padStart(2,'0')).join(':');
const frameLabel = (frame:number) => '#' + String(frame).padStart(5,'0');
const restore = clamp(Number(params.get('t') ?? saved('position')) || 0,0,(FRAMES-1)/FPS);
const icon = (button:HTMLElement,path:string,label:string) => {
  button.innerHTML = '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+path+'"/></svg>';
  button.setAttribute('aria-label',label);
};
for(const [time,title] of chapters) select.add(new Option(clock(time)+'  '+title,String(time)));
$('frames').title = `当前帧 · ${FPS} fps · 逗号 / 句号逐帧查看`;
stage.hidden = isFilm;
movie.hidden = !isFilm;
notice('载入中…');

// A single source of time drives live drawing, the waveform, and frame stepping.
let lastFrame = -1, lastChapter = -1, raf = 0;
function drawProgress(t:number) {
  const dpr = devicePixelRatio || 1;
  const w = Math.round(progress.clientWidth*dpr), h = Math.round(progress.clientHeight*dpr);
  if(!w || !h) return;
  if(w!==progress.width || h!==progress.height) { progress.width = w; progress.height = h }
  const ctx = progress.getContext('2d')!;
  ctx.clearRect(0,0,w,h);
  const n = Math.min(wave.length,Math.floor(w/(3*dpr)));
  for(let i=0;i<n;i++) {
    const a = .12+.75*wave[Math.floor(i/n*wave.length)];
    ctx.fillStyle = i/n<=t/DURATION ? '#ff5943' : '#605f6a';
    ctx.fillRect(w*i/n,h*(.5-.5*a),Math.max(1,w/n*.64),h*a);
  }
  ctx.fillStyle = '#bab8b1';
  for(const [s] of chapters) ctx.fillRect(s/DURATION*w,0,dpr,h*.13);
  ctx.fillStyle = '#fff3dd';
  ctx.fillRect(Math.min(w-2*dpr,t/DURATION*w),0,dpr*1.7,h);
  progress.setAttribute('aria-valuenow',String(Math.round(t/DURATION*100)));
  progress.setAttribute('aria-valuetext',clock(t)+' '+chapters[getChapter(t)][1]);
}
function draw(t=media.currentTime, force=false) {
  const f = frameAt(t);
  if(!force && lastFrame===f) return;
  const time = f/FPS;
  try { if(!stage.hidden) film?.draw(time,captions) }
  catch(err) {
    media.pause();
    notice('实时画面加载失败，请刷新重试。');
    console.error(err);
    return;
  }
  lastFrame = f;
  const index = getChapter(time);
  if(index!==lastChapter || force) { select.selectedIndex = index; lastChapter = index }
  $('stamp').textContent = clock(time);
  $('frames').textContent = frameLabel(f);
  drawProgress(time);
}

// In film mode only the optional original track needs a second decoder.
// Keep the video as clock, stop the track on buffering, and never mix two copies.
let muted = false, volume = clamp(Number(saved('mv-volume') ?? 1));
if(!Number.isFinite(volume)) volume = 1;
function applySound() {
  const quiet = muted || !volume;
  movie.muted = quiet || original;
  audio.muted = quiet || (isFilm && !original);
  movie.volume = audio.volume = volume;
  vol.value = String(muted ? 0 : volume);
  icon(sound, 'M2 9h5l5-5v16l-5-5H2z'+(quiet
    ? 'M15 8l3 3 3-3 1 1-3 3 3 3-1 1-3-3-3 3-1-1 3-3-3-3z'
    : 'M15 8q5 4 0 8v-2q2-2 0-4zm3-3q8 7 0 14l-1-1.7q6-5.3 0-10.6z'),
    quiet ? '取消静音' : '静音');
  sound.title = (quiet?'取消静音':'静音') + ' (M)';
  mix.textContent = original ? '原曲' : '增响版';
  mix.title = original ? '切到增响版' : '切到原曲';
}
function toggleMute() {
  if(!volume) { volume=1; saved('mv-volume',volume); muted=false }
  else muted = !muted;
  applySound();
}
let syncAfter = 0;
function syncTrack() {
  if(!isFilm || !original || movie.paused || movie.seeking || movie.readyState<3) return;
  // Resist the transient skew while the two decoder clocks settle. Chasing it
  // every frame can repeatedly restart audio output before the first sample.
  if(audio.seeking || audio.paused || performance.now()<syncAfter) return;
  const delta = movie.currentTime-audio.currentTime;
  if(Math.abs(delta)>.07) {
    const decoderDelay = clamp(delta*.8,0,.085);
    audio.currentTime = movie.currentTime+decoderDelay;
    syncAfter=performance.now()+2000;
  }
}
function startTrack() {
  if(!isFilm || !original || movie.paused || movie.seeking) return;
  syncAfter = performance.now()+300;
  audio.currentTime = movie.currentTime;
  audio.playbackRate = movie.playbackRate;
  audio.play().catch(err => {
    if(err.name!=='AbortError' && original) {
      original = false;
      audio.pause();
      applySound();
      notice('无法播放原曲，已切至增响版',2400);
    }
  });
}
function setTrack() {
  const t = media.currentTime, playing = !media.paused, rate = media.playbackRate;
  applySound();
  if(isFilm) {
    if(!original) { audio.pause(); return }
    if(playing) movie.pause();
    if(!audio.src.endsWith('/source.mp3')) audio.src='/audio/source.mp3';
    if(playing) resume();
  } else {
    audio.defaultPlaybackRate = rate;
    audio.src = original ? '/audio/source.mp3' : '/audio/master.m4a';
    audio.playbackRate = rate;
    audio.currentTime = t;
    if(playing) resume();
  }
}
function seek(time:number) {
  const t = frameAt(time)/FPS;
  // Land inside the target sample, even with fractional decoder timestamps.
  media.currentTime = t+(isFilm ? .25/FPS : 0);
  draw(t);
}
function tick() {
  draw();
  syncTrack();
  if(!media.paused) raf=requestAnimationFrame(tick);
}
let wasPlaying=false;
function onPlayback() {
  // A missing file can fire a pause before its error handler runs.
  if(!media.error) wasPlaying=!media.paused;
  cancelAnimationFrame(raf);
  if(media.paused) {
    icon(play,'M6 3L21 12L6 21Z','播放');
    draw();
  } else {
    icon(play,'M5 4h5v16H5zm9 0h5v16h-5z','暂停');
    raf=requestAnimationFrame(tick);
  }
  wake();
}
function resume() {
  media.play().catch(err => {
    if(err.name!=='AbortError' && !media.error) notice('请点击播放按钮重试',2500);
  });
}
function toggle() {
  if(!media.paused) { media.pause(); return }
  if(media.ended || frameAt(media.currentTime)===FRAMES-1) seek(0);
  resume();
}
function reload(live=false) {
  params.set('t',String(media.error ? (lastFrame<0?restore:lastFrame/FPS) : media.currentTime));
  params.set('cc',captions?'1':'0');
  if(live) params.set('live','');
  if(original) params.set('original',''); else params.delete('original');
  location.replace(location.pathname+'?'+params);
}

// Both exports start on the same sample. Keep the last decoded picture on
// screen until the replacement reaches the requested frame, including pauses.
function loadMovie(src:string) {
  const old = movie.getAttribute('src');
  if(old===src) return;
  const playing = movie.error ? wasPlaying : !movie.paused, rate = movie.playbackRate;
  const t = !old ? restore : movie.error && lastFrame>=0 ? lastFrame/FPS : movie.currentTime;
  if(!movie.hidden && movie.readyState>=2 && !movie.seeking) {
    held.width=movie.videoWidth; held.height=movie.videoHeight;
    held.getContext('2d')!.drawImage(movie,0,0);
    held.hidden=false;
  }
  audio.pause();
  movie.defaultPlaybackRate=rate;
  movie.preload='auto';
  movie.src=src;
  movie.playbackRate=rate;
  movie.currentTime=t;
  applySound();
  if(playing) resume();
}
function pictureReady() {
  if(movie.seeking || movie.readyState<2) return;
  held.hidden=true;
  if(!movie.hidden) notice('');
}
let liveReady:ReturnType<typeof createFilm>|undefined;
let selection=0;
async function showVersion() {
  const request=++selection, live=!isFilm || (!captions && !hasClean);
  cc.setAttribute('aria-pressed',String(captions));
  cc.title=(captions?'关闭字幕':'显示字幕')+' (C)';
  const src=captions?'/film.mp4':'/clean.mp4';
  download.hidden=captions?!status.film:!hasClean;
  download.href=src;
  download.download='稳稳地接住你 - '+(captions?'MV':'无字幕')+'.mp4';
  download.setAttribute('aria-label',captions?'下载成片':'下载无字幕版');
  download.textContent=(captions?'下载成片':'下载无字幕')+' ↓';
  $('badge').textContent = live ? edition : `成片 · ${FPS} FPS`;
  // An older preview server, or a folder with only the captioned export,
  // can keep its movie as the clock and use the renderer for the clean view.
  if(isFilm) loadMovie(live?'/film.mp4':src);
  if(live) {
    if(!liveReady) {
      const width = Number(params.get('w')) || Math.min(1920,Math.max(960,Math.ceil(screen.clientWidth*devicePixelRatio/160)*160));
      stage.width = clamp(Math.round(width/16)*16,320,3840);
      stage.height = stage.width*9/16;
      liveReady=createFilm(stage,'/');
    }
    try { film=await liveReady }
    catch(err) {
      if(request!==selection) return;
      console.error(err);
      if(isFilm) {
        captions=true;
        saveCaptions();
        await showVersion();
        notice('无字幕版暂未就绪，已切回成片',2400);
      } else notice('无法启动 3D 画面，请启用浏览器硬件加速后刷新。');
      return;
    }
    if(request!==selection) return;
    held.hidden=true;
    notice('');
  }
  stage.hidden=!live;
  movie.hidden=live;
  if(!live) pictureReady();
  // Initial startup seeks to restore below. Do not build frame zero first.
  if(lastFrame>=0) draw(media.currentTime,true);
}
function saveCaptions() {
  saved('mv-captions',Number(captions));
  if(params.has('cc')) {
    params.set('cc',String(Number(captions)));
    history.replaceState(null,'',location.pathname+'?'+params);
  }
}
function toggleCaptions() {
  captions=!captions;
  saveCaptions();
  wake();
  void showVersion();
}
cc.onclick=toggleCaptions;
media.addEventListener('play',onPlayback);
media.addEventListener('pause',onPlayback);
media.addEventListener('seeked',() => draw(media.currentTime,media.paused));
media.addEventListener('timeupdate',() => {
  saved('position',media.ended ? 0 : media.currentTime);
  syncTrack();
});
media.addEventListener('ended',() => saved('position',0));
if(isFilm) {
  for(const name of ['pause','ended','waiting','seeking']) movie.addEventListener(name,()=>audio.pause());
  movie.addEventListener('playing',startTrack);
  movie.addEventListener('ratechange',()=>{audio.playbackRate=movie.playbackRate});
  for(const name of ['loadeddata','canplay','seeked']) movie.addEventListener(name,pictureReady);
  movie.addEventListener('error',()=>{
    if(!movie.error) return;
    if(!captions && hasClean) {hasClean=false;void showVersion()}
    else reload(true);
  });
}
audio.addEventListener('error',()=>{
  if(isFilm) { original=false; applySound(); notice('无法载入原曲，已切至增响版',2400) }
  else if(!original) { original=true; setTrack(); notice('已切至原曲',2400) }
  else notice('音频加载失败，请刷新重试。');
});
mix.onclick=()=>{original=!original;setTrack()};
vol.oninput=()=>{muted=false;volume=+vol.value;saved('mv-volume',volume);applySound()};
sound.onclick=toggleMute;
play.onclick=toggle;
select.onchange=()=>{seek(+select.value);select.blur()};
$('back').onclick=()=>seek(chapters[getChapter(media.currentTime-1.4)][0]);
$('next').onclick=()=>seek(chapters[Math.min(chapters.length-1,getChapter(frameAt(media.currentTime)/FPS)+1)][0]);

let idleTimer=0, clickTimer=0;
function wake() {
  player.classList.remove('idle');
  clearTimeout(idleTimer);
  if(!media.paused && player.classList.contains('expanded')) {
    idleTimer=window.setTimeout(()=>{
      if(!select.matches(':focus')) player.classList.add('idle');
    },1900);
  }
}
function displayFull(enabled:boolean) {
  player.classList.toggle('expanded',enabled);
  fullscreen.title = (enabled?'退出全屏':'全屏')+' (F)';
  fullscreen.setAttribute('aria-label',enabled?'退出全屏':'全屏');
  wake();
  drawProgress(media.currentTime);
}
async function full() {
  try {
    if(document.fullscreenElement) await document.exitFullscreen();
    else if(player.classList.contains('expanded')) displayFull(false);
    else await player.requestFullscreen();
  } catch { displayFull(!player.classList.contains('expanded')) }
}
document.addEventListener('fullscreenchange',()=>displayFull(!!document.fullscreenElement));
for(const name of ['pointermove','pointerdown','focusin','focusout']) player.addEventListener(name,wake);
fullscreen.onclick=full;
screen.onclick=e=>{
  clearTimeout(clickTimer);
  if(e.detail===1) clickTimer=window.setTimeout(toggle,220);
  else if(!e.detail) toggle();
};
screen.ondblclick=()=>{clearTimeout(clickTimer);void full()};

let dragId:number | null=null, continuePlaying=false, scrubFrame=0;
function point(e:PointerEvent) {
  const rect=progress.getBoundingClientRect();
  const x=clamp(e.clientX-rect.left,0,rect.width);
  const f=frameAt(x/rect.width*DURATION);
  tip.hidden=false;
  tip.textContent=clock(f/FPS)+'  '+frameLabel(f)+'  ·  '+chapters[getChapter(f/FPS)][1];
  tip.style.left=clamp(x-tip.offsetWidth/2,0,rect.width-tip.offsetWidth)+'px';
  return f/FPS;
}
progress.onpointerdown=e=>{
  if(e.button!==0 || dragId!==null) return;
  dragId=e.pointerId;
  continuePlaying=!media.paused;
  media.pause();
  progress.setPointerCapture(e.pointerId);
  seek(point(e));
};
progress.onpointermove=e=>{
  const t=point(e);
  if(e.pointerId!==dragId) return;
  cancelAnimationFrame(scrubFrame);
  scrubFrame=requestAnimationFrame(()=>seek(t));
};
progress.onpointerleave=()=>{if(dragId===null) tip.hidden=true};
progress.onpointerup=progress.onpointercancel=progress.onlostpointercapture=e=>{
  if(dragId!==e.pointerId) return;
  dragId=null;
  cancelAnimationFrame(scrubFrame);
  if(e.type==='pointerup') seek(point(e));
  tip.hidden=true;
  if(continuePlaying) resume();
};
window.addEventListener('keydown',e=>{
  if(e.target===select || e.metaKey || e.ctrlKey || e.altKey || e.isComposing) return;
  if(e.target===vol && ['ArrowRight','ArrowLeft','Home','End'].includes(e.code)) return;
  wake();
  switch(e.code) {
    case 'Space': if(!e.repeat) toggle(); break;
    case 'KeyC': if(!e.repeat) toggleCaptions(); break;
    case 'KeyF': if(!e.repeat) void full(); break;
    case 'Escape': if(!document.fullscreenElement) displayFull(false); return;
    case 'KeyM': if(!e.repeat) toggleMute(); break;
    case 'ArrowRight': case 'ArrowLeft':
      seek(media.currentTime+(e.code==='ArrowRight'?1:-1)*(e.shiftKey?10:3)); break;
    case 'Home': seek(0); break;
    case 'End': seek((FRAMES-1)/FPS); break;
    case 'Comma': case 'Period':
      media.pause();
      seek((frameAt(media.currentTime)+(e.code==='Period'?1:-1))/FPS); break;
    default: return;
  }
  e.preventDefault();
});
window.addEventListener('resize',()=>drawProgress(media.currentTime));
setInterval(async()=>{
  const next=await getStatus().catch(()=>null);
  if(next && (next.stamp!==status.stamp || next.film!==status.film || next.clean!==status.clean)) {
    update.hidden=false;
    if(next.film && !status.film) {
      download.hidden=!captions&&!next.clean;
      update.textContent='查看成片 ↻';
      update.onclick=()=>{params.delete('live');reload()};
    }
  }
},12000);
update.onclick=()=>reload();

applySound();
if(original) setTrack();
if(!isFilm || original) audio.preload='auto';
await showVersion();
cc.hidden=false;
if(restore>0) seek(restore);
draw(restore,true);
onPlayback();
if(params.has('t')) {
  params.delete('t');
  history.replaceState(null,'',location.pathname+(params.size?'?'+params:''));
}
(window as any).film = film ?? null;
