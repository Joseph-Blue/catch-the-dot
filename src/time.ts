import type { FrameState } from './types';
import feature from './data/features.json';
import film from './data/film.json';
import score from './data/beat.json';
import libretto from './data/lyrics.json';
export const FPS=film.fps;
// The final groove and cursor stay on screen beyond the audio master.
export const AUDIO_DURATION=feature.duration;
export const FRAMES=Math.round(AUDIO_DURATION*FPS)+film.tailFrames;
export const DURATION=FRAMES/FPS;
export const TAU=Math.PI*2;
export const clamp=(x:number,a=0,b=1)=>Math.max(a,Math.min(b,x));
export const lerp=(a:number,b:number,x:number)=>a+(b-a)*x;
export const ramp=(a:number,b:number,x:number)=>clamp((x-a)/(b-a));
export const ease=(x:number)=>x*x*(3-2*x);
export const smooth=(a:number,b:number,x:number)=>ease(ramp(a,b,x));
export const out=(x:number)=>1-(1-clamp(x))**4;
export const arc=(x:number)=>Math.sin(Math.PI*clamp(x));
export const pop=(x:number)=>1-(1-clamp(x))**3*Math.cos(clamp(x)*Math.PI*1.6);
export const frac=(x:number)=>x-Math.floor(x);
export const mod=(x:number,m:number)=>x-Math.floor(x/m)*m;
export const hash=(i:number)=>frac(Math.sin(i*113.85+31.51)*57438.387);
export const {beats}=score;
export const beatTime=(beat:number)=>{
 const i=clamp(Math.floor(beat),0,beats.length-2);
 return lerp(beats[i],beats[i+1],beat-i);
};
export function beatAt(s:number){
 let lo=0,hi=beats.length-1;
 while(lo+1<hi){const m=(lo+hi)>>1;if(s<beats[m])hi=m;else lo=m}
 return lo+(s-beats[lo])/(beats[lo+1]-beats[lo]);
}
export type Lyric={s:number,e:number,text:string,words:[number,string][]};
export const lyrics=libretto as Lyric[];
export const idxAt=(t:number)=>lyrics.findLastIndex(l=>l.s<=t);
export const cue=(id:number,w=0)=>lyrics[id].words[w]?.[0]??lyrics[id].s;
// Edit decisions in the song's measured beat grid. Sections use [in,out).
export const shots:[number,string][]=[
 [-1,'send'],[4,'hook'],[36,'overture'],[68,'receipt'],[100,'affirm'],
 [120,'both'],[151,'retry'],[161,'scratch'],[232,'context'],[264,'expect'],
 [280,'pledge'],[296,'chant'],[328,'counter'],[360,'reprise'],[380,'caveat'],
 [400,'fineprint'],[440,'launch'],[462,'maybe'],[496,'afterglow'],[624,'encore']
];
export function frameState(t:number,width:number,height:number):FrameState{
 const beat=beatAt(t);
 const index=shots.findLastIndex(([start])=>beat>=start),[first,section]=shots[index];
 const s=index?beatTime(first):0,e=index===shots.length-1?AUDIO_DURATION:beatTime(shots[index+1][0]);
 const sample=clamp(t*feature.hz,0,feature.energy.length-1.001);
 const n=Math.floor(sample);
 const at=(arr:number[])=>lerp(arr[n],arr[n+1],sample-n);
 const beatInt=clamp(Math.floor(beat),0,beats.length-2);
 return {t,local:t-s,duration:e-s,u:clamp((t-s)/(e-s)),beat,bpm:60/(beats[beatInt+1]-beats[beatInt]),kick:at(feature.kick),high:at(feature.high),energy:at(feature.energy),section,width,height,aspect:width/height};
}
