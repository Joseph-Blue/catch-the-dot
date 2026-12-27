import {displayChoices,type Movies} from './display';
import {frameMeter} from './meter';
import {bindPanels,showRevision} from './panels';
import {buildSources} from './sources';
import {chapters, getChapter} from '../src/chapters';
import {chapterLabel} from './chapter-titles';
import type {createPreview} from './preview';
import {AUDIO_DURATION, clamp, DURATION, FPS, FRAMES} from '../src/time';
import {createWaveform} from './waveform';
import {version} from '../package.json';

declare const __WEB_NOTICES__:string;
declare const __PROJECT_REVISION__:string;

const $ = <T extends HTMLElement = HTMLElement>(id:string) => document.getElementById(id) as T;
const player = $('player'), screen = $('screen');
let stage = $<HTMLCanvasElement>('stage');
const movie = $<HTMLVideoElement>('movie'), audio = $<HTMLAudioElement>('audio');
const cc = $('cc'), held = $<HTMLCanvasElement>('held'), download = $<HTMLAnchorElement>('download');
const progress = $<HTMLCanvasElement>('progress'), select = $<HTMLSelectElement>('chapters');
const play = $('play'), mix = $('mix'), sound = $('sound'), vol = $<HTMLInputElement>('vol');
const tip = $('tip'), update = $('update'), msg = $('msg'), fullscreen = $('full');
const params = new URLSearchParams(location.search);
const staticSite = document.documentElement.hasAttribute('data-static');
// A static copy contains the live player and its assets, with no local video server.
const getStatus = async ():Promise<Movies & {stamp:number}> => (await fetch('/status',{cache:'no-store'})).json();
const status:Awaited<ReturnType<typeof getStatus>> = staticSite ? {stamp:0} : await getStatus().catch(() => ({film:0,stamp:0}));
const hasMovie=(s:Movies)=>!!(s.film||s.film4k||s.clean||s.clean4k);
const isFilm = hasMovie(status) && !params.has('live');
let captions = (params.get('cc') ?? saved('mv-captions')) !== '0';
if(isFilm && !status.film && !status.film4k && !params.has('cc'))captions=false;
const media = isFilm ? movie : audio;
const display=displayChoices(isFilm,status,()=>void showVersion(),params.has('4k'));
if(!isFilm && Number(params.get('w')))display.customWidth(clamp(Math.round(Number(params.get('w'))/16)*16,320,3840));
const step=()=>FPS/display.rate;
let film:Awaited<ReturnType<typeof createPreview>> | undefined;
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
const clock = (s:number) => {
  if(frameAt(s)>=FRAMES-step()) s=DURATION;
  return [Math.floor(s/60),Math.floor(s%60)].map(n=>String(n).padStart(2,'0')).join(':');
};
const frameLabel = (frame:number) => '#' + String(Math.floor(frame/step())).padStart(5,'0');
const restore = clamp(Number(params.get('t') ?? saved('position')) || 0,0,(FRAMES-1)/FPS);
const icon = (button:HTMLElement,path:string,label:string) => {
  button.innerHTML = '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+path+'"/></svg>';
  button.setAttribute('aria-label',label);
};
chapters.forEach(([time],i)=>select.add(new Option(clock(time)+'  '+chapterLabel(i),String(time))));
$('playerVersion').textContent=$('projectVersion').textContent='v'+version;
$('playerVersion').setAttribute('aria-label','关于 Catch the Dot v'+version);
showRevision(__PROJECT_REVISION__);
$('licenseText').textContent=__WEB_NOTICES__;
$('length').textContent = '/ '+clock(DURATION);
$('runtime').textContent=FPS+' FPS · '+clock(DURATION);
stage.hidden = isFilm;
movie.hidden = !isFilm;
const meter=frameMeter(movie,()=>({
  width:display.width,height:display.width*9/16,rate:display.rate,
  mode:movie.hidden ? (film?.worker?'后台预绘':'主线程') : '成片',
}));
notice('载入中…');

// MP4 has the complete timeline. Only live rendering needs a clock after
// the last audio sample. Pausing the tail must preserve its exact position.
let tail:{time:number,start:number|null,rate:number}|null=null;
const position = () => !tail ? media.currentTime : tail.start===null ? tail.time :
  Math.min(DURATION,tail.time+(performance.now()-tail.start)*tail.rate/1000);
const isPlaying = () => tail ? tail.start!==null : !media.paused;
// The audio clock must not run ahead while the first WebGL set compiles.
let playWhenReady=false;
const wantsPlayback=()=>playWhenReady || isPlaying();
function setTail(time:number,running:boolean) {
  tail={time,start:running ? performance.now() : null,rate:audio.playbackRate};
  onPlayback();
}
function pause() {
  if(playWhenReady){
    playWhenReady=false;
    icon(play,'M6 3L21 12L6 21Z','播放');
  }
  if(!tail) media.pause();
  else if(isPlaying()) setTail(position(),false);
}
let lastFrame = -1, lastChapter = -1;
const paintWaveform=createWaveform(progress);
function drawProgress() {
  const t=(lastFrame>=0 ? lastFrame : Math.floor(frameAt(position())/step())*step())/FPS;
  paintWaveform(t,clock(t)+' '+chapterLabel(getChapter(t)));
}
function displayFrame(f:number,force=false) {
  const time=f/FPS,index=getChapter(time),stamp=clock(time);
  if(index!==lastChapter || force) { select.selectedIndex=index; lastChapter=index }
  if($('stamp').textContent!==stamp)$('stamp').textContent=stamp;
  if(lastFrame!==f || force)$('frames').textContent=frameLabel(f);
  lastFrame=f;
  paintWaveform(time,stamp+' '+chapterLabel(index));
  if(tail) saved('position',f>=FRAMES-step() ? 0 : time);
}
function releaseHeldFrame() {
  if(held.hidden)return;
  held.hidden=true;
  // The temporary 4K frame alone would otherwise keep 32 MiB allocated.
  held.width=held.height=0;
}
function painted(f:number) {
  if(stage.hidden)return;
  releaseHeldFrame();
  stage.removeAttribute('aria-busy');
  if(msg.textContent==='载入中…')notice('');
  if(lastFrame!==f && isPlaying()&&!document.hidden)meter.paint(f);
  displayFrame(f,lastFrame===f);
  if(playWhenReady){
    playWhenReady=false;
    resume();
  }
}
function draw(t=position(), force=false) {
  // A 30 fps stream holds each even-numbered 60 fps frame for two ticks.
  const f = Math.floor(frameAt(t)/step())*step();
  if(stage.hidden) {
    if(force || lastFrame!==f)displayFrame(f,force);
    return;
  }
  if(!film)return;
  try {
    if(force || (!isPlaying() && f!==lastFrame))stage.setAttribute('aria-busy','true');
    film.request(f,captions,step(),isPlaying(),force);
  }
  catch(err) {
    if(display.reducePreview())return;
    pause();
    notice('实时画面加载失败，请刷新重试。');
    console.error(err);
  }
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
  vol.setAttribute('aria-valuetext',Math.round(+vol.value*100)+'%');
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
  // Let the original decoder finish its last samples without chasing silence.
  if(movie.currentTime>=AUDIO_DURATION) return;
  // Resist the transient skew while the two decoder clocks settle. Chasing it
  // every frame can repeatedly restart audio output before the first sample.
  if(audio.seeking || audio.paused || performance.now()<syncAfter) return;
  const delta = movie.currentTime-audio.currentTime;
  if(Math.abs(delta)>.07) {
    const decoderDelay = clamp(delta*.8,0,.085);
    audio.currentTime = Math.min(AUDIO_DURATION,movie.currentTime+decoderDelay);
    syncAfter=performance.now()+2000;
  }
}
function startTrack() {
  if(!isFilm || !original || movie.paused || movie.seeking || movie.currentTime>=AUDIO_DURATION) return;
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
const masterTrack=audio.src;
const originalTrack=new URL('./audio/source.mp3',import.meta.url).href;
function setTrack() {
  const t = position(), playing = isPlaying(), rate = media.playbackRate;
  applySound();
  if(isFilm) {
    if(!original) { audio.pause(); return }
    if(audio.src!==originalTrack) audio.src=originalTrack;
    if(playing && t<AUDIO_DURATION) { movie.pause(); resume() }
  } else {
    audio.defaultPlaybackRate = rate;
    audio.src = original ? originalTrack : masterTrack;
    audio.playbackRate = rate;
    audio.currentTime = Math.min(t,AUDIO_DURATION);
    if(playing && !tail) resume();
  }
}
function seek(time:number) {
  meter.reset();
  const t = frameAt(time)/FPS;
  if(!isFilm && t>=AUDIO_DURATION) {
    const running=isPlaying();
    if(!tail) {
      audio.pause();
      audio.currentTime=AUDIO_DURATION;
    }
    setTail(t,running);
    draw(t);
    return;
  }
  const resumeAudio=tail && isPlaying();
  tail=null;
  // Land inside the target sample, even with fractional decoder timestamps.
  media.currentTime = t+(isFilm ? .25/FPS : 0);
  draw(t);
  if(resumeAudio) resume();
}
// Match the transport to the picture the compositor is about to show.
// The original soundtrack still follows the media clock, not callback timing.
let canFollowVideo=typeof movie.requestVideoFrameCallback==='function' &&
  typeof movie.cancelVideoFrameCallback==='function';
let raf:number|undefined,videoTick:number|undefined;
function cancelTick() {
  if(raf!==undefined)cancelAnimationFrame(raf);
  if(videoTick!==undefined)movie.cancelVideoFrameCallback(videoTick);
  raf=videoTick=undefined;
}
function scheduleTick() {
  if(!isPlaying() || document.hidden || raf!==undefined || videoTick!==undefined)return;
  if(display.optimized && !movie.hidden && canFollowVideo) {
    try {
      const id=movie.requestVideoFrameCallback((_,frame)=>{
        if(videoTick!==id)return;
        videoTick=undefined;
        if(!movie.seeking && isPlaying())tick(frame.mediaTime);
        else scheduleTick();
      });
      videoTick=id;
      return;
    } catch {
      canFollowVideo=false;
      updateModeHint();
    }
  }
  raf=requestAnimationFrame(()=>{raf=undefined;tick(position())});
}
function tick(t:number) {
  if(tail && t>=DURATION) { setTail(DURATION,false); return }
  draw(t);
  syncTrack();
  scheduleTick();
}
document.addEventListener('visibilitychange',()=>{
  cancelTick();
  if(document.hidden)film?.suspend();
  else {draw(position(),true);scheduleTick()}
});
let wasPlaying=false;
function onPlayback() {
  // A missing file can fire a pause before its error handler runs.
  if(!media.error) wasPlaying=isPlaying();
  cancelTick();
  if(!isPlaying()) {
    meter.reset();
    icon(play,'M6 3L21 12L6 21Z','播放');
    draw();
  } else {
    icon(play,'M5 4h5v16H5zm9 0h5v16h-5z','暂停');
    scheduleTick();
  }
}
function resume() {
  if(!isFilm && lastFrame<0){
    playWhenReady=true;
    icon(play,'M5 4h5v16H5zm9 0h5v16h-5z','暂停');
    return;
  }
  if(tail) { setTail(position(),true); return }
  media.play().catch(err => {
    if(err.name!=='AbortError' && !media.error) {
      icon(play,'M6 3L21 12L6 21Z','播放');
      notice('请点击播放按钮重试',2500);
    }
  });
}
function toggle() {
  if(wantsPlayback()) { pause(); return }
  if(frameAt(position())>=FRAMES-step()) seek(0);
  resume();
}
function reload(live=false) {
  params.set('t',String(media.error ? (lastFrame<0?restore:lastFrame/FPS) : position()));
  params.set('cc',captions?'1':'0');
  if(live) {params.set('live','');params.delete('4k')}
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
  meter.reset();
  audio.pause();
  movie.defaultPlaybackRate=rate;
  movie.preload='auto';
  movie.src=src;
  movie.playbackRate=rate;
  movie.currentTime=Math.min(t,(FRAMES-.75)/FPS);
  applySound();
  if(playing) resume();
}
function pictureReady() {
  if(movie.hidden || movie.seeking || movie.readyState<2) return;
  releaseHeldFrame();
  notice('');
}
const previewURL=new URL('./preview.js',import.meta.url).href;
let liveReady:ReturnType<typeof createPreview>|undefined;
let selection=0,forceMain=false,previewMain=false;
function releasePreview() {
  if(!liveReady)return;
  const previous=stage;
  // WebGL and bitmaprenderer cannot share a canvas. Retire the old context
  // even if a new selection arrived while its fonts were still loading.
  stage=previous.cloneNode(false) as HTMLCanvasElement;
  previous.replaceWith(stage);
  void liveReady.then(old=>{
    old.dispose();
    if(!old.worker)previous.getContext('webgl2')?.getExtension('WEBGL_lose_context')?.loseContext();
  },()=>{});
  liveReady=film=undefined;
  (window as any).film=null;
}
function initPreview(canvas:HTMLCanvasElement,main:boolean) {
  const failed=(err:unknown)=>{
    if(canvas!==stage)return;
    console.warn('浏览器无法在后台绘制，改用主线程预览。',err);
    forceMain=true;
    void showVersion();
  };
  return import(previewURL).then(({createPreview}:typeof import('./entry'))=>
    createPreview(canvas,f=>{if(canvas===stage)painted(f)},failed,main));
}
function updateModeHint() {
  const hint=$('modeHint');
  if(!movie.hidden && display.width===3840){
    hint.textContent='4K 成片仅提供高清 60 FPS。';
  }else if(!movie.hidden && display.missing4k){
    hint.textContent='当前字幕版本没有可用的 4K 成片，已切换到 '+display.width*9/16+'p。';
  }else if(!movie.hidden){
    hint.textContent=display.optimized && canFollowVideo
      ? '画面更新时同步刷新进度条和帧号。'
      : '按屏幕刷新节奏更新进度条和帧号。';
  }else if(film?.worker){
    hint.textContent='后台预绘后续画面，按音频进度显示。';
  }else{
    hint.textContent=display.optimized
      ? '当前浏览器无法后台预绘，已改用主线程。'
      : '主线程按播放进度逐帧绘制。';
  }
}
async function showVersion() {
  const request=++selection, live=!display.setCaptions(captions);
  cc.setAttribute('aria-pressed',String(captions));
  cc.title=(captions?'关闭字幕':'显示字幕')+' (C)';
  if(!staticSite) {
    download.hidden=!display.hasMaster(captions);
    download.href=captions?'/film.mp4':'/clean.mp4';
    download.download='稳稳地接住你 - '+(captions?'MV':'无字幕')+'.mp4';
    download.title='下载'+(captions?'带字幕':'无字幕')+'的 1080p60 原片，播放画质不影响下载。';
    download.setAttribute('aria-label',captions?'下载成片，带字幕，1080p60':'下载无字幕版，1080p60');
    download.textContent=(captions?'下载成片':'下载无字幕')+' ↓';
  }
  $('badge').textContent = live ? '实时预览 · Three.js' : `成片 · ${display.rate} FPS`;
  // An older preview server, or a folder with only the captioned export,
  // can keep its movie as the clock and use the renderer for the clean view.
  if(isFilm) loadMovie(display.src);
  if(live) {
    try {
      const main=forceMain || !display.optimized;
      if(liveReady && (stage.width!==display.width || main!==previewMain)){
        if(film && lastFrame>=0 && !stage.hidden && held.hidden){
          held.width=stage.width;held.height=stage.height;
          held.getContext('2d')!.drawImage(stage,0,0);
          held.hidden=false;
        }
        releasePreview();
      }
      if(!liveReady) {
        stage.width=display.width;
        stage.height=stage.width*9/16;
        stage.setAttribute('aria-busy','true');
        previewMain=main;
        liveReady=initPreview(stage,main);
      }
      const next=await liveReady;
      if(request!==selection)return;
      film=next;
      (window as any).film=film;
    }
    catch(err) {
      if(request!==selection) return;
      releasePreview();
      if(display.reducePreview())return;
      console.error(err);
      if(isFilm) {
        captions=!captions;
        saveCaptions();
        await showVersion();
        notice('实时预览暂未就绪，已切回成片',2400);
      } else {
        pause();
        notice('无法启动 3D 画面，请启用浏览器硬件加速后刷新。');
      }
      return;
    }
  }else releasePreview();
  stage.hidden=!live;
  movie.hidden=live;
  updateModeHint();
  meter.reset();
  cancelTick();
  scheduleTick();
  if(!live) pictureReady();
  // Initial startup seeks to restore below. Do not build frame zero first.
  if(lastFrame>=0 || request>1) draw(position(),true);
}
function syncParams() {
  // Consuming a timestamp or switching captions must keep a direct #about link.
  history.replaceState(history.state,'',location.pathname+(params.size?'?'+params:'')+location.hash);
}
function saveCaptions() {
  saved('mv-captions',Number(captions));
  if(params.has('cc')) {
    params.set('cc',String(Number(captions)));
    syncParams();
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
media.addEventListener('pause',()=>{
  // The native pause immediately before "ended" is not a user pause.
  if(isFilm || tail || !audio.ended) onPlayback();
});
media.addEventListener('seeked',() => draw(position(),!isPlaying()));
media.addEventListener('timeupdate',() => {
  if(!tail) saved('position',media.ended ? 0 : media.currentTime);
  syncTrack();
});
media.addEventListener('ended',() => {
  if(!isFilm && !tail && audio.ended && AUDIO_DURATION<DURATION) setTail(AUDIO_DURATION,true);
});
media.addEventListener('ratechange',() => {
  if(tail) setTail(position(),isPlaying());
});
if(isFilm) {
  for(const name of ['pause','ended','waiting','seeking']) movie.addEventListener(name,()=>audio.pause());
  movie.addEventListener('playing',startTrack);
  movie.addEventListener('ratechange',()=>{audio.playbackRate=movie.playbackRate});
  for(const name of ['loadeddata','canplay','seeked']) movie.addEventListener(name,pictureReady);
  movie.addEventListener('error',()=>{
    if(!movie.error) return;
    const path=movie.getAttribute('src')??'';
    if(!display.fallback(path))reload(true);
    else if(path.startsWith('/media/'))notice('已切回高清原片',2200);
    else if(path.endsWith('-4k.mp4'))notice('4K 成片无法播放，已切换画质',2200);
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
// At 30 fps an odd master frame still displays the preceding sample.
// Go to the first displayed frame inside the requested chapter.
function seekChapter(index:number) {
  const start=frameAt(chapters[index][0]);
  seek(Math.ceil(start/step())*step()/FPS);
}
select.onchange=()=>{seekChapter(select.selectedIndex);if(picking) select.blur()};
$('back').onclick=()=>seekChapter(getChapter(position()-1.4));
$('next').onclick=()=>seekChapter(Math.min(chapters.length-1,lastChapter+1));

let idleTimer=0, clickTimer=0, picking=false, volumeDrag:number|null=null;
const panelOpen=()=>player.classList.contains('panel-open') || !!document.querySelector('dialog[open]');
function wake() {
  player.classList.remove('idle');
  clearTimeout(idleTimer);
  if(player.classList.contains('expanded')) {
    idleTimer=window.setTimeout(()=>{
      if(dragId===null && volumeDrag===null && !picking && !panelOpen() &&
        !player.querySelector(':focus-visible')) player.classList.add('idle');
    },500);
  }
}
let panelWasOpen=panelOpen();
new MutationObserver(()=>{
  const open=panelOpen();
  if(open!==panelWasOpen) {panelWasOpen=open;wake()}
}).observe(document.body,{subtree:true,attributes:true,attributeFilter:['class','open']});
// Pointer actions must not leave keyboard shortcuts attached to a control.
// Tab navigation still gives each control its native focus and keyboard input.
player.addEventListener('mousedown',e=>{
  if(panelOpen() || e.button!==0 || !(e.target instanceof Element)) return;
  if(e.target.closest('button,a,#progress')) {
    e.preventDefault();
    if(document.activeElement instanceof HTMLElement) document.activeElement.blur();
  }
});
vol.onpointerdown=e=>{volumeDrag=e.pointerId};
function releaseVolume(e:PointerEvent) {
  if(e.pointerId!==volumeDrag) return;
  volumeDrag=null;
  vol.blur();
  wake();
}
window.addEventListener('pointerup',releaseVolume);
window.addEventListener('pointercancel',releaseVolume);
// Native pickers also close without a change event (Escape or the same item).
function watchPicker() {
  picking=true;
  if(!CSS.supports('selector(select:open)')) return;
  const check=()=>{
    if(!picking) return;
    if(select.matches(':open')) window.setTimeout(check,80);
    else select.blur();
  };
  window.setTimeout(check,80);
}
select.onpointerdown=watchPicker;
select.onblur=()=>{picking=false};
function displayFull(enabled:boolean) {
  player.classList.toggle('expanded',enabled);
  fullscreen.title = (enabled?'退出全屏':'全屏')+' (F)';
  fullscreen.setAttribute('aria-label',enabled?'退出全屏':'全屏');
  wake();
  drawProgress();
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
  const f=Math.floor(frameAt(x/rect.width*DURATION)/step())*step();
  tip.hidden=false;
  tip.textContent=clock(f/FPS)+'  '+frameLabel(f)+'  ·  '+chapterLabel(getChapter(f/FPS));
  tip.style.left=clamp(x-tip.offsetWidth/2,0,rect.width-tip.offsetWidth)+'px';
  return f/FPS;
}
progress.onpointerdown=e=>{
  if(e.button!==0 || dragId!==null) return;
  dragId=e.pointerId;
  continuePlaying=wantsPlayback();
  pause();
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
  progress.blur();
  wake();
  if(continuePlaying) resume();
};
window.addEventListener('keydown',e=>{
  if(e.defaultPrevented || panelOpen() || e.metaKey || e.ctrlKey || e.altKey || e.isComposing) return;
  wake();
  if(e.target===select || (e.target instanceof HTMLButtonElement && e.code==='Space')) return;
  if(e.target===vol && ['ArrowRight','ArrowLeft','Home','End'].includes(e.code)) return;
  switch(e.code) {
    case 'ArrowUp': case 'ArrowDown':
      if(e.target!==progress)return;
      seek(position()+(e.code==='ArrowUp'?1:-1)*(e.shiftKey?10:3));break;
    case 'Space': if(!e.repeat) toggle(); break;
    case 'KeyC': if(!e.repeat) toggleCaptions(); break;
    case 'KeyF': if(!e.repeat) void full(); break;
    case 'Escape': if(!document.fullscreenElement) displayFull(false); return;
    case 'KeyM': if(!e.repeat) toggleMute(); break;
    case 'ArrowRight': case 'ArrowLeft':
      seek(position()+(e.code==='ArrowRight'?1:-1)*(e.shiftKey?10:3)); break;
    case 'Home': seek(0); break;
    case 'End': seek((FRAMES-1)/FPS); break;
    case 'Comma': case 'Period':
      pause();
      seek((Math.floor(frameAt(position())/step())+(e.code==='Period'?1:-1))/display.rate); break;
    default: return;
  }
  e.preventDefault();
});
window.addEventListener('resize',drawProgress);
if(!staticSite)setInterval(async()=>{
  const next=await getStatus().catch(()=>null);
  if(next && (next.stamp!==status.stamp || next.film!==status.film || next.clean!==status.clean ||
    next.film4k!==status.film4k || next.clean4k!==status.clean4k ||
    next.media?.join()!==status.media?.join())) {
    update.hidden=false;
    if(hasMovie(next) && !hasMovie(status)) {
      download.hidden=captions?!next.film:!next.clean;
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
  syncParams();
}
const sources=$<HTMLDetailsElement>('sources');
sources.addEventListener('toggle',()=>{
  if(sources.open) buildSources($('references'));
  else $('references').replaceChildren();
});
bindPanels(wantsPlayback,pause,resume,staticSite);
(window as any).film = film ?? null;
