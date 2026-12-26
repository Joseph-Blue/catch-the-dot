import {createFilm} from '../src/engine';
import {FPS,frameState,beatTime} from '../src/time';
import {flightDeck} from '../src/art/flightDeck';

export type RenderJob={width:number,height:number,frame:number,captions:boolean,id:number};
export type RenderResult={id:number,frame:number,image:ImageBitmap,memory:{geometries:number,textures:number}}|{error:string};

let film:Awaited<ReturnType<typeof createFilm>>|undefined;
let canvas:OffscreenCanvas;

// The page sends at most one outstanding job to each worker. The frame
// number comes from the audio clock, even when we prepare it in advance.
self.onmessage=async({data}:{data:RenderJob})=>{
 const {width,height,frame,captions,id}=data;
 try{
  if(!film){
   canvas=new OffscreenCanvas(width,height);
   canvas.addEventListener('webglcontextlost',()=>self.postMessage({error:'WebGL context lost'}),{once:true});
   film=await createFilm(canvas,'/',true);
   // Exercise the score panel's gradient, clipping and shadow programs
   // before the first ball lands. The warm-up never reaches the player.
   if(frame===0){
    const test=new OffscreenCanvas(width,height);
    const ctx=test.getContext('2d')!;
    ctx.scale(width/1920,width/1920);
    flightDeck(ctx as unknown as CanvasRenderingContext2D,frameState(beatTime(284),width,height));
    test.transferToImageBitmap().close();
   }
  }
  film.draw(frame/FPS,captions);
  const image=canvas.transferToImageBitmap();
  const reply:RenderResult={id,frame,image,memory:film.stats()};
  self.postMessage(reply,{transfer:[image]});
 }catch(e){
  self.postMessage({error:e instanceof Error?e.stack||e.message:String(e)});
 }
};
