import {createFilm} from '../src/engine';
import {beatTime,clamp,FPS,FRAMES} from '../src/time';
import {fanfare,keysUp,keysDown} from '../src/sets/vinyl/change';
import {boothIn,hornIn,grooveOut} from '../src/sets/vinyl/relay';
import type {RenderJob,RenderResult} from './worker';

// Scheduling hints only. The film still does its own cuts and overlaps at
// absolute frame numbers. Starting a worker at a cut warms the next set
// without making the audience wait for its materials and shaders. Keep
// the transfer dialog and its paper flight together to reuse their textures.
const entrances=[fanfare,keysUp,keysDown,55,68,80.4,90.78,100,120,boothIn,
  176,grooveOut,hornIn,224,232,279,320,328,360,400,440,472,496,624,652];
const starts=[0,...entrances.map(b=>Math.ceil(beatTime(b)*FPS)),FRAMES];

type Painted=(frame:number)=>void;
type Slot={worker:Worker,busy:boolean};
export async function createPreview(stage:HTMLCanvasElement,painted:Painted,failed:(e:unknown)=>void,forceMain=false){
  const {width,height}=stage;
  const screen=!forceMain && typeof Worker!=='undefined' && typeof OffscreenCanvas!=='undefined'
    && 'transferToImageBitmap' in OffscreenCanvas.prototype ? stage.getContext('bitmaprenderer') : null;
  if(!screen){
    const film=await createFilm(stage,new URL('./',import.meta.url).href,true);
    let previous=-1,lastCC=false,disposed=false;
    return {
      worker:false,stats:film.stats,
      dispose(){if(!disposed){disposed=true;film.dispose()}},
      suspend(){previous=-1},
      request(frame:number,cc:boolean,_step:number,_playing:boolean,force:boolean){
        if(disposed || (!force && previous===frame && lastCC===cc))return;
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
  // One RGBA bitmap budget across both scenes, including work in flight.
  // A compact device at 4K has room for just one queued frame.
  const capacity=clamp(Math.floor((compact?48:160)*1024*1024/(width*height*4)),1,24);
  const pending=()=>slots.reduce((count,slot)=>count+Number(slot.busy),0);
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
    slots.length=0;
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
      if(closed || id!==generation || frame<=shown || (!playing && frame!==target) || ready.has(frame))image.close();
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
  function send(index:number,frame:number,stop:number){
    const lane=compact?0:index%2;
    if(slots[lane]?.busy || ready.size+pending()>=capacity)return;
    while(frame<stop && ready.has(frame))frame+=interval;
    if(frame>=stop)return;
    const slot=slots[lane]??(slots[lane]=open());
    const job:RenderJob={frame,width,height,captions,id:generation};
    slot.busy=true;
    slot.worker.postMessage(job);
  }
  function pump(){
    if(closed || target<0 || (!playing && shown===target))return;
    const index=starts.findLastIndex(f=>f<=target);
    const cut=Math.ceil(starts[index+1]/interval)*interval;
    // Show the first frame before starting a second WebGL context. When
    // approaching a cut, reserve part of the existing queue for the next set.
    const warm=playing && shown>=0 && !compact && cut<FRAMES && cut-target<=4*FPS
      ? Math.floor(capacity/3) : 0;
    const start=shown===target ? target+interval : target;
    const depth=playing ? capacity-warm : 1;
    try{
      send(index,start,Math.min(cut,start+depth*interval));
      if(warm)send(index+1,cut,Math.min(starts[index+2],cut+warm*interval));
    }catch(e){error(e)}
  }
  function request(frame:number,cc:boolean,step:number,running:boolean,force:boolean){
    if(closed)return;
    if(step!==interval || cc!==captions || frame<target || frame>target+Math.max(8,capacity)*step)suspend();
    target=frame;interval=step;captions=cc;playing=running;
    if(!playing)for(const [f,image] of ready)if(f!==frame){
      ready.delete(f);
      image.close();
    }
    if(shown!==frame)present();
    else if(force)painted(shown);
    pump();
  }
  return {worker:true,request,suspend,dispose,stats:()=>({
    ...memory,buffered:ready.size,pending:pending(),capacity,workers:slots.filter(Boolean).length,
  })};
}
