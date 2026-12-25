import {HIT} from './shared';

// Shared by the physical split-flaps, the navigation instruments and sparks.
// The hit list also drives the ball's trajectory, including the flipper saves.
export const Aevents=[281.02,282.51,283.91,285.1,286.8,287.84,288.54,289.69,290.11,290.85,291.71,292.64,293.65,294.5,295.37,...HIT[0]];
const values=[250,750,1000,2000,2500,1000,3000,3500,1500,2000,4000,4500,5000,2500,3500,10000,15000,20000,40000];
export const scores=values.reduce((a,v)=>{a.push(a[a.length-1]+v);return a},[0]);
const stages=[
 {task:'上轨',first:0,end:3},
 {task:'双星接力',first:3,end:5},
 {task:'弹射回收',first:5,end:10},
 {task:'点亮星阵',first:10,end:13},
 {task:'跃迁准备',first:13,end:15},
 {task:'穿越星门',first:15,end:19},
];
export function mission(b:number){
 const n=Aevents.findLastIndex(t=>b>=t)+1;
 const last=Aevents[n-1]??279;
 // Hold a completed set long enough to see its final light before the next call.
 const stage=stages.find(s=>n<s.end||(n===s.end&&b-last<.45))??stages.at(-1)!;
 return {score:scores[n],bonus:values[n-1]??0,chain:Math.max(0,n-2),task:stage.task,
  done:n-stage.first,total:stage.end-stage.first,last};
}
