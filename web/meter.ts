export function frameMeter(movie:HTMLVideoElement, label:HTMLElement) {
  const samples:{at:number, frames:number}[]=[];
  const callbacks=typeof movie.requestVideoFrameCallback==='function';
  const playing=()=>!movie.paused && !movie.seeking && !movie.ended;
  let live=movie.hidden;

  function show(value:string) {
    if(label.textContent!==value) label.textContent=value;
  }
  function reset() {
    samples.length=0;
    live=movie.hidden;
    show('— FPS');
  }
  function sample(at:number, frames:number) {
    if(live!==movie.hidden) reset();
    const last=samples.at(-1);
    if(last) {
      if(frames<last.frames || at<last.at || at-last.at>1000) reset();
      else if(frames===last.frames) return;
    }
    samples.push({at,frames});
    while(at-samples[0].at>1000) samples.shift();
  }
  function paint() {
    if(movie.hidden && !document.hidden) sample(performance.now(),(samples.at(-1)?.frames ?? 0)+1);
  }

  // Count compositor submissions even when the main thread misses a callback.
  const presented:VideoFrameRequestCallback=(_,frame)=>{
    if(!document.hidden && !movie.hidden && playing()) sample(frame.presentationTime,frame.presentedFrames);
    movie.requestVideoFrameCallback(presented);
  };
  if(callbacks) movie.requestVideoFrameCallback(presented);
  document.addEventListener('visibilitychange',reset);
  for(const name of ['pause','ended','seeking','waiting','emptied','ratechange'])
    movie.addEventListener(name,reset);
  reset();
  window.setInterval(()=>{
    if(document.hidden || live!==movie.hidden || (!live && !playing())) return reset();
    const now=performance.now();
    if(!live && !callbacks) {
      const quality=movie.getVideoPlaybackQuality?.();
      if(quality) sample(now,quality.totalVideoFrames-quality.droppedVideoFrames);
    }
    const first=samples[0], last=samples.at(-1);
    if(!last || now-last.at>750) return reset();
    const span=last.at-first.at;
    if(span<200) return;
    const fps=1000*(last.frames-first.frames)/span;
    show(Number.isFinite(fps) && fps>0 ? fps.toFixed(1)+' FPS' : '— FPS');
  },250);
  return {paint,reset};
}
