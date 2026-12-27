import {createFilm} from '../src/engine';
import {FPS} from '../src/time';

export type RenderJob={width:number,height:number,frame:number,captions:boolean,id:number};
export type RenderResult={id:number,frame:number,image:ImageBitmap,memory:{geometries:number,textures:number}}|{error:string};

let film:Awaited<ReturnType<typeof createFilm>>|undefined;
let canvas:OffscreenCanvas;

// The page sends at most one outstanding job to each worker. The frame
// number comes from the audio clock, even when we prepare it in advance.
self.onmessage=async({data}:{data:RenderJob})=>{
 const {width,height,frame,captions,id}=data;
 let image:ImageBitmap|undefined;
 try{
  if(!film){
   canvas=new OffscreenCanvas(width,height);
   canvas.addEventListener('webglcontextlost',()=>self.postMessage({error:'WebGL context lost'}),{once:true});
   film=await createFilm(canvas,new URL('./',import.meta.url).href,true);
  }
  film.draw(frame/FPS,captions);
  image=canvas.transferToImageBitmap();
  const reply:RenderResult={id,frame,image,memory:film.stats()};
  self.postMessage(reply,{transfer:[image]});
 }catch(e){
  image?.close();
  self.postMessage({error:e instanceof Error?e.stack||e.message:String(e)});
 }
};
