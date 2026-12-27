import {FPS} from '../src/time';

type DisplayInfo={width:number,height:number,rate:number,mode:string};

export function frameMeter(movie:HTMLVideoElement, info:()=>DisplayInfo) {
  const el=(id:string)=>document.getElementById(id)!;
  const button=el('fpsToggle'),overlay=el('fpsOverlay');
  const fps=el('fps'),hi=el('fpsHigh'),lo=el('fpsLow'),time=el('fpsTime');
  const drops=el('fpsDrops'),details=el('fpsInfo');
  let callbacks=typeof movie.requestVideoFrameCallback==='function';
  const playing=()=>!movie.paused && !movie.seeking && !movie.ended;
  const samples:{at:number,frames:number}[]=[];
  let timer:number|undefined,callback:number|undefined;
  let live=movie.hidden,rate=FPS,high=0,low=Infinity;
  let previous=-1,skipped=0,baseline:number|undefined;

  function show(node:HTMLElement,value:string) {
    if(node.textContent!==value) node.textContent=value;
  }
  function clear() {
    if(timer!==undefined) window.clearInterval(timer);
    if(callback!==undefined) movie.cancelVideoFrameCallback?.(callback);
    timer=callback=undefined;
    samples.length=0;
    previous=-1;skipped=high=0;low=Infinity;
    baseline=undefined;
    live=movie.hidden;
    if(overlay.hidden) return;
    const view=info();
    rate=view.rate;
    show(details,view.width+' × '+view.height+' · '+rate+' fps · '+view.mode);
    show(fps,'— FPS');show(hi,'—');show(lo,'—');show(time,'— ms');
    show(drops,live?'跳帧 0':'丢帧 —');
  }
  function reset() {
    clear();
    if(overlay.hidden || document.hidden || live || !playing()) return;
    const quality=movie.getVideoPlaybackQuality?.();
    baseline=quality?.droppedVideoFrames;
    observe();
    if(!callbacks) {
      if(!quality) return;
      sample(performance.now(),quality.totalVideoFrames-quality.droppedVideoFrames);
    }
    timer=window.setInterval(refresh,250);
  }
  function sample(at:number,frames:number) {
    const last=samples.at(-1);
    if(last) {
      if(frames<last.frames || at<last.at) return reset();
      if(frames===last.frames && (live || callbacks)) return;
    }
    samples.push({at,frames});
  }

  // Only count new images actually displayed, never queued worker renders.
  // At 30 fps adjacent displayed frames are two master frames apart.
  function paint(frame:number) {
    if(overlay.hidden || document.hidden || !movie.hidden) return;
    if(!live || frame<previous) reset();
    if(frame===previous) return;
    if(timer===undefined) timer=window.setInterval(refresh,250);
    if(previous>=0) skipped+=Math.max(0,Math.round((frame-previous)*rate/FPS)-1);
    previous=frame;
    sample(performance.now(),(samples.at(-1)?.frames ?? 0)+1);
  }
  // A missed callback need not mean a dropped frame. Count submissions and
  // use the decoder's independent dropped-frame counter for the latter.
  function observe() {
    if(!callbacks || callback!==undefined) return;
    try {
      const id=movie.requestVideoFrameCallback((_,frame)=>{
        if(callback!==id) return;
        callback=undefined;
        if(overlay.hidden || document.hidden || movie.hidden || !playing()) return;
        sample(frame.presentationTime,frame.presentedFrames);
        observe();
      });
      callback=id;
    } catch {
      // Some embedded browsers expose the method without implementing it.
      callbacks=false;
      samples.length=0;
    }
  }

  function refresh() {
    if(live!==movie.hidden || document.hidden || (!live && !playing())) return reset();
    const now=performance.now();
    if(live) show(drops,'跳帧 '+skipped);
    else {
      const q=movie.getVideoPlaybackQuality?.();
      if(q) {
        baseline??=q.droppedVideoFrames;
        show(drops,'丢帧 '+Math.max(0,q.droppedVideoFrames-baseline));
        if(!callbacks) sample(now,q.totalVideoFrames-q.droppedVideoFrames);
      }
    }
    const last=samples.at(-1);
    if(!last) return;
    // Leave one frame of scheduling slack. During a stall the window must
    // keep moving even when no new presentation callback arrives.
    const end=Math.max(last.at,now-1000/rate);
    while(samples.length>1 && samples[1].at<=end-1000) samples.shift();
    const [first,next]=samples;
    let span=end-first.at;
    if(span<200) return;
    // Keep the left boundary sample for normal scheduling jitter. If it
    // predates a stall, don't include idle time from before this window.
    if(next && (live || callbacks) && span>1000+2*(next.frames-first.frames)*1000/rate) span=1000;
    const value=1000*(last.frames-first.frames)/span;
    show(fps,value.toFixed(1)+' FPS');
    show(time,value>0?(1000/value).toFixed(1)+' ms':'— ms');
    // Short startup estimates are useful, but should never set HI or LO.
    if(span>=1000) {
      high=Math.max(high,value);
      low=Math.min(low,value);
      show(hi,high.toFixed(1));
      show(lo,low.toFixed(1));
    }
  }

  function toggle(enabled:boolean) {
    overlay.hidden=!enabled;
    button.setAttribute('aria-pressed',String(enabled));
    button.title=enabled?'隐藏 FPS':'显示 FPS';
    reset();
  }
  button.onclick=()=>toggle(!!overlay.hidden);
  document.addEventListener('visibilitychange',reset);
  for(const name of ['playing','seeked','ratechange']) movie.addEventListener(name,reset);
  for(const name of ['pause','ended','seeking','waiting','emptied']) movie.addEventListener(name,clear);
  for(const name of ['waiting','seeking','ratechange']) el('audio').addEventListener(name,()=>{
    if(movie.hidden) reset();
  });
  toggle(false);
  return {paint,reset};
}
