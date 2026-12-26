import {createFilm} from '../src/engine';
import {beatTime,clamp,FPS,FRAMES} from '../src/time';
import {fanfare,keysUp,keysDown} from '../src/sets/vinyl/change';
import {boothIn,hornIn,grooveOut} from '../src/sets/vinyl/relay';
import type {RenderJob,RenderResult} from './worker';

// Scheduling hints only. The film still does its own cuts and overlaps at
// absolute frame numbers. Starting a worker at a cut warms the next set
// without making the audience wait for its materials and shaders.
const entrances=[fanfare,keysUp,keysDown,55,68,80.4,90.78,100,120,boothIn,
  176,grooveOut,hornIn,224,232,262,279,320,328,360,400,440,472,496,624,652];
const starts=[0,...entrances.map(b=>Math.ceil(beatTime(b)*FPS)),FRAMES];

type Painted=(frame:number)=>void;
type Slot={worker:Worker,busy:boolean};
export async function createPreview(stage:HTMLCanvasElement,painted:Painted,failed:(e:unknown)=>void,forceMain=false){
  const {width,height}=stage;
  const screen=!forceMain && typeof Worker!=='undefined' && typeof OffscreenCanvas!=='undefined'
    && 'transferToImageBitmap' in OffscreenCanvas.prototype ? stage.getContext('bitmaprenderer') : null;
  if(!screen){
    const film=await createFilm(stage,'/',true);
    let previous=-1,lastCC=false;
    return {
      worker:false,stats:film.stats,dispose:film.dispose,
      suspend(){previous=-1},
      request(frame:number,cc:boolean,_step:number,_playing:boolean,force:boolean){
        if(!force && previous===frame && lastCC===cc)return;
        film.draw(frame/FPS,cc);
        previous=frame;lastCC=cc;
        painted(frame);
      }
    };
  }

  const slots:Slot[]=[];
  const ready=new Map<number,ImageBitmap>();
  const memoryGiB=(navigator as Navigator & {deviceMemory?:number}).deviceMemory;
  const compact=(memoryGiB??8)<=4 || navigator.hardwareConcurrency<=4;
  const ahead=clamp(Math.floor((compact?48:160)*1024*1024/(width*height*4)),3,24);
  let target=-1,shown=-1,interval=1,captions=true,playing=false;
  let generation=0,closed=false;
  let memory={geometries:0,textures:0};

  function suspend(){
    generation++;
    for(const image of ready.values())image.close();
    ready.clear();
    target=shown=-1;playing=false;
  }
  function dispose(){
    if(closed)return;
    closed=true;suspend();
    for(const slot of slots)slot?.worker.terminate();
  }
  function error(e:unknown){
    if(closed)return;
    dispose();failed(e);
  }
  function open(){
    const worker=new Worker(import.meta.url,{type:'module',name:'Catch the Dot'});
    const slot={worker,busy:false};
    worker.onerror=e=>{e.preventDefault();error(e.message)};
    worker.onmessageerror=error;
    worker.onmessage=({data}:{data:RenderResult})=>{
      slot.busy=false;
      if('error' in data)return error(data.error);
      const {id,frame,image}=data;
      if(closed || id!==generation || frame<=shown || (!playing && frame!==target))image.close();
      else{
        memory=data.memory;
        ready.set(frame,image);
        if(!playing || shown<0)present();
      }
      pump();
    };
    return slot;
  }
  function present(){
    // Present once per display tick. Never display a prediction ahead of
    // the audio clock. A paused seek always requires the exact frame.
    let best=-1;
    for(const f of ready.keys())if(f<=target && f>best && (playing || f===target))best=f;
    if(best<0)return;
    for(const [f,image] of ready)if(f<=best){
      ready.delete(f);
      if(f!==best){image.close();continue}
      try{screen!.transferFromImageBitmap(image)}
      catch(e){image.close();error(e);return}
    }
    shown=best;
    painted(shown);
  }
  function send(index:number,start:number,stop:number){
    const lane=compact?0:index%2;
    if(slots[lane]?.busy)return;
    let frame=start===shown?start+interval:start;
    while(frame<stop && ready.has(frame))frame+=interval;
    if(frame>=stop)return;
    const slot=slots[lane]??(slots[lane]=open());
    const job:RenderJob={frame,width,height,captions,id:generation};
    slot.busy=true;
    slot.worker.postMessage(job);
  }
  function pump(){
    if(closed || target<0)return;
    const index=starts.findLastIndex(f=>f<=target);
    const cut=Math.ceil(starts[index+1]/interval)*interval;
    try{
      send(index,target,Math.min(cut,target+(playing?ahead:1)*interval));
      // Initialize the second context alongside the opening frame, before a
      // cold WebGL context can steal a tick from the playing compositor.
      if(!compact && target===0 && !slots[1])send(1,cut,cut+1);
      else if(!compact && playing && cut<FRAMES && cut-target<=4*FPS)
        send(index+1,cut,Math.min(starts[index+2],cut+Math.min(ahead,8)*interval));
    }catch(e){error(e)}
  }
  function request(frame:number,cc:boolean,step:number,running:boolean,force:boolean){
    if(closed)return;
    if(step!==interval || cc!==captions || frame<target || frame>target+Math.max(8,ahead)*step)suspend();
    target=frame;interval=step;captions=cc;playing=running;
    if(shown!==frame)present();
    else if(force)painted(shown);
    pump();
  }
  return {worker:true,request,suspend,dispose,stats:()=>({...memory,buffered:ready.size,workers:slots.filter(Boolean).length})};
}
