// Replay the player clock without starting Chrome or decoding a movie.
// Run from the project root with node tools/check-meter.mjs.
import assert from 'node:assert/strict';
import {runInNewContext} from 'node:vm';
import {build} from 'esbuild';

const {outputFiles:[bundle]}=await build({
  entryPoints:['web/meter.ts'],bundle:true,write:false,format:'iife',globalName:'Meter',
});

function fixture({live=false,rate=60,callbacks=true}={}) {
  let tick=0,id=0;
  const now=()=>tick*1000/60;
  const intervals=new Map(),pending=new Map();
  const window={
    setInterval(fn,ms){intervals.set(++id,{fn,start:tick,period:ms*60/1000});return id},
    clearInterval(key){intervals.delete(key)},
  };
  const fields={};
  const document=Object.assign(new EventTarget(),{
    hidden:false,
    getElementById(name){
      return fields[name]??=Object.assign(new EventTarget(),{setAttribute(){}});
    },
  });
  const quality={totalVideoFrames:120,droppedVideoFrames:8};
  const movie=Object.assign(new EventTarget(),{
    hidden:live,paused:false,playbackRate:1,getVideoPlaybackQuality:()=>quality,
    requestVideoFrameCallback:callbacks ? fn=>{
      if(callbacks==='throws') throw new Error('Unsupported callback');
      pending.set(++id,fn);
      return id;
    } : undefined,
    cancelVideoFrameCallback(key){pending.delete(key)},
  });
  const {frameMeter}=runInNewContext(bundle.text+'\nMeter',{window,document,performance:{now}});
  const meter=frameMeter(movie,()=>({width:1280,height:720,rate,mode:live?'实时':'成片'}));
  const text=name=>fields[name].textContent;
  const rates=()=>['fps','fpsHigh','fpsLow'].map(name=>parseFloat(text(name)));
  const toggle=()=>fields.fpsToggle.onclick();
  const idle=()=>{
    assert.equal(intervals.size,0,'refresh timer still active');
    assert.equal(pending.size,0,'video callback still active');
  };
  // Tick in master frames. A compositor callback can cover several submissions.
  function advance(ticks,every=1,batch=1,dropped=0) {
    for(let i=0;i<ticks;i++) {
      tick++;
      if(every && tick%every===0) {
        if(live) meter.paint(tick);
        else {
          quality.totalVideoFrames+=batch+dropped;
          quality.droppedVideoFrames+=dropped;
          for(const [key,fn] of [...pending]) {
            pending.delete(key);
            fn(now(),{presentationTime:now(),presentedFrames:quality.totalVideoFrames-quality.droppedVideoFrames});
          }
        }
      }
      for(const {fn,start,period} of intervals.values()) if(tick>start && (tick-start)%period===0) fn();
    }
  }
  idle();
  toggle();
  assert.equal(fields.fpsOverlay.hidden,false);
  return {advance,rates,text,movie,document,idle,reset:meter.reset,close(){
    const [lateFrame]=pending.values();
    toggle();
    assert.equal(fields.fpsOverlay.hidden,true);
    idle();
    // A callback already queued by the compositor cannot restart sampling.
    lateFrame?.(now(),{presentedFrames:999,presentationTime:now()});
    idle();
  }};
}

const film=fixture();
film.advance(30,2,2);
assert.equal(film.text('fpsHigh'),'—','partial window must not set a high');
film.advance(90,2,2);
assert.deepEqual(film.rates(),[60,60,60]);
assert.equal(film.text('fpsTime'),'16.7 ms');
assert.equal(film.text('fpsDrops'),'丢帧 0','exclude drops before enabling the HUD');
film.advance(120,2);
assert.deepEqual(film.rates(),[30,60,30]);
film.movie.dispatchEvent(new Event('seeking'));
assert.deepEqual(film.rates(),[NaN,NaN,NaN]);
film.idle();
film.movie.dispatchEvent(new Event('seeked'));
film.advance(120,2);
assert.deepEqual(film.rates(),[30,30,30]);
film.advance(90,0);
assert.equal(film.text('fps'),'0.0 FPS','stalled playback must not retain the last FPS');
film.advance(60);
assert.deepEqual(film.rates(),[60,60,0],'exclude old idle time after recovery');
film.document.hidden=true;
film.document.dispatchEvent(new Event('visibilitychange'));
film.idle();
film.document.hidden=false;
film.document.dispatchEvent(new Event('visibilitychange'));
film.advance(120);
assert.deepEqual(film.rates(),[60,60,60],'background tab samples must not leak');
film.close();

const live=fixture({live:true,rate:30});
live.advance(120,2);
assert.deepEqual(live.rates(),[30,30,30]);
assert.equal(live.text('fpsDrops'),'跳帧 0','normal 30 fps steps skip no frames');
// The 250 ms timer can fall between displayed frames at 15 fps.
live.advance(122,4);
const [current,high,low]=live.rates();
assert.equal(high,30);
assert.ok(Math.abs(current-15)<.3 && Math.abs(low-15)<.3);
assert.equal(live.text('fpsDrops'),'跳帧 30');
live.reset();
assert.deepEqual(live.rates(),[NaN,NaN,NaN]);
live.close();

for(const callbacks of [false,'throws']) {
  const fallback=fixture({callbacks});
  fallback.advance(120,2,1,1);
  assert.deepEqual(fallback.rates(),[30,30,30],'count displayed frames only');
  assert.equal(fallback.text('fpsDrops'),'丢帧 60');
  fallback.close();
}
console.log('FPS meter passed: video, live, fallback, extrema, stall, reset and cleanup.');
