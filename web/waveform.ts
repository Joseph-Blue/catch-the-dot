import {chapters} from '../src/chapters';
import {wave} from '../src/data/features.json';
import {AUDIO_DURATION, DURATION} from '../src/time';

export function createWaveform(progress:HTMLCanvasElement) {
  const ctx=progress.getContext('2d')!;
  let w=0,h=0,dpr=0,barWidth=0,previous=-1,previousBar=-1,fraction=0;
  let bars:{x:number,y:number,height:number}[]=[],ticks:number[]=[];
  let inside=new Uint8Array(0);
  let percent=-1,label='';

  // Repaint the playhead and any bars it crossed. Extend the cleared strip
  // to whole strokes so antialiased edges survive repeated passes and seeks.
  function paint() {
    if(!w || !h) return;
    // Quantize just the cursor to a quarter of a device pixel. On a narrow
    // timeline many frames share a position, but a bar can still change color.
    const x=Math.round(Math.max(0,Math.min(w-2*dpr,fraction*w))*4)/4;
    const n=bars.length,played=Math.min(n-1,Math.floor((fraction+Number.EPSILON)*n));
    if(x===previous && played===previousBar) return;
    let left=previous<0 ? 0 : Math.floor(Math.min(previous,x));
    let right=previous<0 ? w : Math.min(w,Math.ceil(Math.max(previous,x)+2*dpr));
    while(left>0 && inside[left]) left--;
    while(right<w && inside[right]) right++;
    ctx.clearRect(left,0,right-left,h);
    for(let i=Math.floor(left*n/w);i<n && bars[i].x<right;i++) {
      const bar=bars[i];
      if(bar.x<left) continue;
      ctx.fillStyle=i<=played ? '#ff5943' : '#605f6a';
      ctx.fillRect(bar.x,bar.y,barWidth,bar.height);
    }
    ctx.fillStyle='#bab8b1';
    for(const tick of ticks) if(tick>=left && tick<right) ctx.fillRect(tick,0,dpr,h*.13);
    ctx.fillStyle='#fff3dd';
    ctx.fillRect(x,0,dpr*1.7,h);
    previous=x;
    previousBar=played;
  }

  function resize() {
    const scale=devicePixelRatio||1;
    const width=Math.round(progress.clientWidth*scale),height=Math.round(progress.clientHeight*scale);
    if(width===w && height===h && scale===dpr) return;
    dpr=scale;
    w=width;
    h=height;
    if(!w || !h) return;
    progress.width=w;
    progress.height=h;
    const n=Math.min(wave.length,Math.floor(w/(3*dpr)));
    barWidth=Math.max(1,w/Math.max(1,n)*.64);
    bars=Array.from({length:n},(_,i)=>{
      const a=.12+.75*(wave[Math.floor(i/n*DURATION/AUDIO_DURATION*wave.length)] ?? 0);
      return {x:w*i/n,y:h*(.5-.5*a),height:h*a};
    });
    ticks=chapters.map(([s])=>s/DURATION*w);
    // A clearRect edge at column x is safe unless a bar or tick straddles x.
    inside=new Uint8Array(w);
    for(const {x} of bars) inside.fill(1,Math.floor(x)+1,Math.ceil(x+barWidth));
    for(const x of ticks) inside.fill(1,Math.floor(x)+1,Math.ceil(x+dpr));
    previous=-1;
    paint();
  }
  new ResizeObserver(resize).observe(progress);
  progress.addEventListener('contextrestored',()=>{previous=-1;paint()});
  return (t:number,valueText:string)=>{
    fraction=t/DURATION;
    if((devicePixelRatio||1)!==dpr) resize();
    paint();
    const next=Math.round(fraction*100);
    if(next!==percent) progress.setAttribute('aria-valuenow',String(next));
    if(label!==valueText) progress.setAttribute('aria-valuetext',valueText);
    percent=next;
    label=valueText;
  };
}
