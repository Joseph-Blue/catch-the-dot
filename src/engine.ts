import * as T from 'three';
import {markPreview} from './preview';
import {frameState,clamp,DURATION,smooth} from './time';
import type {SetFactory,SetInstance} from './types';
import {finish} from './art/finish';
import {loadFonts} from './art/draw';
import {scratchType} from './art/pop';
import {openingCredits} from './sets/credits';
import {createPiano} from './sets/piano';
import {createTheatre} from './sets/theatre';
import {createSling} from './sets/sling';
import {seaLyrics} from './art/seaLyrics';
import {createAfterglow} from './sets/afterglow';
import {fanfare,keysUp,keysDown} from './sets/vinyl/change';
import {boothIn,hornIn} from './sets/vinyl/relay';
import {createVinyl} from './sets/vinyl';
import {endToken} from './sets/vinyl/reply';
import {createTransfer} from './sets/transfer';
import {deskLyrics,switchToDesk} from './sets/transfer/letter';
import {inFlight,makeGlide} from './sets/transfer/glide';
import {createPinball} from './sets/pinball';
import {pinLyrics} from './art/pinLyrics';
import {createSorter} from './sets/sorter';
import {createParcel} from './sets/parcel';
import {createBreakout} from './sets/breakout';
import {createTower} from './sets/tower';
import {brickLyrics} from './art/brickLyrics';
import {towerLyrics} from './art/towerLyrics';
import {punchLyrics} from './art/punchLyrics';
import {paperLyrics} from './art/paperLyrics';
import {createKeys} from './sets/keys';
import {createAffirm} from './sets/affirm';
import {createLaunch} from './sets/launch';
import {createCounter} from './sets/counter';
import {createGroove} from './sets/groove';
import {createTurbine} from './sets/turbine';
import {createReprise} from './sets/reprise';
import {createFineprint} from './sets/fineprint';
import {createCoda} from './sets/coda';
export const edition='实时预览 · Three.js';
const factories:Record<string,SetFactory>={
 send:createKeys,hook:createKeys,overture:createVinyl,
 receipt:createBreakout,affirm:createAffirm,both:createTower,retry:createTower,
 scratch:createVinyl,context:createTransfer,expect:createTransfer,
 pledge:createPinball,chant:createPinball,counter:createCounter,
 reprise:createReprise,caveat:createReprise,fineprint:createFineprint,
 launch:createLaunch,maybe:createLaunch,afterglow:createAfterglow,encore:createVinyl,
};
export async function createFilm(canvas:HTMLCanvasElement|OffscreenCanvas,base='/',preview=false){
 await loadFonts(base);
 const {width,height}=canvas;
 const renderer=new T.WebGLRenderer({canvas,alpha:false,antialias:false,preserveDrawingBuffer:!preview||typeof document!=='undefined',powerPreference:'high-performance'});
 if(preview)markPreview(renderer);
 renderer.setSize(width,height,false);
 renderer.outputColorSpace=T.SRGBColorSpace;
 renderer.toneMapping=T.NoToneMapping;
 const post=finish(renderer,width,height),c=post.c;
 let glide:ReturnType<typeof makeGlide>|undefined;
 let credits:ReturnType<typeof openingCredits>|undefined;
 const instances=new Map<SetFactory,SetInstance>();
 // Keep both cameras alive while one stage passes behind another. Refresh
 // recency on seeks so acquiring the foreground cannot evict its backdrop.
 function acquire(make:SetFactory){
  const cached=instances.get(make);
  if(cached)instances.delete(make);
  const set=cached??make(renderer);
  instances.set(make,set);
  if(instances.size>3){
   const key=instances.keys().next().value!;
   instances.get(key)!.dispose();instances.delete(key);
  }
  return set;
 }
 function draw(seconds:number,captions=true){
  const f=frameState(clamp(seconds,0,DURATION-.001),width,height),{beat:b,section,t}=f;
  f.captions=captions;
  const booth=b>boothIn&&b<161;
  const make=booth?createVinyl:b>=keysUp&&b<50?createPiano:
    b>=55&&b<68?createTheatre:
    b>=80.4&&b<90.78?createSorter:
    b>=90.78&&b<100?createParcel:
    b>=176&&b<188?createGroove:
    b>hornIn&&b<224?createTurbine:
    b>=320&&b<328?createSling:
    b>=624&&b<652?createCoda:factories[section];
  if(!make)throw new Error(`Missing scene for ${section}`);
  const overlap=(b>fanfare&&b<36)||(make===createPiano&&(b<44||b>keysDown));
  const rear=booth?acquire(createTower).orchestra!(f):overlap?acquire(createVinyl).orchestra!(f):undefined;
  function shoot(factory:SetFactory,frame:typeof f){
   const fresh=!instances.has(factory);
   const set=acquire(factory);
   if(fresh)set.draw(frame,rear);
   set.draw(frame,rear);
   return set;
  }
  const crossing=inFlight(b);
  if(crossing){
   glide??=makeGlide(renderer,width,height);
   shoot(createTransfer,{...f,beat:Math.min(279.999,b),section:'expect'});
   glide.capture();
  }else if(glide){glide.dispose();glide=undefined}
  const set=crossing ? shoot(createPinball,{...f,beat:Math.max(280,b),section:'pledge'}) : shoot(make,f);
  if(crossing)glide!.draw(b);
  if(b>=36&&b<56){
   (credits??=openingCredits()).draw(renderer,f);
  }else if(credits){credits.dispose();credits=undefined}
  post.clear();
  const lifting=make===createReprise&&b>=364.75&&b<369;
  if(lifting)set.overlay?.(c,f);
  let bare=false;
  // The credit sequence, on-set lettering, instruments and match wipes belong
  // to the scene. Switch only the sung overlay and its associated highlights.
  const signoff=section==='encore'&&b>=658;
  if(signoff)endToken(c);
  else if(!captions){
   if(section==='scratch'&&b>=231.19)switchToDesk(c,f);
   else if(make===createPinball)pinLyrics(c,f);
   else bare=true;
  }
  else if(section==='afterglow'){seaLyrics(c,f);set.overlay?.(c,f)}
  else if(make===createSling&&t>=134.49)punchLyrics(c,f);
  else if(section==='scratch'&&b<194)scratchType(c,f);
  else if(section==='scratch'&&b>=231.19)switchToDesk(c,f);
  else if(make===createTransfer)deskLyrics(c,f);
  else if(make===createPinball){
   if(t>=134.49)punchLyrics(c,f);else pinLyrics(c,f);
  }
  else if(section==='receipt'||section==='affirm')brickLyrics(c,f);
  else if(make===createTower||booth)towerLyrics(c,f);
  else if(b>=328&&b<400)punchLyrics(c,f);
  else if(b>=400&&b<496)paperLyrics(c,f);
  else bare=true;
  // Hold the final smile through the release, fade the record over
  // 102 frames and leave only the illuminated mark for 12 frames.
  post.render(f,false,bare&&!lifting,0,1-smooth(DURATION-1.9,DURATION-.2,t),signoff);
 }
 return {draw,dispose(){glide?.dispose();credits?.dispose();for(const set of instances.values())set.dispose();post.dispose();renderer.dispose()},stats(){return renderer.info.memory}};
}
