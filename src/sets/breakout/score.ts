import type {XYZ} from '../vinyl/studio'
import {lerp,clamp,ramp,arc,smooth} from '../../time'
export const pitch=1.476,r=.42,batZ=4.21;
export const laneX=(col:number)=>(col-4)*pitch;
export const rowZ=(row:number)=>-.785-row*.962;
export type Key={b:number,p:XYZ,row:number,column:number,lift:number};
function wall(b:number,row:number,column:number,offset=0,lift=.18):Key{
 return {b,row,column,p:[laneX(column)+offset,r+.082,rowZ(row)+.44+r],lift}
}
const bat=(b:number,x:number,lift=.15):Key=>({b,row:-1,column:-1,p:[x,r+.082,batZ-.4-r],lift});
const free=(b:number,p:XYZ,lift=0):Key=>({b,row:-2,column:-2,p,lift});
// Hand-choreographed elastic impacts, with the flight between each pair
// evaluated independently. No integrator history is needed for a seek.
export const route:Key[]=[
 free(68,[-4.51,4.58,-.62],.31),
 bat(69.04,-2.8,.36),wall(70.28,0,7,-.22),
 bat(71.13,2.35),wall(71.96,0,4,.32),
 bat(72.98,-1.84,.15),wall(74.02,0,1,.18),
 bat(75.07,-.37,.56),wall(76.54,1,6,.04,.17),
 bat(77.53,.62,.18),wall(78.54,1,2,.12,.4),
 bat(79.54,-4.41,.34),wall(79.97,2,0,.42,.4),
 bat(81.28,-2.27,.14),wall(82.2,2,4,.16,.13),
 bat(83.23,3.02,.17),wall(84.4,2,8,-.39,.43),
 bat(85.18,3.45,.23),wall(86,3,5,.07,.18),
 bat(87.06,-1.45,.42),wall(88.08,3,2,-.32,.42),
 bat(89.02,.18,.25),wall(90.04,3,8,-.27,.16),
 bat(91.61,2.87,.47),wall(93.26,4,6,.35,.37),
 bat(94.76,-.79,.17),wall(96.02,4,1,.21,.32),
 bat(97.15,-1.93,.43),wall(98.15,4,4,0,.11),
 free(100,[0,1.39,-15.7])
];
export const wallHits=route.filter(k=>k.row>=0);
export const catches=route.filter(k=>k.row===-1);
export const timesByRow={0:[2,2,2,1,1,1,0,0,0],1:[4,4,4,4,3,3,3,3,3],2:[5,5,5,6,6,6,7,7,7],3:[9,9,9,9,8,8,8,10,10],4:[12,12,12,12,13,11,11,11,11]};
export function atBeat(b:number):XYZ {
 const n=Math.max(0,Math.min(route.length-2,route.findLastIndex(q=>q.b<=b)));
 const q=route[n],next=route[n+1],p=q.p,f=next.p;
 const t=ramp(q.b,next.b,b);
 const y=lerp(p[1],f[1],t)+q.lift*4*t*(1-t);
 return [lerp(p[0],f[0],t),y,lerp(p[2],f[2],t)]
}
export function batAt(b:number){
 const n=catches.findLastIndex(q=>q.b<=b),a=catches[n],f=catches[n+1];
 const x=n<0?lerp(-3.94,f.p[0],smooth(68,68.98,b)):f?lerp(a.p[0],f.p[0],smooth(a.b+.102,f.b-.19,b)):a.p[0];
 const since=b-(a?.b??-2);
 const angle=f&&a?.p?-.037*(f.p[0]-a.p[0])*arc((b-a.b)/(f.b-a.b)):0;
 const compression=Math.exp(-since*7.62);
 return {x,angle,compression,since};
}
export function previous(b:number){return route[Math.max(0,route.findLastIndex(v=>v.b<=b))]}
