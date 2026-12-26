import type * as T from 'three';
import type {FrameState,Orchestra} from '../../types';
import {isPreview} from '../../preview';
import {Studio,range} from './studio';
import {beatTime,smooth} from '../../time';
import {boothIn,drawRelay,drumsReady,grooveOut,spindleGate} from './relay';
import {carryDot,orchestraView} from './change';
import {makeBrass} from './brass';
import {makeDeck} from './deck';
import {makeDrums} from './drums';

const rigs={deck:makeDeck,brass:makeBrass,drums:makeDrums};
type Rig=keyof typeof rigs;
type Stage=ReturnType<typeof rigs[Rig]>;
type Cut=[start:number,end:number,rig:Rig,shot:string];

// Absolute beat numbers follow the locally measured tempo map. Changes of lens,
// position and set can all be sought directly, including the locked final chord.
const overture:Cut[]=[
  // The piano and paper theatre take the intervening beats in the main edit.
  [36,44,'brass','fanfare'],[50,56,'drums','crane'],
];
const scratch:Cut[]=[
  [161,164,'deck','cue'],[164,168,'deck','scratch'],[168,172,'deck','stylus'],
  [172,176,'deck','scratch'],[176,180,'deck','side'],[180,184,'deck','stylus'],
  [184,188,'deck','label'],[188,192,'deck','deck'],
  [192,196,'drums','run'],[196,200,'drums','clash'],[200,204,'drums','snap'],
  [204,208,'brass','piston'],[208,212,'brass','petal'],[212,216,'brass','rise'],
  [216,220,'brass','flourish'],[220,224,'brass','flower'],
  [224,228,'drums','bird'],[228,232,'drums','paper'],
];
const encore:Cut[]=[
  [624,628,'brass','dive'],[628,632,'brass','flower'],
  [632,636,'drums','run'],[636,640,'drums','clash'],
  [640,641,'brass','piston'],[641,644,'drums','bird'],
  [644,648,'brass','petal'],[648,652,'brass','fanfare'],
  [652,662.4,'deck','sleep'],
];

export function createVinyl(renderer:T.WebGLRenderer){
  const studio=new Studio(renderer);
  const sets:Partial<Record<Rig,Stage>>={};
  function get(rig:Rig){
    return sets[rig]??=rigs[rig](studio);
  }
  // Offline renders retain the original construction order. At playback
  // the overture never visits the deck, and a direct seek can start on any rig.
  if(!isPreview(renderer)){get('deck');get('brass');get('drums');}
  let shown:Stage|undefined;
  function show(rig:Rig){
    const active=get(rig);
    if(shown!==active){
      if(shown)shown.base.visible=false;
      active.base.visible=true;
      shown=active;
    }
    return active;
  }
  const rear=orchestraView(studio,renderer);
  const gate=spindleGate(studio);
  const room=studio.world.background;
  function orchestra(f:FrameState){
    gate.clear();
    studio.world.background=room;
    const drum=f.beat>47;
    const group=show(drum?'drums':'brass');
    const state={...f,section:'overture'};
    group.draw(state,drum?'crane':'fanfare',drum?range(f.beat,50,56):range(f.beat,36,44));
    return rear.capture(state,group.dot);
  }
  function draw(f:FrameState,sky?:Orchestra){
    const b=f.beat;
    gate.clear();
    studio.world.background=room;
    if(sets.deck)sets.deck.dot.renderOrder=0;
    if(sky){
      const state={...f,section:'scratch',local:f.t-beatTime(161)};
      const deck=show('deck');
      deck.draw(state,'cue',0);
      const q=1-smooth(boothIn,161,b);
      carryDot(studio,deck.dot,sky,1-smooth(160.64,160.995,b),.986*q);
      drawRelay(studio,renderer,f,deck.dot,sky,1-smooth(159.71,160.88,b));
      return;
    }
    let stage:Orchestra|undefined;
    if(b>grooveOut&&b<192){
      const drums=show('drums');
      drums.draw(f,'run',(b-192)/4);
      if(b>=drumsReady){
        studio.draw(renderer,f);
        return;
      }
      stage=rear.capture(f,drums.dot);
    }
    const score=f.section==='overture'?overture:f.section==='scratch'?scratch:encore;
    const [start,end,rig,shot]=score.findLast(([a])=>b>=a)??score[0]!;
    const group=show(rig);
    group.draw(f,shot,range(b,start,end));
    if(stage){
      gate.open(f,group.dot,stage);
      drawRelay(studio,renderer,f,group.dot,stage,smooth(191.41,drumsReady,b));
    }else studio.draw(renderer,f);
  }
  return {draw,orchestra,dispose(){rear.dispose();studio.dispose()}};
}
