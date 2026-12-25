import type {FrameState} from '../types';
import {arc, idxAt, lyrics, pop, smooth, TAU} from '../time';
import {at, blue, bone, type Ctx, ink, line, mint, red, spark, yellow} from './draw';
import {letters} from './letter';

type Run = {
  x: number; size: number; y?: number; angle?: number; start?: number; stop?: number;
  fill?: string|string[]; depth?: string; entry?: 'leap'|'stamp'|'type'|'normal';
  slide?: number; wave?: number; strength?: number; curve?: number; strike?: number;
  syllabic?: boolean;
};

// Keep the timing of the actual syllables even when the whole clause moves.
function run(c:Ctx, f:FrameState, id:number, r:Run) {
  const words=lyrics[id].words.slice(r.start??0,r.stop);
  const age=f.t-(r.strike??words[0][0])+.056;
  if(age<0)return;
  const arrival=pop(age/.21);
  const hits=words.map(([s])=>1.08*arc((f.t-s+.039)/.201));
  letters(c,{
    text:words.map(([,g])=>g).join(''), x:r.x+(r.slide??0)*(1-arrival),
    y:r.y??899, size:r.size, angle:r.angle, skew:-.128, spacing:1.02,
    front:r.fill??bone, back:r.depth??blue, edge:ink, stroke:.085, depth:.08,
    markup:r.entry??'normal', age, pace:r.strike === undefined ? .019 : 0, bounce:hits, curve:r.curve,
    paceByLetter:r.syllabic?words.map(([s])=>s-words[0][0]):undefined,
    wave:r.wave, strength:r.strength
  });
}

// The assertion makes room for its correction when the three flaps turn over.
function verdict(c:Ctx,f:FrameState,id:number) {
  const t=f.t, caveat=id===40;
  const age=t-lyrics[id].words[4][0];
  const open=pop((age+.102)/.27);
  const end=lyrics[id].e, leave=smooth(end-.03,end+.125,t);
  const scale=1+.021*f.kick;
  at(c,960,901+leave*73,0,scale,scale*(1-.65*leave));
  c.globalAlpha*=1-leave;
  const color=caveat?red:blue;
  run(c,f,id,{stop:4,x:-173*open,y:0,size:117-20*open,slide:caveat?202:-202,
    angle:(caveat?1:-1)*.048*(1-open),depth:color});
  run(c,f,id,{start:4,x:216,y:0,size:105,slide:129,fill:caveat?yellow:mint,depth:color,entry:'type',syllabic:true});
  c.restore();
}

function analysis(c:Ctx,f:FrameState,id:number) {
  const {t,beat:b}=f;
  if(id===41) {
    run(c,f,id,{x:561,size:130,angle:-.066,depth:red,slide:-251});
  }else if(id===42){
    const join=pop((t-lyrics[42].words[4][0]+.09)/.21);
    run(c,f,id,{stop:4,x:928-215*join,size:115,slide:264});
    run(c,f,id,{start:4,x:1222,size:119,slide:428,depth:red,fill:yellow});
  }else{
    const zoom=smooth(351.5,358.5,b);
    const dive=smooth(359.07,359.72,b);
    const dx=348*smooth(350.32,351.79,b);
    at(c,1308-dx,897+86*dive,0,(1+.144*zoom+.016*f.kick)*(1-.68*dive));
    c.globalAlpha*=1-dive;
    run(c,f,id,{x:0,y:0,size:113,angle:.059*(1-dx/348),slide:318,
      fill:[bone,bone,bone,bone,yellow,yellow],wave:(b-351)*TAU/4,strength:.045,curve:-31*zoom});
    c.restore();
  }
}

function callAndResponse(c:Ctx,f:FrameState,id:number) {
  const {t}=f;
  const mirror=id===44?1:-1;
  const turn=pop((t-lyrics[id].words[4][0]+.09)/.22);
  const leave=smooth(lyrics[id].e,lyrics[id].e+.18,t);
  const scale=1+f.kick*.019;
  at(c,960,897+79*leave,0,scale,scale*(1-.65*leave));
  c.globalAlpha*=1-leave;
  run(c,f,id,{stop:4,x:-mirror*187*(1-turn)-232*turn,y:0,angle:-.046*mirror,slide:-487*mirror,
    size:134-12*turn,fill:mirror>0?bone:yellow,depth:blue});
  run(c,f,id,{start:4,x:287,y:-2,angle:.051*mirror,slide:247,
    size:141,fill:mirror>0?yellow:bone,depth:red,entry:'type'});
  c.restore();
}

function rapidFire(c:Ctx,f:FrameState,id:number) {
  if(id===46){
    run(c,f,id,{x:960,size:129,fill:[bone,bone,bone,yellow],depth:red,curve:-19});
    return;
  }
  // Accelerated callback to the four pairs on the pinball table.
  const end=smooth(155.6,155.77,f.t);
  at(c,960,894+80*end,0,1,1-.65*end);
  c.globalAlpha*=1-end;
  for(let j=0;j<4;j++) {
    const start=2*j, hit=arc((f.t-lyrics[id].words[start][0]+.04)/.31);
    const fill=hit>.01?[mint,bone,yellow,bone][j]:bone;
    run(c,f,id,{start,stop:start+2,x:(j-1.5)*245,y:-10*hit,
      angle:j%2?.048:-.048,size:105+8*hit,fill,depth:j%2?red:blue,entry:'type'});
  }
  c.restore();
}

function catchLine(c:Ctx,f:FrameState) {
  const {t,beat:b}=f;
  // “原则上” is sung on three life-size 3D letters. Collect them in the
  // lower line once the camera leaves them, preserving the held “你”.
  const wave=(b-387)*TAU/4;
  const swell=1+.046*Math.sin((b-386)*TAU/8)+.013*f.kick;
  if(b<387.5){
    const drop=smooth(158.62,158.72,t);
    if(drop>=1)return;
    // Reserve the flight corridor below the marquee. Keep the last three
    // characters over the same column they occupy after the orbital cut.
    at(c,1141,921+66*drop,0,swell,swell*(1-.58*drop));
    c.globalAlpha*=1-drop;
    run(c,f,48,{x:0,y:0,start:3,size:119,depth:blue,syllabic:true,
      fill:[bone,bone,yellow],wave,strength:.034});
    c.restore();
    return;
  }
  const end=smooth(163.55,163.83,t);
  at(c,960,897+69*end,0,swell,swell*(1-.55*end));
  c.globalAlpha*=1-end;
  run(c,f,48,{x:181,y:0,start:3,size:109,entry:'type',strike:158.99,slide:204,depth:blue,
    fill:[bone,bone,yellow],wave,strength:.034});
  run(c,f,48,{x:-179,y:0,stop:3,size:109,entry:'type',strike:158.99,
    slide:-204,fill:yellow,depth:red,wave:wave-3*1.32,strength:.034});
  const slash=pop((t-159.08)/.33);
  if(slash>0) {
    const x=-344+332*slash;
    const y=81-6*slash;
    line(c,-344,81,x,y,ink,15);
    line(c,-344,81,x,y,red,8);
    spark(c,x,y,40*arc((t-159.08)/.43),bone,wave*.74);
  }
  c.restore();
}

export function punchLyrics(c:Ctx,f:FrameState) {
  const id=idxAt(f.t+.056);
  if(id<39 || id>48 || f.t>lyrics[id].e+.18)return;
  if(id<=40)verdict(c,f,id);
  else if(id<=43)analysis(c,f,id);
  else if(id<=45)callAndResponse(c,f,id);
  else if(id<=47)rapidFire(c,f,id);
  else catchLine(c,f);
}
